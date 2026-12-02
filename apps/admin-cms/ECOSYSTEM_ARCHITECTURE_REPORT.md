# Kiến trúc hệ sinh thái Web – ERP – Mobile – Desktop

> Báo cáo thiết kế dùng cho portfolio, dựa trên cấu trúc mã nguồn hiện tại. Các phần **Hiện trạng** và **Đề xuất** được tách riêng để tránh nhầm giữa tính năng đã có và tính năng nên triển khai tiếp.

- Ngày lập: 2026-09-11
- Phạm vi: Web storefront/CMS, ERP Ecommerce, backend Web 191, backend ERP 182, SOF_CARE_BE, CouchDB, mapping JSON và MySQL.
- Quy ước: không đưa token, password, email, IP nội bộ hoặc dữ liệu khách hàng thật vào ảnh public.

## 1. Tóm tắt kiến trúc

Hệ thống là một nền tảng multi-tenant: nhiều website và nhiều ứng dụng dùng chung backend, nhưng request của từng tenant được phân giải đến database riêng.

Document tài khoản trong CouchDB là nguồn cấu hình. Snapshot `couchdb182.json` được dùng để đọc nhanh trong request:

| Field | Ý nghĩa | Consumer |
|---|---|---|
| `lv007` | Database Web/CMS | Web API 191, ERP → Web sync |
| `lv670` | Database ERP | ERP backend 182, SOF_CARE_BE |
| `lv097` | Token Web | Web application |
| `lv297` | Token Mobile | Mobile application |
| `lv397` | Token Desktop | Desktop/ERP application |

Nguyên tắc cốt lõi:

1. Client gửi account/usercode và token phiên.
2. Backend xác thực identity, tenant và quyền.
3. Backend tự chọn field mapping, không tin tên database do client truyền.
4. CRUD dùng database của nghiệp vụ hiện tại.
5. Đồng bộ chéo dùng database đích và có boundary kiểm tra riêng.

## 2. Bản đồ hệ sinh thái hiện tại

```mermaid
flowchart LR
    webClient["Web storefront / CMS"]
    erpClient["ERP Ecommerce client"]
    mobileClient["Mobile application"]
    desktopClient["Desktop application"]
    api191["Web API 191\napi/v1/index.php"]
    stock191["Web sync API 191\nupdateSLTon/index.php"]
    careBe["ERP service backend\nSOF_CARE_BE"]
    erp182["ERP backend 182\nelh.com.vn/index.php"]
    mapping["Mapping snapshot\ncouchdb182.json"]
    updater["Mapping update\nconnectjson/index.php"]
    couch["CouchDB\naccount documents"]
    webDb["Tenant Web MySQL\ncms_* / web_*"]
    erpDb["Tenant ERP MySQL\nerp_*"]
    logs["Logs and requestId"]

    webClient -->|"CRUD and query"| api191
    mobileClient -->|"API requests"| api191
    desktopClient -->|"ERP requests"| careBe
    erpClient -->|"CRUD and sync commands"| careBe
    api191 -->|"resolve lv007"| mapping
    mapping --> webDb
    api191 -->|"selected ERP proxy routes"| erp182
    careBe -->|"current DB from lv670"| erpDb
    careBe -->|"syncProductData"| stock191
    stock191 -->|"resolve lv007 and update"| webDb
    stock191 -->|"stock or price when required"| erp182
    updater -->|"refresh snapshot"| couch
    updater --> mapping
    api191 -.-> logs
    careBe -.-> logs
    erp182 -.-> logs
```

### 2.1. Thành phần và trách nhiệm

| Thành phần | Trách nhiệm | Data boundary |
|---|---|---|
| Web frontend | Storefront, CMS, catalog, cart, order | Không truy cập MySQL trực tiếp |
| Web API 191 | Web API, tenant resolver, Web DB, proxy ERP | `lv007` |
| ERP frontend/client | Quản trị sản phẩm, tồn kho, giá và nghiệp vụ ERP | Gọi ERP service |
| SOF_CARE_BE | Auth, quyền, nghiệp vụ ERP và điều phối sync | `lv670` cho current ERP DB |
| ERP backend 182 | API nghiệp vụ ERP dùng chung nhiều tenant | `lv670` |
| Mapping service | Đọc CouchDB và ghi snapshot JSON | `couchdb182.json` |
| CouchDB | User document, token, database mapping | Nguồn cấu hình |
| Web MySQL | Nội dung, sản phẩm, đơn hàng storefront | Một DB Web/tenant |
| ERP MySQL | Tồn kho, giá, đơn từ hệ ERP | Một DB ERP/tenant |

## 3. Topology local và production

### 3.1. Local hiện tại

| Thành phần | URL/path đang dùng |
|---|---|
| Web API 191 | `http://localhost/PRO_ELH/api_191/api/v1/index.php` |
| Web sync API | `http://localhost/PRO_ELH/api_191/api/v1/updateSLTon/index.php` |
| Mapping JSON | `http://192.168.1.20/PRO_ELH/elh_182/elh.com.vn/connectjson/couchdb182.json` |
| CouchDB | `http://127.0.0.1:5984` hoặc CouchDB local máy 20 |
| Account test | `baotri.pro` |

### 3.2. Production dự kiến

| Thành phần | URL production |
|---|---|
| Web API 191 | `http://192.168.1.191/services/api/v1/index.php` |
| Web sync API | `http://192.168.1.191/services/api/v1/updateSLTon/index.php` |
| ERP API 182 | `http://192.168.1.182/api/webtmdt/v1/index.php` |
| Mapping JSON | `http://192.168.1.182/api/webtmdt/v1/connectjson/couchdb182.json` |
| Mapping update | `http://192.168.1.182/api/webtmdt/v1/connectjson/index.php` |

