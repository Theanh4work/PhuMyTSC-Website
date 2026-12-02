import React from 'react';
import * as Icons from 'lucide-react';

// Flat mapping of paths to labels and icon names
export const pathLabelMap = {
  "/dashboard": { label: "Dashboard", iconName: "LayoutDashboard" },
  "/chon-kho-quan-ly": { label: "Chọn kho quản lý", iconName: "Package" },
  "/qlkho": { label: "Kho", iconName: "Package" },
  "/lo": { label: "Lô", iconName: "Package" },
  "/kiem-kho": { label: "Kiểm kho", iconName: "Package" },
  "/nhap-kho": { label: "Nhập kho", iconName: "Package" },
  "/xuat-kho": { label: "Xuất kho", iconName: "Package" },
  "/quan-ly-xuat-nhap-kho": { label: "Quản lý nhập xuất vật tư", iconName: "Package" },
  "/bao-cao-theo-dieu-kien": { label: "Báo cáo theo điều kiện", iconName: "Package" },
  "/quan-ly-dnvt": { label: "Quản lý đề nghị vật tư", iconName: "Package" },
  "/phieu-mua-hang": { label: "Phiếu mua hàng", iconName: "ShoppingBag" },
  "/quan-ly-duyet-mua-hang": { label: "Quản lý duyệt mua hàng", iconName: "ShoppingBag" },
  "/nhom-don-hang": { label: "Nhóm đơn hàng", iconName: "ShoppingBag" },
  "/duyet-dnvt": { label: "Duyệt đề nghị vật tư (Admin)", iconName: "Package" },
  "/duyet-dnvt-ql": { label: "Duyệt đề nghị - Quản lý", iconName: "Package" },
  "/duyet-dnvt-tl": { label: "Duyệt đề nghị - Trợ lý", iconName: "Package" },
  "/duyet-dnvt-bgd": { label: "Duyệt đề nghị - Ban Giám đốc", iconName: "Package" },
  "/duyet-dnvt-vt": { label: "Duyệt đề nghị - Vật tư", iconName: "Package" },
  "/quan-ly-duyet-phieu-kt": { label: "Quản lý duyệt phiếu KT", iconName: "Package" },
  "/lich-su-duyet-dnvt": { label: "Lịch sử duyệt đề nghị vật tư", iconName: "Package" },
  "/cong-ty": { label: "Công ty", iconName: "Home" },
  "/quoc-gia": { label: "Quốc gia", iconName: "Home" },
  "/tien-te": { label: "Tiền tệ", iconName: "Home" },
  "/phong-ban": { label: "Phòng ban", iconName: "Home" },
  "/cau-hinh-chung-he-thong": { label: "Cấu hình chung hệ thống", iconName: "Home" },
  "/don-vi": { label: "Đơn vị", iconName: "Home" },
  "/loai-san-pham": { label: "Loại sản phẩm", iconName: "Home" },
  "/san-pham": { label: "Sản phẩm", iconName: "Home" },
  "/nhan-vien-cong-ty": { label: "Danh sách nhân viên", iconName: "Briefcase" },
  "/qly-ung-tru-luong": { label: "Quản lý ứng, trừ lương tháng", iconName: "Briefcase" },
  "/hdld-kt": { label: "Hợp đồng lao động kế toán", iconName: "Briefcase" },
  "/ptgd-nv": { label: "Phụ thuộc gia đình của nhân viên", iconName: "Briefcase" },
  "/lhkc-nv": { label: "Liên hệ khẩn cấp của nhân viên", iconName: "Briefcase" },
  "/np-hu-qcc": { label: "Nhập phạt, hoàn ứng, QCC", iconName: "Briefcase" },
  "/hdld-in": { label: "Hợp đồng lao động - in", iconName: "Briefcase" },
  "/cham-cong": { label: "Chấm công", iconName: "CalendarCheck" },
  "/duyet-bang-cong": { label: "Duyệt bảng công", iconName: "CalendarCheck" },
  "/nhap-gio-hang-loat": { label: "Nhập giờ hàng loạt", iconName: "CalendarCheck" },
  "/nhap-ca": { label: "Nhập ca", iconName: "CalendarCheck" },
  "/du-an": { label: "Dự án", iconName: "CalendarCheck" },
  "/ma-cham-cong": { label: "Mã chấm công", iconName: "CalendarCheck" },
  "/ca-lam": { label: "Ca làm", iconName: "CalendarCheck" },
  "/ngay-nghi": { label: "Ngày nghỉ & Lễ", iconName: "CalendarCheck" },
  "/bang-thue": { label: "Bảng phần trăm thuế", iconName: "CalendarCheck" },
  "/xem-cham-cong": { label: "Xem chấm công", iconName: "CalendarCheck" },
  "/xem-cham-cong-san-pham": { label: "Xem chấm công sản phẩm", iconName: "CalendarCheck" },
  "/lay-tt-cham-cong": { label: "Lấy thông tin chấm công", iconName: "CalendarCheck" },
  "/tinh-cong-theo-ngay": { label: "Tính công theo ngày", iconName: "CalendarCheck" },
  "/cong-tang-ca-va-nap-cong": { label: "Công tăng ca & Nạp công", iconName: "CalendarCheck" },
  "/nhap-cong": { label: "Nhập công", iconName: "CalendarCheck" },
  "/tao-dx-cham-cong": { label: "Tạo đề xuất chấm công", iconName: "CalendarCheck" },
  "/thiet-lap-luong-hang-thang": { label: "Thiết lập lương hàng tháng", iconName: "CalendarCheck" },
  "/thiet-lap-tuan-lam-viec": { label: "Thiết lập tuần làm việc", iconName: "CalendarCheck" },
  "/quan-ly-de-nghi-chi-tien": { label: "Quản lý đề nghị chi tiền", iconName: "Landmark" },
  "/quan-ly-ke-hoach": { label: "Quản lý kế hoạch", iconName: "Briefcase" },
  "/xem-ke-hoach": { label: "Xem kế hoạch", iconName: "Briefcase" },
  "/nhap-cong-viec": { label: "Nhập công việc", iconName: "Briefcase" },
  "/cong-viec-phai-lam": { label: "Công việc phải làm", iconName: "Briefcase" },
  "/cong-viec-phai-lam-giao-viec": { label: "Công việc phải làm giao việc", iconName: "Briefcase" },
  "/cong-viec-doi-duyet": { label: "Công việc đợi duyệt", iconName: "Briefcase" },
  "/cong-viec-hoan-thanh": { label: "Công việc hoàn thành", iconName: "Briefcase" },
  "/cong-viec-khong-hoan-thanh": { label: "Công việc không hoàn thành", iconName: "Briefcase" },
  "/bao-cao-cong-viec-hang-ngay": { label: "Báo cáo công việc hàng ngày", iconName: "Briefcase" },
  "/cong-viec-hang-ngay": { label: "Công việc hàng ngày", iconName: "Briefcase" },
  "/cong-viec-chua-bao-cao": { label: "Công việc chưa báo cáo", iconName: "Briefcase" },
  "/bao-cao-du-an": { label: "Báo cáo dự án", iconName: "Briefcase" },
  "/luoc-do-ke-hoach": { label: "Lược đồ kế hoạch", iconName: "Briefcase" },
  "/canh-bao": { label: "Cảnh báo", iconName: "Briefcase" },
  "/xu-ly-canh-bao": { label: "Xử lý cảnh báo", iconName: "Briefcase" },
  "/bao-cao-canh-bao-hang-ngay": { label: "Báo cáo cảnh báo hàng ngày", iconName: "Briefcase" },
  "/lich-canh-bao-theo-thang": { label: "Lịch cảnh báo theo tháng", iconName: "Briefcase" },
  "/chuyen-khoan": { label: "Chuyển khoản", iconName: "Landmark" },
  "/lich-su-chuyen-khoan": { label: "Lịch sử chuyển khoản", iconName: "Landmark" },
  "/nop-tien-vao-tai-khoan": { label: "Nộp tiền vào tài khoản", iconName: "Landmark" },
  "/luong": { label: "Lương", iconName: "CalendarCheck" },
  "/khoan-cong": { label: "Khoản cộng", iconName: "CalendarCheck" },
  "/khoan-tru": { label: "Khoản trừ", iconName: "CalendarCheck" },
  "/kieu-tinh-luong": { label: "Kiểu tính lương", iconName: "CalendarCheck" },
  "/danh-sach-luong": { label: "Danh sách lương", iconName: "CalendarCheck" },
  "/tinh-luong-hang-loat": { label: "Tính lương hàng loạt", iconName: "CalendarCheck" },
  "/cac-tieu-chi-kpi": { label: "Các tiêu chí KPI", iconName: "Briefcase" },
  "/thiet-lap-kpi": { label: "Thiết lập KPI", iconName: "Briefcase" },
  "/chi-tiet-kpi": { label: "Chi tiết KPI", iconName: "Briefcase" },
  "/kpi-hang-thang": { label: "KPI Hàng Tháng", iconName: "Briefcase" },
  "/kpi-giam-doc": { label: "KPI Giám Đốc", iconName: "Briefcase" },
  "/kpi-nhan-su": { label: "KPI Nhân Sự", iconName: "Briefcase" },
  "/kpi-quan-ly": { label: "KPI Quản Lý", iconName: "Briefcase" },
  "/kpi-bao-cao": { label: "KPI Báo Cáo", iconName: "Briefcase" },
  "/trang-thai-don-xin-phep": { label: "Trạng thái Đơn xin phép", iconName: "Briefcase" },
  "/don-xin-phep": { label: "Tạo đơn xin phép", iconName: "Briefcase" },
  "/tao-don-xin-phep-theo-phong-ban": { label: "Tạo đơn xin phép theo phòng ban", iconName: "Briefcase" },
  "/bao-cao-don-xin-phep": { label: "Báo cáo đơn xin phép", iconName: "Briefcase" },
  "/bgd-duyet-don": { label: "BGĐ duyệt đơn", iconName: "Briefcase" },
  "/quan-ly-truc-tiep-duyet-don": { label: "Quản lý trực tiếp duyệt", iconName: "Briefcase" },
  "/tai-khoan": { label: "Tài khoản", iconName: "Landmark" },
  "/nhap-phieu-thu-nhanh": { label: "Nhập phiếu thu nhanh", iconName: "Landmark" },
  "/so-chi-tiet-tai-khoan": { label: "Sổ chi tiết tài khoản", iconName: "Landmark" },
  "/so-dot": { label: "Số đợt", iconName: "Landmark" },
  "/phieu-thu": { label: "Phiếu thu", iconName: "Landmark" },
  "/tra-tien-luong": { label: "Trả tiền lương", iconName: "Landmark" },
  "/tra-tien-thue-thu-nhap": { label: "Trả tiền thuế thu nhập", iconName: "Landmark" },
  "/tra-tien-bao-hiem": { label: "Trả tiền bảo hiểm", iconName: "Landmark" },
  "/phieu-chi": { label: "Phiếu chi", iconName: "Landmark" },
  "/nhap-phieu-chi-nhanh": { label: "Nhập phiếu chi nhanh", iconName: "Landmark" },
  "/luong-thang": { label: "Lương tháng", iconName: "Landmark" },
  "/bc-cham-cong": { label: "Xem chấm công tất cả theo lịch", iconName: "Landmark" },
  "/den-tre-ve-som": { label: "Đến trễ về sớm theo ngày", iconName: "Landmark" },
  "/the-tin-dung": { label: "Thẻ tín dụng", iconName: "Landmark" },
  "/phat-hanh-sec": { label: "Phát hành séc", iconName: "Landmark" },
  "/ke-toan-ban-hang/hoa-don": { label: "Hóa đơn bán hàng", iconName: "Landmark" },
  "/ke-toan-ban-hang/chi-tiet-hoa-don": { label: "Chi tiết hóa đơn bán hàng", iconName: "Landmark" },
  "/ke-toan-ban-hang/tao-xuat-hoa-don": { label: "Tạo xuất hóa đơn", iconName: "Landmark" },
  "/ke-toan-ctnvk/danh-sach": { label: "Danh sách CTNVK", iconName: "Landmark" },
  "/ke-toan-ctnvk/nhap-nhanh": { label: "Nhập nhanh CTNVK", iconName: "Landmark" },
  "/ke-toan/loai-tai-khoan": { label: "Loại tài khoản", iconName: "Landmark" },
  "/ke-toan/loai-nhap-xuat": { label: "Loại nhập/xuất", iconName: "Landmark" },
  "/ke-toan/cau-hinh-ke-toan": { label: "Cấu hình kế toán", iconName: "Landmark" },
  "/ke-toan/cau-hinh-kt-hang-ngay": { label: "Cấu hình KT hàng ngày", iconName: "Landmark" },
  "/qldn-ct/quan-ly-dnpc": { label: "Xem ĐNCT", iconName: "Landmark" },
  "/qldn-ct/mau-tam-ung-tt": { label: "Mẫu tạm ứng thanh toán", iconName: "Landmark" },
  "/qldn-ct/duyet-de-nghi-chi-tien": { label: "Admin duyệt ĐNCT", iconName: "Landmark" },
  "/qldn-ct/TL-duyet-dnct": { label: "TL duyệt ĐNCT", iconName: "Landmark" },
  "/qldn-ct/QL-duyet-dnct": { label: "QL duyệt ĐNCT", iconName: "Landmark" },
  "/qldn-ct/KT-duyet-dnct": { label: "KT duyệt (Hóa đơn)", iconName: "Landmark" },
  "/qldn-ct/KTT-duyet-dnct": { label: "KTT duyệt ĐNCT", iconName: "Landmark" },
  "/qldn-ct/TLGD-duyet-dnct": { label: "TL GĐ duyệt ĐNCT", iconName: "Landmark" },
  "/qldn-ct/BGD-duyet-dnct": { label: "BGĐ duyệt ĐNCT", iconName: "Landmark" },
  "/qldn-ct/HT-duyet-dnct": { label: "Hoàn thành ĐNCT", iconName: "Landmark" },
  "/qldn-ct/ls-duyet-dnct": { label: "Lịch sử duyệt ĐNCT", iconName: "Landmark" },
  "/quan-ly-noi-dung": { label: "Quản lý nội dung", iconName: "Briefcase" },
  "/quan-ly-noi-dung/noi-dung-chi-tiet": { label: "Nội dung chi tiết", iconName: "Briefcase" },
  "/quan-ly-noi-dung/quan-ly-banner": { label: "Quản lý banner", iconName: "Briefcase" },
  "/quan-ly-noi-dung/quan-ly-video": { label: "Quản lý video", iconName: "Briefcase" },
  "/nhom-loai-san-pham": { label: "Nhóm loại sản phẩm", iconName: "Briefcase" },
  "/nhom-loai-sp/loai-san-pham": { label: "Loại sản phẩm", iconName: "Briefcase" },
  "/quan-ly-san-pham-website": { label: "Quản lý sản phẩm Website", iconName: "Briefcase" },
  "/quan-ly-downloads": { label: "Quản lý Downloads", iconName: "Download" },
  "/quan-ly-danh-muc-tai-lieu": { label: "Quản lý danh mục tài liệu", iconName: "FolderTree" },
  "/quan-ly-tai-lieu": { label: "Quản lý tài liệu", iconName: "FileText" },
  "/chi-tiet-san-pham-website": { label: "Chi tiết sản phẩm Website", iconName: "Briefcase" },
  "/quan-ly-gia-theo-chi-nhanh": { label: "Quản lý giá theo chi nhánh", iconName: "Briefcase" },
  "/quan-ly-menu-website": { label: "Quản lý menu Website", iconName: "Briefcase" },
  "/quan-ly-menu-cap-2": { label: "Quản lý menu cấp 2", iconName: "Briefcase" },
  "/quan-ly-menu-cap-3": { label: "Quản lý menu cấp 3", iconName: "Briefcase" },
  "/quan-ly-voucher-khuyen-mai": { label: "Voucher & khuyến mãi", iconName: "Ticket" },
  "/quan-ly-tien-te-website": { label: "Quản lý tiền tệ Website", iconName: "Briefcase" },
  "/quan-ly-tin-tuc": { label: "Quản lý tin tức", iconName: "Briefcase" },
  "/chi-tiet-tin-tuc": { label: "Chi tiết tin tức", iconName: "Briefcase" },
  "/nha-cung-cap-website": { label: "Nhà cung cấp Website", iconName: "Briefcase" },
  "/quan-ly-don-hang-website": { label: "Quản lý đơn hàng Website", iconName: "Briefcase" },
  "/chi-tiet-don-hang-website": { label: "Chi tiết đơn hàng Website", iconName: "Briefcase" },
  "/ngon-ngu-website": { label: "Ngôn ngữ Website", iconName: "Briefcase" },
  "/trang-thai-giao-dich": { label: "Trạng thái giao dịch", iconName: "Briefcase" },
  "/danh-sach-hinh-anh": { label: "Danh sách hình ảnh", iconName: "Briefcase" },
  "/quan-ly-hoi-dap": { label: "Quản lý hỏi đáp", iconName: "Briefcase" },
  "/quan-ly-cau-hinh-website": { label: "Quản lý cấu hình Website", iconName: "Briefcase" },
};

