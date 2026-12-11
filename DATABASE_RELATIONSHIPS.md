# Bảng quan hệ giữa các bảng (3.5.3)

> Cột "Ràng buộc CSDL?": **Có** = có khai báo `REFERENCES` trong migration (SQLite/D1 áp dụng khi `PRAGMA foreign_keys=ON`, được `backend/local-server.mjs` bật tường minh — xem `backend/local-server.mjs:8-51`); **Không** = quan hệ chỉ được hai phía mã nguồn (`backend/business.js`) tự giữ nhất quán, CSDL không chặn nếu sai.
> Cột "Bắt buộc?": **Bắt buộc** = cột khoá ngoài là `NOT NULL`; **Tuỳ chọn** = cột khoá ngoài cho phép `NULL`.

## Nhóm A — Tài khoản & phân quyền

| STT | Bảng cha | Bảng con | Trường liên kết | Loại | Bắt buộc? | Ràng buộc CSDL? | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|---|---|
|1|`dkb_accounts`|`password_requests`|`password_requests.username → dkb_accounts.username`|1-N|Bắt buộc|Có|Một tài khoản có thể có nhiều yêu cầu cấp lại mật khẩu theo thời gian|
|2|`dkb_accounts`|`password_requests`|`password_requests.completed_by → dkb_accounts.username`|1-N|Tuỳ chọn|Có|Admin đã xử lý yêu cầu nào|
|3|`dkb_accounts`|`goods_issues`|`goods_issues.picker → dkb_accounts.username`|1-N|Tuỳ chọn|Có|Nhân viên kho được giao lấy hàng cho phiếu xuất|
|4|`dkb_accounts`|`dkb_sessions`|`dkb_sessions.username ↔ dkb_accounts.username`|1-N|Bắt buộc|**Không** — chỉ so khớp ở mã nguồn|Một tài khoản có nhiều phiên đăng nhập đồng thời|

## Nhóm B — Khách hàng (và liên kết tới bán hàng)

| STT | Bảng cha | Bảng con | Trường liên kết | Loại | Bắt buộc? | Ràng buộc CSDL? | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|---|---|
|5|`customers`|`orders`|`orders.customer → customers.code`|1-N|Bắt buộc|Có|Một khách hàng có nhiều đơn hàng|
|6|`customers`|`customer_directory`|`customer_directory.code ↔ customers.code`|1-1 (theo mã)|—|**Không** — hai bảng độc lập, trộn bằng `mergeByCode()` tại `backend/business.js:126-129`|Hồ sơ B2B đầy đủ của khách hàng (sector/branch/company_size/liên hệ) mở rộng cho bản ghi tối giản trong `customers`|
|7|`cluster_demo_batches`|`customer_directory`|`customer_directory.demo_batch → cluster_demo_batches.id`|1-N|Tuỳ chọn|Có|Khách hàng demo được sinh theo một lần tạo dữ liệu minh họa phân cụm|
|8|`customers`/`customer_directory`|`customer_requests`|`customer_requests.customer ↔ (code khách hàng)`|1-N|Bắt buộc|**Không FK**|Yêu cầu/nhu cầu sản phẩm do khách hàng gửi|
|9|`customers`/`customer_directory`|`quotes`|`quotes.customer ↔ (code khách hàng)`|1-N|Bắt buộc|**Không FK**|Một khách hàng có nhiều báo giá|
|10|`customers`/`customer_directory`|`rfm_results`|`rfm_results.customer ↔ (code khách hàng)`|1-N (qua từng lần chạy)|Bắt buộc|**Không FK**|Kết quả RFM của khách hàng tại một lần chạy|
|11|`customers`/`customer_directory`|`cluster_results`|`cluster_results.customer ↔ (code khách hàng)`|1-N (qua từng lần chạy)|Bắt buộc|**Không FK**|Kết quả phân cụm K-Means của khách hàng tại một lần chạy|

## Nhóm C — Sản phẩm