`baotri.pro` là tài khoản local, không dùng để chứng minh production mapping. Production cần account có document và mapping tương ứng trong CouchDB/snapshot production.

## 4. Contract mapping và quy tắc database

Snapshot có dạng khái niệm:

```json
{
  "erp.b900001": {
    "lv007": "cms_tmdt_v900001",
    "lv670": "erp_b_v900001_0"
  }
}
```

| Tác vụ | Field | Ý nghĩa |
|---|---|---|
| Web CRUD | `lv007` | Database Web của tenant |
| ERP CRUD | `lv670` từ document đã xác thực | Database ERP hiện tại |
| ERP Ecommerce → Web | `lv007` | Database đích để cập nhật Web |
| ERP Ecommerce → ERP | `lv670` | Database ERP hiện tại |
| Mapping update | CouchDB → JSON | Tạo snapshot mới |

Database hiện tại và database đích đồng bộ là hai khái niệm khác nhau. Thiếu `lv007` chỉ được phép làm lỗi tác vụ cross-database; không được chặn `save`, `update`, `delete` của ERP nếu `lv670` trong phiên vẫn hợp lệ.

## 5. Kiến trúc chi tiết từng ứng dụng

### 5.1. Web frontend / CMS

- Hiển thị storefront, sản phẩm, nội dung, chương trình bán hàng, giỏ hàng và đơn hàng.
- Gửi `account`, token phiên, `table`, `func` và payload nghiệp vụ.
- Không tự chọn tên database.
- Không chứa credential CouchDB/MySQL.

```mermaid
sequenceDiagram
    participant visitor as Web user
    participant frontend as Web frontend
    participant api as Web API 191
    participant map as Mapping JSON
    participant db as Tenant Web DB
    visitor->>frontend: Thao tác giao diện
    frontend->>api: POST table, func, account, token
    api->>api: Authenticate and authorize
    api->>map: Resolve account
    map-->>api: lv007
    api->>db: Query or transaction
    db-->>api: Result
    api-->>frontend: JSON response
    frontend-->>visitor: Render result
```

### 5.2. Web backend 191

Các lớp chính đang thể hiện trong mã nguồn:

- `api/v1/index.php`: entrypoint, method/token check và dispatch.
- `sof/config.php`: tenant resolver, Web DB connection, mapping reader, endpoint config.
- `sof/web_dispatcher.php`: dispatch Web request.
- `sof/erp_proxy.php`: proxy các route thuộc ERP.
- `updateSLTon/index.php`: endpoint riêng cho product/stock/price sync.

Web backend phải lấy `lv007` từ mapping dựa trên account đã xác minh; client không được truyền `database` để ép kết nối.

### 5.3. ERP frontend, Mobile và Desktop

Các client dùng chung contract API nhưng có token theo ứng dụng:

| Client | Token mapping | Nhóm nghiệp vụ |
|---|---|---|
| Web | `lv097` | Storefront/CMS |
| Mobile | `lv297` | Mobile commerce/operation |
| Desktop ERP | `lv397` | Quản trị ERP |

Nên gắn token với application identity và account đã xác thực, không chỉ kiểm tra một chuỗi token cố định.

### 5.4. SOF_CARE_BE

- `services.sof.vn/index.php`: entrypoint và điều hướng request.
- `clsall/product_sync.php`: lớp `SofProductSync`, chỉ xử lý cross-database sync.
- `checksc.php`: xác thực, quyền và `lv670` của phiên ERP hiện tại.
- `config.php`: endpoint và kết nối database.

Luồng `save/update/delete` chỉ dùng `lv670` của authenticated CouchDB document. Lớp sync mới đọc `lv007` từ mapping khi `func` là `syncProductData`, `viewProductSyncLogs` hoặc `restoreProductSync`.

### 5.5. ERP backend 182

- Nhận request ERP trực tiếp hoặc request Web proxy.
- Kiểm tra service token, account và quyền.
- Chọn database ERP từ `lv670`.
- Xử lý tồn kho, giá, đơn hàng, nhân sự và dữ liệu quản trị.

```mermaid
flowchart LR
    erpUser["ERP client"] --> service["SOF_CARE_BE"]
    service --> auth["Validate token and rights"]
    auth -->|"valid"| document["Authenticated account document"]
    document --> dbField["Read lv670"]
    dbField --> erpDb["Current tenant ERP DB"]
    auth -->|"invalid"| authError["401 or 403 JSON"]
    document -->|"missing lv670"| dbError["503 current_database_unavailable"]
```

### 5.6. Mapping update service

`connectjson/index.php` là endpoint quản trị cập nhật snapshot:

1. Kiểm tra HTTP method.
2. Kiểm tra internal service token.
3. Đọc user documents từ CouchDB.
4. Lấy các field cần thiết, đặc biệt `lv001`, `lv007`, `lv670`.
5. Validate account và database name.
6. Ghi `couchdb182.json`.
7. Trả về số lượng record và trạng thái.

```mermaid
flowchart TD
    admin["Admin or scheduled job"] --> updateApi["connectjson/index.php"]
    updateApi --> tokenCheck["Validate service token"]
    tokenCheck -->|"invalid"| reject["401 JSON"]
    tokenCheck -->|"valid"| couchQuery["Query CouchDB documents"]
    couchQuery --> normalize["Normalize mapping fields"]
    normalize --> validate["Validate account and DB names"]
    validate -->|"invalid record"| report["Skip or report invalid record"]
    validate -->|"valid"| atomicWrite["Atomic write JSON snapshot"]
    atomicWrite --> ready["Backends read new snapshot"]
    couchQuery -->|"timeout or failure"| keepOld["Keep last valid snapshot"]
```

