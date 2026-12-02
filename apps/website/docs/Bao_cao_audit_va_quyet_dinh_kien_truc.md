# Báo cáo audit và quyết định kiến trúc website Phú Mỹ TSC

**Ngày lập:** 02/12/2026  
**Phạm vi:** Audit chỉ đọc repository, đặc tả website và hồ sơ năng lực 2026; đề xuất kiến trúc và kế hoạch triển khai.  
**Trạng thái:** Báo cáo và kế hoạch. Không thay đổi source code, dữ liệu hoặc hình ảnh trong bước audit.

## 1. Kết luận điều hành

Repository hiện có nền tảng Next.js cho website và Spring Boot cho API đọc nội dung CMS cũ. Hai phần này đang nằm chung trong `phumy-corporate-platform`; vì vậy chưa đáp ứng yêu cầu tách FE/BE thành các dự án dễ nhận diện `PhuMyTSC_FE` và `PhuMyTSC_BE`. CMS React/Electron và backend PHP lại nằm ở repository riêng. Có thể tái sử dụng website Next.js, API Spring và chọn lọc một số màn hình CMS hiện hữu; không cần thay framework.

API Spring hiện chỉ đọc một tập con các bảng CMS cũ. Chưa có schema/migration riêng cho website, API ghi nội dung, đăng nhập/RBAC quản trị hoặc các module dự án, thiết bị, tuyển dụng, ứng viên, liên hệ và đối tác. Cấu hình R2 hiện phục vụ đường đọc ảnh; uploader của CMS vẫn trỏ tới dịch vụ ảnh SOF.

Đề xuất mục tiêu là tách website Next.js và CMS web thành FE độc lập; Spring Boot thành API/domain backend có API public và API quản trị; MySQL lưu nội dung website; R2 lưu ảnh public và file riêng tư ở vùng tách biệt. Nginx triển khai dưới cùng một domain. Trước khi code CMS, cần chốt nguồn ghi duy nhất cho nội dung website. Phương án khuyến nghị là Spring Boot quản lý nội dung website trên schema mới, PHP tiếp tục phục vụ ERP cũ.

## 2. Phạm vi và cách audit

Đã đọc toàn bộ đặc tả thiết kế và trích xuất văn bản hồ sơ năng lực Word 2026 gồm 92 trang. Đã kiểm kê cấu trúc `phumy-corporate-platform`, xem cấu hình package/build, các route Next.js, controller/service/entity Spring, cấu hình Nginx, CMS React và một số điểm nối tới PHP/database.

Hồ sơ có nhiều bảng, danh sách dự án, thiết bị, giấy tờ và ảnh scan. Báo cáo này tổng hợp thông tin phục vụ thiết kế, không sao chép danh sách nhân sự, thông tin nội bộ hoặc dữ liệu nhạy cảm vào website. Chưa thực hiện xác minh với công ty, đối tác, cơ quan cấp phép hoặc người phụ trách.

Không chạy build, lint hay test trong bước này. Thư mục `.next` và artifact JAR tồn tại từ lần chạy trước, nhưng không được xem là kết quả xác minh lại trong audit này.

## 3. Quyết định và đề xuất kiến trúc

### 3.1. Đã được người dùng yêu cầu

1. FE và BE phải được tách riêng, tên dễ nhìn; dùng `PhuMyTSC_FE` và `PhuMyTSC_BE` làm tên dự án.
2. Website hướng tới Next.js; API/backend hướng tới Spring Boot theo định hướng đã nêu trước đó.
3. Ảnh website sẽ lưu và phân phối bằng Cloudflare R2.
4. Hiện tại chỉ audit và lập kế hoạch; chưa sửa code.
5. Không tự tạo dữ liệu doanh nghiệp và không trình bày ảnh minh họa như ảnh thật của Phú Mỹ.

### 3.2. Đề xuất để chốt trước giai đoạn CMS