| STT | Bảng cha | Bảng con | Trường liên kết | Loại | Bắt buộc? | Ràng buộc CSDL? | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|---|---|
|12|`products`|`sales_lines`|`sales_lines.sku → products.code`|1-N|Bắt buộc|Có|Một sản phẩm xuất hiện trong nhiều dòng bán hàng|
|13|`products`|`goods_receipt_lines`|`goods_receipt_lines.sku → products.code`|1-N|Bắt buộc|Có|Một sản phẩm xuất hiện trong nhiều dòng nhập hàng|
|14|`products`|`goods_issue_lines`|`goods_issue_lines.sku → products.code`|1-N|Bắt buộc|Có|Một sản phẩm xuất hiện trong nhiều dòng xuất hàng|
|15|`products`|`stock_movements`|`stock_movements.sku → products.code`|1-N|Bắt buộc|Có|Lịch sử dịch chuyển kho của một sản phẩm|
|16|`products`|`inventory_balance`|`inventory_balance.sku → products.code`|1-N (theo kho)|Bắt buộc|Có|Tồn kho hiện tại của một sản phẩm tại từng kho|
|17|`products`|`stock_min_levels`|`stock_min_levels.sku → products.code`|1-N (theo kho)|Bắt buộc|Có|Mức tồn tối thiểu cảnh báo của một sản phẩm tại từng kho|
|18|`products`|`stocktaking_lines`|`stocktaking_lines.sku → products.code`|1-N|Bắt buộc|Có|Dòng kiểm kê của một sản phẩm|
|19|`products`|`opening_balances`|`opening_balances.sku → products.code`|1-N (theo kho)|Bắt buộc|Có|Tồn đầu kỳ của một sản phẩm tại từng kho|
|20|`products`|`product_directory`|`product_directory.code ↔ products.code`|1-1 (theo mã)|—|**Không** — trộn bằng `mergeByCode()`|Hồ sơ sản phẩm đầy đủ (nhóm, đơn vị, thông số, giá) mở rộng cho bản ghi tối giản|
|21|`product_groups`|`product_directory`|`product_directory.group_code ↔ product_groups.code`|1-N|Bắt buộc|**Không FK**|Một nhóm sản phẩm có nhiều sản phẩm|
|22|`product_groups`|`product_lines`|`product_lines.group_code ↔ product_groups.code`|1-N|Bắt buộc|**Không FK**|Một nhóm sản phẩm có nhiều dòng sản phẩm|
|23|`product_lines`|`product_directory`|`product_directory.product_code ↔ product_lines.code`|1-N|Tuỳ chọn|**Không FK**|Một dòng sản phẩm gồm nhiều SKU|
|24|`products`|`price_changes`|`price_changes.sku ↔ products.code`|1-N|Bắt buộc|**Không FK**|Lịch sử thay đổi giá của một sản phẩm|

## Nhóm D — Bán hàng