// Patterns for dynamic paths
const dynamicRoutePatterns = [
  { pattern: /^\/nhan-vien-cong-ty\/([^/]+)$/, labelTemplate: "Nhân viên: ID $1", parentPath: "/nhan-vien-cong-ty" },
  { pattern: /^\/nhom-don-hang\/([^/]+)$/, labelTemplate: "Nhóm ĐH: ID $1", parentPath: "/nhom-don-hang" },
  { pattern: /^\/quan-ly-ke-hoach\/([^/]+)$/, labelTemplate: "Kế hoạch: ID $1", parentPath: "/quan-ly-ke-hoach" },
  { pattern: /^\/cham-cong\/([^/]+)(?:\/([^/]+))?$/, labelTemplate: "Chấm công: ID $1", parentPath: "/cham-cong" },
  { pattern: /^\/thiet-lap-luong-hang-thang\/([^/]+)$/, labelTemplate: "Thiết lập lương: ID $1", parentPath: "/thiet-lap-luong-hang-thang" },
  { pattern: /^\/chi-tiet-luong-thang\/([^/]+)$/, labelTemplate: "Chi tiết lương: ID $1", parentPath: "/thiet-lap-luong-hang-thang" },
  { pattern: /^\/khoan-cong\/([^/]+)$/, labelTemplate: "Khoản cộng: ID $1", parentPath: "/khoan-cong" },
  { pattern: /^\/khoan-tru\/([^/]+)$/, labelTemplate: "Khoản trừ: ID $1", parentPath: "/khoan-tru" },
  { pattern: /^\/danh-sach-luong\/([^/]+)$/, labelTemplate: "Danh sách lương: ID $1", parentPath: "/danh-sach-luong" },
  { pattern: /^\/chi-tiet-luong\/([^/]+)(?:\/([^/]+))?$/, labelTemplate: "Chi tiết lương: ID $1", parentPath: "/luong" },
  { pattern: /^\/chi-tiet-tinh-luong-hang-loat\/([^/]+)(?:\/([^/]+))?$/, labelTemplate: "Tính lương: ID $1", parentPath: "/tinh-luong-hang-loat" },
];

