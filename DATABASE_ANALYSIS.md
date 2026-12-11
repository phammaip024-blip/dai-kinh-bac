# Phần 3.5 — Phân tích cơ sở dữ liệu hệ thống Đại Kinh Bắc

> Tài liệu này được lập **chỉ bằng cách đọc mã nguồn thực tế** của dự án (các migration SQL, `backend/business.js`, `backend/worker.js`, `backend/local-server.mjs`, `backend/kmeans.js`, `shared/analytics.js`, `render.yaml`, `package.json`). Không có bảng, trường hay quan hệ nào được suy đoán hoặc thêm vào nếu không tìm thấy trong mã nguồn. Mọi kết luận đều kèm trích dẫn tệp/dòng cụ thể.
>
> Ba tệp đi kèm: [`DATABASE_DICTIONARY.md`](DATABASE_DICTIONARY.md) (đặc tả chi tiết từng trường của 40 bảng), [`DATABASE_RELATIONSHIPS.md`](DATABASE_RELATIONSHIPS.md) (52 quan hệ), [`DATABASE_ERD.puml`](DATABASE_ERD.puml) (sơ đồ ERD PlantUML).

## 0. Công nghệ lưu trữ thực tế

Mã nguồn `backend/worker.js` được viết theo đúng hình dạng API của **Cloudflare D1** (`env.DB.prepare(sql).bind(...).first()/.all()`, `env.DB.batch(...)` — xem `backend/worker.js:1-40`). Tuy nhiên đây **không phải** là cách hệ thống đang chạy thật:

- `package.json` — script `"start"` và `"dev"` đều là `node backend/local-server.mjs`.
- `render.yaml` — `runtime: node`, `startCommand: npm start`, xác nhận môi trường triển khai thật (Render.com) là một **Node.js process thuần**, không phải Cloudflare Workers.
- `backend/local-server.mjs:8-51` cài đặt hàm `localDatabase(filename)` dùng module `node:sqlite` (`DatabaseSync`) để giả lập đúng hình API của D1 (`.prepare/.bind/.first/.all/.run/.batch`) trên một **tệp SQLite thật**. Server khởi tạo `env.DB` bằng đối tượng này rồi gọi `worker.fetch(request, env)` — nên toàn bộ logic nghiệp vụ viết theo "kiểu D1" thực chạy trên SQLite.
- Tệp CSDL: `.local-data/dai-kinh-bac.sqlite` (hoặc `$DATA_DIR/dai-kinh-bac.sqlite` nếu đặt biến môi trường) — khớp với mô tả trong `README.md`: *"SQLite lưu dữ liệu tại `.local-data/dai-kinh-bac.sqlite`... Bản chạy tại máy và bản website đã triển khai dùng cơ sở dữ liệu riêng."*
- `local-server.mjs` bật `PRAGMA foreign_keys=ON` và `PRAGMA busy_timeout=5000` khi mở kết nối, và tự quản lý việc chạy migration thông qua một bảng theo dõi riêng `local_schema_migrations`, áp dụng tuần tự các tệp `.sql` trong `backend/drizzle/` theo tên tệp.

**Kết luận: hệ quản trị CSDL thực tế là SQLite (qua `node:sqlite`), không phải Cloudflare D1** — mã nguồn `worker.js` chỉ mô phỏng hình dạng API D1 để có thể (về lý thuyết) chạy trên cả hai nền tảng, nhưng bản triển khai hiện tại không dùng D1 (không có tệp `wrangler.toml` trong repo).

