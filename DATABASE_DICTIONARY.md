# Từ điển dữ liệu (Data Dictionary) — Đại Kinh Bắc

> Căn cứ: toàn bộ migration tại `backend/drizzle/0000_analytics.sql` → `backend/drizzle/0015_cluster_demo_batches.sql` (16 tệp, áp dụng tuần tự). Cấu trúc dưới đây là cấu trúc **cuối cùng sau khi áp dụng toàn bộ migration**, không phải cấu trúc của riêng migration khởi tạo. Mỗi bảng ghi rõ migration đã tạo/sửa bảng đó.
>
> Quy ước đọc cột **"Độ dài"**: SQLite/D1 không ép buộc độ dài tối đa cho `TEXT`/`INTEGER`/`REAL` ở tầng CSDL (khai báo độ dài như `VARCHAR(50)` chỉ là "type affinity", SQLite không chặn chèn chuỗi dài hơn). Vì vậy cột này ghi "Không giới hạn (SQLite)" trừ khi có giới hạn xác nhận được ở tầng ứng dụng (`backend/business.js`, qua hàm `asText(value, N)`); khi đó ghi rõ số N và trích dẫn dòng.
>
> Quy ước đọc cột **"Khóa"**: `PK` = khóa chính (một cột hoặc một phần của khóa chính ghép); `FK` = có `REFERENCES` tới bảng khác trong câu lệnh SQL (ràng buộc ở CSDL); nếu một cột về nghiệp vụ là tham chiếu nhưng SQL **không** có `REFERENCES`, cột "Ràng buộc" sẽ ghi rõ "Không FK — chỉ xử lý ở mã nguồn".

## Nhóm A — Tài khoản & phân quyền

### A1. `dkb_accounts`
Nguồn: tạo ở `backend/drizzle/0001_business.sql:7-12`; thêm `auth_version`,`must_change_password` ở `0002_authentication.sql:1-3`; dựng lại (thêm vai trò `warehouse`) ở `0009_warehouse.sql:1-14`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|username|TEXT|Không giới hạn (SQLite)|PK|Không|—|Duy nhất (PK)|Tên đăng nhập, định danh tài khoản|
|2|name|TEXT|Không giới hạn (SQLite)|—|Không|—|NOT NULL|Họ tên hiển thị|
|3|role|TEXT|—|—|Không|—|CHECK IN ('admin','manager','sales','accounting','warehouse')|Vai trò phân quyền|
|4|enabled|INTEGER|—|—|Không|—|CHECK IN (0,1)|Cờ tài khoản đang hoạt động (0/1 dùng làm boolean)|
|5|import_allowed|INTEGER|—|—|Không|—|CHECK IN (0,1)|Được phép nhập dữ liệu bán hàng hay không|
|6|analyze_allowed|INTEGER|—|—|Không|1|CHECK IN (0,1)|Được phép xem các trang phân tích hay không|
|7|password_hash|TEXT|—|—|Không|—|NOT NULL|Mã băm mật khẩu|
|8|salt|TEXT|—|—|Không|—|NOT NULL|Muối băm mật khẩu|
|9|failed|INTEGER|—|—|Không|0|NOT NULL|Số lần đăng nhập sai liên tiếp|
|10|retry_at|INTEGER|—|—|Không|0|NOT NULL|Mốc thời gian (epoch) được thử lại sau khi bị khoá tạm|
|11|auth_version|TEXT|—|—|Không|''|NOT NULL|Phiên bản thông tin đăng nhập; đổi giá trị để vô hiệu hoá toàn bộ session cũ khi đổi mật khẩu|
|12|must_change_password|INTEGER|—|—|Không|0|CHECK ngầm 0/1 qua ứng dụng (không có CHECK SQL)|Bắt buộc đổi mật khẩu ở lần đăng nhập kế tiếp|

### A2. `dkb_sessions`
Nguồn: `0001_business.sql:14-16`; thêm `credential_version` ở `0002_authentication.sql:5`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|id|TEXT|—|PK|Không|—|—|Mã phiên đăng nhập (giá trị cookie)|
|2|visitor|TEXT|—|—|Không|—|NOT NULL|Mã định danh khách truy cập (dùng cho giới hạn tốc độ/đăng nhập ẩn danh)|
|3|username|TEXT|—|—|Không|—|NOT NULL — Không FK: không có `REFERENCES dkb_accounts`, chỉ so khớp ở mã nguồn|Tài khoản sở hữu phiên|
|4|expires|INTEGER|—|—|Không|—|NOT NULL|Mốc hết hạn phiên (epoch giây)|
|5|credential_version|TEXT|—|—|Có|NULL|—|Bản sao `auth_version` tại lúc đăng nhập; dùng để phát hiện phiên bị vô hiệu hoá khi mật khẩu đổi|