| Quyết định | Khuyến nghị | Lý do và phạm vi |
|---|---|---|
| Tách FE/BE | Tạo hai project root độc lập `PhuMyTSC_FE` và `PhuMyTSC_BE`; cấu hình reverse proxy đặt trong `PhuMyTSC_Deploy`. | Ranh giới source, dependency, build, README và triển khai rõ ràng. Giữ bản nguồn hiện tại cho tới khi kiểm kê/copy và đối chiếu xong. |
| Framework | Giữ Next.js/React cho public website; giữ Spring Boot/Java cho API. | Có thể tái sử dụng code hiện hữu và tránh viết lại nền tảng khi chưa có lý do kỹ thuật. |
| CMS web | Tái sử dụng chọn lọc component/màn hình React CMS; đóng gói CMS browser thành app FE độc lập tại `/admin/`. Không đưa Electron preload/IPC vào web. | Source CMS hiện là app ERP lớn, gắn nhiều module và dịch vụ PHP; chỉ một phần chức năng phù hợp với CMS website. |
| Nguồn ghi website | Khuyến nghị API Spring Boot quản lý nội dung website qua schema `site_*` mới; PHP tiếp tục vận hành nghiệp vụ ERP hiện tại. | Có một API public/admin và một nguồn ghi cho nội dung website, thuận lợi kiểm tra quyền, validation, workflow và audit log. |
| Nội dung cũ | Viết adapter/import có kiểm soát từ các bảng CMS cũ sau khi xác nhận tenant, trạng thái xuất bản và nội dung được duyệt. Không duy trì hai nơi cùng ghi một loại dữ liệu sau cutover. | Tránh để PHP và Spring cạnh tranh quyền cập nhật hoặc tạo nội dung lệch nhau. |
| R2 | Domain custom của R2 cho ảnh public; API Spring cấp upload/presigned URL sau đăng nhập. CV và tài liệu không công khai dùng bucket/key riêng tư, cấp quyền truy cập tạm thời. | Frontend không giữ R2 secret; file ứng tuyển không có URL public. |
| Database | Giữ nguyên bảng `wb_*` đang phục vụ CMS/ERP; tạo migration có phiên bản cho bảng website mới hoặc schema website riêng. | Không làm thay đổi ngoài ý muốn đối với hệ thống PHP hiện hữu. |
| Đối tác | Thêm entity/module `partners` vào model và CMS nếu vẫn thuộc yêu cầu quản trị. | Đặc tả có nhu cầu đối tác trong bối cảnh trước đó nhưng entity và sitemap hiện chưa mô tả rõ module này. |

**Điểm cần người dùng chốt trước Phase 2:** có đồng ý để Spring Boot làm nguồn ghi duy nhất cho module website trên schema mới, trong khi giữ PHP cho ERP cũ hay muốn tiếp tục mở rộng PHP để ghi nội dung website? Đây là lựa chọn ảnh hưởng tới API, schema, đăng nhập và cách chuyển dữ liệu. Không thực hiện thay đổi này trước khi được chốt.

## 4. Audit repository hiện tại

### 4.1. Cấu trúc và quản lý mã nguồn

Thư mục hiện tại: `D:\PhuMyTSC\phumy-corporate-platform`.

    phumy-corporate-platform/
    ├── web/                 Next.js website
    ├── api/                 Spring Boot API
    ├── infra/               Nginx và bản build CMS tĩnh
    ├── scripts/             Script build CMS web
    ├── README.md
    └── .gitignore

Thư mục này không có Git repository tại root. Vì vậy không thể đối chiếu lịch sử thay đổi, nhánh hoặc diff trước khi di chuyển source. Cần sao lưu/đối chiếu file và xác nhận nguồn chuẩn trước khi tách project. Trong `infra/admin-build` có artifact CMS đã build; đây là output, không phải source CMS.

Source CMS React nằm tại `D:\PhuMyTSC\CMS-Web-main\CMS-Web-main\App_CMS`; source PHP nằm tại `D:\PhuMyTSC\CMS-Web-main\CMS-Web-main\v2.des.cms.banhangonline.top`.

### 4.2. FE website