| STT | Bảng cha | Bảng con | Trường liên kết | Loại | Bắt buộc? | Ràng buộc CSDL? | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|---|---|
|25|`batches`|`orders`|`orders.batch → batches.id`|1-N|Bắt buộc|Có|Một lần nhập tệp bán hàng tạo ra nhiều đơn hàng|
|26|`orders`|`sales_lines`|`sales_lines.order_code → orders.code`|1-N|Bắt buộc|Có|Một đơn hàng có nhiều dòng sản phẩm|
|27|`cluster_demo_batches`|`orders`|`orders.demo_batch → cluster_demo_batches.id`|1-N|Tuỳ chọn|Có|Đơn hàng demo sinh theo một lần tạo dữ liệu minh họa phân cụm|
|28|`quotes`|`orders`|`orders.quote_code ↔ quotes.code`|1-1 (tuỳ chọn)|Tuỳ chọn|**Không FK**|Đơn hàng được tạo ra khi một báo giá được chuyển đổi thành công|
|29|`orders`|`quotes`|`quotes.order_code ↔ orders.code`|1-1 (tuỳ chọn, chiều ngược của #28)|Tuỳ chọn|**Không FK**|Báo giá lưu lại đơn hàng đã sinh ra từ nó (quan hệ hai chiều được mã nguồn tự đồng bộ, không có ràng buộc CSDL ở cả hai phía)|
|30|`orders`|`payments`|`payments.order_code ↔ orders.code`|1-N|Bắt buộc|**Không FK**|Một đơn hàng có thể được thanh toán nhiều lần (nhiều khoản)|
|31|`orders`|`goods_issues`|`goods_issues.order_code → orders.code`|1-N (thường 1-1)|Tuỳ chọn|Có|Phiếu xuất kho được lập để giao hàng cho một đơn bán|

## Nhóm E — Kho

| STT | Bảng cha | Bảng con | Trường liên kết | Loại | Bắt buộc? | Ràng buộc CSDL? | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|---|---|
|32|`warehouses`|`goods_receipts`|`goods_receipts.warehouse → warehouses.code`|1-N|Bắt buộc|Có|Một kho có nhiều phiếu nhập|
|33|`warehouses`|`goods_issues`|`goods_issues.warehouse → warehouses.code`|1-N|Bắt buộc|Có|Một kho có nhiều phiếu xuất|
|34|`warehouses`|`stock_movements`|`stock_movements.warehouse → warehouses.code`|1-N|Bắt buộc|Có|Lịch sử dịch chuyển của một kho|
|35|`warehouses`|`inventory_balance`|`inventory_balance.warehouse → warehouses.code`|1-N|Bắt buộc|Có|Tồn kho hiện tại theo từng kho|
|36|`warehouses`|`stock_min_levels`|`stock_min_levels.warehouse → warehouses.code`|1-N|Bắt buộc|Có|Mức tồn tối thiểu cảnh báo theo từng kho|
|37|`warehouses`|`stocktakings`|`stocktakings.warehouse → warehouses.code`|1-N|Bắt buộc|Có|Một kho có nhiều lần kiểm kê|
|38|`warehouses`|`opening_balances`|`opening_balances.warehouse → warehouses.code`|1-N|Bắt buộc|Có|Tồn đầu kỳ theo từng kho|
|39|`warehouses`|`warehouse_imports`|`warehouse_imports.warehouse → warehouses.code`|1-N|Bắt buộc|Có|Một kho có nhiều lần import Excel tồn đầu kỳ|
|40|`suppliers`|`goods_receipts`|`goods_receipts.supplier → suppliers.code`|1-N|Bắt buộc|Có|Một nhà cung cấp có nhiều phiếu nhập|
|41|`warehouse_demo_batches`|`suppliers`|`suppliers.demo_batch → warehouse_demo_batches.id`|1-N|Tuỳ chọn|Có|Nhà cung cấp demo theo một lần sinh dữ liệu kho|
|42|`warehouse_demo_batches`|`goods_receipts`,`goods_issues`,`stocktakings`,`stock_movements`,`stock_min_levels`,`opening_balances`|`<bảng>.demo_batch → warehouse_demo_batches.id`|1-N (×6 bảng)|Tuỳ chọn|Có|Dữ liệu kho demo theo một lần sinh|
|43|`goods_receipts`|`goods_receipt_lines`|`goods_receipt_lines.receipt_code → goods_receipts.code`|1-N|Bắt buộc|Có|Một phiếu nhập có nhiều dòng hàng|
|44|`goods_issues`|`goods_issue_lines`|`goods_issue_lines.issue_code → goods_issues.code`|1-N|Bắt buộc|Có|Một phiếu xuất có nhiều dòng hàng|
|45|`stocktakings`|`stocktaking_lines`|`stocktaking_lines.stocktaking_code → stocktakings.code`|1-N|Bắt buộc|Có|Một phiếu kiểm kê có nhiều dòng hàng|
|46|`warehouse_imports`|`opening_balances`|`opening_balances.import_id → warehouse_imports.id`|1-N|Tuỳ chọn|Có|Các dòng tồn đầu kỳ được tạo ra từ một lần import Excel|
|47|`goods_receipts`/`goods_issues`/`stocktakings`(đa hình)|`stock_movements`|`stock_movements.ref_table + stock_movements.ref_code ↔ <bảng tương ứng>.code`|N-1 (đa hình)|Bắt buộc|**Không** — tham chiếu đa hình, không thể khai báo FK thật trong SQL|Mỗi bản ghi dịch chuyển kho trỏ tới chứng từ nguồn (nhập/xuất/kiểm kê) đã sinh ra nó, loại chứng từ xác định bởi `reason`|

## Nhóm F — Phân tích khách hàng (RFM & K-Means)

| STT | Bảng cha | Bảng con | Trường liên kết | Loại | Bắt buộc? | Ràng buộc CSDL? | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|---|---|
|48|`rfm_runs`|`rfm_results`|`rfm_results.run_id → rfm_runs.id`|1-N|Bắt buộc|Có|Một lần chạy RFM sinh ra nhiều kết quả (mỗi khách hàng một dòng)|
|49|`cluster_runs`|`cluster_results`|`cluster_results.run_id → cluster_runs.id`|1-N|Bắt buộc|Có|Một lần chạy K-Means sinh ra nhiều kết quả (mỗi khách hàng một dòng)|
|50|`cluster_runs`|`cluster_centroids`|`cluster_centroids.run_id → cluster_runs.id`|1-N|Bắt buộc|Có|Một lần chạy K-Means sinh ra nhiều tâm cụm (mỗi cụm × mỗi đặc trưng một dòng)|
|51|`cluster_runs`|`cluster_labels`|`cluster_labels.run_id → cluster_runs.id`|1-N (tuỳ chọn, 0 hoặc 1 dòng/cụm)|Bắt buộc|Có|Tên nghiệp vụ thủ công gán cho từng cụm của một lần chạy|
|52|`cluster_demo_batches`|`customer_directory`,`orders`|xem #7, #27|—|—|Có|(trùng với nhóm B/D, liệt kê lại để đầy đủ theo nhóm F)|

## Tổng hợp đặc điểm nổi bật

- **52 quan hệ** được xác định trong toàn hệ thống, trải trên **40 bảng**.
- **Không có bất kỳ quan hệ N-N thực sự (bảng nối riêng) nào** trong toàn schema — tất cả quan hệ nhiều-nhiều tiềm năng (ví dụ sản phẩm ↔ nhóm sản phẩm qua nhiều cấp) đều được mô hình hoá dưới dạng 1-N phân cấp (nhóm → dòng → SKU), không có bảng trung gian kiểu `*_to_*`.
- **Khoảng 40% số quan hệ không có ràng buộc khoá ngoại ở tầng CSDL** (ví dụ `quotes.customer`, `payments.order_code`, `rfm_results.customer`, `cluster_results.customer`, toàn bộ liên kết `customer_directory`/`product_directory`/`product_groups`/`product_lines` với nhau) — tính toàn vẹn tham chiếu ở các trường hợp này **chỉ được đảm bảo bởi mã nguồn ứng dụng** (`backend/business.js`), không được SQLite/D1 tự kiểm tra. Đây là điểm cần lưu ý khi đánh giá rủi ro toàn vẹn dữ liệu (xem `DATABASE_ANALYSIS.md`, phần "Vấn đề cần cải tiến").
- **Một quan hệ đa hình** (`stock_movements.ref_table`/`ref_code`) — một thiết kế hợp lệ nhưng đánh đổi mất khả năng kiểm tra FK ở CSDL để đạt được tính tổng quát (một bảng log cho mọi loại chứng từ kho).
- **Không có `ON DELETE`/`ON UPDATE CASCADE` nào** được khai báo trên bất kỳ `REFERENCES` nào trong toàn bộ 16 migration — mọi FK đều ở hành vi mặc định `NO ACTION` của SQLite, nghĩa là xoá một bản ghi cha khi còn bản ghi con tham chiếu sẽ bị SQLite chặn lỗi (nếu `PRAGMA foreign_keys=ON`) thay vì tự động xoá/cập nhật theo tầng.