### A3. `password_requests`
Nguồn: tạo ở `0002_authentication.sql:7-16`; thêm `source` (có `CHECK IN ('account','recovery')`) ở `0003_password_recovery.sql:1-2`; **dựng lại bảng** ở `0009_warehouse.sql:18-28` khi thêm vai trò kho — bản dựng lại giữ cột `source` nhưng **không khai báo lại `CHECK`** (xem mục "Vấn đề cần cải tiến" #1).

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|id|TEXT|—|PK|Không|—|—|Mã yêu cầu cấp lại mật khẩu|
|2|username|TEXT|—|FK → dkb_accounts(username)|Không|—|NOT NULL|Tài khoản cần cấp lại mật khẩu|
|3|requested_at|TEXT|—|—|Không|—|NOT NULL|Thời điểm gửi yêu cầu (ISO)|
|4|note|TEXT|—|—|Không|—|NOT NULL|Ghi chú của người gửi/admin|
|5|completed_at|TEXT|—|—|Có|NULL|—|Thời điểm xử lý xong; NULL = đang mở|
|6|completed_by|TEXT|—|FK → dkb_accounts(username)|Có|NULL|—|Admin đã xử lý|
|7|source|TEXT|—|—|Không|'account'|Tại 0003: CHECK IN ('account','recovery'); **không còn CHECK sau 0009**|Kênh phát sinh yêu cầu (tự đổi mật khẩu hay quên mật khẩu)|

Chỉ mục: `one_open_password_request` — UNIQUE trên `(username)` lọc `WHERE completed_at IS NULL` (0002 dòng 16, lặp lại ở 0009 dòng 28) → đảm bảo mỗi tài khoản chỉ có **một** yêu cầu đang mở tại một thời điểm.

### A4. `demo_sessions`
Nguồn: `0000_analytics.sql:41-46`. **Không tìm thấy bất kỳ truy vấn nào tới bảng này trong `backend/business.js` hay `backend/worker.js`** — bảng tồn tại trong schema nhưng không còn được ứng dụng sử dụng (xem "Vấn đề cần cải tiến" #2).

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|id|TEXT|—|PK|Không|—|—|Mã phiên demo (không còn dùng)|
|2|visitor|TEXT|—|—|Không|—|NOT NULL|—|
|3|persona|TEXT|—|—|Không|—|CHECK IN ('manager','lan','minh')|—|
|4|expires|INTEGER|—|—|Không|—|NOT NULL|—|

## Nhóm B — Khách hàng

### B1. `customers` (bảng gốc, cũ)
Nguồn: `0000_analytics.sql:1-5`. Bảng tối giản ban đầu, vẫn được **ghi dữ liệu thực** khi nhập đơn hàng (`backend/business.js:626`) vì `orders.customer` tham chiếu tới bảng này, nhưng các trường mô tả nghiệp vụ đầy đủ nằm ở `customer_directory` (B2) — hai bảng được trộn ở tầng ứng dụng bằng hàm `mergeByCode` (`backend/business.js:126-129,144,154`).

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|code|TEXT|—|PK|Không|—|—|Mã khách hàng|
|2|name|TEXT|—|—|Không|—|NOT NULL|Tên khách hàng (bản tối giản)|
|3|owner|TEXT|—|—|Không|—|CHECK IN ('lan','minh')|Nhân viên phụ trách — miền giá trị cố định 2 tên từ bản demo gốc, đã lạc hậu so với `dkb_accounts.role='sales'` hiện có nhiều tài khoản khác (xem "Vấn đề cần cải tiến" #3)|

Chỉ mục: `customers_by_owner` trên `(owner)`.

### B2. `customer_directory`
Nguồn: `0001_business.sql:18-22`; thêm `company_size` ở `0014_customer_clustering.sql:1`; thêm `demo_batch` ở `0015_cluster_demo_batches.sql:8`. Đây là bảng chứa **các trường phục vụ phân tích khách hàng B2B** (sector, company_size, branch).

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|code|TEXT|—|PK|Không|—|—|Mã khách hàng (khớp `customers.code` theo quy ước, không có FK)|
|2|name|TEXT|—|—|Không|—|NOT NULL|Tên đầy đủ/tên doanh nghiệp|
|3|owner|TEXT|—|—|Có|NULL|Không CHECK, không FK|Nhân viên phụ trách (mã `dkb_accounts.username`, chỉ khớp ở mã nguồn)|
|4|sector|TEXT|—|—|Không|—|NOT NULL, **không có CHECK** (miền giá trị `sectors` chỉ kiểm ở ứng dụng, `backend/business.js:19`)|**Ngành/lĩnh vực kinh doanh — đầu vào phân khúc B2B**|
|5|contact|TEXT|—|—|Không|—|NOT NULL|Người liên hệ|
|6|phone|TEXT|—|—|Không|—|NOT NULL|Số điện thoại|
|7|email|TEXT|—|—|Không|—|NOT NULL|Email|
|8|address|TEXT|—|—|Không|—|NOT NULL|Địa chỉ|
|9|branch|TEXT|—|—|Không|—|NOT NULL, không CHECK (miền giá trị `branches` ở `backend/business.js:4`)|**Khu vực/chi nhánh phụ trách (Bắc/Nam) — đầu vào phân khúc B2B ("khu vực địa lý")**|
|10|revision|TEXT|—|—|Không|—|NOT NULL|Dấu phiên bản dùng cho khoá lạc quan (optimistic lock) khi cập nhật|
|11|company_size|TEXT|—|—|Có|NULL|CHECK (company_size IS NULL OR IN ('micro','small','medium','large'))|**Quy mô doanh nghiệp — đầu vào phân khúc B2B**|
|12|demo_batch|TEXT|—|FK → cluster_demo_batches(id)|Có|NULL|—|Đánh dấu bản ghi được sinh bởi một lần tạo dữ liệu demo cụm, để lọc/xoá riêng khỏi dữ liệu thật|

Chỉ mục: `directory_by_owner` trên `(owner)`.

> Trường phục vụ phân tích khách hàng B2B trong bảng này: **sector, branch, company_size** (đây chính xác là 3/4 thuộc tính B2B dùng làm đầu vào tuỳ chọn cho K-Means, xem phần RFM/K-Means trong `DATABASE_ANALYSIS.md`). Thuộc tính B2B thứ 4 ("nhóm sản phẩm ưa chuộng") **không lưu trực tiếp** ở đây — được tính động từ lịch sử mua hàng (xem `DATABASE_ANALYSIS.md`, mục 3.5.1).

### B3. `customer_requests`
Nguồn: `0006_customer_requests.sql:1-10`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|code|TEXT|—|PK|Không|—|—|Mã yêu cầu|
|2|customer|TEXT|—|Không FK — chỉ xử lý ở mã nguồn|Không|—|NOT NULL|Khách hàng gửi yêu cầu|
|3|product|TEXT|—|Không FK|Không|—|NOT NULL|Sản phẩm được yêu cầu (mã hoặc mô tả)|
|4|qty_expected|INTEGER|—|—|Không|—|CHECK(qty_expected > 0)|Số lượng dự kiến|
|5|note|TEXT|—|—|Không|—|NOT NULL|Ghi chú nhu cầu|
|6|received_date|TEXT|—|—|Không|—|NOT NULL|Ngày tiếp nhận|
|7|status|TEXT|—|—|Không|—|CHECK IN ('moi','dang_xu_ly','da_bao_gia','hoan_tat','huy')|Trạng thái xử lý|
|8|assignee|TEXT|—|Không FK|Không|—|NOT NULL|Người được giao xử lý|
|9|creator|TEXT|—|Không FK|Không|—|NOT NULL|Người tạo yêu cầu|
|10|created|TEXT|—|—|Không|—|NOT NULL|Thời điểm tạo|
|11|revision|TEXT|—|—|Không|—|NOT NULL|Khoá lạc quan|

Chỉ mục: `customer_requests_by_assignee(assignee, received_date DESC)`, `customer_requests_by_customer(customer, received_date DESC)`.

## Nhóm C — Sản phẩm & bảng giá

### C1. `products` (bảng gốc, cũ)
Nguồn: `0000_analytics.sql:7-11`. Tương tự `customers`, vẫn được ghi khi nhập hàng (`backend/business.js:630`) vì `sales_lines.sku`/nhiều bảng kho tham chiếu tới bảng này; mô tả đầy đủ nằm ở `product_directory`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|code|TEXT|—|PK|Không|—|—|Mã hàng (SKU)|
|2|name|TEXT|—|—|Không|—|NOT NULL|Tên sản phẩm (bản tối giản)|
|3|category|TEXT|—|—|Không|—|NOT NULL|Tên nhóm sản phẩm dạng chuỗi tự do (không FK tới `product_groups`)|

### C2. `product_directory`
Nguồn: `0001_business.sql:31-34`; thêm `product_code` ở `0005_product_catalog.sql:8`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|code|TEXT|—|PK|Không|—|—|Mã hàng|
|2|name|TEXT|—|—|Không|—|NOT NULL|Tên sản phẩm đầy đủ|
|3|group_code|TEXT|—|Không FK — khớp `product_groups.code` chỉ ở mã nguồn|Không|—|NOT NULL|Nhóm sản phẩm|
|4|unit|TEXT|—|—|Không|—|NOT NULL|Đơn vị tính|
|5|specs|TEXT|—|—|Không|—|NOT NULL|Thông số kỹ thuật|
|6|enabled|INTEGER|—|—|Không|—|CHECK IN (0,1)|Còn kinh doanh hay không|
|7|price|INTEGER|—|—|Có|NULL|CHECK (price >= 0)|Đơn giá hiện hành (đồng)|
|8|revision|TEXT|—|—|Không|—|NOT NULL|Khoá lạc quan|
|9|product_code|TEXT|—|Không FK — khớp `product_lines.code` chỉ ở mã nguồn|Có|NULL|Dòng sản phẩm (product line) chứa SKU này|

### C3. `product_groups`
Nguồn: `0001_business.sql:26-29`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|code|TEXT|—|PK|Không|—|—|Mã nhóm sản phẩm|
|2|name|TEXT|—|—|Không|—|COLLATE NOCASE, UNIQUE|Tên nhóm (không phân biệt hoa/thường khi so trùng)|
|3|notes|TEXT|—|—|Không|—|NOT NULL|Ghi chú|
|4|enabled|INTEGER|—|—|Không|—|CHECK IN (0,1)|Còn áp dụng hay không|
|5|revision|TEXT|—|—|Không|—|NOT NULL|Khoá lạc quan|

### C4. `product_lines`
Nguồn: `0005_product_catalog.sql:1-4`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|code|TEXT|—|PK|Không|—|—|Mã dòng sản phẩm|
|2|name|TEXT|—|—|Không|—|NOT NULL|Tên dòng sản phẩm|
|3|group_code|TEXT|—|Không FK|Không|—|NOT NULL|Nhóm sản phẩm chứa dòng này|
|4|enabled|INTEGER|—|—|Không|—|CHECK IN (0,1)|Còn áp dụng|
|5|revision|TEXT|—|—|Không|—|NOT NULL|Khoá lạc quan|

Chỉ mục: `product_lines_by_group(group_code)`.

### C5. `price_changes`
Nguồn: `0001_business.sql:42-44`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|id|TEXT|—|PK|Không|—|—|Mã bản ghi thay đổi giá|
|2|sku|TEXT|—|Không FK|Không|—|NOT NULL|Mã hàng bị đổi giá|
|3|from_price|INTEGER|—|—|Có|NULL|—|Giá trước khi đổi|
|4|to_price|INTEGER|—|—|Không|—|NOT NULL|Giá sau khi đổi|
|5|at|TEXT|—|—|Không|—|NOT NULL|Thời điểm đổi giá|
|6|actor|TEXT|—|Không FK|Không|—|NOT NULL|Người thực hiện|

Chỉ mục: `price_by_sku(sku, at DESC)`.

## Nhóm D — Bán hàng (đơn hàng, báo giá, thanh toán)

### D1. `batches`
Nguồn: `0000_analytics.sql:13-19`; thêm `operator` ở `0001_business.sql:5`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|id|TEXT|—|PK|Không|—|—|Mã lần nhập tệp bán hàng|
|2|filename|TEXT|—|—|Không|—|NOT NULL|Tên tệp đã nhập|
|3|created_at|TEXT|—|—|Không|—|NOT NULL|Thời điểm nhập|
|4|lines|INTEGER|—|—|Không|—|NOT NULL|Số dòng dữ liệu trong tệp|
|5|orders|INTEGER|—|—|Không|—|NOT NULL|Số đơn hàng tạo ra từ tệp|
|6|operator|TEXT|—|Không FK|Không|'demo'|NOT NULL|Người thực hiện nhập|

### D2. `orders`
Nguồn: `0000_analytics.sql:21-26`; thêm `branch`,`status` ở `0001_business.sql:1,3`; thêm `delivery_status`,`revenue_recorded` ở `0004_order_tracking.sql:1,3`; thêm `quote_code` ở `0007_quote_upgrade.sql:19`; thêm `sales_rep`,`delivery_address`,`expected_delivery`,`payment_terms`,`note`,`revision` ở `0008_order_management.sql:1-11`; thêm `demo_batch` ở `0015_cluster_demo_batches.sql:10`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|code|TEXT|—|PK|Không|—|—|Mã đơn hàng|
|2|sale_date|TEXT|—|—|Không|—|NOT NULL|Ngày bán|
|3|customer|TEXT|—|FK → customers(code)|Không|—|NOT NULL|Khách hàng của đơn|
|4|batch|TEXT|—|FK → batches(id)|Không|—|NOT NULL|Lần nhập đã tạo ra đơn này|
|5|branch|TEXT|—|—|Không|'BAC'|NOT NULL, **không CHECK** (miền `branches` chỉ kiểm ở ứng dụng)|Chi nhánh bán hàng|
|6|status|TEXT|—|—|Không|'completed'|NOT NULL, **không CHECK** (miền `uiOrderStatuses` chỉ kiểm ở ứng dụng — xem "Vấn đề cần cải tiến" #4)|Trạng thái đơn (nháp/đã xác nhận/.../đã hủy)|
|7|delivery_status|TEXT|—|—|Có|NULL|CHECK (delivery_status IS NULL OR IN ('delivered','pending'))|Trạng thái giao hàng|
|8|revenue_recorded|INTEGER|—|—|Có|NULL|CHECK (... IN (0,1))|Đã ghi nhận doanh thu hay chưa|
|9|quote_code|TEXT|—|Không FK — khớp `quotes.code` chỉ ở mã nguồn|Có|NULL|Báo giá gốc (nếu đơn được tạo từ chuyển đổi báo giá)|
|10|sales_rep|TEXT|—|Không FK|Có|NULL|Nhân viên kinh doanh phụ trách đơn|
|11|delivery_address|TEXT|—|—|Không|''|NOT NULL|Địa chỉ giao hàng|
|12|expected_delivery|TEXT|—|—|Có|NULL|—|Ngày giao dự kiến|
|13|payment_terms|TEXT|—|—|Không|''|NOT NULL|Điều khoản thanh toán|
|14|note|TEXT|—|—|Không|''|NOT NULL|Ghi chú đơn hàng|
|15|revision|TEXT|—|—|Không|''|NOT NULL|Khoá lạc quan|
|16|demo_batch|TEXT|—|FK → cluster_demo_batches(id)|Có|NULL|Đánh dấu đơn sinh từ dữ liệu demo cụm|

Chỉ mục: `orders_by_customer(customer)`.

### D3. `sales_lines`
Nguồn: `0000_analytics.sql:28-35`; thêm `list_price`,`discount`,`tax` ở `0008_order_management.sql:13-17`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|order_code|TEXT|—|PK (ghép), FK → orders(code)|Không|—|—|Đơn hàng chứa dòng này|
|2|line_code|TEXT|—|PK (ghép)|Không|—|—|Số thứ tự dòng trong đơn|
|3|sku|TEXT|—|FK → products(code)|Không|—|NOT NULL|Mã hàng|
|4|quantity|INTEGER|—|—|Không|—|CHECK (quantity > 0)|Số lượng|
|5|unit_price|INTEGER|—|—|Không|—|CHECK (unit_price >= 0)|**Đơn giá hiệu lực đã gồm chiết khấu + thuế** (= tổng dòng ÷ số lượng, tính tại `backend/business.js:616-617,666-667`) — đây là trường `calculateRfm`/mọi KPI doanh thu dùng trực tiếp (`shared/analytics.js`, `rowValue = qty*price`)|
|6|list_price|INTEGER|—|—|Có|NULL|—|Đơn giá niêm yết gốc trước chiết khấu/thuế (giá trị đầu vào, lưu song song với `unit_price` đã tính sẵn — xem "Vấn đề cần cải tiến" #5)|
|7|discount|INTEGER|—|—|Không|0|NOT NULL|% chiết khấu đã áp dụng (0–100, kiểm ở ứng dụng)|
|8|tax|INTEGER|—|—|Không|0|NOT NULL|% thuế đã áp dụng (kiểm ở ứng dụng)|

### D4. `quotes`
Nguồn: tạo lần đầu `0001_business.sql:48-51`; **dựng lại hoàn toàn** ở `0007_quote_upgrade.sql:1-19` (đổi tên bảng cũ, tạo bảng mới có thêm trạng thái/điều khoản, chuyển dữ liệu, xoá bảng cũ).

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|code|TEXT|—|PK|Không|—|—|Mã báo giá|
|2|customer|TEXT|—|Không FK|Không|—|NOT NULL|Khách hàng nhận báo giá|
|3|created|TEXT|—|—|Không|—|NOT NULL|Ngày lập|
|4|expires|TEXT|—|—|Không|—|NOT NULL|Ngày hết hiệu lực|
|5|creator|TEXT|—|Không FK|Không|—|NOT NULL|Người lập|
|6|status|TEXT|—|—|Không|—|CHECK IN ('draft','pending_approval','sent','accepted','rejected','converted')|Trạng thái báo giá|
|7|lines|TEXT|—|—|Không|—|NOT NULL — **chuỗi JSON** (giải mã bằng `JSON.parse` tại `backend/business.js:216`)|Danh sách dòng sản phẩm của báo giá (dữ liệu bán-có-cấu-trúc lưu dạng JSON, không chuẩn hoá thành bảng con)|
|8|note|TEXT|—|—|Không|—|NOT NULL|Ghi chú|
|9|total|INTEGER|—|—|Không|—|CHECK (total >= 0)|Tổng giá trị báo giá|
|10|payment_terms|TEXT|—|—|Không|''|NOT NULL|Điều khoản thanh toán|
|11|delivery_terms|TEXT|—|—|Không|''|NOT NULL|Điều khoản giao hàng|
|12|order_code|TEXT|—|Không FK — khớp `orders.code` chỉ ở mã nguồn|Có|NULL|Đơn hàng được tạo ra khi báo giá chuyển đổi thành công|
|13|revision|TEXT|—|—|Không|—|NOT NULL|Khoá lạc quan|

Chỉ mục: `quotes_customer(customer, created DESC)`.

### D5. `payments`
Nguồn: `0001_business.sql:56-59`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|id|TEXT|—|PK|Không|—|—|Mã khoản thanh toán|
|2|order_code|TEXT|—|Không FK — khớp `orders.code` chỉ ở mã nguồn|Không|—|NOT NULL|Đơn hàng được thanh toán|
|3|date|TEXT|—|—|Không|—|NOT NULL|Ngày thanh toán|
|4|amount|INTEGER|—|—|Không|—|CHECK (amount > 0)|Số tiền|
|5|method|TEXT|—|—|Không|—|NOT NULL|Hình thức thanh toán|
|6|note|TEXT|—|—|Không|—|NOT NULL|Ghi chú|
|7|actor|TEXT|—|Không FK|Không|—|NOT NULL|Người ghi nhận|

Chỉ mục: `payments_order(order_code)`.

## Nhóm E — Quản lý kho

### E1. `warehouses`
Nguồn: `0009_warehouse.sql:30-34`; thêm `address`,`description`,`revision` ở `0011_warehouse_directory.sql:1-5`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|code|TEXT|—|PK|Không|—|—|Mã kho|
|2|name|TEXT|—|—|Không|—|NOT NULL|Tên kho|
|3|branch|TEXT|—|—|Không|—|NOT NULL, không CHECK|Chi nhánh quản lý kho|
|4|enabled|INTEGER|—|—|Không|—|CHECK IN (0,1)|Kho đang hoạt động|
|5|address|TEXT|—|—|Không|''|NOT NULL|Địa chỉ kho|
|6|description|TEXT|—|—|Không|''|NOT NULL|Mô tả|
|7|revision|TEXT|—|—|Không|''|NOT NULL|Khoá lạc quan|

### E2. `suppliers`
Nguồn: `0009_warehouse.sql:36-40`; thêm `demo_batch` ở `0010_warehouse_import_demo.sql:19`; thêm `tax_code` ở `0012_supplier_tax_code.sql:1`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|code|TEXT|—|PK|Không|—|—|Mã nhà cung cấp|
|2|name|TEXT|—|—|Không|—|NOT NULL|Tên nhà cung cấp|
|3|contact|TEXT|—|—|Không|''|NOT NULL|Người liên hệ|
|4|phone|TEXT|—|—|Không|''|NOT NULL|Điện thoại|
|5|email|TEXT|—|—|Không|''|NOT NULL|Email|
|6|address|TEXT|—|—|Không|''|NOT NULL|Địa chỉ|
|7|enabled|INTEGER|—|—|Không|1|CHECK IN (0,1)|Còn hợp tác|
|8|revision|TEXT|—|—|Không|—|NOT NULL|Khoá lạc quan|
|9|demo_batch|TEXT|—|FK → warehouse_demo_batches(id)|Có|NULL|Đánh dấu dữ liệu demo kho|
|10|tax_code|TEXT|—|—|Không|''|NOT NULL|Mã số thuế|

### E3. `goods_receipts`
Nguồn: `0009_warehouse.sql:42-46`; thêm `demo_batch` ở `0010_warehouse_import_demo.sql:21`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|code|TEXT|—|PK|Không|—|—|Mã phiếu nhập|
|2|warehouse|TEXT|—|FK → warehouses(code)|Không|—|NOT NULL|Kho nhập hàng|
|3|supplier|TEXT|—|FK → suppliers(code)|Không|—|NOT NULL|Nhà cung cấp|
|4|received_date|TEXT|—|—|Không|—|NOT NULL|Ngày nhận hàng|
|5|creator|TEXT|—|Không FK|Không|—|NOT NULL|Người lập phiếu|
|6|confirmed_by|TEXT|—|Không FK|Có|NULL|—|Người xác nhận|
|7|confirmed_at|TEXT|—|—|Có|NULL|—|Thời điểm xác nhận|
|8|status|TEXT|—|—|Không|—|CHECK IN ('draft','confirmed','canceled')|Trạng thái phiếu|
|9|note|TEXT|—|—|Không|''|NOT NULL|Ghi chú|
|10|revision|TEXT|—|—|Không|—|NOT NULL|Khoá lạc quan|
|11|demo_batch|TEXT|—|FK → warehouse_demo_batches(id)|Có|NULL|Đánh dấu dữ liệu demo kho|

Chỉ mục: `goods_receipts_date(received_date DESC)`.

### E4. `goods_receipt_lines`
Nguồn: `0009_warehouse.sql:50-54`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|receipt_code|TEXT|—|PK (ghép), FK → goods_receipts(code)|Không|—|—|Phiếu nhập chứa dòng này|
|2|line_code|TEXT|—|PK (ghép)|Không|—|—|Số thứ tự dòng|
|3|sku|TEXT|—|FK → products(code)|Không|—|NOT NULL|Mã hàng nhập|
|4|qty_expected|INTEGER|—|—|Không|—|CHECK (qty_expected > 0)|Số lượng dự kiến nhập|
|5|qty_received|INTEGER|—|—|Không|0|CHECK (qty_received >= 0)|Số lượng thực nhận|
|6|unit_cost|INTEGER|—|—|Có|NULL|CHECK (unit_cost >= 0)|Giá vốn nhập|

### E5. `goods_issues`
Nguồn: `0009_warehouse.sql:56-61`; thêm `demo_batch` ở `0010_warehouse_import_demo.sql:23`; thêm `pick_status`,`picker` ở `0013_goods_issue_picking.sql:1-3`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|code|TEXT|—|PK|Không|—|—|Mã phiếu xuất|
|2|warehouse|TEXT|—|FK → warehouses(code)|Không|—|NOT NULL|Kho xuất hàng|
|3|order_code|TEXT|—|FK → orders(code)|Có|NULL|Đơn hàng bán liên quan (nếu có)|
|4|issued_date|TEXT|—|—|Không|—|NOT NULL|Ngày xuất|
|5|creator|TEXT|—|Không FK|Không|—|NOT NULL|Người lập phiếu|
|6|confirmed_by|TEXT|—|Không FK|Có|NULL|—|Người xác nhận|
|7|confirmed_at|TEXT|—|—|Có|NULL|—|Thời điểm xác nhận|
|8|status|TEXT|—|—|Không|—|CHECK IN ('draft','confirmed','canceled')|Trạng thái phiếu|
|9|reversed_by|TEXT|—|Không FK|Có|NULL|—|Người đảo phiếu (nếu bị hủy sau khi đã xuất)|
|10|reversed_at|TEXT|—|—|Có|NULL|—|Thời điểm đảo phiếu|
|11|note|TEXT|—|—|Không|''|NOT NULL|Ghi chú|
|12|revision|TEXT|—|—|Không|—|NOT NULL|Khoá lạc quan|
|13|demo_batch|TEXT|—|FK → warehouse_demo_batches(id)|Có|NULL|Đánh dấu dữ liệu demo kho|
|14|pick_status|TEXT|—|—|Không|'pending'|CHECK IN ('pending','picking','issued')|Trạng thái lấy hàng|
|15|picker|TEXT|—|FK → dkb_accounts(username)|Có|NULL|Nhân viên lấy hàng|

Chỉ mục: `goods_issues_date(issued_date DESC)`, `goods_issues_order(order_code)`.

### E6. `goods_issue_lines`
Nguồn: `0009_warehouse.sql:67-70`; thêm `note` ở `0013_goods_issue_picking.sql:7`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|issue_code|TEXT|—|PK (ghép), FK → goods_issues(code)|Không|—|—|Phiếu xuất chứa dòng này|
|2|line_code|TEXT|—|PK (ghép)|Không|—|—|Số thứ tự dòng|
|3|sku|TEXT|—|FK → products(code)|Không|—|NOT NULL|Mã hàng xuất|
|4|qty|INTEGER|—|—|Không|—|CHECK (qty > 0)|Số lượng xuất|
|5|note|TEXT|—|—|Không|''|NOT NULL|Ghi chú dòng|

### E7. `stock_movements`
Nguồn: `0009_warehouse.sql:72-77`; thêm `demo_batch` ở `0010_warehouse_import_demo.sql:27`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|id|TEXT|—|PK|Không|—|—|Mã bản ghi dịch chuyển kho|
|2|warehouse|TEXT|—|FK → warehouses(code)|Không|—|NOT NULL|Kho|
|3|sku|TEXT|—|FK → products(code)|Không|—|NOT NULL|Mã hàng|
|4|direction|TEXT|—|—|Không|—|CHECK IN ('in','out')|Chiều dịch chuyển|
|5|qty|INTEGER|—|—|Không|—|CHECK (qty > 0)|Số lượng|
|6|reason|TEXT|—|—|Không|—|CHECK IN ('receipt','issue','issue_reversal','adjustment_in','adjustment_out','opening_balance')|Nguyên nhân dịch chuyển|
|7|ref_table|TEXT|—|Không FK — tham chiếu đa hình (polymorphic), không khai báo được FK thật trong SQL|Không|—|NOT NULL|Tên bảng nguồn gốc (vd `goods_receipts`, `goods_issues`, `stocktakings`)|
|8|ref_code|TEXT|—|Không FK — xem `ref_table`|Không|—|NOT NULL|Mã bản ghi nguồn trong bảng `ref_table`|
|9|at|TEXT|—|—|Không|—|NOT NULL|Thời điểm dịch chuyển|
|10|actor|TEXT|—|Không FK|Không|—|NOT NULL|Người thực hiện|
|11|demo_batch|TEXT|—|FK → warehouse_demo_batches(id)|Có|NULL|Đánh dấu dữ liệu demo kho|

Chỉ mục: `stock_movements_sku(warehouse, sku, at DESC)`, `stock_movements_ref(ref_table, ref_code)`.

### E8. `inventory_balance`
Nguồn: `0009_warehouse.sql:83-86`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|warehouse|TEXT|—|PK (ghép), FK → warehouses(code)|Không|—|—|Kho|
|2|sku|TEXT|—|PK (ghép), FK → products(code)|Không|—|—|Mã hàng|
|3|qty|INTEGER|—|—|Không|0|CHECK (qty >= 0)|Tồn hiện tại|
|4|updated_at|TEXT|—|—|Không|—|NOT NULL|Lần cập nhật gần nhất|

### E9. `stock_min_levels`
Nguồn: `0009_warehouse.sql:88-92`; thêm `demo_batch` ở `0010_warehouse_import_demo.sql:29`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|warehouse|TEXT|—|PK (ghép), FK → warehouses(code)|Không|—|—|Kho|
|2|sku|TEXT|—|PK (ghép), FK → products(code)|Không|—|—|Mã hàng|
|3|min_qty|INTEGER|—|—|Không|—|CHECK (min_qty >= 0)|Mức tồn tối thiểu cảnh báo|
|4|stale_days|INTEGER|—|—|Không|90|CHECK (stale_days > 0)|Số ngày không xuất kho để coi là tồn lâu|
|5|updated_by|TEXT|—|Không FK|Không|—|NOT NULL|Người cập nhật|
|6|updated_at|TEXT|—|—|Không|—|NOT NULL|Thời điểm cập nhật|
|7|demo_batch|TEXT|—|FK → warehouse_demo_batches(id)|Có|NULL|Đánh dấu dữ liệu demo kho|

### E10. `stocktakings`
Nguồn: `0009_warehouse.sql:94-98`; thêm `demo_batch` ở `0010_warehouse_import_demo.sql:25`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|code|TEXT|—|PK|Không|—|—|Mã phiếu kiểm kê|
|2|warehouse|TEXT|—|FK → warehouses(code)|Không|—|NOT NULL|Kho kiểm kê|
|3|taken_date|TEXT|—|—|Không|—|NOT NULL|Ngày kiểm kê|
|4|creator|TEXT|—|Không FK|Không|—|NOT NULL|Người lập|
|5|confirmed_by|TEXT|—|Không FK|Có|NULL|—|Người xác nhận|
|6|confirmed_at|TEXT|—|—|Có|NULL|—|Thời điểm xác nhận|
|7|status|TEXT|—|—|Không|—|CHECK IN ('draft','confirmed','canceled')|Trạng thái phiếu|
|8|note|TEXT|—|—|Không|''|NOT NULL|Ghi chú|
|9|revision|TEXT|—|—|Không|—|NOT NULL|Khoá lạc quan|
|10|demo_batch|TEXT|—|FK → warehouse_demo_batches(id)|Có|NULL|Đánh dấu dữ liệu demo kho|

Chỉ mục: `stocktakings_date(taken_date DESC)`.

### E11. `stocktaking_lines`
Nguồn: `0009_warehouse.sql:102-106`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|stocktaking_code|TEXT|—|PK (ghép), FK → stocktakings(code)|Không|—|—|Phiếu kiểm kê|
|2|sku|TEXT|—|PK (ghép), FK → products(code)|Không|—|—|Mã hàng kiểm kê|
|3|system_qty|INTEGER|—|—|Không|—|NOT NULL|Tồn theo hệ thống|
|4|actual_qty|INTEGER|—|—|Không|—|NOT NULL|Tồn thực tế đếm được|
|5|reason|TEXT|—|—|Không|''|NOT NULL|Lý do chênh lệch|

### E12. `opening_balances`
Nguồn: `0009_warehouse.sql:108-113`; thêm `note`,`import_id`,`demo_batch` ở `0010_warehouse_import_demo.sql:13-17`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|id|TEXT|—|PK|Không|—|—|Mã bản ghi tồn đầu kỳ|
|2|warehouse|TEXT|—|FK → warehouses(code)|Không|—|NOT NULL|Kho|
|3|sku|TEXT|—|FK → products(code)|Không|—|NOT NULL|Mã hàng|
|4|qty|INTEGER|—|—|Không|—|CHECK (qty >= 0)|Số lượng tồn đầu kỳ|
|5|unit_cost|INTEGER|—|—|Có|NULL|CHECK (unit_cost >= 0)|Giá vốn tại thời điểm nhập|
|6|as_of_date|TEXT|—|—|Không|—|NOT NULL|Mốc tính tồn đầu kỳ|
|7|source|TEXT|—|—|Không|'amis_misa'|NOT NULL|Nguồn dữ liệu nhập (phần mềm kế toán)|
|8|entered_by|TEXT|—|Không FK|Không|—|NOT NULL|Người nhập|
|9|entered_at|TEXT|—|—|Không|—|NOT NULL|Thời điểm nhập|
|10|note|TEXT|—|—|Không|''|NOT NULL|Ghi chú|
|11|import_id|TEXT|—|FK → warehouse_imports(id)|Có|NULL|Lần import tạo ra bản ghi này (nếu nhập từ Excel)|
|12|demo_batch|TEXT|—|FK → warehouse_demo_batches(id)|Có|NULL|Đánh dấu dữ liệu demo kho|

Ràng buộc bảng: `UNIQUE(warehouse, sku)` — mỗi kho chỉ có một bản ghi tồn đầu kỳ cho mỗi mã hàng.

### E13. `warehouse_imports`
Nguồn: `0010_warehouse_import_demo.sql:1-5`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|id|TEXT|—|PK|Không|—|—|Mã lần import Excel|
|2|warehouse|TEXT|—|FK → warehouses(code)|Không|—|NOT NULL|Kho áp dụng|
|3|as_of_date|TEXT|—|—|Không|—|NOT NULL|Mốc tồn đầu kỳ của tệp|
|4|filename|TEXT|—|—|Không|—|NOT NULL|Tên tệp Excel|
|5|operator|TEXT|—|Không FK|Không|—|NOT NULL|Người thực hiện import|
|6|created_at|TEXT|—|—|Không|—|NOT NULL|Thời điểm import|
|7|total_rows|INTEGER|—|—|Không|—|NOT NULL|Tổng số dòng trong tệp|
|8|valid_rows|INTEGER|—|—|Không|—|NOT NULL|Số dòng hợp lệ đã nhận|
|9|note|TEXT|—|—|Không|''|NOT NULL|Ghi chú|

Chỉ mục: `warehouse_imports_date(created_at DESC)`.

### E14. `warehouse_demo_batches`
Nguồn: `0010_warehouse_import_demo.sql:9-11`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|id|TEXT|—|PK|Không|—|—|Mã lần sinh dữ liệu demo cho phân hệ kho|
|2|created_by|TEXT|—|Không FK|Không|—|NOT NULL|Người tạo|
|3|created_at|TEXT|—|—|Không|—|NOT NULL|Thời điểm tạo|
|4|note|TEXT|—|—|Không|''|NOT NULL|Ghi chú|

## Nhóm F — Phân tích khách hàng: RFM & K-Means

### F1. `analytics_settings`
Nguồn: `0001_business.sql:63-65`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|id|TEXT|—|PK|Không|—|—|Khoá thiết lập (hiện dùng duy nhất giá trị `'rfm'`, xem `backend/business.js:212`)|
|2|value|TEXT|—|—|Không|—|NOT NULL — chuỗi JSON (`JSON.parse` ở `backend/business.js:213`)|Nội dung thiết lập (ngưỡng điểm RFM: recency/frequency/monetary, số ngày rủi ro/mất khách)|
|3|revision|TEXT|—|—|Không|—|NOT NULL|Khoá lạc quan|

### F2. `rfm_runs`
Nguồn: `0001_business.sql:67-69`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|id|TEXT|—|PK|Không|—|—|Mã lần chạy RFM|
|2|start_date|TEXT|—|—|Không|—|NOT NULL|Ngày bắt đầu kỳ phân tích|
|3|end_date|TEXT|—|—|Không|—|NOT NULL|Ngày kết thúc kỳ phân tích|
|4|as_of|TEXT|—|—|Không|—|NOT NULL|Ngày đánh giá (mốc tính Recency)|
|5|branch|TEXT|—|—|Không|—|NOT NULL|Lọc theo chi nhánh khi chạy (chuỗi rỗng = tất cả)|
|6|product|TEXT|—|—|Không|—|NOT NULL|Lọc theo sản phẩm/nhóm khi chạy|
|7|settings|TEXT|—|—|Không|—|NOT NULL — chuỗi JSON, lưu **ảnh chụp cấu hình ngưỡng RFM tại thời điểm chạy**|Đảm bảo lần chạy cũ vẫn đọc lại đúng ngưỡng đã dùng dù `analytics_settings` sau đó bị đổi|
|8|actor|TEXT|—|Không FK|Không|—|NOT NULL|Người chạy|
|9|created|TEXT|—|—|Không|—|NOT NULL|Thời điểm chạy|

Chỉ mục: `rfm_run_time(created DESC)`.

### F3. `rfm_results`
Nguồn: `0001_business.sql:74-78`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|run_id|TEXT|—|PK (ghép), FK → rfm_runs(id)|Không|—|—|Lần chạy sinh ra kết quả này|
|2|customer|TEXT|—|PK (ghép), Không FK|Không|—|NOT NULL|Mã khách hàng|
|3|last_date|TEXT|—|—|Không|—|NOT NULL|Ngày mua gần nhất (nguồn tính Recency)|
|4|r|INTEGER|—|—|Không|—|NOT NULL|Recency — số ngày từ lần mua gần nhất đến `as_of`|
|5|f|INTEGER|—|—|Không|—|NOT NULL|Frequency — số đơn hàng khác nhau trong kỳ phân tích|
|6|m|INTEGER|—|—|Không|—|NOT NULL|Monetary — tổng giá trị mua trong kỳ phân tích|
|7|r_score|INTEGER|—|—|Không|—|NOT NULL|Điểm Recency đã quy đổi (1–5)|
|8|f_score|INTEGER|—|—|Không|—|NOT NULL|Điểm Frequency đã quy đổi (1–5)|
|9|m_score|INTEGER|—|—|Không|—|NOT NULL|Điểm Monetary đã quy đổi (1–5)|
|10|segment|TEXT|—|—|Không|—|NOT NULL|**Phân khúc RFM đã tính và lưu cố định** tại thời điểm chạy (champion/loyal/new/growing/risk/lost — `shared/analytics.js`)|

### F4. `cluster_runs`
Nguồn: `0014_customer_clustering.sql:3-10`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|id|TEXT|—|PK|Không|—|—|Mã lần chạy K-Means|
|2|start_date|TEXT|—|—|Không|—|NOT NULL|Ngày bắt đầu kỳ phân tích|
|3|end_date|TEXT|—|—|Không|—|NOT NULL|Ngày kết thúc kỳ phân tích|
|4|as_of|TEXT|—|—|Không|—|NOT NULL|Ngày đánh giá|
|5|k|INTEGER|—|—|Không|—|NOT NULL|**Số cụm K đã dùng cho lần chạy này** (do người dùng chọn, xem `DATABASE_ANALYSIS.md` mục 6)|
|6|seed|INTEGER|—|—|Không|—|NOT NULL|Hạt giống sinh số ngẫu nhiên (đảm bảo tái lập được kết quả)|
|7|n_init|INTEGER|—|—|Không|—|NOT NULL|Số lần khởi tạo lại để chọn kết quả tốt nhất|
|8|max_iter|INTEGER|—|—|Không|—|NOT NULL|Số vòng lặp tối đa mỗi lần khởi tạo|
|9|attributes|TEXT|—|—|Không|—|NOT NULL — chuỗi JSON|Cờ các thuộc tính được chọn làm đầu vào (rfm/industry/region/companySize/productGroup)|
|10|preprocessing|TEXT|—|—|Không|—|NOT NULL — chuỗi JSON|Tham số chuẩn hoá đã dùng: mean/std của từng đặc trưng số, danh sách hạng mục của từng đặc trưng phân loại|
|11|inertia|REAL|—|—|Không|—|NOT NULL|Tổng bình phương khoảng cách trong cụm (đánh giá chất lượng phân cụm)|
|12|silhouette|REAL|—|—|Có|NULL|—|Điểm silhouette (có thể NULL nếu không tính được, ví dụ k=1)|
|13|iterations|INTEGER|—|—|Không|—|NOT NULL|Số vòng lặp thực tế đã chạy|
|14|converged|INTEGER|—|—|Không|—|CHECK IN (0,1)|Thuật toán đã hội tụ trước khi hết `max_iter` hay không|
|15|included_count|INTEGER|—|—|Không|—|NOT NULL|Số khách hàng được đưa vào phân cụm|
|16|excluded_count|INTEGER|—|—|Không|—|NOT NULL|Số khách hàng bị loại (không đủ dữ liệu)|
|17|excluded_reasons|TEXT|—|—|Không|—|NOT NULL — chuỗi JSON|Lý do loại (ví dụ: không có giao dịch)|
|18|actor|TEXT|—|Không FK|Không|—|NOT NULL|Người chạy|
|19|created|TEXT|—|—|Không|—|NOT NULL|Thời điểm chạy|

Chỉ mục: `cluster_run_time(created DESC)`.

### F5. `cluster_results`
Nguồn: `0014_customer_clustering.sql:14-18`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|run_id|TEXT|—|PK (ghép), FK → cluster_runs(id)|Không|—|—|Lần chạy sinh ra kết quả này|
|2|customer|TEXT|—|PK (ghép), Không FK|Không|—|NOT NULL|Mã khách hàng|
|3|cluster|INTEGER|—|—|Không|—|NOT NULL|**Chỉ số cụm được gán (0..k-1) — chỉ là mã số, không mang ý nghĩa cố định như "VIP"/"trung thành"** (xem `DATABASE_ANALYSIS.md` mục 6)|
|4|r|REAL|—|—|Có|NULL|—|Recency của khách tại lần chạy (NULL nếu RFM không được dùng làm đầu vào)|
|5|f|REAL|—|—|Không|—|NOT NULL|Frequency|
|6|m|REAL|—|—|Không|—|NOT NULL|Monetary|
|7|sector|TEXT|—|—|Không|—|NOT NULL|Ngành nghề tại thời điểm chạy (ảnh chụp, không cập nhật theo `customer_directory` sau này)|
|8|branch|TEXT|—|—|Không|—|NOT NULL|Khu vực tại thời điểm chạy|
|9|company_size|TEXT|—|—|Có|NULL|—|Quy mô doanh nghiệp tại thời điểm chạy|
|10|product_group|TEXT|—|—|Có|NULL|—|Nhóm sản phẩm ưa chuộng nhất (tính động từ doanh thu, tại thời điểm chạy)|
|11|distance|REAL|—|—|Không|—|NOT NULL|Khoảng cách Euclid từ điểm dữ liệu khách hàng tới tâm cụm được gán|

### F6. `cluster_centroids`
Nguồn: `0014_customer_clustering.sql:20-23`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|run_id|TEXT|—|PK (ghép), FK → cluster_runs(id)|Không|—|—|Lần chạy|
|2|cluster|INTEGER|—|PK (ghép)|Không|—|NOT NULL|Chỉ số cụm|
|3|feature|TEXT|—|PK (ghép)|Không|—|NOT NULL|Tên đặc trưng (ví dụ `Recency`, `Industry:Sản xuất`)|
|4|value|REAL|—|—|Không|—|NOT NULL|Giá trị tâm cụm trên đặc trưng đó (đã chuẩn hoá)|

### F7. `cluster_labels`
Nguồn: `0014_customer_clustering.sql:25-28`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|run_id|TEXT|—|PK (ghép), FK → cluster_runs(id)|Không|—|—|Lần chạy|
|2|cluster|INTEGER|—|PK (ghép)|Không|—|NOT NULL|Chỉ số cụm được đặt tên|
|3|name|TEXT|—|—|Không|—|NOT NULL|**Tên nghiệp vụ do quản lý đặt thủ công** (vd "Khách hàng VIP") — đây là **nơi duy nhất trong CSDL lưu một nhãn nghiệp vụ cho cụm**, và chỉ tồn tại nếu quản lý chủ động đặt tên|
|4|description|TEXT|—|—|Không|—|NOT NULL|Mô tả/diễn giải đi kèm tên|
|5|actor|TEXT|—|Không FK|Không|—|NOT NULL|Người đặt tên|
|6|updated|TEXT|—|—|Không|—|NOT NULL|Thời điểm đặt/sửa tên|

### F8. `cluster_demo_batches`
Nguồn: `0015_cluster_demo_batches.sql:1-4`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|id|TEXT|—|PK|Không|—|—|Mã lần sinh dữ liệu demo cho khách hàng/đơn hàng dùng cho K-Means|
|2|created_by|TEXT|—|Không FK|Không|—|NOT NULL|Người tạo|
|3|created_at|TEXT|—|—|Không|—|NOT NULL|Thời điểm tạo|
|4|note|TEXT|—|—|Không|—|NOT NULL|Ghi chú|
|5|customer_count|INTEGER|—|—|Không|—|NOT NULL|Số khách hàng demo đã sinh|
|6|order_count|INTEGER|—|—|Không|—|NOT NULL|Số đơn hàng demo đã sinh|

Chỉ mục: `cluster_demo_batch_time(created_at DESC)`.

## Nhóm G — Nhật ký hệ thống

### G1. `dkb_audit`
Nguồn: `0001_business.sql:36-38`.

| STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả |
|---|---|---|---|---|---|---|---|---|
|1|id|TEXT|—|PK|Không|—|—|Mã bản ghi nhật ký|
|2|at|TEXT|—|—|Không|—|NOT NULL|Thời điểm hành động|
|3|actor|TEXT|—|Không FK|Không|—|NOT NULL|Tài khoản thực hiện|
|4|action|TEXT|—|—|Không|—|NOT NULL|Mô tả hành động (vd "Chạy phân cụm K-Means")|
|5|target|TEXT|—|—|Không|—|NOT NULL|Đối tượng bị tác động (mã bản ghi liên quan)|
|6|note|TEXT|—|—|Không|—|NOT NULL|Ghi chú chi tiết|

Chỉ mục: `audit_time(at DESC)`.