- Next.js 16 App Router, React 19, TypeScript 5.9, CSS viết tay; không thấy framework UI/CSS utility lớn.
- Có root layout, site layout, header/footer, component hiển thị ảnh, nội dung HTML và card tin tức.
- Route quan sát được gồm trang chủ, tin tức, chi tiết tin, chứng chỉ và route `[slug]` tổng quát. Một số route chưa khớp đặc tả: ví dụ `/linh-vuc` thay vì `/linh-vuc-hoat-dong`; `/chung-chi` thay vì `/chung-chi-phap-ly`.
- Trang chủ đã lấy banner/tin/chứng chỉ/dịch vụ từ API nhưng vẫn có nội dung fallback viết cứng, gồm số liệu/nhãn năng lực và các mô tả mẫu. Cần gắn cờ hoặc loại khỏi production cho tới khi có xác nhận.
- Chưa thấy các trang chuyên biệt theo đặc tả cho giới thiệu, danh sách/chi tiết dự án, danh sách/chi tiết thiết bị, tuyển dụng, form ứng tuyển/liên hệ, tải hồ sơ năng lực và quản trị đối tác.
- CSS có responsive cơ bản nhưng chưa có bằng chứng kiểm thử đủ các kích thước 360–1920px theo yêu cầu.
- API client chạy server-side, timeout/error được chuyển thành `null`, nội dung cache 60 giây. Cần bổ sung xử lý trạng thái và thông báo lỗi rõ hơn khi hoàn thiện trang.
- `next/image` cho phép host cấu hình của R2. API chuyển CMS image token thành key dạng `token/<token>`; key tường minh cũng được hỗ trợ.

### 4.3. BE Spring Boot

- Spring Boot 4.2.0, Java 21, Maven 3.9.11.
- Đã có controller/service/DTO/repository/entity cho menu, trang tổng quát, tin tức, banner và chứng chỉ cũ.
- Endpoint hiện tại là public GET; chưa có đăng nhập, role, API CRUD, API upload hoặc kiểm tra quyền quản trị.
- `PublicContentService` đọc từ các entity legacy. `application.yml` cấu hình MySQL read-only và `ddl-auto: none`.
- Phạm vi menu/banner/page/news/certificate được điều khiển bằng environment variables. Giá trị trống trả kết quả rỗng, giảm nguy cơ xuất nhầm dữ liệu tenant khác.
- Chưa thấy migration Flyway/Liquibase hoặc test source trong module API hiện tại.
- Chưa có domain model cho dự án, quan hệ dự án–dịch vụ, thiết bị, đối tác, tuyển dụng, ứng viên, form liên hệ, users/roles, lịch sử nội dung, audit log và site settings.

### 4.4. CMS React/Electron và PHP

- FE dùng React 18, Create React App 5, React Router 6, Ant Design 5, Electron 27; package có các script desktop và chạy trình duyệt.
- Có một số module quản trị website như nội dung, menu, banner, tin tức/chi tiết tin, video và tài liệu. Các module hiện gọi PHP API/table legacy.
- CMS có cấu trúc app lớn, bao gồm nhiều tính năng ERP/bán hàng; không nên đưa toàn bộ menu và nghiệp vụ đó lên trang admin public nếu mục tiêu chỉ là website công ty.
- Luồng xác thực CMS hiện gắn với service/API hiện hữu và lưu một phần trạng thái phía browser. Cần audit bảo mật riêng trước khi công khai `/admin/` và phải có kiểm tra quyền ở server/API.
- Có context auth cũ khác chứa TODO/luồng chưa triển khai; cần phân biệt rõ context đang được `App.jsx` dùng trước khi tái sử dụng.
- PHP là backend legacy theo dạng nhiều script/module, truy cập MySQL trực tiếp. Một số luồng cũ có kiểm tra mật khẩu/credential theo cơ chế legacy; không nên tự động dùng làm chuẩn bảo mật mới.
- `config.php` chứa cấu hình tích hợp nhạy cảm trong source. Trước khi expose dịch vụ phải chuyển sang secrets ngoài source và thay/thu hồi các credential có nguy cơ đã lộ.
- Nginx hiện dùng upstream PHP placeholder `cms-php:80`; cấu hình này chưa chứng minh PHP host có thể chạy cùng domain ở môi trường thật.

### 4.5. Database và dữ liệu

- SQL dump được chỉ định trong source PHP là `database/cms_tmdt_v900001.sql`, dung lượng khoảng 1.79 MB; có các bảng CMS legacy như `wb_lv0001`, `wb_lv0008`–`wb_lv0013`, `wb_lv0031`, `wb_lv0120` và nhiều bảng khác.
- API Spring map một tập con các bảng này. Chưa có schema website domain mới trong project Spring.
- Trước đó repository README ghi nhận SQL dump có nội dung của tenant/công ty khác. Bắt buộc xác minh mã công ty và phạm vi dữ liệu trước khi mở truy vấn public; không bật query không giới hạn.
- Không lưu file ảnh/CV dạng base64 trong MySQL. Lưu metadata/key; có chính sách retention cho CV và liên hệ.

### 4.6. Build, test và triển khai

