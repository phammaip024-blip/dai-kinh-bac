# Đại Kinh Bắc · Quản trị và phân tích kinh doanh

Ứng dụng minh họa sáu phân hệ theo SRS: quản trị hệ thống, khách hàng, sản phẩm và bảng giá, bán hàng và dữ liệu, phân tích kinh doanh, phân khúc và báo cáo. Mã nguồn dùng JavaScript, Node.js và SQLite khi chạy trên máy cá nhân. Bộ dữ liệu khởi tạo là dữ liệu mô phỏng.

## Cấu trúc dự án

| Thư mục | Nội dung |
|---|---|
| `frontend/` | Các màn hình đăng nhập, tổng quan, danh mục và báo cáo. HTML ở `index.html`, CSS ở `style.css`, mã trình duyệt ở `app.js` và `business-ui.js`. |
| `backend/` | API, đăng nhập, phân quyền, xử lý nghiệp vụ, dữ liệu mẫu và các tệp tạo bảng SQLite trong `drizzle/`. `local-server.mjs` chạy ứng dụng trên máy. |
| `shared/` | Mã tính RFM và xử lý Excel dùng chung. |
| `scripts/` | Tạo bản chạy và kiểm thử nghiệp vụ. |

Cả giao diện và API được phục vụ cùng địa chỉ. Khởi động ứng dụng bằng một lệnh tại thư mục gốc chứa `package.json`.

## Chạy trên Windows