## 6. Luồng ERP → Web sync

```mermaid
sequenceDiagram
    participant erp as ERP client
    participant care as SOF_CARE_BE
    participant map as Mapping JSON
    participant webSync as Web updateSLTon API
    participant webDb as Web DB
    participant erpApi as ERP backend 182
    erp->>care: syncProductData(productCodes, flags)
    care->>care: Authenticate and authorize
    care->>care: Identify ERP account
    care->>map: Resolve lv007 for cross-database task
    alt mapping valid
        map-->>care: Web database mapping
        care->>webSync: POST account, flags and requestId
        webSync->>map: Resolve lv007 at destination boundary
        map-->>webSync: Tenant Web DB
        webSync->>webDb: Read or update product data
        opt stock or price is requested
            webSync->>erpApi: Read ERP values
            erpApi-->>webSync: Stock or price data
        end
        webDb-->>webSync: Commit result
        webSync-->>care: JSON result
        care-->>erp: success and requestId
    else mapping missing
        map-->>care: account_mapping_invalid
        care-->>erp: 404 or 503 JSON
    end
```

Payload đề xuất:

```json
{
  "table": "Dt_SanPham",
  "func": "syncProductData",
  "scope": "selected",
  "productCodes": ["PRODUCT-CODE"],
  "syncStock": false,
  "syncPrice": false,
  "syncImage": true
}
```

`database`, `lv007` và `lv670` không nên do client truyền. Backend tự phân giải để tránh tenant spoofing.

## 7. Luồng true/false và edge cases

```mermaid
flowchart TD
    request["Incoming request"] --> method["Method allowed?"]
    method -->|"no"| e405["405 method_not_allowed"]
    method -->|"yes"| token["Token valid?"]
    token -->|"no"| e401["401 invalid_session"]
    token -->|"yes"| payload["Payload valid?"]
    payload -->|"no"| e422["422 invalid_payload"]
    payload -->|"yes"| taskType["Cross-database sync?"]
    taskType -->|"no, CRUD"| currentDb["Read lv670 from authenticated document"]
    currentDb -->|"missing"| e503Current["503 current_database_unavailable"]
    currentDb -->|"present"| rights["Check table and function rights"]
    taskType -->|"yes"| mappingRead["Read required mapping field"]
    mappingRead -->|"unavailable"| e503Map["503 mapping_service_unavailable"]
    mappingRead -->|"account absent"| e404Account["404 account_mapping_invalid"]
    mappingRead -->|"field absent"| e422Map["422 mapping_incomplete"]
    mappingRead -->|"valid"| rights
    rights -->|"denied"| e403["403 forbidden"]
    rights -->|"allowed"| dbConnect["Connect selected database"]
    dbConnect -->|"failed"| e503Db["503 database_unavailable"]
    dbConnect -->|"success"| operation["Execute transaction"]
    operation -->|"upstream timeout"| e504["504 upstream_timeout"]
    operation -->|"success"| ok["200 success JSON"]
```

| Tình huống | HTTP | Mã lỗi | Phạm vi ảnh hưởng |
|---|---:|---|---|
| Thiếu hoặc sai token | 401 | `invalid_session` | Request hiện tại |
| Không có quyền | 403 | `forbidden` | Nghiệp vụ hiện tại |
| Payload sai | 422 | `invalid_payload` | Request hiện tại |
| Account không có mapping | 404 | `account_mapping_invalid` | Tác vụ cần mapping |
| Thiếu `lv007` | 422 | `mapping_incomplete` | ERP → Web |
| JSON/CouchDB unavailable | 503 | `mapping_service_unavailable` | Không chặn CRUD dùng `lv670` |
| Thiếu `lv670` | 503 | `current_database_unavailable` | Không chạy được ERP CRUD |
| MySQL connection failure | 503 | `database_unavailable` | Tenant/request hiện tại |
| Upstream trả HTML/non-JSON | 502 | `upstream_invalid_response` | Tác vụ sync |
| Upstream timeout | 504 | `upstream_timeout` | Retry nếu idempotent |

## 8. Bảo mật và ranh giới tin cậy

```mermaid
flowchart LR
    publicZone["Public clients"] --> gateway["HTTPS API gateway"]
    gateway --> webZone["Web API zone"]
    gateway --> erpZone["ERP service zone"]
    webZone --> mappingZone["Internal mapping zone"]
    erpZone --> mappingZone
    mappingZone --> couchZone["Private CouchDB zone"]
    webZone --> webData["Web MySQL zone"]
    erpZone --> erpData["ERP MySQL zone"]
```

### Kiểm soát bắt buộc

- Dùng HTTPS cho production.
- Tách token Web, Mobile, Desktop, internal service token và CouchDB credential.
- Dùng `hash_equals()` khi so sánh token.
- Token của client phải gắn với account, application type và quyền.
- Không cho client truyền trực tiếp tên database.
- Validate usercode và database name bằng allowlist.
- Không mở CouchDB ra Internet.
- Endpoint cập nhật JSON chỉ cho phép method cần thiết, internal token và IP allowlist.
- Không dùng `Access-Control-Allow-Origin: *` cùng `Allow-Credentials: true` trong production.
- Không log token, password, full authorization header hoặc dữ liệu cá nhân.
- Giới hạn request size, batch `productCodes`, timeout và rate.
- Dùng `requestId` xuyên suốt Client → SOF_CARE_BE → API 191 → API 182.