**Dữ liệu không nằm trong CSDL quan hệ:**
- **Không có `localStorage`** ở trình duyệt — toàn bộ state frontend là một object JavaScript trong bộ nhớ (`state`), được nạp lại từ server mỗi khi tải trang (xác nhận bằng grep toàn repo cho `localStorage`, không có kết quả).
- **Một số trường TEXT lưu chuỗi JSON** (dữ liệu bán-cấu-trúc, không chuẩn hoá thành bảng con): `quotes.lines` (danh sách dòng báo giá, `backend/business.js:216,621`), `analytics_settings.value` (cấu hình ngưỡng RFM, `backend/business.js:213`), `rfm_runs.settings` (ảnh chụp cấu hình RFM tại thời điểm chạy, `backend/business.js:2160`), `cluster_runs.attributes`/`preprocessing`/`excluded_reasons` (tham số và metadata của lần chạy K-Means, `backend/business.js:2305,2375`).
- **Danh mục tham chiếu cố định được viết trong mã nguồn, không có bảng CSDL riêng**: `branches` (Miền Bắc/Miền Nam, `backend/business.js:4`), `sectors` (5 ngành nghề, `backend/business.js:19`), `companySizes` (4 mức quy mô, `backend/business.js:20`).
- **Dữ liệu demo/khởi tạo được định nghĩa trong mã nguồn** rồi trộn với dữ liệu CSDL khi đọc: `starterCustomers`, `seededProducts`, `standardGroups`, `standardProductLines`, `starterAccounts` (`backend/business.js`), cùng dữ liệu nguồn từ `backend/demo-data.js` (`customers`, `sales`, `categories`, `products`).

## 3.5.1 — Thiết kế dữ liệu (phân nhóm nghiệp vụ)

Hệ thống có **40 bảng CSDL thực tế** (đếm từ toàn bộ `CREATE TABLE` trong 16 tệp migration `backend/drizzle/0000..0015`), chia thành 7 nhóm nghiệp vụ:

### Nhóm A — Tài khoản & phân quyền (4 bảng)
`dkb_accounts`, `dkb_sessions`, `password_requests`, `demo_sessions` (bảng cuối không còn dùng, xem mục "Vấn đề cần cải tiến" #6).
Vai trò: quản lý đăng nhập, phân quyền theo vai trò (`admin`/`manager`/`sales`/`accounting`/`warehouse`), và quy trình cấp lại mật khẩu.

### Nhóm B — Khách hàng (3 bảng)
`customers` (bản gốc tối giản), `customer_directory` (hồ sơ B2B đầy đủ), `customer_requests` (nhu cầu khách hàng gửi về).
Vai trò: lưu hồ sơ khách hàng doanh nghiệp. **Các trường phục vụ phân khúc B2B** nằm ở `customer_directory`: `sector` (ngành nghề), `branch` (khu vực), `company_size` (quy mô doanh nghiệp) — ba thuộc tính này là đầu vào tuỳ chọn cho mô hình K-Means (mục 6).

### Nhóm C — Sản phẩm (5 bảng)
`products` (bản gốc tối giản), `product_directory` (hồ sơ đầy đủ: đơn vị, thông số, giá), `product_groups`, `product_lines`, `price_changes` (lịch sử đổi giá).
Vai trò: quản lý danh mục hàng hoá theo cấu trúc 3 cấp Nhóm → Dòng → SKU.

### Nhóm D — Bán hàng (5 bảng)
`batches` (lần nhập dữ liệu bán hàng), `orders`, `sales_lines`, `quotes` (báo giá), `payments` (thanh toán).
Vai trò: ghi nhận đơn hàng và dòng chi tiết — đây là **nguồn dữ liệu đầu vào trực tiếp cho RFM/K-Means** (mục 6).

### Nhóm E — Quản lý kho (14 bảng)
`warehouses`, `suppliers`, `goods_receipts`+`goods_receipt_lines` (nhập hàng), `goods_issues`+`goods_issue_lines` (xuất hàng), `stock_movements` (log dịch chuyển), `inventory_balance` (tồn hiện tại), `stock_min_levels` (mức tồn tối thiểu), `stocktakings`+`stocktaking_lines` (kiểm kê), `opening_balances` (tồn đầu kỳ), `warehouse_imports` (import Excel), `warehouse_demo_batches` (nhãn dữ liệu demo kho).
Vai trò: vận hành kho — không trực tiếp phục vụ phân khúc khách hàng, nhưng gián tiếp ảnh hưởng tới khả năng giao hàng/đáp ứng đơn.

### Nhóm F — Phân tích khách hàng: RFM & K-Means (8 bảng)
`analytics_settings`, `rfm_runs`, `rfm_results`, `cluster_runs`, `cluster_results`, `cluster_centroids`, `cluster_labels`, `cluster_demo_batches`.
Vai trò: đây là **nhóm bảng trung tâm cho bài toán phân khúc khách hàng B2B** của đề tài — lưu toàn bộ cấu hình, kết quả, và lịch sử các lần chạy mô hình RFM và K-Means.

### Nhóm G — Nhật ký hệ thống (1 bảng)
`dkb_audit` — ghi nhận hành động quản trị (ai làm gì, khi nào, trên đối tượng nào).

### Phân tích toàn vẹn & chuẩn hoá
- **Khoá chính**: mọi bảng đều có PK rõ ràng — hoặc PK đơn (mã tự sinh dạng `TEXT`, ví dụ `orders.code`), hoặc PK ghép phản ánh đúng quan hệ 1-N giữa bảng cha/con (ví dụ `sales_lines(order_code, line_code)`, `rfm_results(run_id, customer)`).
- **Chuẩn hoá nhìn chung đạt mức 3NF** ở phần lớn các nhóm (ví dụ `customer_directory`, `product_directory` không có cột phụ thuộc bắc cầu rõ rệt). Ngoại lệ đáng chú ý:
  - **Trùng lặp cấu trúc có chủ đích** giữa `customers`↔`customer_directory` và `products`↔`product_directory`: đây là một lớp kiến trúc "seed trong mã nguồn + dữ liệu cũ + dữ liệu ghi đè" được gộp lại bằng hàm `mergeByCode(base, legacy, overrides)` (`backend/business.js:126-129`, dùng tại `catalog(db)` dòng 142-176) — không phải lỗi thiết kế ngẫu nhiên, mà là cách hệ thống tương thích ngược với dữ liệu demo gốc trong khi vẫn cho phép mở rộng hồ sơ đầy đủ. Tuy vậy đây vẫn là một dạng dư thừa dữ liệu cần lưu ý (xem "Vấn đề cần cải tiến" #1).
  - **Lưu giá trị đã tính sẵn cùng giá trị gốc**: `sales_lines.unit_price` (giá đã gồm chiết khấu/thuế, dùng trực tiếp cho mọi tính toán doanh thu) được lưu cùng `list_price`/`discount`/`tax` (dữ liệu gốc, dùng để hiển thị/kiểm tra lại) — một dạng denormalization có chủ đích phục vụ hiệu năng truy vấn và minh bạch hoá dữ liệu, không gây sai lệch vì `unit_price` được tính nhất quán tại thời điểm lưu (`backend/business.js:614-617,666-667,746-749`).
- **Toàn vẹn tham chiếu**: khoảng 40% số quan hệ (xem `DATABASE_RELATIONSHIPS.md`) không có `REFERENCES` ở CSDL — ví dụ `quotes.customer`, `payments.order_code`, `rfm_results.customer`, `cluster_results.customer`. Những quan hệ này chỉ được giữ đúng bởi mã ứng dụng, SQLite không chặn khi sai.

## 3.5.2 — Mô hình dữ liệu (ERD)

Xem toàn bộ tại [`DATABASE_ERD.puml`](DATABASE_ERD.puml) — có thể mở trực tiếp bằng draw.io (Extras → Edit Diagram → dán nội dung tệp) hoặc bất kỳ trình render PlantUML nào. Sơ đồ được chia theo 7 nhóm nghiệp vụ như mục 3.5.1 (dùng `package` trong PlantUML) để dễ đọc với số lượng 40 bảng.

Mỗi thực thể trong sơ đồ liệt kê đầy đủ khoá chính (`<<PK>>`) và khoá ngoại (`<<FK>>` nếu CSDL có ràng buộc, hoặc ghi chú "no FK" nếu quan hệ chỉ xử lý ở mã nguồn) khớp chính xác với `DATABASE_DICTIONARY.md`.

## 3.5.3 — Quan hệ giữa các bảng

Xem đầy đủ 52 quan hệ tại [`DATABASE_RELATIONSHIPS.md`](DATABASE_RELATIONSHIPS.md), chia theo 6 nhóm bảng có quan hệ nội nhóm/liên nhóm, mỗi dòng ghi rõ: bảng cha/con, trường liên kết, loại quan hệ (1-1/1-N), bắt buộc hay tuỳ chọn, có ràng buộc ở CSDL hay chỉ ở mã nguồn, và ý nghĩa nghiệp vụ.

Điểm nổi bật:
- Không có quan hệ N-N nào cần bảng nối — mọi phân cấp (Nhóm sản phẩm → Dòng sản phẩm → SKU) được mô hình hoá bằng chuỗi quan hệ 1-N.
- Một quan hệ đa hình duy nhất: `stock_movements.ref_table`/`ref_code` trỏ tới `goods_receipts`, `goods_issues`, hoặc `stocktakings` tuỳ theo giá trị `reason`.
- Không có `ON DELETE`/`ON UPDATE CASCADE` nào trong toàn bộ 16 migration — mọi FK ở hành vi mặc định `NO ACTION`.

## 3.5.4 — Chi tiết các bảng dữ liệu

Xem đầy đủ tại [`DATABASE_DICTIONARY.md`](DATABASE_DICTIONARY.md) — 40 bảng, mỗi bảng có bảng đặc tả theo đúng cấu trúc: STT | Tên trường | Kiểu dữ liệu | Độ dài | Khóa | Cho phép NULL | Giá trị mặc định | Ràng buộc | Mô tả, dựa trên câu lệnh `CREATE TABLE`/`ALTER TABLE` thực tế trong các migration, có trích dẫn tệp và dòng cho mỗi bảng.

## 6. Phân tích dữ liệu phục vụ RFM và K-Means

### 6.1. RFM (Recency – Frequency – Monetary)

**Bảng/trường đầu vào:**
- Nguồn giao dịch: `allSales(db, account)` (`backend/business.js:200-209`) — JOIN `orders` + `sales_lines`, lọc theo quyền xem của tài khoản (`canSeeCustomer`, dòng 191-193).
- Mỗi "dòng bán hàng" đưa vào tính RFM gồm: ngày bán (`orders.sale_date`), mã khách hàng (`orders.customer`), trạng thái đơn (`orders.status` — chỉ đơn hợp lệ mới tính), và giá trị dòng = `sales_lines.quantity * sales_lines.unit_price`.
- Kỳ phân tích và mốc đánh giá: `rfm_runs.start_date`, `rfm_runs.end_date`, `rfm_runs.as_of`.
- Ngưỡng điểm: đọc từ `analytics_settings` (id=`'rfm'`) qua `getConfig(db)` (`backend/business.js:211-214`), fallback về `rfmDefaults` trong mã nguồn nếu chưa cấu hình.

**Công thức tính (`shared/analytics.js`, hàm `calculateRfm`):**
- **R (Recency)** = số ngày từ ngày mua hợp lệ gần nhất của khách hàng đến `period.asOf`.
- **F (Frequency)** = số đơn hàng hợp lệ, khác nhau, nằm trong `[period.start, period.end]`.
- **M (Monetary)** = tổng giá trị (`rowValue`) của các dòng bán hợp lệ trong `[period.start, period.end]`.
- Mỗi chỉ số R/F/M được quy đổi thành điểm 1–5 bằng một trong hai phương pháp (chọn qua `config.method`): **ngưỡng cố định** (so với `config.recency`/`frequency`/`monetary` — các mốc số cụ thể) hoặc **ngưỡng theo phân vị (quantile)** của chính tập dữ liệu đang phân tích.
- Từ tổ hợp điểm, mỗi khách hàng được gán một **`segment`** cố định trong tập: `champion` (khách hàng xuất sắc), `loyal` (trung thành), `new` (mới), `growing` (đang phát triển), `risk` (có nguy cơ rời bỏ), `lost` (đã mất) — dựa trên ngưỡng điểm/số ngày được định nghĩa trong `shared/analytics.js`.

**Lưu trữ:** Mỗi lần chạy RFM tạo **một dòng `rfm_runs`** (tham số + ảnh chụp `settings` JSON) và **nhiều dòng `rfm_results`** (một dòng/khách hàng, lưu R/F/M thô, điểm 1-5, và `segment` cuối cùng). Kết quả **được lưu cố định (persist), không tính lại mỗi lần xem** — và vì `settings` được chụp ảnh riêng cho từng lần chạy, thay đổi ngưỡng toàn cục sau này không làm sai lệch cách hiểu các lần chạy cũ.

### 6.2. K-Means (phân khúc khách hàng B2B)

**Bảng/trường đầu vào** (`buildClusterDataset`, `backend/business.js:2206-2272`):
- Cùng nguồn giao dịch `allSales()` để tính R/F/M động cho từng khách hàng trong kỳ được chọn.
- Thuộc tính B2B lấy trực tiếp từ `customer_directory`: `sector` (ngành/Industry), `branch` (khu vực/Region), `company_size` (quy mô/CompanySize).
- Thuộc tính "nhóm sản phẩm ưa chuộng" (ProductGroup) **không lưu sẵn** — được tính động là nhóm sản phẩm chiếm doanh thu lớn nhất của từng khách hàng trong kỳ.
- Việc đưa vào mô hình từng nhóm thuộc tính (RFM/Industry/Region/CompanySize/ProductGroup) do người dùng chọn qua cờ `attrs` khi gọi API, lưu lại trong `cluster_runs.attributes`.

**Mã hoá & chuẩn hoá** (`backend/kmeans.js`):
- Phần đặc trưng số (R, F, M) được **chuẩn hoá z-score**: `numericBlock(values)` tính `mean`, `variance = Σ(x-mean)²/n`, `std = √variance`, rồi mã hoá mỗi giá trị bằng `(x-mean)/std` (hoặc 0 nếu `std=0`) — dòng 18-24.
- Phần đặc trưng phân loại (Industry/Region/CompanySize/ProductGroup) được **mã hoá one-hot**: `categoricalBlock(values, knownCategories)` (dòng 26-43), với giá trị thiếu được gán vào hạng mục đặc biệt `__unknown__` (không bị loại bỏ khỏi dữ liệu). Mỗi chiều one-hot được nhân với `1/√(số hạng mục)` để trung hoà ảnh hưởng của hạng mục có nhiều giá trị khác nhau lên khoảng cách Euclid tổng thể.
- Tham số chuẩn hoá (mean/std, danh sách hạng mục) được lưu lại trong `cluster_runs.preprocessing` để đảm bảo có thể diễn giải lại kết quả sau này.

**Nguồn gốc số cụm K:** `k` là **tham số do người dùng nhập vào request** khi lưu lần chạy (`data.k`, `backend/business.js:2294`), được giới hạn trong khoảng hợp lệ (`asInteger(data.k, 1, dataset.includedCount)`) — không phải hằng số cố định trong mã nguồn. Trước khi chốt K, hệ thống có một endpoint khảo sát riêng (`scanClusters`, dòng 2274-2286) tự sinh một dải K ứng viên (từ 2 đến `min(8, includedCount-1)+1`) để vẽ đồ thị elbow/silhouette tham khảo — kết quả khảo sát này **chỉ tính tạm thời, không lưu vào CSDL**.

Thuật toán K-Means (`backend/kmeans.js`) dùng khởi tạo **K-Means++**, khoảng cách **Euclid bình phương**, bộ sinh số giả-ngẫu-nhiên có seed (`mulberry32`, đảm bảo tái lập kết quả), chạy nhiều lần khởi tạo (`nInit`, mặc định 10) và chọn kết quả tốt nhất, với số vòng lặp tối đa (`maxIter`, mặc định 300).

**Lưu trữ:** Kết quả K-Means **được lưu cố định**, không chỉ tính rồi hiển thị: mỗi lần chạy (`saveClusterRun`, dòng 2288-2329) tạo **một dòng `cluster_runs`** (tham số + chỉ số đánh giá: `inertia`, `silhouette`, `iterations`, `converged`), **nhiều dòng `cluster_results`** (một dòng/khách hàng: cụm được gán, R/F/M, ảnh chụp sector/branch/company_size/product_group, khoảng cách tới tâm cụm), và **nhiều dòng `cluster_centroids`** (toạ độ tâm cụm theo từng đặc trưng).

**Xác định khách VIP/trung thành/tiềm năng/có nguy cơ rời bỏ** — đây là điểm khác biệt quan trọng so với RFM:
- `cluster_results.cluster` chỉ là **một chỉ số (0..k-1), không mang ý nghĩa cố định**. Hệ thống có một hàm phân tích (`explainCluster`, dòng 2331+) tính các chỉ số trung bình (`avgR`, `avgF`, `avgM`...) của từng cụm để **gợi ý tên nghiệp vụ** (ví dụ "VIP", "Thường xuyên", "Có nguy cơ rời bỏ", "Ít giao dịch") — việc gợi ý này diễn ra **ở phía trình duyệt, tính lại mỗi lần xem, không lưu vào CSDL.**
- Bảng `cluster_labels` chỉ lưu một **tên do quản lý tự nhập thủ công** (nếu họ chủ động đặt) — không phải nhãn tự động.
- **Ngược lại, `rfm_results.segment` được tính một lần và lưu cố định ngay khi chạy.**

→ Nguồn dữ liệu được dùng để *thực sự xác định* một khách hàng là VIP/trung thành/tiềm năng/có nguy cơ rời bỏ trong hệ thống hiện tại chủ yếu là **`rfm_results.segment`** (có lưu, có thể truy vấn lại trực tiếp từ CSDL theo thời gian) — còn nhãn nghiệp vụ cho từng cụm K-Means **chỉ tồn tại tạm thời tại thời điểm xem** (hoặc do quản lý gõ tay vào `cluster_labels.name`), không được CSDL lưu lại một cách hệ thống. Đây là một khoảng trống đáng lưu ý cho đề tài (xem mục dưới, hạng mục #7).

## Vấn đề cần cải tiến

| # | Hiện trạng | Ảnh hưởng | Đề xuất |
|---|---|---|---|
|1|Hai cặp bảng song song cho cùng một thực thể: `customers`↔`customer_directory`, `products`↔`product_directory`, được gộp lại bằng `mergeByCode()` khi đọc (`backend/business.js:126-176`).|Tăng độ phức tạp đọc/ghi, nguy cơ hai bảng lệch nhau theo thời gian (ví dụ tên khách hàng khác nhau giữa 2 bảng), khó bảo trì khi cần thêm trường mới.|Về lâu dài, hợp nhất `customers` vào `customer_directory` (và `products` vào `product_directory`) bằng một migration chuyển dữ liệu một lần, giữ các trường còn thiếu ở bảng gốc.|
|2|Bảng `demo_sessions` (`backend/drizzle/0000_analytics.sql:41-46`) không còn được bất kỳ đoạn mã nào trong `backend/business.js`/`backend/worker.js` đọc hoặc ghi — đã bị thay thế bởi `dkb_sessions` (tạo ở migration kế tiếp) nhưng chưa được dọn dẹp.|Bảng rác tồn tại vô hại nhưng gây nhiễu khi đọc schema, dễ gây hiểu nhầm khi phân tích hệ thống (như chính nhiệm vụ này).|Thêm migration `DROP TABLE demo_sessions` khi có điều kiện thay đổi schema (không áp dụng trong phạm vi tài liệu này do yêu cầu không chỉnh sửa mã nguồn/schema).|
|3|Cột `customers.owner` bị khoá cứng bằng `CHECK (owner IN ('lan','minh'))` — di sản từ bản demo ban đầu chỉ có 2 nhân viên bán hàng — trong khi `dkb_accounts.role='sales'` hiện đã hỗ trợ nhiều tài khoản bán hàng khác nhau.|Nếu còn phụ thuộc vào bảng `customers` (không phải `customer_directory`) ở bất kỳ luồng nào, việc thêm nhân viên bán hàng mới có thể bị CSDL chặn ghi.|Khi cho phép sửa schema, nới `CHECK` này thành so khớp động với `dkb_accounts` hoặc bỏ hẳn, chuyển kiểm tra miền giá trị owner cho `customer_directory`.|
|4|Nhiều cột trạng thái/miền giá trị không có `CHECK` ở CSDL dù có miền giá trị cố định trong mã nguồn: `orders.status`, `orders.branch`, `customer_directory.sector`, `customer_directory.branch`, `warehouses.branch` — trong khi các cột tương tự ở bảng khác (`quotes.status`, `goods_receipts.status`, `customer_requests.status`, `customer_directory.company_size`) đều có `CHECK`.|Thiếu nhất quán khiến một số bảng dễ bị ghi giá trị sai lệch nếu có lỗi logic ứng dụng hoặc ghi trực tiếp vào CSDL, không được lớp CSDL "chặn hộ".|Bổ sung `CHECK` tương ứng cho các cột này khi có điều kiện thay đổi schema, đồng bộ với danh sách giá trị đang dùng trong `backend/business.js` (`uiOrderStatuses`, `branches`, `sectors`).|
|5|Migration `0009_warehouse.sql` dựng lại bảng `password_requests` (đổi tên → tạo mới → copy dữ liệu → xoá bảng cũ) để thêm vai trò `warehouse`, nhưng bản tạo mới **không khai báo lại** `CHECK (source IN ('account','recovery'))` đã có từ `0003_password_recovery.sql:1-2`.|Ràng buộc giá trị hợp lệ cho cột `source` đã bị mất ở schema hiện tại — cột này hiện có thể nhận bất kỳ chuỗi nào mà CSDL không chặn.|Khi sửa schema lần tới, thêm lại `CHECK` này cho `password_requests.source`.|
|6|Khoảng 40% quan hệ giữa các bảng (ví dụ `quotes.customer`, `payments.order_code`, `rfm_results.customer`, `cluster_results.customer`, liên kết `product_directory.group_code`↔`product_groups.code`) không có `REFERENCES` ở CSDL, chỉ được giữ đúng bởi mã ứng dụng.|Nếu có lỗi logic ứng dụng hoặc thao tác ghi trực tiếp vào CSDL (ví dụ qua công cụ quản trị), dữ liệu có thể trở nên không nhất quán (con trỏ tới cha không tồn tại) mà CSDL không phát hiện được.|Với các trường hợp một-chiều rõ ràng (như `payments.order_code`, `cluster_results.customer`), bổ sung `REFERENCES` khi sửa schema là khả thi và an toàn (không đổi kiểu dữ liệu).|
|7|Nhãn nghiệp vụ cho khách hàng (VIP/Thường xuyên/Có nguy cơ rời bỏ/Ít giao dịch) khi phân tích bằng K-Means **không được lưu cố định** — chỉ tính tạm thời ở trình duyệt mỗi lần xem (`suggestClusterLabel`), khác với RFM mà `segment` được lưu cố định ngay trong `rfm_results`. Quản lý chỉ có thể lưu lại tên cụm nếu chủ động gõ tay vào `cluster_labels`.|Không thể truy vấn lịch sử "khách hàng X được gắn nhãn gì theo K-Means tại lần chạy Y" trực tiếp từ CSDL nếu quản lý chưa đặt tên tay; muốn biết phải tính lại từ `cluster_centroids`/`cluster_results` mỗi lần.|Khi sửa schema, có thể bổ sung một cột gợi ý nhãn tự động (snapshot) vào `cluster_results` hoặc `cluster_centroids` tại thời điểm lưu lần chạy, tương tự cách `rfm_results.segment` đang làm — giúp nhất quán giữa hai mô hình phân tích.|
|8|`sales_lines` lưu cả giá trị đã tính sẵn (`unit_price`, đã gồm chiết khấu/thuế) và dữ liệu gốc (`list_price`, `discount`, `tax`) — không phải lỗi tính toán, nhưng là một dạng dư thừa dữ liệu có chủ đích.|Không ảnh hưởng tới độ chính xác hiện tại, nhưng tăng rủi ro nếu một đoạn mã trong tương lai vô tình đọc `list_price` thay vì `unit_price` khi tính doanh thu.|Giữ nguyên nếu không sửa schema; khi có điều kiện, nên chú thích rõ trong mã nguồn (hoặc trong tài liệu kỹ thuật nội bộ) rằng `unit_price` là trường DUY NHẤT cần dùng cho tính doanh thu.|

---

*Toàn bộ nội dung trên được lập dựa trên việc đọc trực tiếp mã nguồn tại thời điểm phân tích; không chỉnh sửa mã nguồn, schema, migration, hoặc dữ liệu hiện có trong quá trình lập tài liệu này.*
