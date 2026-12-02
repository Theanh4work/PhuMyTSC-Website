# PhuMyTSC_FE

FE repository cho website public Next.js và CMS web React. Source ban đầu được sao chép từ platform hiện có; bản gốc không bị xóa.

## Thành phần

- `apps/website`: Next.js App Router, React/TypeScript.
- `apps/admin-cms`: React/CRA CMS web, tái sử dụng source hiện tại. Không đóng gói Electron IPC/preload trong web.

Hai app có package lock và build riêng để dependency/triển khai độc lập.

## Yêu cầu local

- Node.js 24.x (theo môi trường audit Phase 0).
- npm 11.x.
- API dev mặc định ở `http://127.0.0.1:8080`.

## Website

```powershell
cd apps/website
Copy-Item .env.example .env.local
npm ci
npm run dev
```

Build/lint/typecheck:

```powershell
npm run build
npm run lint
npx tsc --noEmit
```

## CMS web

```powershell
cd apps/admin-cms
Copy-Item .env.example .env.local
npm ci
$env:PUBLIC_URL='/admin'
npm run build
```

Bản CMS web đã tách khỏi metadata/dependency đóng gói Electron; source desktop gốc vẫn được giữ riêng. Không cấu hình secret thật trong `.env.example`. CMS API đang trong giai đoạn chuyển đổi; bản build này xác nhận build độc lập, chưa đồng nghĩa đã nối CRUD website tới Spring Boot.

CMS hiện chủ yếu là JavaScript; package chưa có typecheck riêng. Chạy các test ứng dụng phù hợp (token là giá trị giả, chỉ dùng trong tiến trình test):

```powershell
$env:CI='true'
$env:REACT_APP_CHANGE_PASSWORD_TOKEN='change-password-token'
npm test -- --watchAll=false --runInBand --runTestsByPath src/services/changePasswordService.test.js src/services/excelImportService.test.js src/utils/notificationStorage.test.js
```

Các test SDK bên thứ ba chưa nằm trong gate này; source hiện có mock Jest trùng và thiếu dependency test.

## Nguyên tắc

- Public website đọc nội dung qua Spring Boot.
- CMS mới ghi dữ liệu website qua Spring Boot sau khi auth/RBAC được triển khai.
- Không đưa secret, dữ liệu cá nhân, ảnh placeholder hoặc nội dung chưa xác minh vào production.
- R2 public domain chỉ dùng cho ảnh public; CV/tài liệu riêng tư không dùng public URL.