export const getTabMetadata = (path) => {
  // Trim trailing slash for consistency
  const cleanPath = path.endsWith("/") && path.length > 1 ? path.slice(0, -1) : path;
  
  // 1. Direct path map check
  if (pathLabelMap[cleanPath]) {
    return { ...pathLabelMap[cleanPath], isClosable: cleanPath !== "/dashboard" };
  }

  // 2. Dynamic pattern matching check
  for (const item of dynamicRoutePatterns) {
    const match = cleanPath.match(item.pattern);
    if (match) {
      const id = match[1];
      const label = item.labelTemplate.replace("$1", id);
      const parentMeta = pathLabelMap[item.parentPath] || { iconName: "FileText" };
      return {
        label,
        iconName: parentMeta.iconName,
        isClosable: true
      };
    }
  }

  // 3. Fallback: Parse path segments
  const segments = cleanPath.split("/").filter(Boolean);
  if (segments.length > 0) {
    const lastSegment = segments[segments.length - 1];
    // Capitalize and clean up dashes/underscores
    const label = lastSegment
      .replace(/[-_]/g, " ")
      .split(" ")
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
    return {
      label: label || "Trang chi tiết",
      iconName: "FileText",
      isClosable: true
    };
  }

  return {
    label: "Trang mới",
    iconName: "FileText",
    isClosable: true
  };
};

export const IconRenderer = ({ name, size = 16, className, style }) => {
  const IconComponent = Icons[name] || Icons.FileText;
  return <IconComponent size={size} className={className} style={style} />;
};