### Rủi ro hiện trạng

1. URL local/production còn được chuyển bằng comment trong PHP, dễ upload nhầm môi trường.
2. Một số secret còn hard-code hoặc có fallback; cần rotate trước production.
3. JSON snapshot cần atomic write, version và rollback để tránh đọc file đang ghi.
4. Sync đồng bộ qua HTTP request dài khó retry và dễ timeout với batch ảnh lớn.
5. Nếu chỉ tin `usercode` mà không ràng buộc token/tenant đã xác thực, có nguy cơ giả mạo tenant.

## 9. Đánh giá kiến trúc

### Ưu điểm

- Tách Web DB và ERP DB theo tenant.
- Thêm tenant không cần hard-code database trong từng nghiệp vụ.
- Snapshot JSON giảm truy vấn CouchDB trong request thường.
- Backend đích có thể xác minh lại account/mapping.
- CRUD ERP được cô lập khỏi lỗi `lv007` của cross-database sync.
- Một contract có thể phục vụ Web, Mobile và Desktop.

### Hạn chế

- Snapshot là điểm phụ thuộc tập trung và cần refresh/rollback.
- HTTP synchronous sync chưa phù hợp với batch lớn.
- Hard-code URL/token làm tăng rủi ro khi deploy.
- Nhiều route legacy làm tăng chi phí regression test.
- Chưa thể hiện đầy đủ queue, dead-letter queue và dashboard job.

## 10. Đề xuất triển khai production

### Giai đoạn 1 – Ổn định

- Tách file cấu hình local/staging/production.
- Chuyển production sang HTTPS và private network giữa 191, 182, mapping service.
- Chuẩn hóa response lỗi và `requestId`.
- Thêm health check cho CouchDB, JSON, Web DB và ERP DB.
- Kiểm thử account có/không `lv007`, có/không `lv670`, và đủ ba loại token.
- Có bước kiểm tra deploy để chặn URL local còn active.

### Giai đoạn 2 – Mapping bền vững

```mermaid
flowchart LR
    couchSource["CouchDB source"] --> refreshJob["Refresh job"]
    refreshJob --> validator["Schema validator"]
    validator --> snapshot["Versioned JSON snapshot"]
    snapshot --> cache["Backend local cache"]
    cache --> webResolver["Web resolver"]
    cache --> erpResolver["ERP resolver"]
    validator --> audit["Audit report"]
```

- Refresh định kỳ hoặc theo lệnh admin, không gọi CouchDB mỗi request.
- Snapshot có `version`, `generated_at`, `source_revision`, checksum.
- Khi refresh lỗi, giữ snapshot hợp lệ gần nhất.
- Ghi file tạm rồi `rename()` atomically.
- Giữ backup và cho phép rollback.

### Giai đoạn 3 – Async sync

- API nhận lệnh và trả `jobId`.
- Worker xử lý từng tenant/product batch.
- Retry exponential backoff và dead-letter queue.
- Idempotency key theo `tenant + operation + product + version`.
- UI ERP xem tiến độ, lỗi, retry và restore.

### Giai đoạn 4 – Observability

- Structured JSON logs.
- Metrics: request count, latency, mapping hit/miss, sync success/failure, retry count.
- Alert khi mapping stale, CouchDB lỗi, tỷ lệ 5xx tăng hoặc queue tồn đọng.
- Dashboard theo tenant nhưng không hiển thị credential.

## 11. Bộ hình ảnh nên chụp cho portfolio

Mạch kể chuyện nên là: **bài toán → kiến trúc → trải nghiệm → đồng bộ → độ tin cậy → kết quả**.

| STT | Hình nên chụp | Mục tiêu | Kích thước gợi ý |
|---:|---|---|---|
| 1 | Hero ecosystem diagram | Tóm tắt Web, ERP, Mobile, Desktop, API, DB, CouchDB | 16:9, 2400×1350 |
| 2 | Tenant resolution diagram | `usercode → mapping → lv007/lv670 → database` | 16:9 |
| 3 | Web storefront | Chất lượng UI và trải nghiệm khách hàng | 16:9 |
| 4 | CMS/product management | Quản lý sản phẩm, ảnh, giá, tồn kho | 16:9 |
| 5 | ERP dashboard | Quản trị, KPI, tồn kho hoặc đơn hàng | 16:9 |
| 6 | Sync flow | ERP Ecommerce → SOF_CARE_BE → Web API → Web DB | 16:9 |
| 7 | Sync operation screen | Scope, productCodes, image/price/stock, trạng thái | 16:9 |
| 8 | Mobile app | Cùng dữ liệu hoặc cùng tenant trên mobile | 9:16 |
| 9 | Desktop ERP | Nghiệp vụ quản trị chuyên sâu | 16:9 |
| 10 | Postman/API proof | Request/response thành công, `requestId`, token đã che | 16:9 |
| 11 | Mapping snapshot | `lv007`, `lv670`, account đã ẩn danh | 4:3 |
| 12 | CouchDB document | Document minh họa, che credential và revision | 4:3 |
| 13 | Error handling | 401, 403, 404, 503 và isolation CRUD/sync | 16:9 |
| 14 | Logs/observability | Correlation ID, latency, upstream status | 16:9 |
| 15 | Code architecture | `services.sof.vn`, `clsall`, `sof`, `connectjson` | 4:3 |
| 16 | Responsive collage | Desktop, tablet, mobile | 16:9 |
| 17 | Before/after | Hard-code mapping và dynamic mapping | 16:9 |
| 18 | Deployment topology | Local/staging/production đã ẩn hạ tầng nhạy cảm | 16:9 |

