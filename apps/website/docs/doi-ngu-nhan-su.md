# Quản lý trang Đội ngũ nhân sự

Trang đội ngũ nhân sự nằm tại `/gioi-thieu/doi-ngu-nhan-su`. Sơ đồ tổ chức được trình bày ở trang riêng `/gioi-thieu/so-do-to-chuc`. Cả hai trang được đóng gói tĩnh cùng website và không phụ thuộc API/backend.

## Cập nhật hồ sơ nhân sự

Chỉnh sửa `src/data/personnel.ts`. Mỗi hồ sơ có `id`, `slug`, họ tên, chức vụ, nhóm hiển thị, trình độ, đào tạo, chứng chỉ, đường dẫn ảnh, mô tả ngắn và trạng thái công bố. Giữ họ tên có dấu. Chỉ nhập thông tin đã được công ty xác nhận; không thêm thông tin cá nhân nhạy cảm.

- `isPublished: true` hiển thị hồ sơ; đặt `false` để ẩn mà không xóa dữ liệu.
- `groupId` chọn một trong `executive`, `hanoi-office`, `department-management`.
- `departmentId` chỉ liên kết hồ sơ với một node sơ đồ khi mối quan hệ đó đã được xác nhận. Nếu chưa xác nhận, để `null`; `departmentLabel` chỉ hiển thị nhãn mô tả trong thẻ.
- `displayOrder` quyết định thứ tự trong nhóm.

## Cập nhật ảnh chân dung

Chỉ dùng ảnh chân dung thật do công ty cung cấp và cho phép sử dụng. Tối ưu ảnh thành WebP/AVIF, tỷ lệ 4:5, đặt trong `public/personnel/`, ví dụ `public/personnel/nguyen-minh-nhat.webp`; sau đó cập nhật `imageUrl` thành `/personnel/nguyen-minh-nhat.webp` và điền `imageAlt` mô tả đúng người. Ảnh dùng lazy loading. Khi `imageUrl` còn `null`, giao diện hiển thị avatar trung tính, không dùng ảnh người khác hay ảnh công trường làm chân dung.

## Cập nhật sơ đồ tổ chức

Chỉnh sửa `src/data/organization.ts`:

- `parentId` biểu thị quan hệ phân cấp/quản lý.
- `organizationRelationships` biểu thị riêng các quan hệ phối hợp hoặc cố vấn; không thay chúng bằng quan hệ cha-con.
- `personnelIds` liên kết node tới hồ sơ đã xác nhận.
- `position` đặt vị trí node trên sơ đồ desktop; `displayOrder` kiểm soát thứ tự node và tổ trong danh sách mobile.
- `isPublished: false` ẩn node; `isCollapsible` bật khả năng đóng/mở node.

Khi thêm/sửa node, cập nhật đồng thời `id`, `parentId`, quan hệ đặc biệt, liên kết nhân sự và vị trí hiển thị phù hợp. Không đổi cấu trúc quản lý nếu chưa có sơ đồ/văn bản được duyệt.

## Nội dung cần xác nhận trước khi công bố

- Ảnh chân dung chính thức và quyền sử dụng ảnh của 11 nhân sự.
- Sơ đồ tổ chức gốc có độ phân giải đủ để đối chiếu tên tổ, các đường phối hợp và phân cấp chi tiết. Source hiện có trong repository chưa chứa bản sơ đồ gốc; sơ đồ web đang phản ánh cấu trúc chữ người dùng đã cung cấp.
- Mối quan hệ của các chức danh/phòng ban chưa được gắn `departmentId` trong dữ liệu đang để độc lập, tránh tự suy diễn. Nhóm nhân sự Hà Nội hiện hiển thị với tên “Chi nhánh công ty”; liên kết cá nhân với node Chi nhánh trên sơ đồ vẫn chưa được gán.
- Các chỉ số 07 đội kỹ thuật chuyên môn, 04 đội kỹ thuật khoan địa chất, 03 đội kỹ thuật thi công và 36 công nhân kỹ thuật được giữ đúng theo nội dung người dùng cung cấp; chỉ cập nhật khi có số liệu thay thế được xác nhận.

## Cấu trúc mã

- `src/data/personnel.ts`: dữ liệu hồ sơ và nhóm nhân sự.
- `src/data/organization.ts`: node phân cấp và quan hệ phối hợp/cố vấn.
- `src/components/personnel-card.tsx`, `personnel-group-section.tsx`, `personnel-profile-dialog.tsx`: thẻ, nhóm và modal hồ sơ.
- `src/components/organization-chart.tsx`: sơ đồ SVG desktop và cây accordion mobile.
- `src/app/(site)/gioi-thieu/doi-ngu-nhan-su/page.tsx`: bố cục, metadata và nội dung nhân sự.
- `src/app/(site)/gioi-thieu/so-do-to-chuc/page.tsx`: trang sơ đồ tổ chức riêng và metadata.