- Website có script `dev`, `build`, `start`, `lint`; backend khai báo Maven Spring Boot.
- Có script build CMS React thành file tĩnh dưới `/admin/` và Nginx định tuyến `/`, `/api/`, `/admin/` cùng các route PHP legacy.
- Không tìm thấy Git root ở platform, chưa thấy pipeline CI/CD hoặc compose hoàn chỉnh trong thư mục đã audit.
- Không chạy lệnh build/lint/test trong audit này; báo cáo không xác nhận trạng thái build hiện tại.

## 5. Đối chiếu với đặc tả và hồ sơ năng lực

### 5.1. Đặc tả chức năng

Đặc tả yêu cầu các route: trang chủ; giới thiệu; lĩnh vực hoạt động và chi tiết; dự án và chi tiết; năng lực thiết bị và chi tiết; chứng chỉ/pháp lý; tin tức và chi tiết; tuyển dụng và chi tiết; liên hệ; tải hồ sơ năng lực; cùng CMS admin có dashboard, pages, services, projects, equipment, certificates, news, careers, applications, contacts và settings.

Trang chủ cần hero, giới thiệu, dịch vụ, dự án, thiết bị, chứng chỉ, tin tức và CTA. Nội dung chỉ xuất bản khi đạt trạng thái phù hợp; nội dung cần xác minh phải không xuất hiện public. Dự án không được tự suy diễn vai trò/tổng thầu/giá trị hợp đồng; chứng chỉ cần trạng thái hiệu lực và phạm vi; form tuyển dụng phải bảo vệ CV.

### 5.2. Dữ liệu từ hồ sơ

Hồ sơ mô tả ngành nghề tư vấn quy hoạch, tư vấn xây dựng, khảo sát địa kỹ thuật/địa hình/thủy hải văn, thí nghiệm, kiểm định và một số công việc thiết kế/thi công. Các năng lực quảng bá phải giới hạn theo giấy phép/chứng chỉ còn hiệu lực.

Hồ sơ có danh mục máy móc với số lượng, hãng và tình trạng theo thời điểm của tài liệu; các giá trị này cần xác nhận hiện trạng trước khi hiển thị.

Danh sách dự án dài, gồm nhiều năm, khách hàng và hạng mục. Đặc tả chỉ ưu tiên chọn một số dự án tiêu biểu để nhập ban đầu và yêu cầu xác minh quyền công bố, vai trò, tên, năm, công việc và ảnh. Không cần sao chép toàn bộ danh sách hồ sơ lên website.

Hồ sơ có một điểm không nhất quán về mã đăng ký doanh nghiệp giữa phần giới thiệu và mã số thuế. Cần người có thẩm quyền xác nhận bản chính xác. Địa chỉ/địa giới hiện hành và liên hệ cũng phải xác nhận. Giấy tờ pháp lý là hình scan; cần kiểm tra trực tiếp số hiệu, cơ quan cấp, phạm vi, ngày cấp/hết hạn và quyền đăng tải.

### 5.3. Khoảng trống giữa tài liệu và yêu cầu

1. Phần nguồn dịch vụ nói 7 nhóm, phần mô tả trang dịch vụ nói 6 nhóm; cần thống nhất trước khi nhập CMS.
2. Yêu cầu quản lý đối tác chưa có trang/entity/module rõ trong sitemap và mô hình dữ liệu; cần xác nhận có cần section/logo đối tác trên public site hay không.
3. Đặc tả đưa CMS vào cùng domain nhưng source CMS đang gắn PHP và một ứng dụng ERP rộng; cần chốt ranh giới chức năng và cơ chế đăng nhập mới.
4. Yêu cầu R2 đã có đường đọc trong code nhưng chưa có đường upload; cần thiết kế quyền upload và private asset.
5. Sơ đồ website phải có empty state khi chưa có nội dung duyệt; không điền dữ liệu giả để làm đầy giao diện.

## 6. Cây thư mục mục tiêu