### Nếu chỉ chụp 6 hình

1. Hero ecosystem diagram.
2. Web storefront/CMS.
3. ERP dashboard.
4. Sync UI kèm flow ERP → Web.
5. Postman response và mapping đã redact.
6. Logs/error handling có `requestId`.

### Quy tắc ảnh public

- Che token, password, email, IP nội bộ và dữ liệu người dùng.
- Đổi account thật thành `tenant.demo`.
- Không hiển thị URL quản trị CouchDB thật.
- Ghi rõ ảnh nào là local demo và ảnh nào là production.
- Dùng cùng palette, icon và tên node giữa sơ đồ và screenshot.

## 12. Kết luận

Kiến trúc phù hợp là **multi-tenant mapping snapshot với ranh giới Web/ERP rõ ràng**:

- Web backend dùng `lv007` cho Web database.
- ERP backend/service dùng `lv670` cho database ERP hiện tại.
- `SOF_CARE_BE` điều phối đồng bộ trong `clsall`, không để lỗi mapping chặn CRUD.
- CouchDB là nguồn cấu hình; JSON là snapshot đọc nhanh.
- Production nên bổ sung HTTPS, secret management, atomic/versioned snapshot, retry, idempotency và observability.

Điểm nổi bật nên nhấn mạnh trong portfolio là khả năng giải quyết đồng thời bài toán multi-tenant, nhiều client, định tuyến database, cô lập nghiệp vụ và đồng bộ có kiểm soát giữa nhiều backend.

## Phụ lục – File tham chiếu

- `SOF_CARE_BE/services.sof.vn/index.php` – entrypoint và dispatcher.
- `SOF_CARE_BE/clsall/product_sync.php` – lớp điều phối đồng bộ.
- `SOF_CARE_BE/checksc.php` – auth, quyền và database phiên ERP.
- `PRO_ELH/api_191/api/v1/index.php` – Web API entrypoint.
- `PRO_ELH/api_191/api/v1/sof/config.php` – Web resolver và kết nối.
- `PRO_ELH/api_191/api/v1/updateSLTon/index.php` – Web sync endpoint.
- `PRO_ELH/elh_182/elh.com.vn/index.php` – ERP entrypoint.
- `PRO_ELH/elh_182/elh.com.vn/sof/config.php` – ERP resolver.
- `PRO_ELH/elh_182/elh.com.vn/connectjson/index.php` – mapping update endpoint.
- `PRO_ELH/elh_182/elh.com.vn/connectjson/couchdb.php` – CouchDB reader/writer.
- `PRO_ELH/elh_182/elh.com.vn/connectjson/couchdb182.json` – mapping snapshot.

## Phụ lục B – Prompt pack để vẽ thiết kế hệ thống

Phần này chứa các prompt có thể copy trực tiếp vào công cụ AI vẽ sơ đồ, Figma, FigJam hoặc công cụ sinh Mermaid. Mỗi prompt đều yêu cầu giữ đúng dữ liệu hệ thống, không tự tạo thêm service hoặc connection chưa được xác nhận.

### B.1. Prompt nền dùng chung

```text
Bạn là một Solution Architect và Information Designer. Hãy vẽ sơ đồ kiến trúc cho hệ sinh thái Web – ERP – Mobile – Desktop theo đúng dữ liệu được cung cấp.

Nguyên tắc bắt buộc:
- Không tự bịa thêm service, database, queue, vendor hoặc luồng dữ liệu.
- Phân biệt rõ hiện trạng và kiến trúc đề xuất.
- Dùng tên dễ đọc cho người không trực tiếp viết code.
- Thể hiện ranh giới giữa client, API/gateway, service, datastore và external system.
- Chỉ hiển thị tên database dạng mẫu như cms_tmdt_v900001 và erp_b_v900001_0; không hiển thị password, token thật, email thật hoặc IP nhạy cảm.
- Ghi chú rõ lv007 là database Web và lv670 là database ERP.
- Không để client truyền trực tiếp tên database; backend tự phân giải từ account đã xác thực.
- Hiển thị hướng mũi tên, giao thức hoặc loại request ở các đường kết nối quan trọng.
- Nếu thông tin chưa có trong dữ liệu nguồn, đánh dấu “Cần xác nhận” thay vì suy đoán.
- Tạo chú giải cho màu sắc, đường liền, đường nét đứt và vùng tin cậy.

Kết quả cần có:
1. Sơ đồ chính.
2. Chú giải.
3. Danh sách giả định.
4. Danh sách thông tin còn thiếu.
5. Mô tả ngắn cách dùng sơ đồ trong portfolio.
```

### B.2. Prompt bản đồ tổng thể hệ sinh thái

```text
Dựa trên prompt nền, vẽ một architecture overview theo bố cục trái sang phải với 5 lane:

1. Client: Web storefront/CMS, ERP Ecommerce, Mobile app, Desktop app.
2. Gateway/API: Web API 191, ERP API 182, Web sync API updateSLTon.
3. Core services: SOF_CARE_BE, Web dispatcher, ERP dispatcher, Mapping update service.
4. Datastore: Web MySQL databases, ERP MySQL databases, CouchDB, couchdb182.json.
5. Operations: logs, requestId, health check và audit.

Thể hiện các luồng:
- Web client gọi Web API 191 cho CRUD và query.
- ERP client gọi SOF_CARE_BE cho CRUD ERP.
- SOF_CARE_BE gọi Web updateSLTon cho syncProductData.
- Web API 191 và Web sync API phân giải lv007.
- ERP backend hoặc SOF_CARE_BE dùng lv670 cho database ERP hiện tại.
- Mapping update service đọc CouchDB và ghi snapshot JSON.
- API 191, SOF_CARE_BE và ERP API ghi log có correlation requestId.

Dùng màu xanh cho client, xanh dương cho API, tím cho core service, vàng cho mapping, xám cho database và đỏ nhạt cho error/blocked path. Không vẽ credential hoặc secret.
```

