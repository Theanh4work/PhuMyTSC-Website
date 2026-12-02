import React from "react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Dropdown,
  Divider,
  Empty,
  Layout,
  List,
  Modal,
  Space,
  Spin,
  Typography,
} from "antd";
import {
  ClipboardList,
  FileText,
  ListTree,
  Minus,
  Menu as MenuIcon,
  Newspaper,
  Package,
  Square,
  Ticket,
  X,
  Bell,
  Settings,
  LogOut,
  User,
  HelpCircle,
  Image,
  Layers,
  History,
  CircleHelp,
} from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { getElectronAPI } from "../../../utils/environment";
import { useLocation, useNavigate } from "react-router-dom";
import { useTabs } from "../../../contexts/TabContext";
import TabBar from "../TabBar/TabBar";
import { lv_LoadDataAPI } from "../../../services/apiServices";
import {
  formatNotificationTime,
  groupNotificationsByDay,
  pruneStoredNotifications,
  readStoredNotifications,
  markNotificationAsRead,
  saveStoredNotifications,
} from "../../../utils/notificationStorage";
import "./HeaderBar.css";
import authLogo from "../../../auth/logo.png";

const { Header } = Layout;
const { Text } = Typography;

const HEADER_SNAPSHOT_KEY = "cms_header_data_snapshot_v2";
const ONE_MINUTE = 60 * 1000;

const getRows = (result) => (Array.isArray(result) ? result : result?.data || result?.rows || []);

const getRowIds = (rows) => rows
  .map((row) => row?.lv001 ?? row?.key ?? row?.id ?? row?.code)
  .filter((id) => id != null)
  .map(String);

const getDataSummary = (result) => {
  const rows = getRows(result);
  return {
    count: Number(result?.total ?? result?.count ?? rows.length),
    ids: getRowIds(rows),
    rows,
  };
};

const formatNotificationCurrency = (value) => `${Number(value || 0).toLocaleString("vi-VN")} đ`;

const buildNewDataNotifications = (previous, current, label, path, type) => {
  if (!previous) return [];
  const oldIds = new Set(previous.ids || []);
  const newRows = (current.rows || []).filter((row) => {
    const id = row?.lv001 ?? row?.key ?? row?.id ?? row?.code;
    return id != null && !oldIds.has(String(id));
  });

  return newRows.map((row) => {
    const rowId = row?.lv001 ?? row?.key ?? row?.id ?? row?.code;
    let title = rowId || "mới";
    let description = "Có dữ liệu mới";
    if (type === "orders") {
      description = `Tổng tiền: ${formatNotificationCurrency(row?.lv027 ?? row?.lv020)}`;
    } else if (type === "consultation") {
      description = `Dịch vụ quan tâm: ${row?.lv006 || "Chưa cập nhật"}`;
    } else if (type === "qa") {
      description = row?.lv003 || row?.lv004 || "Có câu hỏi mới";
    }

    return {
      key: `new-${type}-${rowId}-${current.checkedAt}`,
      type: `new-${type}`,
      title: `${label}: ${title}`,
      description,
      path,
      highlightId: rowId,
      createdAt: Date.now(),
    };
  });
};

const readSnapshot = () => {
  try {
    return JSON.parse(localStorage.getItem(HEADER_SNAPSHOT_KEY) || "{}");
  } catch (_error) {
    return {};
  }
};