Đề xuất cấu trúc độc lập, đủ đơn giản cho đội nhỏ và có chỗ mở rộng:

    D:\PhuMyTSC\
    ├── PhuMyTSC_FE\
    │   ├── apps\
    │   │   ├── website\             Next.js public site (tái sử dụng code web hiện tại)
    │   │   └── admin-cms\            React CMS browser (tái sử dụng chọn lọc)
    │   ├── packages\                 Chỉ thêm package dùng chung khi thực sự cần
    │   ├── docs\
    │   └── README.md
    ├── PhuMyTSC_BE\
    │   ├── src\main\java\vn\phumy\
    │   │   ├── config\
    │   │   ├── security\
    │   │   ├── auth\
    │   │   ├── content\              pages, services, projects, news, partners
    │   │   ├── capability\           equipment, certificates
    │   │   ├── recruitment\          jobs, applications
    │   │   ├── contact\
    │   │   ├── media\                R2 upload, metadata, access policy
    │   │   └── audit\
    │   ├── src\main\resources\db\migration\
    │   ├── src\test\
    │   ├── pom.xml
    │   └── README.md
    └── PhuMyTSC_Deploy\
        ├── nginx\
        ├── compose\
        └── .env.example

Phân định đường dẫn production: `/` đến Next website; `/admin/` đến CMS web; `/api/v1/**` đến Spring Boot; domain R2 chỉ cho tài nguyên được phép public. Không đưa secret vào FE hoặc bundle JavaScript.

## 7. API và data model mục tiêu

### 7.1. Phân nhóm API

| Nhóm | Ví dụ trách nhiệm |
|---|---|
| Public content | menu, trang, dịch vụ, dự án, thiết bị, chứng chỉ, tin tức, tuyển dụng đang mở, site settings public, PDF đã duyệt. Chỉ trả nội dung PUBLISHED và đủ điều kiện xác minh. |
| Admin auth | đăng nhập/đăng xuất, phiên hoặc token an toàn, thông tin người dùng, kiểm tra role. |
| Admin content | CRUD, slug unique, preview, publish/archive, validation, phân trang, tìm kiếm và audit log. |
| Public forms | nhận yêu cầu liên hệ/ứng tuyển, validate phía server, rate limit, lưu đồng ý xử lý dữ liệu. |
| Media | tạo upload authorization, xác thực MIME/size, lưu metadata/key; ảnh public và file private có chính sách truy cập khác nhau. |

### 7.2. Domain model

Dùng mô hình trong đặc tả làm điểm bắt đầu: users/roles; pages; services; projects và project_services; equipment_categories/equipment; certificates; media; news; jobs; applications; contact_requests; site_settings; audit log. Bổ sung partners nếu được xác nhận.

Các entity nội dung có slug ổn định/unique, trạng thái Draft/Published/Archived, created/updated user và timestamp. Dự án, thiết bị, chứng chỉ có verification status và `verified_at`. Có index cho slug, status, ngày publish, năm và deadline. Không hard-delete ứng viên/liên hệ tùy tiện.

Tạo migration versioned trong BE. Không bật Hibernate schema update ở production. Trước khi nhập dữ liệu CMS cũ, chạy báo cáo đối chiếu số dòng, company code, trạng thái, token ảnh và HTML đã làm sạch; giữ nguồn cũ nguyên vẹn cho tới khi nghiệm thu cutover.

## 8. Chiến lược ảnh và file trên Cloudflare R2

1. Ảnh public có object key rõ ràng theo loại nội dung, ví dụ `projects/{id}/cover.webp`, `news/{id}/cover.webp`; phục vụ qua custom domain và cache CDN.
2. Nội dung legacy có token cần migration map có kiểm soát, ví dụ `token/{token}`; xác nhận mọi object đã tồn tại trước khi đổi read origin.
3. CMS không gọi upload endpoint công khai không xác thực. Sau khi backend xác thực quyền, Spring tạo presigned PUT ngắn hạn hoặc nhận upload proxy; xác minh MIME, dung lượng, tên/key và quota.
4. R2 access key/secret chỉ nằm ở backend secret store. Frontend chỉ nhận presigned URL/key và metadata cần thiết.
5. CV, dữ liệu cá nhân và tài liệu nội bộ đặt trong bucket/private prefix riêng. Không render bằng URL public; backend cấp URL tạm thời có quyền hoặc stream sau authorization.
6. Dùng ảnh responsive WebP/AVIF khi phù hợp, kích thước variant, `next/image`, lazy-load dưới fold, ưu tiên hero và alt text do biên tập viên nhập.
7. Không dùng placeholder trong production. Placeholder development phải có nhãn rõ và không được publish.

## 9. Kế hoạch triển khai theo phase

### Phase 0 — Chốt nền tảng và phân tách project