### B.3. Prompt sơ đồ multi-tenant database resolution

```text
Vẽ một sơ đồ giải thích cơ chế multi-tenant database resolution.

Trung tâm sơ đồ là request chứa usercode/account và token đã xác thực. Tạo hai nhánh:

Nhánh Web:
usercode → authenticate → lookup mapping → đọc lv007 → validate database name → kết nối cms_tmdt_v900001 → trả JSON.

Nhánh ERP:
token/session → authenticated CouchDB document → đọc lv670 → validate database name → kết nối erp_b_v900001_0 → thực hiện CRUD → trả JSON.

Nhánh cross-database sync:
ERP account → kiểm tra lv007 trong lớp sync → gọi Web API → Web backend tự resolve lại lv007 → cập nhật Web DB.

Thể hiện rõ:
- lv007 không thay thế lv670.
- Database name do backend sinh ra, không lấy nguyên văn từ client.
- Thiếu lv007 chỉ lỗi sync.
- Thiếu lv670 mới ảnh hưởng ERP CRUD.
- Không gọi CouchDB trực tiếp trong mỗi request thông thường; JSON là snapshot đọc nhanh.
```

### B.4. Prompt architecture diagram cho FigJam/Mermaid

```text
Hãy chuyển kiến trúc sau thành Mermaid architecture flowchart để import vào FigJam.

Yêu cầu kỹ thuật:
- Dùng flowchart LR.
- Mọi node phải nằm trong một subgraph có một trong các nhóm: client, gateway, service, datastore, external hoặc async.
- Node ID dùng camelCase, không dùng khoảng trắng, dấu gạch dưới hoặc từ khóa end.
- Mỗi edge quan trọng có label ngắn 1–4 từ.
- Edge từ client đến gateway, gateway đến service, service đến datastore.
- Edge đến external hoặc async dùng nét đứt.
- Không tạo cycle gây nhầm; luồng quay về dùng nhãn response hoặc backward flow phù hợp.
- Không vượt quá khoảng 20 node; nếu nhiều hơn, chia thành sơ đồ con.

Dữ liệu hệ thống:
- Client: Web frontend, ERP Ecommerce, Mobile, Desktop.
- Gateway/API: Web API 191, ERP API 182, Web sync API.
- Service: SOF_CARE_BE, mapping update service.
- Datastore: Web MySQL, ERP MySQL, CouchDB, JSON snapshot.
- Luồng ERP → Web: SOF_CARE_BE → Web sync API → Web DB.
```

### B.5. Prompt sequence diagram cho Web CRUD

```text
Vẽ sequence diagram cho một request Web CRUD thành công.

Participants theo thứ tự:
Web User, Web Frontend, Web API 191, Auth Layer, Mapping Resolver, Web MySQL.

Luồng:
1. User thao tác trên màn hình.
2. Frontend gửi POST gồm table, func, account và token.
3. API kiểm tra method và token.
4. Auth Layer xác minh account/tenant.
5. Mapping Resolver tìm account và lấy lv007.
6. API validate database name và tạo connection tới Web MySQL.
7. Dispatcher gọi DAO/handler tương ứng.
8. Database trả kết quả transaction.
9. API trả JSON có success, data hoặc error và requestId.
10. Frontend cập nhật UI.

Thêm một nhánh lỗi ngắn cho token không hợp lệ và mapping không tồn tại. Không hiển thị password hoặc tên database thật của khách hàng.
```

### B.6. Prompt sequence diagram cho ERP CRUD

```text
Vẽ sequence diagram cho ERP Ecommerce thực hiện func=save trên database hiện tại.

Participants: ERP Client, SOF_CARE_BE index, checksc.php, CouchDB Auth, ERP MySQL, Response.

Hãy nhấn mạnh rằng:
- index.php chỉ route request.
- checksc.php xác thực token và quyền.
- Database hiện tại lấy từ lv670 trong authenticated user document.
- Luồng save không gọi mapping JSON central để tìm lv007.
- Nếu lv007 thiếu, save vẫn không bị ảnh hưởng.
- Nếu lv670 thiếu, trả current_database_unavailable.
- Không cho client truyền database name để override.

Tạo hai nhánh: success transaction và failure do auth/database. Hiển thị HTTP status và requestId ở response.
```

### B.7. Prompt sequence diagram cho ERP → Web product sync

```text
Vẽ sequence diagram chi tiết cho func=syncProductData với scope=selected.

Participants: ERP App, SOF_CARE_BE, SofProductSync class, Mapping JSON, Web updateSLTon API 191, Web DB, ERP API 182, Log Service.

Payload gồm:
table=Dt_SanPham, func=syncProductData, scope=selected, productCodes, syncStock, syncPrice, syncImage.

Luồng thành công:
1. ERP App gửi request.
2. SOF_CARE_BE xác thực token/quyền.
3. SofProductSync chuẩn hóa productCodes và flags.
4. Lấy account từ authenticated context.
5. Đọc lv007 để kiểm tra database Web đích.
6. Gọi Web updateSLTon bằng account và requestId.
7. Web backend resolve lại lv007 ở boundary đích.
8. Web DB đọc/cập nhật sản phẩm.
9. Nếu cần stock/price, gọi ERP API 182.
10. Ghi log và trả kết quả.

Tạo các nhánh lỗi: account thiếu mapping, JSON unavailable, Web API trả non-JSON, timeout, database error. Chỉ đánh dấu tác vụ sync thất bại; không lan lỗi sang ERP CRUD.
```

