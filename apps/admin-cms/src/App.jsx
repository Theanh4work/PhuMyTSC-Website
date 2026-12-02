import React, { Suspense, useEffect, useState, useRef } from "react";
import { Routes, Route, Navigate, useLocation, MemoryRouter, UNSAFE_NavigationContext, UNSAFE_LocationContext } from "react-router-dom";
import { Layout, Spin } from "antd";
import { useAuth } from "./contexts/AuthContext";
import { MasterRoleRoute, RestrictedModulesProvider } from "./contexts/RestrictedModulesContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import { installTableTextSelectionGuard } from "./utils/tableTextSelectionGuard";
import DangNhap from "./auth/DangNhap";
import SidebarMenu from "./components/Layout/SidebarMenu/SidebarMenu";
import HeaderBar from "./components/Layout/HeaderBar/HeaderBar";
import DoiMatKhau from "./auth/DoiMatKhau";

import { Outlet } from "react-router-dom";
import { useAutoZoom } from "./hooks";
import { TabProvider, useTabs } from "./contexts/TabContext";

const { Content } = Layout;



const Dashboard = React.lazy(() => import("./pages/Dashboard/Dashboard"));


const UnderDevelopment = React.lazy(
  () => import("./pages/Common/UnderDevelopment"),
);
const Notifications = React.lazy(
  () => import("./pages/Common/Notifications"),
);

// ===== Lazy load: Quản lý WEBSITE =====

const QuanLyNoiDung = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLyNoiDung/QuanLyNoiDung.jsx"),
);

const NoiDungChiTiet = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLyNoiDung/NoiDungChiTiet.jsx"),
);

const QuanLyBanner = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLyNoiDung/QuanLyBanner.jsx"),
);

const QuanLyVideo = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLyNoiDung/QuanLyVideo.jsx"),
);
const NhomLoaiSanPham = React.lazy(
  () => import("./pages/QuanLyWebsite/NhomLoaiSanPham/NhomLoaiSanPham.jsx"),
);
const LoaiSanPhamWebsite = React.lazy(
  () => import("./pages/QuanLyWebsite/NhomLoaiSanPham/LoaiSanPham.jsx"),
);
const QuanLySanPham = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLySanPhamWS/QuanLySanPham.jsx"),
);
const QuanLyDownloads = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLyDownloads/QuanLyDownloads.jsx"),
);
const QuanLyDanhMucTaiLieu = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLyTaiLieu/QuanLyDanhMucTaiLieu.jsx"),
);
const QuanLyTaiLieu = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLyTaiLieu/QuanLyTaiLieuPage.jsx"),
);
const QuanLyQrQuangCao = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLyQrQuangCao/QuanLyQrQuangCao.jsx"),
);
const ChiTietSanPham = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLySanPhamWS/ChiTietSanPham.jsx"),
);
const QuanLyGiaChiNhanh = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLySanPhamWS/QuanLyGiaChiNhanh.jsx"),
);
const QuanLyMenu = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLyMenuWS/QuanLyMenu.jsx"),
);
const QuanLyMenuCap2 = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLyMenuWS/QuanLyMenuCap2.jsx"),
);
const QuanLyMenuCap3 = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLyMenuWS/QuanLyMenuCap3.jsx"),
);
const QuanLyTienTe = React.lazy(
  () => import("./pages/QuanLyWebsite/DanhMucChungWS/QuanLyTienTe.jsx"),
);
const QuanLyDonViSanPham = React.lazy(
  () => import("./pages/QuanLyWebsite/DanhMucChungWS/QuanLyDonViSanPham.jsx"),
);
const QuanLyTinTuc = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLyTinTucWS/QuanLyTinTuc.jsx"),
);
const QuanLyDanhMucTinTuc = React.lazy(
  () => import("./pages/QuanLyWebsite/DanhMucChungWS/QuanLyDanhMucTinTuc.jsx"),
);
const ChiTietTinTuc = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLyTinTucWS/ChiTietTinTuc.jsx"),
);
const QuanLyGiaiPhap = React.lazy(() => import("./pages/QuanLyWebsite/QuanLyTinTucWS/QuanLyGiaiPhap.jsx"));
const NhaCungCap = React.lazy(
  () => import("./pages/QuanLyWebsite/DanhMucChungWS/NhaCungCap.jsx"),
);
const QuanLyDonHang = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLyDonHangWS/QuanLyDonHang.jsx"),
);
const ChiTietDonHang = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLyDonHangWS/ChiTietDonHang.jsx"),
);
const QuanLyVoucher = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLyVoucher_KhuyenMai/QuanLyVoucher.jsx"),
);
const PhamViVoucher = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLyVoucher_KhuyenMai/PhamViVoucher.jsx"),
);
const LichSuDungVoucher = React.lazy(
  () => import("./pages/QuanLyWebsite/QuanLyVoucher_KhuyenMai/LichSuDungVoucher.jsx"),
);
const NgonNguWebsite = React.lazy(
  () => import("./pages/QuanLyWebsite/DanhMucChungWS/NgonNgu.jsx"),
);
const TrangThaiGiaoDich = React.lazy(
  () => import("./pages/QuanLyWebsite/DanhMucChungWS/TrangThaiGiaoDich.jsx"),
);
const DanhSachHinhAnh = React.lazy(
  () => import("./pages/QuanLyWebsite/DanhMucChungWS/DanhSachHinhAnh.jsx"),
);
const QuanLyHoiDap = React.lazy(
  () => import("./pages/QuanLyWebsite/DanhMucChungWS/QuanLyHoiDap.jsx"),
);
const QuanLyCauHinh = React.lazy(
  () => import("./pages/QuanLyWebsite/DanhMucChungWS/QuanLyCauHinh.jsx"),
);
const QuanLyChungNhan = React.lazy(
  () => import("./pages/QuanLyWebsite/DanhMucChungWS/QuanLyChungNhan.jsx"),
);
const ThongTinCaNhan = React.lazy(
  () => import("./pages/QuanLyWebsite/DanhMucChungWS/ThongTinCaNhan.jsx"),
);
const TuVanKhachHang = React.lazy(
  () => import("./pages/QuanLyWebsite/TuVanKhachHang/TuVanKhachHang.jsx"),
);