**Công việc:**
- Xác nhận Git/source-of-truth và sao lưu trước khi di chuyển; tách Next sang `PhuMyTSC_FE/apps/website`, Spring sang `PhuMyTSC_BE`.
- Đặt CMS web trong FE như app riêng; không trộn source CMS với backend.
- Chốt quyết định source ghi CMS (Spring được khuyến nghị), database/schema mới, cách migrate dữ liệu legacy và route same-domain.
- Chốt API contract, tên route chuẩn, design tokens, trạng thái publish/verify và quy ước env.
- Tạo migration baseline và tài liệu local/build/deploy; chưa nhập dữ liệu doanh nghiệp chưa xác minh.

**Nghiệm thu:** FE và BE build độc lập; Nginx route được kiểm thử; không thay đổi DB legacy; mọi secret lấy từ env/secret store; README hướng dẫn được.

### Phase 1 — Public website

**FE:** hoàn thiện design system, header desktop/mobile, footer, Button, Container, SectionHeading, card và form components. Dựng route `/`, `/gioi-thieu`, `/linh-vuc-hoat-dong`, detail slug, `/du-an`, `/nang-luc-thiet-bi`, `/chung-chi-phap-ly`, `/tin-tuc`, `/tuyen-dung`, `/lien-he`, `/tai-ho-so-nang-luc`.

**BE:** hoàn thiện public API, DTO/pagination/filter; chỉ trả dữ liệu được publish và verify đúng điều kiện. Dùng cache/ETag hoặc revalidation có chủ đích; không cache dữ liệu riêng tư.

**UI/UX và SEO:** kiểm tra 360, 390, 430, 768, 1024, 1280, 1440, 1920px; metadata, canonical, OG, sitemap, robots, alt và structured data khi có đủ dữ liệu. Không tràn ngang; có loading/error/empty/success.

**Nội dung:** chỉ đưa thông tin công ty/dự án/thiết bị/chứng chỉ sau xác minh; nếu thiếu ảnh/dữ liệu thì ẩn phần hoặc thể hiện empty state đúng thiết kế.

### Phase 2 — CMS nội dung và upload media

- Login/logout admin; role ADMIN và EDITOR trước, thiết kế RBAC mở rộng.
- Dashboard chỉ dùng số liệu thực từ DB.
- CRUD pages, services, projects, equipment, certificates, partners, news, media và settings.
- Draft → review/preview → Published hoặc Archived; kiểm tra quyền ở BE.
- Slug unique, lịch sử người sửa, audit log; validate/rate limit upload.
- Chuyển từng module từ CMS PHP sang Spring API; khóa đường ghi cũ cho module đã cutover để tránh hai nguồn dữ liệu.
- Tích hợp R2 upload; test public image delivery và private object authorization trước khi bật production.

### Phase 3 — Tuyển dụng, liên hệ và vận hành

- CRUD jobs; trang job detail; form apply có privacy consent và file CV PDF/DOC/DOCX.
- Ứng viên, trạng thái xử lý, liên hệ/inbox, phân quyền HR/VIEWER.
- Rate limit, chống spam, validate file thực tế, retention policy, export có quyền.
- Backup/restore và kiểm tra phục hồi; log tác vụ quản trị quan trọng.

### Phase 4 — Mở rộng

Sau khi Phase 1–3 ổn định: tiếng Anh, tìm kiếm nâng cao, thống kê nội dung, email thông báo và tích hợp Mini ERP/HRM theo phạm vi quyền. Không đồng bộ dữ liệu nhân sự/ERP lên public site mặc định.

## 10. Danh sách nội dung cần xác minh

| Nhóm | Việc cần xác minh trước publish |
|---|---|
| Công ty | Tên pháp lý, mã đăng ký, mã số thuế, ngày thành lập, địa chỉ và ranh giới hành chính hiện hành, hotline/email/website. |
| Dịch vụ | Nhóm service cuối cùng; giấy phép/phạm vi năng lực còn hiệu lực cho từng dịch vụ được quảng bá. |
| Dự án | Chọn 5–8 dự án ưu tiên; tên/chủ đầu tư/năm/địa điểm/hạng mục Phú Mỹ thực hiện/cấp công trình/quyền công bố. |
| Thiết bị | Hiện trạng, số lượng, model, hãng/xuất xứ nếu xác nhận, ngày và người xác minh. |
| Chứng chỉ | Bản scan rõ; số hiệu, cơ quan cấp, ngày cấp/hết hạn, phạm vi, trạng thái và quyền đăng tải. |
| Media | Chủ sở hữu/quyền sử dụng, ảnh nào gắn đúng dự án/thiết bị, alt text, phiên bản tối ưu và R2 key. |
| Hồ sơ PDF | Bản phát hành mới nhất, người duyệt, ngày cập nhật, file public được phép tải. |
| Đối tác | Có cần hiển thị logo/tên trên site hay không; có chấp thuận sử dụng logo không. |
| Tuyển dụng/liên hệ | Vị trí đang mở, email nhận CV, retention, người được xem hồ sơ và nội dung đồng ý xử lý dữ liệu. |

