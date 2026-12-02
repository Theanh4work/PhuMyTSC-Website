import React, { useState } from "react";
import { Badge, Button, Drawer, Space } from "antd";
import {
  CircleDollarSign,
  FileClock,
  ImageOff,
  MessageSquareWarning,
  PackageSearch,
  ReceiptText,
  SearchCheck,
} from "lucide-react";
import DrawerHeaderTitle from "../../../components/common/DrawerHeaderTitle";
import QuanLyDonHang from "../../QuanLyWebsite/QuanLyDonHangWS/QuanLyDonHang";
import QuanLyHoiDap from "../../QuanLyWebsite/DanhMucChungWS/QuanLyHoiDap";
import QuanLySanPham from "../../QuanLyWebsite/QuanLySanPhamWS/QuanLySanPham";
import QuanLyTinTuc from "../../QuanLyWebsite/QuanLyTinTucWS/QuanLyTinTuc";
import QuanLyBanner from "../../QuanLyWebsite/QuanLyNoiDung/QuanLyBanner";
import styles from "../DashboardNew.module.css";

const ICON_MAP = {
  orders_waiting: ReceiptText,
  contact_waiting: MessageSquareWarning,
  missing_images: ImageOff,
  missing_price: CircleDollarSign,
  seo_pending: SearchCheck,
  post_pending: FileClock,
  banner_expiring: PackageSearch,
};

const accentMap = {
  red: styles.taskAccentRed,
  orange: styles.taskAccentOrange,
  amber: styles.taskAccentAmber,
  yellow: styles.taskAccentYellow,
  blue: styles.taskAccentBlue,
  violet: styles.taskAccentViolet,
  pink: styles.taskAccentPink,
};

const renderParentComponent = (taskKey) => {
  switch (taskKey) {
    case "orders_waiting":
      return <QuanLyDonHang initialFilterStatus="pending" />;
    case "contact_waiting":
      return <QuanLyHoiDap initialFilterUnanswered={true} />;
    case "missing_images":
      return <QuanLySanPham initialFilterMode="missing_images" />;
    case "missing_price":
      return <QuanLySanPham initialFilterMode="missing_price" />;
    case "seo_pending":
      return <QuanLySanPham initialFilterMode="seo_pending" />;
    case "post_pending":
      return <QuanLyTinTuc initialFilterStatus="locked" />;
    case "banner_expiring":
      return <QuanLyBanner initialFilterStatus="inactive" />;
    default:
      return null;
  }
};

const PendingTasks = ({ data = [], onRefresh }) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeTaskKey, setActiveTaskKey] = useState(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const activeItem = data.find((item) => item.key === activeTaskKey) || data[0];

  const handleOpenTask = (taskKey) => {
    setActiveTaskKey(taskKey);
    setDrawerOpen(true);
  };

  const handleClose = () => {
    setDrawerOpen(false);
    setIsExpanded(false);
    if (onRefresh) {
      onRefresh();
    }
  };

  return (
    <div className={styles.dataCard}>
      <div className={styles.cardHeader}>
        <div>
          <h3 className={styles.cardTitle}>Việc cần xử lý</h3>
          <div className={styles.cardSubtitle}>Các đầu việc ưu tiên đang chờ xử lý</div>
        </div>
        <Button
          type="link"
          className={styles.linkButton}
          onClick={() => handleOpenTask(data[0]?.key || "orders_waiting")}
        >
          Xem tất cả
        </Button>
      </div>
      <div className={styles.cardBody}>
        <div className={styles.taskList}>
          {data.map((item) => {
            const Icon = ICON_MAP[item.key] || ReceiptText;
            return (
              <div
                key={item.key}
                className={styles.taskRow}
                onClick={() => handleOpenTask(item.key)}
                style={{ cursor: "pointer" }}
              >
                <div className={styles.taskInfo}>
                  <div className={`${styles.taskIcon} ${accentMap[item.accent] || styles.taskAccentBlue}`}>
                    <Icon size={18} />
                  </div>
                  <div className={styles.taskLabel}>{item.label}</div>
                </div>
                <Badge count={item.count} />
              </div>
            );
          })}
        </div>
      </div>

      <Drawer
        title={
          <DrawerHeaderTitle
            title={`Cần xử lý: ${activeItem?.label || "Nhiệm vụ"}`}
            isExpanded={isExpanded}
            onToggleExpand={() => setIsExpanded((prev) => !prev)}
            styles={styles}
          />
        }
        open={drawerOpen}
        onClose={handleClose}
        width={isExpanded ? "calc(100vw - var(--sidebar-width, 270px) - 50px)" : "calc(88vw - 50px)"}
        placement="right"
        className={`${styles.khoDrawer || ''} ${isExpanded ? styles.fullContentDrawer || '' : ''}`}
        extra={
          <Space wrap style={{ marginRight: 12 }}>
            {data.map((item) => (
              <Button
                key={item.key}
                size="small"
                type={item.key === activeTaskKey ? "primary" : "default"}
                onClick={() => setActiveTaskKey(item.key)}
              >
                {item.label} ({item.count})
              </Button>
            ))}
          </Space>
        }
      >
        <div style={{ padding: "8px 0" }}>
          {activeTaskKey && renderParentComponent(activeTaskKey)}
        </div>
      </Drawer>
    </div>
  );
};

export default PendingTasks;