function RouteListener({ tabKey }) {
  const location = useLocation();
  const { updateTabPath } = useTabs();

  useEffect(() => {
    const fullPath = location.pathname + location.search;
    if (fullPath !== tabKey) {
      updateTabPath(tabKey, fullPath);
    }
  }, [location, tabKey, updateTabPath]);

  return null;
}

function TabWrapper({ isSelected, children }) {
  return (
    <div
      className="page-scroll-wrapper"
      style={{
        display: isSelected ? "block" : "none",
        height: "100%"
      }}
    >
      {children}
    </div>
  );
}

function AppContent() {
  // Tự động co giãn giao diện tương thích mọi kích thước màn hình
  useAutoZoom(1920);

  useEffect(() => installTableTextSelectionGuard(), []);

  const { isAuthenticated } = useAuth();
  const { hasFeature = () => false } = useAuth();
  const { tabs, activeTabKey } = useTabs();
  const [isSidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const width = isSidebarCollapsed ? "80px" : "268px";
    document.documentElement.style.setProperty("--sidebar-width", width);
  }, [isSidebarCollapsed]);

  useEffect(() => {
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0 ||
      navigator.userAgent.toUpperCase().indexOf('MAC') >= 0;
    if (isMac) {
      document.body.classList.add('platform-mac');
    }
  }, []);

  // Require authentication for all routes
  if (!isAuthenticated) {
    return (
      <LanguageProvider>
        <DangNhap />
      </LanguageProvider>
    );
  }

  return (
    <LanguageProvider>
      <div className="app-layout">
        <SidebarMenu
          isCollapsed={isSidebarCollapsed}
          onCollapseChange={setSidebarCollapsed}
        />
        <div className="main-layout">
          <HeaderBar />
          <Content
            className="app-content"
            style={{
              padding: "20px",
              minHeight: 0,
            }}
          >
            <div style={{ height: "100%", minHeight: 0, overflow: "visible" }}>
              <Suspense
                fallback={
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      height: "100vh",
                    }}
                  >
                    <Spin size="large" />
                  </div>
                }
              >
                {tabs.map((tab) => {
                  const isSelected = activeTabKey === tab.key;
                  const [tabPathname, tabSearch = ""] = tab.path.split("?");
                  return (
                    <TabWrapper
                      key={tab.key}
                      isSelected={isSelected}
                    >
                      {/* Do not memoize tab body by path/state only.
                          That keeps stale route content when a route keeps the
                          same path (for example /dashboard) but its component
                          implementation changes. */}
                      <UNSAFE_NavigationContext.Provider value={null}>
                        <UNSAFE_LocationContext.Provider value={null}>
                          <MemoryRouter
                            key={`${tab.key}:${tab.refreshKey || 0}`}
                            initialEntries={[{
                              pathname: tabPathname,
                              search: tabSearch ? `?${tabSearch}` : "",
                              state: tab.state,
                            }]}
                            future={{
                              v7_startTransition: true,
                              v7_relativeSplatPath: true,
                            }}
                          >
                            <RouteListener tabKey={tab.key} />
                            <Routes>
                              {/* Default route */}
                              <Route
                                path="/"
                                element={
                                  <Navigate to="/dashboard" replace />
                                }
                              />
                              <Route path="/dashboard" element={<Dashboard />} />
                              <Route path="/thong-bao" element={<Notifications />} />
                              <Route path="/dashboard_cu" element={<Navigate to="/dashboard" replace />} />


                              {/* // ===== Routes: Quản Lý Website ===== */}
                              <Route path="/quan-ly-noi-dung" element={<QuanLyNoiDung />} />
                              <Route path="/quan-ly-noi-dung/noi-dung-chi-tiet" element={<NoiDungChiTiet />} />
                              <Route path="/quan-ly-noi-dung/quan-ly-banner" element={<QuanLyBanner />} />
                              <Route path="/quan-ly-noi-dung/quan-ly-video" element={<QuanLyVideo />} />
                              <Route path="/nhom-loai-san-pham" element={<NhomLoaiSanPham />} />
                              <Route
                                path="/nhom-loai-sp/loai-san-pham"
                                element={<LoaiSanPhamWebsite />
                                }
                              />
                              <Route path="/quan-ly-san-pham-website" element={<QuanLySanPham />} />
                              <Route path="/quan-ly-downloads" element={<MasterRoleRoute><QuanLyDownloads /></MasterRoleRoute>} />
                              <Route path="/quan-ly-danh-muc-tai-lieu" element={<QuanLyDanhMucTaiLieu />} />
                              <Route path="/quan-ly-tai-lieu" element={<QuanLyTaiLieu />} />
                              <Route path="/qr-quang-cao" element={<MasterRoleRoute><QuanLyQrQuangCao /></MasterRoleRoute>} />
                              <Route path="/chi-tiet-san-pham-website" element={<ChiTietSanPham />} />
                              <Route path="/quan-ly-gia-theo-chi-nhanh" element={<QuanLyGiaChiNhanh />} />
                              <Route path="/quan-ly-menu-website" element={<QuanLyMenu />} />
                              <Route path="/quan-ly-menu-cap-2" element={<QuanLyMenuCap2 />} />
                              <Route path="/quan-ly-menu-cap-3" element={<QuanLyMenuCap3 />} />
                              <Route path="/quan-ly-voucher-khuyen-mai" element={<QuanLyVoucher />} />
                              <Route path="/quan-ly-tien-te-website" element={<QuanLyTienTe />} />
                              <Route path="/quan-ly-don-vi-san-pham-website" element={<QuanLyDonViSanPham />} />
                              <Route path="/quan-ly-tin-tuc" element={<QuanLyTinTuc />} />
                              <Route path="/quan-ly-giai-phap" element={<QuanLyGiaiPhap />} />
                              <Route path="/quan-ly-danh-muc-tin-tuc" element={<QuanLyDanhMucTinTuc />} />
                              <Route path="/chi-tiet-tin-tuc" element={<ChiTietTinTuc />} />
                              <Route path="/nha-cung-cap-website" element={<NhaCungCap />} />
                              <Route path="/quan-ly-don-hang-website" element={<QuanLyDonHang />} />
                              <Route path="/chi-tiet-don-hang-website" element={<ChiTietDonHang />} />
                              <Route path="/quan-ly-voucher-website" element={<QuanLyVoucher />} />
                              <Route path="/quan-ly-lich-su-voucher" element={<LichSuDungVoucher />} />
                              <Route path="/quan-ly-danh-muc-khuyen-mai" element={<PhamViVoucher />} />
                              <Route path="/ngon-ngu-website" element={<NgonNguWebsite />} />
                              <Route path="/trang-thai-giao-dich" element={<TrangThaiGiaoDich />} />
                              <Route path="/danh-sach-hinh-anh" element={<DanhSachHinhAnh />} />
                              <Route path="/quan-ly-hoi-dap" element={<QuanLyHoiDap />} />
                              <Route path="/quan-ly-cau-hinh-website" element={<QuanLyCauHinh />} />
                              <Route path="/quan-ly-chung-nhan" element={<QuanLyChungNhan />}/>
                              <Route path="/thong-tin-ca-nhan" element={<ThongTinCaNhan />} />
                              <Route path="/cai-dat" element={<DoiMatKhau />} />
                              <Route path="/tu-van-khach-hang" element={<TuVanKhachHang />} />
                              {/* Catch all – show Under Development for unmatched routes */}
                              <Route
                                path="*"
                                element={
                                  <UnderDevelopment />
                                }
                              />
                            </Routes>
                          </MemoryRouter>
                        </UNSAFE_LocationContext.Provider>
                      </UNSAFE_NavigationContext.Provider>
                    </TabWrapper>
                  );
                })}
              </Suspense>
            </div>
          </Content>
        </div>
      </div>
    </LanguageProvider>
  );
}

function App() {
  return (
    <TabProvider>
      <RestrictedModulesProvider>
        <AppContent />
      </RestrictedModulesProvider>
    </TabProvider>
  );
}

export default App;
