import { Card, Menu, Select, } from "antd";
import {
  Briefcase,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Home,
  Landmark,
  Package,
  Palette,
  ShoppingBag, CalendarCheck,
  LayoutDashboard,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./SidebarMenu.css";
import { useTabs } from "../../../contexts/TabContext";
import { useAuth } from "../../../contexts/AuthContext";
import { useRestrictedModules } from "../../../contexts/RestrictedModulesContext";
import authLogo from "../../../auth/logo.png";

const { Option } = Select;

const SidebarMenu = ({ isCollapsed = false, onCollapseChange }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { addTab } = useTabs();
  const { hasFeature = () => false } = useAuth();
  const { canAccessRestrictedModules } = useRestrictedModules();
  const [selectedTheme, setSelectedTheme] = useState(() => {
    return localStorage.getItem("system-theme") || "default";
  });
  const [openKeys, setOpenKeys] = useState(["QL-website"]);

  const menuItems = [
    {
      key: "/dashboard",
      icon: <LayoutDashboard size={16} />,
      label: "Dashboard",
    },

    
    // ===== QUẢN LÝ WEBSITE =====
    {
      key: "QL-website",
      icon: <Briefcase size={16} />,
      label: "Quản lý website",
      children: [
        {
          key: "/Quan-ly-noi-dung",
          label: "Quản lý nội dung",
          children: [
            {
              key: "/quan-ly-noi-dung",
              label: "Nội dung",
            },
            {
              key: "/quan-ly-noi-dung/noi-dung-chi-tiet",
              label: "Nội dung chi tiết",
            },
            {
              key: "/quan-ly-noi-dung/quan-ly-banner",
              label: "Quản lý banner",
            },
            {
              key: "/quan-ly-noi-dung/quan-ly-video",
              label: "Quản lý video",
            },
            {
              key: "/quan-ly-chung-nhan",
              label: "Quản lý chứng nhận",
              //featureKey: "websiteCertification",
            },
          ],
        },
        {
          key: "/QLWeb-Nhom-loai-san-pham",
          label: "Nhóm loại sản phẩm",
          children: [
            { key: "/nhom-loai-san-pham", label: "Nhóm loại sản phẩm" },
            {
              key: "/nhom-loai-sp/loai-san-pham",
              label: "Loại sản phẩm",
              //featureKey: "websiteProductCategoryPage",
            },
          ],
        },
        {
          key: "/QLWeb-san-pham",
          label: "Quản lý sản phẩm",
          children: [
            { key: "/quan-ly-san-pham-website", label: "Quản lý sản phẩm" },
            { key: "/chi-tiet-san-pham-website", label: "Chi tiết sản phẩm" },
            { key: "/quan-ly-gia-theo-chi-nhanh", label: "Quản lý giá theo chi nhánh" },
            { key: "/quan-ly-don-vi-san-pham-website", label: "Đơn vị sản phẩm" },
          ],
        },
        {
          key: "/QLWeb-menu",
          label: "Quản lý menu",
          children: [
            { key: "/quan-ly-menu-website", label: "Quản lý menu" },
            { key: "/quan-ly-menu-cap-2", label: "Quản lý menu cấp 2" },
            { key: "/quan-ly-menu-cap-3", label: "Quản lý menu cấp 3" },
          ],
        },
        { key: "/quan-ly-tien-te-website", label: "Quản lý tiền tệ" },
        {
          key: "/QLWeb-tin-tuc",
          label: "Quản lý tin tức",
          children: [
            { key: "/quan-ly-danh-muc-tin-tuc", label: "Danh mục tin tức" },
            { key: "/quan-ly-tin-tuc", label: "Quản lý tin tức" },
            { key: "/quan-ly-giai-phap", label: "Quản lý giải pháp" },
            { key: "/chi-tiet-tin-tuc", label: "Chi tiết tin tức" },
          ],
        },
        { key: "/nha-cung-cap-website", label: "Nhà cung cấp" },
        {
          key: "/QLWeb-don-hang",
          label: "Quản lý đơn hàng",
          children: [
            { key: "/quan-ly-don-hang-website", label: "Quản lý đơn hàng" },
            { key: "/chi-tiet-don-hang-website", label: "Chi tiết đơn hàng" },
          ],
        },
        { key: "/danh-sach-hinh-anh", label: "Danh sách hình ảnh" },
        { key: "/quan-ly-hoi-dap", label: "Quản lý hỏi đáp" },
        { key: "/quan-ly-downloads", label: "Quản lý Downloads", requiresMasterRole: true },
        { key: "/quan-ly-danh-muc-tai-lieu", label: "Quản lý danh mục tài liệu" },
        { key: "/quan-ly-tai-lieu", label: "Quản lý tài liệu" },
        { key: "/qr-quang-cao", label: "QR Quảng cáo", requiresMasterRole: true },
        { key: "/tu-van-khach-hang", label: "Tư vấn khách hàng" },
        {
          key: "/QLWeb-voucher",
          label: "Quản lý voucher",
          children: [
            { key: "/quan-ly-voucher-website", label: "Quản lý voucher" },
            { key: "/quan-ly-lich-su-voucher", label: "Lịch sử voucher" },
            { key: "/quan-ly-danh-muc-khuyen-mai", label: "Danh mục áp dụng" },
          ],
          
        },
        { key: "/ngon-ngu-website", label: "Ngôn ngữ" },
        { key: "/trang-thai-giao-dich", label: "Trạng thái giao dịch" },
        
        { key: "/quan-ly-cau-hinh-website", label: "Quản lý cấu hình" },
      ],
    },
  ];

  const filterMenuItemsByFeature = (items) =>
    items
      .filter((item) => !item.featureKey || hasFeature(item.featureKey))
      .filter((item) => !item.requiresMasterRole || canAccessRestrictedModules)
      .map((item) => ({
        ...item,
        children: item.children ? filterMenuItemsByFeature(item.children) : item.children,
      }))
      .filter((item) => !item.children || item.children.length > 0);

  const filteredMenuItems = filterMenuItemsByFeature(menuItems);

  // Keep the active route visible: every parent that contains the current
  // route is opened automatically without changing the user's toggle logic.
  const getParentKeysForPath = (items, pathname, parentKeys = []) => {
    for (const item of items) {
      if (!item.children) continue;

      const itemMatches = item.key.startsWith("/")
        ? pathname === item.key || pathname.startsWith(`${item.key}/`)
        : false;
      const childKeys = getParentKeysForPath(item.children, pathname, [
        ...parentKeys,
        item.key,
      ]);

      if (itemMatches || childKeys.length > 0) {
        return itemMatches
          ? [...parentKeys, item.key]
          : childKeys;
      }
    }
    return [];
  };

  useEffect(() => {
    const activeParentKeys = getParentKeysForPath(
      filteredMenuItems,
      location.pathname,
    );
    if (activeParentKeys.length === 0) return;

    setOpenKeys((currentKeys) => Array.from(new Set([
      ...currentKeys,
      ...activeParentKeys,
    ])));
  }, [location.pathname]);

  const colorThemes = [
    { value: "default", label: "Mặc định", colors: ["#197dd3", "#77d4fb"] },
    { value: "ocean", label: "Đại dương", colors: ["#0066cc", "#66ccff"] },
    { value: "forest", label: "Rừng xanh", colors: ["#006600", "#66cc66"] },
    { value: "sunset", label: "Hoàng hôn", colors: ["#ff6600", "#ffcc66"] },
    { value: "purple", label: "Tím", colors: ["#6600cc", "#cc66ff"] },
  ];

  // Hàm xử lý click vào parent item (có cả navigation và dropdown)
  const handleParentItemClick = (key, path) => {
    // Navigate đến trang bằng addTab
    addTab(path);

    // Chỉ mở dropdown nếu chưa mở (không đóng nếu đã mở)
    if (!openKeys.includes(key)) {
      setOpenKeys([...openKeys, key]);
    }
  };

  const handleMenuClick = ({ key }) => {
    // Chỉ xử lý navigation cho các items con (routes) bằng addTab
    if (key.startsWith("/")) {
      addTab(key);
    }
  };

  const toggleSidebar = () => {
    onCollapseChange?.(!isCollapsed);
  };

  // Hàm tìm sibling keys có children tại cùng cấp
  const findSiblingKeysWithChildren = (items, targetKey, parentPath = []) => {
    for (const item of items) {
      if (item.key === targetKey) {
        // Tìm thấy key, trả về các sibling có children
        const parent =
          parentPath.length > 0 ? parentPath[parentPath.length - 1] : null;
        const siblings = parent ? parent.children : items;
        return siblings
          .filter((sibling) => sibling.key !== targetKey && sibling.children)
          .map((sibling) => sibling.key);
      }
      if (item.children) {
        const result = findSiblingKeysWithChildren(item.children, targetKey, [
          ...parentPath,
          item,
        ]);
        if (result) return result;
      }
    }
    return null;
  };

  // Hàm lấy tất cả các key con của một item (bao gồm cả key của item đó)
  const getDescendantKeys = (items, targetKey) => {
    const keys = [];
    const findAndCollect = (itemList) => {
      for (const item of itemList) {
        if (item.key === targetKey) {
          // Tìm thấy, thu thập tất cả children keys
          if (item.children) {
            const collect = (children) => {
              children.forEach((child) => {
                keys.push(child.key);
                if (child.children) collect(child.children);
              });
            };
            collect(item.children);
          }
          return true;
        }
        if (item.children && findAndCollect(item.children)) {
          return true;
        }
      }
      return false;
    };
    findAndCollect(items);
    return keys;
  };

  // Danh sách các parent keys có navigation (không được đóng tự động)
  const navigableParentKeys = [
    "cong-ty",
    "nhan-vien-cong-ty",
    "phieu-thu",
    "phieu-chi",
    "thiet-lap-kpi",
    "kpi-hang-thang",
    "/luong",
    "/cham-cong",
  ];

  // Hàm xử lý khi submenu được mở/đóng - Accordion behavior
  const handleOpenChange = (keys) => {
    const latestOpenKey = keys.find((key) => !openKeys.includes(key));
    const closingKey = openKeys.find((key) => !keys.includes(key));

    // Nếu đang đóng một navigable parent, ngăn chặn việc đóng
    if (closingKey && navigableParentKeys.includes(closingKey)) {
      // Kiểm tra xem đang ở trang của parent đó không
      const parentPaths = {
        "cong-ty": "/cong-ty",
        "nhan-vien-cong-ty": "/nhan-vien-cong-ty",
        "phieu-thu": "/phieu-thu",
        "phieu-chi": "/phieu-chi",
        "thiet-lap-kpi": "/thiet-lap-kpi",
        "kpi-hang-thang": "/kpi-hang-thang",
        "/luong": "/luong",
        "/cham-cong": "/cham-cong",
      };

      // Nếu đang ở trang của parent, không cho đóng
      if (location.pathname === parentPaths[closingKey]) {
        return; // Không thay đổi openKeys
      }
    }

    if (latestOpenKey) {
      // Tìm các sibling keys có children
      const siblingKeys = findSiblingKeysWithChildren(filteredMenuItems, latestOpenKey);

      if (siblingKeys && siblingKeys.length > 0) {
        // Thu thập tất cả các key cần đóng (sibling và con cháu của chúng)
        const keysToClose = new Set(siblingKeys);
        siblingKeys.forEach((sibKey) => {
          const descendants = getDescendantKeys(filteredMenuItems, sibKey);
          descendants.forEach((d) => keysToClose.add(d));
        });

        // Lọc bỏ các key cần đóng khỏi danh sách keys mới
        const filteredKeys = keys.filter((key) => !keysToClose.has(key));
        setOpenKeys(filteredKeys);
      } else {
        setOpenKeys(keys);
      }
    } else {
      // Đang đóng menu, giữ nguyên
      setOpenKeys(keys);
    }
  };

  useEffect(() => {
    const selectedColors = colorThemes.find(
      (theme) => theme.value === selectedTheme,
    )?.colors;
    if (selectedColors) {
      // Helper function to convert hex to rgb for opacity support in CSS
      const hexToRgb = (hex) => {
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return `${r}, ${g}, ${b}`;
      };

      const primaryRgb = hexToRgb(selectedColors[0]);

      // Set basic color variables
      document.documentElement.style.setProperty(
        "--primary-color",
        selectedColors[0],
      );
      document.documentElement.style.setProperty(
        "--secondary-color",
        selectedColors[1],
      );
      document.documentElement.style.setProperty(
        "--primary-color-rgb",
        primaryRgb,
      );

      // Set system theme variables for components
      document.documentElement.style.setProperty(
        "--color-primary",
        selectedColors[0],
      );
      document.documentElement.style.setProperty(
        "--color-primary-light",
        selectedColors[1],
      );
      document.documentElement.style.setProperty(
        "--color-primary-gradient",
        `linear-gradient(135deg, color-mix(in srgb, ${selectedColors[0]} 78%, #ffffff) 0%, color-mix(in srgb, ${selectedColors[1]} 90%, #ffffff) 100%)`,
      );
      document.documentElement.style.setProperty(
        "--shadow-primary",
        `0 4px 14px ${selectedColors[0]}40`,
      );
    }
  }, [selectedTheme]);

  const handleThemeChange = (value) => {
    setSelectedTheme(value);
    localStorage.setItem("system-theme", value);
  };

  const renderedOpenKeys = isCollapsed ? [] : openKeys;

  return (
    <div className={`sidebar-menu ${isCollapsed ? "collapsed" : ""}`}>
      <div className="logo-section">
        <div className="logo-brand" onClick={() => addTab("/dashboard")} style={{ cursor: "pointer" }}>
          <div className="logo-icon">
            <img src={authLogo} alt="Logo" className="sidebar-logo-image" />
          </div>
          <span className="logo-text"><span style={{ color: "#ff4d4f" }}>SOF</span> CMS</span>
        </div>
        <button
          type="button"
          className="collapse-toggle"
          onClick={toggleSidebar}
          aria-label={isCollapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
        >
          {isCollapsed ? (
            <ChevronRight size={18} />
          ) : (
            <ChevronLeft size={18} />
          )}
        </button>
      </div>

      <Menu
        mode="inline"
        inlineIndent={8}
        selectedKeys={[location.pathname]}
        openKeys={renderedOpenKeys}
        onClick={handleMenuClick}
        onOpenChange={handleOpenChange}
        items={filteredMenuItems}
        style={{ border: "none" }}
        className="main-menu"
        inlineCollapsed={isCollapsed}
      />

      <div className="theme-selector">
        <Card
          size="small"
          title={
            <div className="theme-title">
              <Palette size={16} />
              <span>Chọn bộ màu sắc</span>
            </div>
          }
        >
          <Select
            value={selectedTheme}
            onChange={handleThemeChange}
            className="theme-select"
            suffixIcon={<ChevronDown size={16} />}
          >
            {colorThemes.map((theme) => (
              <Option key={theme.value} value={theme.value}>
                <div className="theme-option">
                  <div className="theme-colors">
                    <div
                      className="color-dot"
                      style={{ backgroundColor: theme.colors[0] }}
                    />
                    <div
                      className="color-dot"
                      style={{ backgroundColor: theme.colors[1] }}
                    />
                  </div>
                  <span>{theme.label}</span>
                </div>
              </Option>
            ))}
          </Select>
        </Card>
      </div>
    </div>
  );
};

export default SidebarMenu;