const saveSnapshot = (snapshot) => {
  try {
    localStorage.setItem(HEADER_SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch (_error) {
    // localStorage may be unavailable in restricted browser contexts.
  }
};

const getVoucherWarnings = (rows) => {
  const now = Date.now();
  const sevenDaysFromNow = now + 7 * 24 * 60 * 60 * 1000;
  const warnings = [];

  rows.forEach((row) => {
    const voucherId = row?.lv001;
    if (voucherId == null) return;
    const voucherCode = row?.lv002 || voucherId;

    const total = Number(row.lv009);
    const remaining = Number(row.lv020);
    if (Number.isFinite(total) && total > 0 && Number.isFinite(remaining) && remaining <= total * 0.2) {
      warnings.push({
        key: `voucher-low-${voucherId}`,
        type: "voucher-low",
        title: `Voucher ${row.lv002 || voucherId} sắp hết lượt`,
        description: `Còn ${remaining} / ${total} lượt sử dụng (dưới 20%).`,
        path: "/quan-ly-voucher-website",
        highlightId: voucherCode,
        createdAt: Date.now(),
      });
    }

    const expiry = row?.lv008 ? new Date(row.lv008).getTime() : NaN;
    if (Number.isFinite(expiry) && expiry >= now && expiry <= sevenDaysFromNow) {
      warnings.push({
        key: `voucher-expiry-${voucherId}`,
        type: "voucher-expiry",
        title: `Voucher ${row.lv002 || voucherId} sắp hết hạn`,
        description: `Hết hạn vào ${new Date(expiry).toLocaleString("vi-VN")}.`,
        path: "/quan-ly-voucher-website",
        highlightId: voucherCode,
        createdAt: Date.now(),
      });
    }
  });

  return warnings;
};

const NotificationDropdownCard = ({ notifications, loading, onOpen, onViewAll, onClearAll }) => {
  const groups = groupNotificationsByDay(notifications);

  return (
    <Card className="notification-dropdown-card" size="small" bordered={false}>
      <div className="notification-dropdown-header">
        <Typography.Text strong>Thông báo</Typography.Text>
        <Button type="link" size="small" onClick={onViewAll}>Xem tất cả</Button>
        <Button type="link" danger size="small" onClick={onClearAll}>Xóa tất cả</Button>
      </div>
      {loading && !notifications.length ? (
        <div className="notification-loading"><Spin /></div>
      ) : !notifications.length ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có cảnh báo mới" />
      ) : (
        <div className="notification-dropdown-list">
          {groups.map((group, groupIndex) => (
            <React.Fragment key={group.key}>
              {groupIndex > 0 && <Divider className="notification-day-divider" plain>{group.key}</Divider>}
              {groupIndex === 0 && <div className="notification-day-label">{group.key}</div>}
              <List
                size="small"
                dataSource={group.items}
                renderItem={(item) => (
                  <List.Item className={`notification-list-item ${item.readAt ? "" : "notification-list-item-unread"}`} onClick={() => onOpen(item)}>
                    {!item.readAt && <span className="notification-unread-dot" aria-label="Chưa xem" />}
                    <List.Item.Meta
                      avatar={<Bell size={17} color="#ff4d4f" />}
                      title={item.title}
                      description={(
                        <span>
                          {item.description}<br />
                          <small>{formatNotificationTime(item.createdAt)}</small>
                        </span>
                      )}
                    />
                  </List.Item>
                )}
              />
            </React.Fragment>
          ))}
        </div>
      )}
    </Card>
  );
};

const HeaderBar = ({ isCollapsed }) => {
  const { user, logout } = useAuth();
  const { addTab } = useTabs();
  const location = useLocation();
  const navigate = useNavigate();
  const electronAPI = getElectronAPI();
  const isElectronRuntime = Boolean(
    electronAPI ||
    (typeof window !== "undefined" && window.process?.type === "renderer") ||
    (typeof navigator !== "undefined" && navigator.userAgent?.toLowerCase().includes("electron")),
  );

  const [hasOverlay, setHasOverlay] = React.useState(false);
  const [notifications, setNotifications] = React.useState(() => readStoredNotifications());
  const [notificationDropdownOpen, setNotificationDropdownOpen] = React.useState(false);
  const [notificationsLoading, setNotificationsLoading] = React.useState(false);

  const headerMenuGroups = [
    {
      key: "orders",
      icon: <ClipboardList size={15} />,
      label: "Quản lý đơn hàng",
      items: [
        { key: "/quan-ly-don-hang-website", icon: <ClipboardList size={15} />, label: "Quản lý đơn hàng" },
        { key: "/chi-tiet-don-hang-website", icon: <FileText size={15} />, label: "Chi tiết đơn hàng" },
      ],
    },
    {
      key: "products",
      icon: <Package size={15} />,
      label: "Quản lý sản phẩm",
      items: [
        { key: "/quan-ly-san-pham-website", icon: <Package size={15} />, label: "Sản phẩm" },
        { key: "/nhom-loai-san-pham", icon: <Layers size={15} />, label: "Nhóm loại sản phẩm" },
        { key: "/nhom-loai-sp/loai-san-pham", icon: <ListTree size={15} />, label: "Loại sản phẩm" },
        { key: "/quan-ly-don-vi-san-pham-website", icon: <Package size={15} />, label: "Đơn vị" },
      ],
    },
    {
      key: "content",
      icon: <FileText size={15} />,
      label: "Quản lý nội dung",
      items: [
        { key: "/quan-ly-noi-dung", icon: <FileText size={15} />, label: "Nội dung" },
        { key: "/quan-ly-noi-dung/quan-ly-banner", icon: <Image size={15} />, label: "Quản lý banner" },
        { key: "/quan-ly-noi-dung/quan-ly-video", icon: <Image size={15} />, label: "Quản lý video" },
        { key: "/quan-ly-menu-website", icon: <MenuIcon size={15} />, label: "Quản lý menu" },
        { key: "/quan-ly-danh-muc-tin-tuc", icon: <Newspaper size={15} />, label: "Danh mục tin tức" },
        { key: "/quan-ly-tin-tuc", icon: <Newspaper size={15} />, label: "Quản lý tin tức" },
        { key: "/quan-ly-giai-phap", icon: <Newspaper size={15} />, label: "Quản lý giải pháp" },
      ],
    },
    {
      key: "vouchers",
      icon: <Ticket size={15} />,
      label: "Quản lý voucher",
      items: [
        { key: "/quan-ly-voucher-website", icon: <Ticket size={15} />, label: "Quản lý voucher" },
        { key: "/quan-ly-lich-su-voucher", icon: <History size={15} />, label: "Lịch sử voucher" },
        { key: "/quan-ly-danh-muc-khuyen-mai", icon: <ListTree size={15} />, label: "Danh mục áp dụng" },
      ],
    },
    {
      key: "qa",
      icon: <HelpCircle size={15} />,
      label: "Q&A",
      items: [
        { key: "/quan-ly-hoi-dap", icon: <CircleHelp size={15} />, label: "Quản lý hỏi đáp" },
        { key: "/tu-van-khach-hang", icon: <HelpCircle size={15} />, label: "Tư vấn khách hàng" },
      ],
    },
  ];

  const currentPath = location.pathname.replace(/\/$/, "") || "/";
  const isPathActive = (menuPath) => {
    const normalizedMenuPath = menuPath.replace(/\/$/, "") || "/";
    return currentPath === normalizedMenuPath || currentPath.startsWith(`${normalizedMenuPath}/`);
  };

  const activeHeaderMenu = headerMenuGroups.reduce(
    (activeMenu, group) => {
      const activeItem = group.items
        .filter((item) => isPathActive(item.key))
        .sort((first, second) => second.key.length - first.key.length)[0];

      if (!activeItem) return activeMenu;
      if (!activeMenu || activeItem.key.length > activeMenu.item.key.length) {
        return { groupKey: group.key, item: activeItem };
      }
      return activeMenu;
    },
    null,
  );

  const handleHeaderMenuClick = ({ key }) => {
    if (key.startsWith("/")) addTab(key);
  };

  const appendNewDataNotification = (previous, current, label, path, type) => {
    return buildNewDataNotifications(previous, current, label, path, type);
    /* Legacy single-notification implementation retained below only as a reference. */
    if (!previous) return null;
    const oldIds = new Set(previous.ids || []);
    const newIds = current.ids.filter((id) => !oldIds.has(id));
    const count = Math.max(current.count - Number(previous.count || 0), newIds.length);
    if (count <= 0) return null;
    return {
      key: `new-${type}-${current.checkedAt}`,
      type: `new-${type}`,
      title: `${label} có ${count} dữ liệu mới`,
      description: `Tổng số hiện tại: ${current.count} dòng.`,
      path,
      highlightId: newIds[0] || null,
      createdAt: Date.now(),
    };
  };

  const loadHeaderNotifications = React.useCallback(async ({ includeVouchers = true } = {}) => {
    setNotificationsLoading(true);
    try {
      const snapshot = readSnapshot();
      const [qaResult, consultationResult, orderResult, voucherResult] = await Promise.all([
        lv_LoadDataAPI("wb_lv0099", "loadWebsiteData", { searchText: "" }),
        lv_LoadDataAPI("sl_lv0513", "listJSON", { curPage: 1, maxRows: 1000, searchText: "" }),
        lv_LoadDataAPI("wb_lv0016", "loadWebsiteData", { searchText: "" }),
        includeVouchers ? lv_LoadDataAPI("wb_lv0210", "loadWebsiteData", { searchText: "" }) : Promise.resolve(null),
      ]);
      const now = Date.now();
      const orderRows = getRows(orderResult);
      const voucherRows = getRows(voucherResult);
      const qaSummary = getDataSummary(qaResult);
      const consultationSummary = getDataSummary(consultationResult);
      const current = {
        qa: { count: qaSummary.count, ids: qaSummary.ids, rows: qaSummary.rows, checkedAt: now },
        consultation: { count: consultationSummary.count, ids: consultationSummary.ids, rows: consultationSummary.rows, checkedAt: now },
        orders: { count: getDataSummary(orderResult).count, ids: getRowIds(orderRows), rows: orderRows, checkedAt: now },
        ...(includeVouchers ? { vouchers: { count: voucherRows.length, ids: getRowIds(voucherRows), checkedAt: now } } : {}),
      };
      const freshNotifications = [
        appendNewDataNotification(snapshot.qa, current.qa, "Q&A", "/quan-ly-hoi-dap", "qa"),
        appendNewDataNotification(snapshot.consultation, current.consultation, "Tư vấn khách hàng", "/tu-van-khach-hang", "consultation"),
        appendNewDataNotification(snapshot.orders, current.orders, "Đơn hàng", "/quan-ly-don-hang-website", "orders"),
        ...(includeVouchers ? getVoucherWarnings(voucherRows) : []),
      ].flat().filter(Boolean);
      setNotifications((items) => {
        const existingItems = pruneStoredNotifications(items);
        const existingKeys = new Set(existingItems.map((item) => item.key));
        const nextItems = [
          ...freshNotifications.filter((item) => !existingKeys.has(item.key)),
          ...existingItems,
        ];
        saveStoredNotifications(nextItems);
        return nextItems;
      });
      saveSnapshot({
        ...snapshot,
        ...Object.fromEntries(Object.entries(current).map(([key, value]) => [key, {
          count: value.count,
          ids: value.ids,
          checkedAt: value.checkedAt,
        }])),
      });
    } catch (error) {
      console.error("Không thể tải thông báo header:", error);
    } finally {
      setNotificationsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadHeaderNotifications({ includeVouchers: true });
    const intervalId = window.setInterval(() => {
      loadHeaderNotifications({ includeVouchers: false });
    }, ONE_MINUTE);
    return () => window.clearInterval(intervalId);
  }, [loadHeaderNotifications, user?.id, user?.lv001]);

  const openNotification = (item) => {
    setNotificationDropdownOpen(false);
    setNotifications((items) => {
      const nextItems = markNotificationAsRead(items, item.key);
      saveStoredNotifications(nextItems);
      return nextItems;
    });
    const query = item.highlightId ? `?highlight=${encodeURIComponent(item.highlightId)}` : "";
    addTab(`${item.path}${query}`);
  };

  const clearAllNotifications = () => {
    setNotifications([]);
    saveStoredNotifications([]);
  };

  const openNotificationsPage = () => {
    setNotificationDropdownOpen(false);
    addTab("/thong-bao");
  };

  React.useEffect(() => {
    const checkOverlay = () => {
      const hasOpenDrawer = document.querySelector('.ant-drawer-open') !== null;
      const hasOpenModal = document.querySelector('.ant-modal-open') !== null || 
                           document.querySelector('.ant-modal-wrap:not(.ant-modal-wrap-hidden)') !== null;
      setHasOverlay(hasOpenDrawer || hasOpenModal);
    };

    checkOverlay();

    const observer = new MutationObserver(() => {
      checkOverlay();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style']
    });

    return () => {
      observer.disconnect();
    };
  }, []);

  const handleMinimize = () => {
    electronAPI?.windowMinimize?.();
  };

  const handleMaximize = () => {
    electronAPI?.windowMaximize?.();
  };

  const handleClose = () => {
    Modal.confirm({
      title: "Xác nhận thoát",
      content: "Bạn có chắc chắn muốn đóng ứng dụng quản trị nội dung Website này không?",
      okText: "Thoát",
      cancelText: "Hủy",
      okType: "danger",
      centered: true,
      onOk: () => {
        electronAPI?.appQuit?.();
      },
    });
  };

  const userMenuItems = [
    {
      key: "profile",
      icon: <User size={16} />,
      label: "Thông tin cá nhân",
      onClick: () => navigate("/thong-tin-ca-nhan"),
    },
    {
      key: "settings",
      icon: <Settings size={16} />,
      label: "Cài đặt",
      onClick: () => navigate("/cai-dat"),
    },
    {
      type: "divider",
    },
    {
      key: "logout",
      icon: <LogOut size={16} />,
      label: "Đăng xuất",
      onClick: logout,
    },
  ];

  return (
    <Header className="header-bar">
      <div className="header-top">
      <div className="header-left" style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        {isCollapsed && (
          <div className="header-logo-section" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <img src={authLogo} alt="Logo" style={{ height: "65px", width: "65px", objectFit: "contain" }} />
            <Text strong style={{ fontSize: "18px", whiteSpace: "nowrap", color: "var(--primary-color)" }}>
              <span style={{ color: "#ff4d4f" }}>SOF</span> CMS
            </Text>
            <span style={{ color: "#d9d9d9", margin: "0 8px" }}>|</span>
          </div>
        )}
        <div className={`drag-region ${hasOverlay ? "no-drag" : ""}`}>
          <Text strong style={{ fontSize: "16px", color: "var(--primary-color)" }}>
            Hệ Thống Quản Trị Nội Dung Website - <span style={{ color: "#ff4d4f" }}>SOF</span>
          </Text>
        </div>
      </div>

      <nav className="header-center" aria-label="Main navigation">
          <div className="header-navigation-menu">
            {headerMenuGroups.map((group) => (
              <Dropdown
                key={group.key}
                menu={{
                  items: group.items,
                  onClick: handleHeaderMenuClick,
                  selectedKeys: activeHeaderMenu?.groupKey === group.key
                    ? [activeHeaderMenu.item.key]
                    : [],
                  className: "header-menu-dropdown",
                }}
                trigger={["hover"]}
                placement="bottomRight"
              >
                <Button
                  type="text"
                  icon={group.icon}
                  className={`header-menu-btn ${activeHeaderMenu?.groupKey === group.key ? "header-menu-btn-active" : ""}`}
                >
                  {group.label}
                </Button>
              </Dropdown>
            ))}
          </div>
      </nav>

      <div className="header-right">
        <div className="header-user-tools">
          <Dropdown
            open={notificationDropdownOpen}
            onOpenChange={setNotificationDropdownOpen}
            trigger={["click"]}
            placement="bottomRight"
            dropdownRender={() => (
              <NotificationDropdownCard
                notifications={notifications}
                loading={notificationsLoading}
                onOpen={openNotification}
                onViewAll={openNotificationsPage}
                onClearAll={clearAllNotifications}
              />
            )}
          >
            <Badge count={notifications.filter((item) => !item.readAt).length} overflowCount={99} offset={[-2, 4]}>
              <Button
                type="text"
                icon={<Bell size={21} />}
                className={`notification-btn ${notifications.some((item) => !item.readAt) ? "notification-btn-alert" : ""}`}
                title="Thông báo"
              />
            </Badge>
          </Dropdown>

          <Dropdown
            menu={{ items: userMenuItems }}
            placement="bottomRight"
            trigger={["click"]}
          >
            <Space className="user-profile" style={{ cursor: "pointer" }}>
              <Avatar icon={<User size={14} />} />
              <div className="user-details">
                <Text strong>{user?.hoTen || "Người dùng"}</Text>
                <Text type="secondary" style={{ fontSize: "12px" }}>
                  Mã NV: {user?.manv || "-"}
                </Text>
              </div>
            </Space>
          </Dropdown>
        </div>
        {isElectronRuntime && (
          <div className="window-controls">
            <Button
              type="text"
              icon={<Minus size={18} />}
              className="window-control-btn minimize-btn"
              onClick={handleMinimize}
            />
            <Button
              type="text"
              icon={<Square size={15} />}
              className="window-control-btn maximize-btn"
              onClick={handleMaximize}
            />
            <Button
              type="text"
              icon={<X size={18} />}
              className="window-control-btn close-btn"
              onClick={handleClose}
            />
          </div>
        )}
      </div>
      </div>
      <div className="header-tabs">
        <TabBar />
      </div>
    </Header>
  );
};

export default HeaderBar;
