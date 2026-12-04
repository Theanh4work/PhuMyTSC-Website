# Deploy website tĩnh lên Cloudflare Pages

Website có thể chạy phần giới thiệu mà không cần Spring Boot ở runtime. Nội dung public được lưu trong `src/data/site-content.json`; ảnh dossier được đóng gói ở `public/dossier/`.

## Cấu hình Cloudflare Pages

- Root directory (relative to the `PhuMyTSC_FE` repository): `apps/website`
- Build command: `npm run build:cloudflare`
- Build output directory: `out`
- Node.js: phiên bản 20.9 trở lên (khuyến nghị Node 22)

Không cấu hình `API_BASE_URL` bắt buộc trong Cloudflare Pages. Bản export lấy dữ liệu từ snapshot đã commit và không gọi API lúc build hoặc lúc khách truy cập.

## Làm mới dữ liệu từ database

Khi backend Spring Boot và MySQL khả dụng, chạy trong thư mục website:

```powershell
npm run content:snapshot
npm run build:cloudflare
```

Lệnh snapshot chỉ đọc các endpoint public của Spring Boot, gồm menu, công ty, trang, dịch vụ, dự án, thiết bị, chứng chỉ, đối tác, tin tức và tuyển dụng. Chỉ nội dung được backend công khai trả về mới được ghi vào snapshot. Nếu backend không chạy, build vẫn dùng snapshot đã lưu.

Sau khi cập nhật snapshot, commit `src/data/site-content.json` rồi để Cloudflare Pages build/deploy. Nội dung CMS không tự đồng bộ lên website static cho đến lần build tiếp theo.

## Phạm vi khi không có backend

Các trang và nội dung giới thiệu, lọc, tìm kiếm, phân trang, chi tiết dự án/tin tức/thiết bị và ảnh dossier được render tĩnh. Đăng nhập CMS, lưu nội dung mới, gửi liên hệ và nộp hồ sơ tuyển dụng cần backend đang chạy; static export không cung cấp các API này.