### B.8. Prompt flowchart cho mapping update CouchDB → JSON

```text
Vẽ flowchart cho quy trình cập nhật snapshot mapping.

Start → nhận request admin hoặc scheduled job → kiểm tra HTTP method → kiểm tra internal service token → kết nối CouchDB → đọc document type lv_lv0066 → lấy lv001, lv007, lv670 → validate account và database name → loại record lỗi hoặc ghi audit → ghi file tạm → atomic rename thành couchdb182.json → trả total/version/generated_at.

Các nhánh bắt buộc:
- Sai method → 405.
- Sai token → 401.
- CouchDB timeout → 503 và giữ snapshot cũ.
- JSON parse lỗi → 500/503 và không ghi đè snapshot hợp lệ.
- Thiếu lv007/lv670 → báo record invalid.
- Ghi file thất bại → rollback hoặc giữ file cũ.

Thể hiện lock, backup, checksum và audit log là các đề xuất production.
```

### B.9. Prompt decision tree cho true/false và edge case

```text
Vẽ decision tree cho một request trong hệ sinh thái.

Các câu hỏi theo thứ tự:
1. HTTP method có được phép không?
2. Token có tồn tại và hợp lệ không?
3. Account có gắn với token/tenant không?
4. Payload có đúng schema không?
5. Đây là CRUD nội bộ hay cross-database sync?
6. Nếu CRUD: authenticated document có lv670 không?
7. Nếu sync: mapping có account không?
8. Mapping có lv007/lv670 cần thiết không?
9. Database name có qua allowlist không?
10. Database có kết nối được không?
11. Upstream có trả JSON hợp lệ không?
12. Transaction có thành công không?

Gắn kết quả cho từng nhánh: 200, 401, 403, 404, 422, 502, 503, 504. Dùng màu xanh cho success, đỏ cho reject/failure, vàng cho retry hoặc pending.
```

### B.10. Prompt sơ đồ bảo mật và trust boundary

```text
Vẽ security architecture diagram với các vùng:

1. Public client zone: Web, Mobile, Desktop, ERP client.
2. Edge zone: HTTPS reverse proxy/API gateway, rate limit, CORS policy.
3. Web API zone: Web API 191 và updateSLTon.
4. ERP service zone: SOF_CARE_BE và ERP API 182.
5. Mapping zone: connectjson update endpoint và JSON snapshot.
6. Private data zone: CouchDB, Web MySQL, ERP MySQL.

Thể hiện các control:
- application token theo lv097/lv297/lv397.
- internal service token giữa backend.
- CouchDB Basic Auth chỉ ở server-side.
- IP allowlist cho mapping update.
- database name allowlist.
- audit log và requestId.
- không log secret.
- không cho client override database.

Đánh dấu những điểm đang là risk trong hiện trạng: HTTP nội bộ, wildcard CORS, secret hard-code, direct JSON URL và synchronous sync.
```

### B.11. Prompt deployment topology local/staging/production

```text
Vẽ deployment topology với ba môi trường: Local, Staging và Production.

Local:
- máy 20: mapping JSON/CouchDB local và Web API local.
- tài khoản demo baotri.pro.

Production:
- máy 191: Web API và updateSLTon.
- máy 182: ERP API, mapping JSON, CouchDB và database services.

Thể hiện URL bằng tên logic thay vì IP public thật: web-api-191, erp-api-182, mapping-service-182. Dùng mũi tên cho network flow, dấu khóa cho private network và ghi chú “Cần HTTPS production”.

Không gộp local account baotri.pro vào production tenant. Ghi rõ local mapping và production mapping là hai snapshot khác nhau.
```

### B.12. Prompt data lineage cho một sản phẩm

```text
Vẽ data lineage cho product code từ lúc tạo trong ERP đến lúc hiển thị trên Web.

Luồng:
ERP UI → SOF_CARE_BE → ERP DB (nguồn sản phẩm) → syncProductData → Mapping lv007 → Web API 191 → Web DB wb_lv0006/Dt_SanPham → Web storefront.

Thể hiện riêng các thuộc tính:
- product identity/code.
- product content and image.
- selling price.
- stock quantity.
- sync timestamp.
- requestId/jobId.

Chỉ ra system of record:
- ERP là nguồn ưu tiên cho stock/price theo chính sách sync.
- Web là nơi phục vụ nội dung storefront.
- Mapping service là nguồn định tuyến, không phải nguồn dữ liệu nghiệp vụ.
```

### B.13. Prompt ERD/data model tối giản

```text
Vẽ ERD logic, không cần liệt kê toàn bộ bảng legacy.

Entities:
- TenantAccount: usercode/lv001, website, status.
- DatabaseMapping: lv007 web database, lv670 ERP database, version, updatedAt.
- ApplicationCredential: applicationType, tokenField lv097/lv297/lv397, scope.
- Product: productCode, name, image, price, stock.
- SyncJob: jobId, tenant, scope, flags, status, requestId, createdAt.
- SyncLog: jobId, productCode, source, target, result, errorCode.

Relationships:
- TenantAccount owns one logical DatabaseMapping.
- TenantAccount has multiple ApplicationCredential records.
- TenantAccount owns many Products through its databases.
- SyncJob belongs to TenantAccount and has many SyncLog records.

Đánh dấu đây là logical model đề xuất, không khẳng định các entity này đã tồn tại thành bảng riêng trong mã nguồn.
```