1. Cài [Node.js 24 LTS](https://nodejs.org/en/download/).
2. Giải nén dự án, mở thư mục chứa `package.json` bằng VS Code.
3. Chọn **Terminal → New Terminal** và chạy:

   ```powershell
   node --version
   npm.cmd run dev
   ```

4. Mở [http://localhost:4173](http://localhost:4173). Lần đầu, ứng dụng yêu cầu đặt mật khẩu cho tài khoản `admin`. Cửa sổ terminal cần mở trong khi dùng website. Nhấn `Ctrl+C` để dừng.

Ứng dụng dùng thư viện chuẩn của Node.js, nên có thể chạy ngay sau khi giải nén. Nếu cổng 4173 đã được dùng, chạy `npm.cmd run dev -- --port 4174` và mở `http://localhost:4174`.

SQLite lưu dữ liệu tại `.local-data/dai-kinh-bac.sqlite`. Các lần mở sau giữ lại tài khoản, đơn nhập, báo giá và thiết lập trong tệp này. Bản chạy tại máy và bản website đã triển khai dùng cơ sở dữ liệu riêng.

## Đăng nhập và thử các vai trò

Sau khi thiết lập `admin`, vào **Quản trị hệ thống → Tài khoản và quyền → Chỉnh sửa** để cấp mật khẩu cho các tài khoản mẫu sau. Sau đó **Đăng xuất** và đăng nhập bằng tài khoản vừa được cấp.

| Tên đăng nhập | Vai trò | Luồng để kiểm tra |
|---|---|---|
| `admin` | Quản trị viên | Tài khoản, danh mục, bảng giá, cấu hình RFM và nhật ký |
| `manager` | Trưởng phòng kinh doanh | Phân công khách hàng, xem toàn bộ khách hàng, chạy RFM |
| `lan`, `minh` | Nhân viên kinh doanh | Xem khách hàng được giao, lập báo giá, yêu cầu đổi mật khẩu |
| `ketoan` | Kế toán | Nhập Excel hoặc CSV, ghi nhận thanh toán |
| *(tạo mới với vai trò* `Nhân viên kho` *)* | Nhân viên kho | Lập và xác nhận phiếu nhập/xuất/kiểm kê, thiết lập mức tồn tối thiểu, nhập tồn đầu kỳ |

Để đổi mật khẩu, nhân viên dùng **Menu tài khoản → Yêu cầu đổi mật khẩu**. Quản trị viên chọn **Chỉnh sửa** tại tài khoản có yêu cầu rồi cấp mật khẩu tạm. Người dùng đăng nhập bằng mật khẩu tạm và đặt mật khẩu mới để vào hệ thống.

Nếu quên mật khẩu, chọn **Quên mật khẩu?** ngay dưới nút **Đăng nhập**, nhập tên đăng nhập và bấm **Gửi yêu cầu**. Màn hình dùng cùng một thông báo cho các tên đăng nhập hợp lệ. Quản trị viên xác minh người gửi qua kênh liên hệ nội bộ, sau đó mở **Tài khoản và quyền → Chỉnh sửa**, đánh dấu đã xác minh và cấp mật khẩu tạm. Khi đăng nhập bằng mật khẩu tạm, người dùng phải đặt mật khẩu mới.

## Quản lý kho

Vai trò `Nhân viên kho` (tạo tại **Quản trị hệ thống → Tài khoản và quyền → Thêm tài khoản**, chọn vai trò *Nhân viên kho*) thao tác phân hệ kho; Admin, Trưởng phòng kinh doanh, Kế toán và Nhân viên kho đều xem được toàn bộ dữ liệu kho; Nhân viên kinh doanh chỉ xem tồn khả dụng rút gọn theo SKU.

Có 2 kho khởi tạo sẵn theo chi nhánh: `KHO-BAC` (Kho Miền Bắc) và `KHO-NAM` (Kho Miền Nam). Trước khi lập phiếu nhập, tạo nhà cung cấp tại trang **Nhà cung cấp**.

Luồng cơ bản:

1. **Nhập kho**: lập phiếu nhập (Nháp) → sửa số lượng/đơn giá → **Xác nhận** để cộng vào tồn thực tế. Phiếu đã xác nhận không sửa được; cần điều chỉnh thì dùng Kiểm kê.
2. **Xuất kho**: lập phiếu xuất, có thể gắn với một đơn hàng bán đang ở trạng thái Đã xác nhận/Đang xử lý/Giao một phần (chỉ tạo được khi còn số lượng chưa xuất hết và còn tồn khả dụng) → **Xác nhận** để trừ tồn thực tế; đơn hàng liên quan tự chuyển sang Giao một phần hoặc Hoàn thành theo số đã xuất. Có thể xuất nhiều đợt cho một đơn. Phiếu đã xác nhận có thể **Đảo kho** để hoàn lại tồn và lùi trạng thái đơn hàng, vẫn giữ lịch sử.
3. **Kiểm kê**: lập phiếu, nhập số lượng thực tế đếm được cho từng SKU → **Xác nhận** để tự tạo điều chỉnh tăng/giảm theo chênh lệch với tồn hệ thống.
4. **Tồn đầu kỳ**: tại trang **Tồn kho**, dùng **Nhập tồn đầu kỳ** để ghi nhận tồn ban đầu theo kho/SKU (một lần duy nhất mỗi kho/SKU; dữ liệu đơn hàng đã nhập từ AMIS MISA trước đây không bị tính lại thành phiếu xuất).

Trang **Cảnh báo tồn kho** liệt kê sản phẩm hết hàng, dưới mức tồn tối thiểu và tồn lâu không phát sinh xuất kho (mức tối thiểu và số ngày tồn lâu thiết lập theo từng SKU tại trang Tồn kho hoặc Cảnh báo). Trang **Báo cáo kho** xuất Excel, CSV hoặc PDF.

Giới hạn hiện tại: không có bảng giữ hàng riêng (số đang giữ tính động từ đơn hàng); không lưu trạng thái đã xem cảnh báo; nhập tồn đầu kỳ chỉ qua form nhiều dòng, không có import CSV hàng loạt; giá trị tồn kho chỉ tính được cho SKU có dữ liệu giá vốn (từ tồn đầu kỳ hoặc phiếu nhập đã xác nhận).

## Đưa mã lên GitHub riêng tư

1. Cài và đăng nhập [GitHub Desktop](https://desktop.github.com/).
2. Chọn **File → Add Local Repository…** và chọn thư mục chứa `package.json`. Nếu GitHub Desktop báo thư mục chưa có Git, bấm **create a repository** trong hộp thoại và kiểm tra đường dẫn vẫn là thư mục đã giải nén. Tạo commit đầu tiên trong tab **Changes** nếu ứng dụng hiển thị tệp chưa commit.
3. Chọn **Publish repository**, đặt tên repo và giữ dấu tích **Keep this code private**. Sau khi tạo xong, dùng **Push origin** cho các lần cập nhật.

Có thể dùng Git và [GitHub CLI](https://cli.github.com/) từ thư mục chứa `package.json` thay cho GitHub Desktop:

```powershell
git init -b main
git add .
git commit -m "Initial commit - Dai Kinh Bac"
gh auth login --hostname github.com --git-protocol https --web
gh repo create dai-kinh-bac --private --source=. --remote=origin --push
```

Lệnh trên tạo một repo mới trên tài khoản đã đăng nhập. Tệp cấu hình môi trường, cơ sở dữ liệu SQLite và thư mục build đã được loại trừ khỏi Git bằng `.gitignore`.

## Kiểm thử và định dạng tệp

Chạy `npm.cmd test` trong terminal VS Code để kiểm thử tích hợp với SQLite trong bộ nhớ. Kiểm thử bao phủ đăng nhập, khóa tài khoản, yêu cầu đổi mật khẩu, phân quyền và các luồng chính của sáu phân hệ.

Màn hình nhập liệu có mẫu XLSX và CSV UTF-8. Mỗi tệp có tối đa 1.000 dòng và 1 MB. Mỗi dòng biểu diễn một sản phẩm trong đơn. Các dòng trùng SKU trong một đơn cần `MaDong` riêng. Nhân viên có quyền nhập chỉ dùng khách hàng thuộc phạm vi phụ trách và SKU đã có trong danh mục. Báo cáo tải được ở dạng XLSX, CSV hoặc PDF. Báo giá tải ở dạng PDF.