## 11. Rủi ro và cách giảm thiểu

| Rủi ro | Tác động | Giảm thiểu đề xuất |
|---|---|---|
| Không có Git root cho platform | Không có diff/lịch sử để kiểm chứng việc di chuyển. | Chốt bản chuẩn, sao lưu, tạo baseline version control sau khi được duyệt; không xóa source cũ khi tách. |
| SQL dump chứa nhiều tenant hoặc nội dung cũ | Có thể xuất nhầm dữ liệu doanh nghiệp khác. | Company scoping bắt buộc, read allowlist, duyệt bản ghi trước publish, dùng DB account least-privilege. |
| PHP secrets nằm trong source | Rủi ro nếu repository/bản deploy bị chia sẻ hoặc expose. | Thu hồi/rotate credential có nguy cơ; đưa secrets ra secret manager/env; rà soát access log. |
| Hai hệ thống cùng ghi một nội dung | Dữ liệu lệch, khó kiểm toán và preview/publish không nhất quán. | Chốt một writer cho từng module; chuyển module và khóa đường ghi cũ sau khi nghiệm thu. |
| CMS auth hiện tại phụ thuộc PHP/token ở browser | Khó đảm bảo RBAC/backend boundary cho website CMS mới. | Thiết kế auth server-side riêng; cookie HttpOnly/Secure/SameSite hoặc cơ chế phù hợp; kiểm tra role mọi API admin. |
| Upload R2 mới chưa triển khai | CMS có thể ghi sang SOF trong khi web đọc R2. | Migration upload riêng, verify object trước cutover; không nhúng R2 key vào FE. |
| Hồ sơ có dữ liệu cũ, sai khác hoặc nhạy cảm | Nội dung public không chính xác hoặc lộ thông tin không phù hợp. | Có người duyệt từng nhóm; loại dữ liệu cá nhân/nội bộ; giữ trạng thái chờ xác minh. |
| Ảnh scan/chứng chỉ không đọc đủ bằng text extraction | Có thể bỏ sót số hiệu/ngày/giới hạn giấy phép. | Kiểm tra trực tiếp trang scan gốc trước khi nhập CMS hoặc xuất bản. |

## 12. Tiêu chí nghiệm thu tổng thể

- FE và BE nằm trong project roots riêng, có README/env example và quy trình build độc lập.
- Public website tải dữ liệu từ Spring API; không còn dữ liệu demo/fallback trên production.
- CMS CRUD có server-side authorization, preview và workflow; draft không lọt public API.
- Hình public dùng R2 CDN; CV/tài liệu riêng tư không có URL public.
- Route/menu/CTA hoạt động; không có link rỗng; form có backend và trạng thái thành công/lỗi.
- Responsive tại các breakpoint trong đặc tả, không tràn ngang, có alt text và reduced-motion phù hợp.
- Dữ liệu dự án/thiết bị/chứng chỉ/liên hệ/PDF đã xác minh; ảnh có quyền sử dụng.
- Migration không làm mất hoặc sửa hỏng dữ liệu legacy; có backup/restore guide.
- Build/lint/typecheck/test được chạy ở phase nghiệm thu và báo cáo kết quả thực tế.

## 13. Tài liệu đã xem

- `web/docs/Dac_ta_thiet_ke_website_Phu_My_TSC_Codex.md`
- `web/docs/HO SO NANG LUC CONG TY PHU MY NĂM 2026.doc`
- `README.md`, `web/package.json`, `web/next.config.ts`, `web/src/**`
- `api/pom.xml`, `api/src/main/**`, `api/.env.example`
- `infra/nginx.conf`, `scripts/build-cms-web.ps1`
- `CMS-Web-main/App_CMS/package.json` và các module website/auth liên quan
- `CMS-Web-main/v2.des.cms.banhangonline.top` và `database/cms_tmdt_v900001.sql`