### B.14. Prompt observability và incident flow

```text
Vẽ observability architecture cho một sync request.

Trace bắt đầu từ ERP client với requestId, đi qua SOF_CARE_BE, mapping resolver, Web updateSLTon, Web DB và ERP API 182 nếu cần.

Mỗi node ghi:
- timestamp.
- HTTP status.
- latency.
- account đã mask.
- operation/function.
- result code.

Tạo dashboard gồm:
- request success rate.
- sync success/failure rate.
- mapping hit/miss.
- upstream timeout.
- database connection failure.
- stale snapshot age.

Không ghi token/password. Vẽ cả cảnh báo khi 5xx tăng, CouchDB unavailable hoặc snapshot quá cũ.
```

### B.15. Prompt màn hình dashboard điều phối đồng bộ

```text
Thiết kế một màn hình ERP “Product Synchronization Center”.

Bố cục:
- Header: tenant hiện tại, account đã mask, môi trường và trạng thái kết nối.
- Filter: thời gian, scope all/selected, trạng thái, product code.
- Action panel: chọn sản phẩm, syncImage, syncPrice, syncStock.
- Summary cards: total jobs, success, failed, retrying, mapping errors.
- Main table: jobId, requestId, product count, source DB label, target Web DB label, startedAt, duration, status.
- Detail drawer: timeline request qua SOF_CARE_BE → Web API, response code, error code, retry/restore action.

Không hiển thị password, token hoặc database credential. Tên database chỉ dùng tên đã mask hoặc logical label.
Tạo các state: empty, loading, success, partial failure, permission denied, mapping unavailable và timeout.
```

### B.16. Prompt portfolio case-study board

```text
Tạo một portfolio case-study board khổ ngang 16:9 gồm 7 frame theo thứ tự:

1. Problem: nhiều ứng dụng, nhiều tenant, nhiều database.
2. Ecosystem: Web, ERP, Mobile, Desktop và hai backend.
3. Resolution: usercode → lv007/lv670.
4. Product experience: Web storefront, CMS và ERP dashboard.
5. Sync proof: ERP → SOF_CARE_BE → Web API → Web DB.
6. Reliability: auth, isolation CRUD, error handling, requestId, logs.
7. Outcome: giảm hard-code mapping, thêm tenant dễ hơn, giảm ảnh hưởng dây chuyền.

Visual style: nền sáng, typography rõ, màu xanh cho Web, tím cho ERP, vàng cho mapping, xám cho datastore, đỏ nhạt cho lỗi. Mỗi frame có title, subtitle, một sơ đồ hoặc screenshot và một caption ngắn.

Tất cả dữ liệu nhạy cảm phải được redact. Không dùng screenshot chứa token thật, password, IP nội bộ hoặc thông tin khách hàng.
```

### B.17. Prompt kiểm tra chất lượng bản vẽ

```text
Hãy review bản vẽ kiến trúc này như một Principal Architect.

Kiểm tra:
- Có node nào không có owner hoặc trách nhiệm không?
- Có mũi tên nào đi sai hướng không?
- Có client nào truy cập database trực tiếp không?
- Có chỗ nào client được tự truyền database name không?
- lv007 và lv670 có bị dùng lẫn không?
- CRUD có bị phụ thuộc vào mapping cross-database không?
- Có đường đồng bộ Web → ERP chưa được xác nhận không?
- Có retry nhưng không có idempotency không?
- Có request nào không có requestId không?
- Có secret hoặc dữ liệu PII trên sơ đồ không?
- Có thể tách sơ đồ lớn thành các sơ đồ nhỏ hơn không?

Trả kết quả theo ba mức: Critical, Needs clarification, Good. Với mỗi lỗi, nêu node/edge cụ thể và đề xuất sửa.
```

### B.18. Cách dùng prompt theo mục tiêu

| Mục tiêu | Prompt nên dùng |
|---|---|
| Một ảnh hero giới thiệu toàn hệ thống | B.2 + B.1 |
| Sơ đồ editable trong FigJam | B.4 + B.1 |
| Giải thích request Web | B.5 |
| Giải thích CRUD ERP không bị sync ảnh hưởng | B.6 |
| Giải thích đồng bộ sản phẩm | B.7 |
| Giải thích mapping động | B.8 + B.3 |
| Trình bày security | B.10 |
| Chuẩn bị production diagram | B.11 + B.14 |
| Thiết kế UI cho portfolio | B.15 + B.16 |
| Kiểm tra bản vẽ trước khi public | B.17 |

### B.19. Dữ liệu cần cung cấp thêm trước khi sinh bản vẽ production

Để sơ đồ production chính xác hơn, cần xác nhận:

- Có API gateway/reverse proxy nào đứng trước máy 191 và 182 không?
- Web API 191 có thực sự proxy toàn bộ route ERP hay chỉ một nhóm route?
- CouchDB production đặt trên máy 182 hay một host riêng?
- Mapping JSON được refresh thủ công, cron hay CI/CD?
- Có queue/worker hay toàn bộ sync vẫn chạy synchronous HTTP?
- Web và ERP MySQL có backup, replica hoặc failover không?
- Token `lv097`, `lv297`, `lv397` đã được kiểm tra theo application type chưa?
- Có SLA, batch limit, retry policy và retention log chính thức chưa?

Nếu chưa có câu trả lời, bản vẽ phải ghi “Cần xác nhận” thay vì vẽ như một tính năng đã hoàn thiện.
