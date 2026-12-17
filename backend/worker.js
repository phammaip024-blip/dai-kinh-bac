import { snapshotDate, categories, products, customers, sales, sampleCsv } from './demo-data.js';

const cookieName = 'dkb_session';
const sessionSeconds = 12 * 60 * 60;
const rememberSeconds = 30 * 24 * 60 * 60;
const maxUpload = 1024 * 1024;
const maxRows = 1000;
const baseHeaders = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'X-Robots-Tag': 'noindex, nofollow',
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'"
};

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function respond(body, type, status = 200, headers = {}) {
  return new Response(body, { status, headers: { ...baseHeaders, 'Content-Type': type, ...headers } });
}

function json(data, status = 200, headers) {
  return respond(JSON.stringify(data), 'application/json; charset=utf-8', status, headers);
}

function clock() {
  return Math.floor(Date.now() / 1000);
}

function sessionCookie(request,id,age=sessionSeconds) {
  const secure = new URL(request.url).protocol === 'https:';
  return cookieName + '=' + id + '; Path=/; HttpOnly' + (age==null ? '' : '; Max-Age=' + age) +
    (secure ? '; Secure; SameSite=None; Partitioned' : '; SameSite=Lax');
}

async function readSession(db, request, visitor) {
  const value = request.headers.get('cookie')?.split(';').map(part => part.trim())
    .find(part => part.startsWith(cookieName + '='))?.split('=')[1];
  if (!value || !/^[a-f0-9-]{36}$/.test(value)) return null;
  const session = await db.prepare('SELECT id,username,credential_version FROM dkb_sessions WHERE id=? AND visitor=? AND expires>?')
    .bind(value,visitor,clock()).first();
  if (!session) return null;
  const account = await findAccount(db,session.username);
  return account?.enabled && account.password_hash && session.credential_version===account.auth_version ? {id:session.id,account} : null;
}

async function newSession(db,request,visitor,account,old,kind,remember=false) {
  const id = crypto.randomUUID();
  const ttl = remember ? rememberSeconds : sessionSeconds;
  const statements = [
    db.prepare('DELETE FROM dkb_sessions WHERE expires<=?').bind(clock()),
    db.prepare('INSERT INTO dkb_sessions(id,visitor,username,expires,credential_version) VALUES (?,?,?,?,?)').bind(id,visitor,account.username,clock()+ttl,account.auth_version)
  ];
  if (old) statements.push(db.prepare('DELETE FROM dkb_sessions WHERE id=? AND visitor=?').bind(old.id,visitor));
  if (kind) statements.push(auditRow(db,account.username,kind,account.username));
  await db.batch(statements);
  return {session:{id,account},headers:{'Set-Cookie':sessionCookie(request,id,remember?ttl:null)}};
}

async function sessionView(db,account) {
  return account.must_change_password ? {mustChange:true,name:account.name} : readBusinessWorkspace(db,account);
}

function validDate(value) {
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(value)) return false;
  const day = new Date(value + 'T00:00:00Z');
  return Number.isFinite(+day) && day.toISOString().slice(0, 10) === value;
}

function validNumber(value, min, max) {
  return /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max;
}

const isCode = value => /^[A-Z0-9][A-Z0-9_.\/-]{0,29}$/.test(value);
const isName = value => value.length > 0 && value.length <= 120 && !/[\u0000-\u001F\u007F]/.test(value);

function parseCsv(csv) {
  const input = csv.replace(/^\uFEFF/, '');
  const heading = input.split(/\r?\n/, 1)[0];
  const delimiter = heading.includes(';') && !heading.includes(',') ? ';' : ',';
  const records = [];
  let cells = [];
  let value = '';
  let quoted = false;
  let closed = false;
  let line = 1;
  let startLine = 1;

  function cell() {
    cells.push(value.trim());
    value = '';
    closed = false;
  }

  function row() {
    cell();
    if (cells.some(Boolean)) records.push({ line: startLine, cells });
    cells = [];
    startLine = ++line;
  }

  for (let index = 0; index < input.length; index++) {
    const char = input[index];
    if (quoted) {
      if (char === '"') {
        if (input[index + 1] === '"') {
          value += '"';
          index++;
        } else {
          quoted = false;
          closed = true;
        }
      } else {
        if (char === '\n') line++;
        value += char;
      }
    } else if (char === delimiter) {
      cell();
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[index + 1] === '\n') index++;
      row();
    } else if (char === '"' && !value && !closed) {
      quoted = true;
    } else if (closed || char === '"') {
      throw new HttpError(422, 'Dấu ngoặc kép không hợp lệ ở dòng ' + line + '.');
    } else {
      value += char;
    }
    if (records.length > maxRows + 1) throw new HttpError(422, 'Mỗi tệp được nhập tối đa 1.000 dòng.');
  }

  if (quoted) throw new HttpError(422, 'Thiếu dấu ngoặc kép đóng ở dòng ' + startLine + '.');
  row();
  if (records.length < 2) throw new HttpError(422, 'Tệp cần có dòng tiêu đề và ít nhất một dòng bán hàng.');
  if (records.length > maxRows + 1) throw new HttpError(422, 'Mỗi tệp được nhập tối đa 1.000 dòng.');
  return records;
}

const required = ['madonhang', 'ngayban', 'makhachhang', 'masanpham', 'soluong', 'dongia'];
const aliases = new Map([
  ['mahanghoa', 'masanpham'],
  ['sku', 'masanpham'],
  ['ngaydonhang', 'ngayban'],
  ['ngaydat', 'ngayban'],
  ['giatri', 'thanhtien'],
  ['tongtien', 'thanhtien']
]);
const seedOrderIds = new Set(sales.map(row => row.order));

async function validateCsv(db, csv, account) {
  const [header, ...records] = parseCsv(csv);
  const columns = header.cells.map(label => {
    const normalized = label.toLowerCase();
    return aliases.get(normalized) ?? normalized;
  });
  const missing = required.filter(key => !columns.includes(key));
  if (missing.length) throw new HttpError(422, 'Thiếu cột bắt buộc. Hãy đối chiếu với tệp CSV mẫu.', missing);
  if (new Set(columns).size !== columns.length) throw new HttpError(422, 'Tiêu đề có cột bị trùng.');
  const hasAmountColumn = columns.includes('thanhtien');

  const [ordersResult,{customerMap,productMap,groupMap}] = await Promise.all([
    dbRows(db,'SELECT code FROM orders'), catalog(db)
  ]);
  const currentOrders = new Set(ordersResult.map(row => row.code));
  const groupNames = new Map([...groupMap.values()].map(group => [group.name,group]));
  const seenCustomerCodes = new Set(customerMap.keys());
  const seenProductCodes = new Set(productMap.keys());
  const clean = [];
  const rows = [];
  const orderMap = new Map();
  const linesSeenAt = new Map();
  const usedCustomers = new Map();
  const usedProducts = new Map();
  let needsFix = 0;
  let duplicates = 0;

  for (const record of records) {
    const base = { line: record.line, order: '', lineCode: '', date: '', customer: '', sku: '', qty: null, price: null };
    const fail = (column, message, status = 'needs-fix') => {
      rows.push({ ...base, status, message: 'Cột ' + column + ': ' + message });
      needsFix++;
      if (status === 'duplicate') duplicates++;
    };
    if (record.cells.length !== columns.length) {
      fail('(toàn dòng)', 'có ' + record.cells.length + ' cột, khác ' + columns.length + ' cột ở dòng tiêu đề.');
      continue;
    }

    const entry = Object.fromEntries(columns.map((key, index) => [key, record.cells[index]]));
    const order = (entry.madonhang || '').toUpperCase();
    const customer = (entry.makhachhang || '').toUpperCase();
    const sku = (entry.masanpham || '').toUpperCase();
    const date = entry.ngayban || '';
    const lineCode = (entry.madong || sku).toUpperCase();
    base.order = order; base.lineCode = lineCode; base.date = date; base.customer = customer; base.sku = sku;
    base.qty = entry.soluong ?? ''; base.price = entry.dongia ?? '';

    if (!isCode(order)) { fail('MaDonHang', 'giá trị "' + (entry.madonhang || '') + '" không đúng định dạng mã. Dùng chữ/số, bắt đầu bằng chữ hoặc số.'); continue; }
    if (!validDate(date)) { fail('NgayBan', 'giá trị "' + date + '" không hợp lệ. Dùng định dạng YYYY-MM-DD.'); continue; }
    if (!isCode(customer)) { fail('MaKhachHang', 'giá trị "' + (entry.makhachhang || '') + '" không đúng định dạng mã.'); continue; }
    if (!isCode(sku)) { fail('MaSanPham', 'giá trị "' + (entry.masanpham || '') + '" không đúng định dạng mã.'); continue; }
    if (!isCode(lineCode)) { fail('MaDong', 'giá trị "' + (entry.madong || '') + '" không đúng định dạng mã.'); continue; }
    if (!validNumber(entry.soluong, 1, 100000)) { fail('SoLuong', 'giá trị "' + (entry.soluong || '') + '" cần là số nguyên từ 1 đến 100.000.'); continue; }
    if (!validNumber(entry.dongia, 0, 100000000)) { fail('DonGia', 'giá trị "' + (entry.dongia || '') + '" cần là số nguyên từ 0 đến 100.000.000.'); continue; }

    const qty = +entry.soluong, price = +entry.dongia;
    base.qty = qty; base.price = price;
    const branch = (entry.machinhanh || customerMap.get(customer)?.branch || 'BAC').toUpperCase();
    const status = (entry.trangthai || 'completed').toLowerCase();
    if (!allowedBranch(branch)) { fail('MaChiNhanh', 'giá trị "' + (entry.machinhanh || '') + '" không hợp lệ. Dùng BAC hoặc NAM.'); continue; }
    if (!Object.hasOwn(orderStatuses, status)) { fail('TrangThai', 'giá trị "' + (entry.trangthai || '') + '" không hợp lệ. Dùng pending, confirmed, completed hoặc canceled.'); continue; }

    if (hasAmountColumn && (entry.thanhtien || '').trim()) {
      const given = entry.thanhtien.trim();
      const expected = qty * price;
      if (!/^\d+$/.test(given) || +given !== expected) {
        fail('ThanhTien', 'giá trị ' + (given || '(trống)') + ' không khớp số lượng × đơn giá = ' + expected +
          (/^\d+$/.test(given) ? ' (chênh lệch ' + (+given - expected) + ')' : '') + '. Hãy kiểm tra lại tệp nguồn.');
        continue;
      }
    }

    if (seedOrderIds.has(order) || currentOrders.has(order)) {
      fail('MaDonHang', 'mã đơn ' + order + ' đã tồn tại trong hệ thống. Tệp này có thể đã được nhập trước đó.', 'duplicate');
      continue;
    }
    const key = order + '|' + lineCode;
    if (linesSeenAt.has(key)) {
      fail('MaDong', 'dòng ' + lineCode + ' của đơn ' + order + ' bị trùng với dòng ' + linesSeenAt.get(key) + ' trong tệp. Nếu một SKU xuất hiện nhiều lần trong đơn, hãy điền MaDong riêng cho từng dòng.', 'duplicate');
      continue;
    }
    const orderInfo = orderMap.get(order);
    if (orderInfo) {
      const mismatch = orderInfo.date !== date ? 'NgayBan' : orderInfo.customer !== customer ? 'MaKhachHang' :
        orderInfo.branch !== branch ? 'MaChiNhanh' : orderInfo.status !== status ? 'TrangThai' : '';
      if (mismatch) { fail(mismatch, 'khác với dòng đầu tiên của đơn ' + order + ' (dòng ' + orderInfo.line + '). Các dòng trong một đơn phải cùng ngày, khách hàng, chi nhánh và trạng thái.'); continue; }
    }

    const cName = entry.tenkhachhang || '';
    const cOwner = (entry.nhanvienphutrach || '').toLowerCase().replace(/^nv\./, '');
    const fixedCustomer = customerMap.get(customer);
    const newOwner = !fixedCustomer && cOwner ? await findAccount(db,cOwner) : null;
    if ((fixedCustomer && !canSeeCustomer(account,fixedCustomer)) ||
        (!fixedCustomer && account.role === 'sales' && cOwner !== account.username)) {
      fail('MaKhachHang', 'khách hàng ' + customer + ' nằm ngoài phạm vi phụ trách của tài khoản đang nhập.');
      continue;
    }
    if (!fixedCustomer && (!isName(cName) || !newOwner?.enabled || newOwner.role !== 'sales')) {
      fail('TenKhachHang/NhanVienPhuTrach', 'khách hàng mới ' + customer + ' cần TenKhachHang hợp lệ và NhanVienPhuTrach là tên đăng nhập một nhân viên kinh doanh đang hoạt động.');
      continue;
    }
    if (fixedCustomer && cName && cName !== fixedCustomer.name) { fail('TenKhachHang', 'tên "' + cName + '" khác với tên đã lưu "' + fixedCustomer.name + '" cho khách hàng ' + customer + '.'); continue; }
    if (fixedCustomer && cOwner && cOwner !== fixedCustomer.owner) { fail('NhanVienPhuTrach', 'người phụ trách "' + cOwner + '" khác với người đang phụ trách "' + (fixedCustomer.owner || '—') + '" cho khách hàng ' + customer + '.'); continue; }

    const pName = entry.tensanpham || '';
    const pCategory = entry.nhomsanpham || '';
    const fixedProduct = productMap.get(sku);
    const group = groupNames.get(pCategory);
    if (!fixedProduct && (!isName(pName) || !group?.enabled || account.role === 'sales')) {
      fail('TenSanPham/NhomSanPham', 'SKU ' + sku + ' chưa có trong danh mục và cần TenSanPham hợp lệ cùng NhomSanPham đang hoạt động (quyền nhập của nhân viên không được khai báo sản phẩm mới).');
      continue;
    }
    if (fixedProduct && pName && pName !== fixedProduct.name) { fail('TenSanPham', 'tên "' + pName + '" khác với tên đã lưu "' + fixedProduct.name + '" cho SKU ' + sku + '.'); continue; }
    if (fixedProduct && pCategory && pCategory !== fixedProduct.category) { fail('NhomSanPham', 'nhóm "' + pCategory + '" khác với nhóm đã lưu "' + fixedProduct.category + '" cho SKU ' + sku + '.'); continue; }

    const cSector = (entry.nganhnghe || '').trim();
    if (!fixedCustomer && cSector && !sectors.includes(cSector)) {
      fail('NganhNghe', 'giá trị "' + cSector + '" không hợp lệ. Dùng một trong: ' + sectors.join(', ') + '.');
      continue;
    }
    const cSizeResult = companySizeFromText(entry.quymodoanhnghiep);
    if (!fixedCustomer && entry.quymodoanhnghiep && !cSizeResult.ok) {
      fail('QuyMoDoanhNghiep', 'giá trị "' + entry.quymodoanhnghiep + '" không hợp lệ. Dùng Siêu nhỏ, Nhỏ, Vừa hoặc Lớn.');
      continue;
    }
    const cContact = (entry.nguoilienhe || '').trim();
    const cPhone = (entry.dienthoai || '').trim();
    const cEmail = (entry.email || '').trim();
    const cAddress = (entry.diachi || '').trim();
    if (!fixedCustomer && cPhone && !/^[+\d() .-]{7,32}$/.test(cPhone)) { fail('DienThoai', 'giá trị "' + cPhone + '" không hợp lệ.'); continue; }
    if (!fixedCustomer && cEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cEmail)) { fail('Email', 'giá trị "' + cEmail + '" không hợp lệ.'); continue; }

    const c = fixedCustomer ?? {code:customer,name:cName,owner:cOwner,sector:cSector && sectors.includes(cSector) ? cSector : 'Khác',
      company_size:cSizeResult.value,contact:cContact,phone:cPhone,email:cEmail,address:cAddress,branch,revision:crypto.randomUUID()};
    const p = fixedProduct ?? {code:sku,name:pName,category:pCategory,group_code:group.code,unit:'Cái',specs:'',price:null,enabled:1,revision:crypto.randomUUID()};
    customerMap.set(customer,c);
    productMap.set(sku,p);
    usedCustomers.set(customer,c);
    usedProducts.set(sku,p);
    orderMap.set(order,{order,date,customer,branch,status,line:record.line});
    linesSeenAt.set(key, record.line);
    clean.push({ order, date, customer, sku, line: lineCode, qty, price, customerName: c.name, productName: p.name });
    rows.push({ ...base, status: 'valid', message: '' });
  }

  return { clean, rows, orderMap, usedCustomers, usedProducts, seenCustomerCodes, seenProductCodes, total: records.length, needsFix, duplicates };
}

function csvSummary(result) {
  return {
    total: result.total,
    valid: result.clean.length,
    needsFix: result.needsFix,
    duplicates: result.duplicates,
    orderCount: result.orderMap.size,
    revenue: result.clean.reduce((sum, row) => sum + row.qty * row.price, 0),
    rows: result.rows
  };
}

function appendInsert(db, statements, query, items) {
  for (let start = 0; start < items.length; start += 100) {
    statements.push(db.prepare(query).bind(JSON.stringify(items.slice(start, start + 100))));
  }
}

async function persistImport(db, name, result, account) {
  const id = crypto.randomUUID();
  const customerRows=[...result.usedCustomers.values()];
  const productRows=[...result.usedProducts.values()];
  const statements=[db.prepare('INSERT INTO batches(id,filename,created_at,lines,orders,operator) VALUES (?,?,?,?,?,?)')
    .bind(id,name,nowIso(),result.clean.length,result.orderMap.size,account.username)];
  appendInsert(db,statements,`INSERT INTO customers (code,name,owner)
    SELECT value->>'$.code',value->>'$.name',CASE WHEN value->>'$.owner'='minh' THEN 'minh' ELSE 'lan' END FROM json_each(?) WHERE 1
    ON CONFLICT(code) DO NOTHING`,customerRows);
  appendInsert(db,statements,`INSERT INTO products (code,name,category)
    SELECT value->>'$.code',value->>'$.name',value->>'$.category' FROM json_each(?) WHERE 1
    ON CONFLICT(code) DO NOTHING`,productRows);
  appendInsert(db,statements,`INSERT INTO customer_directory (code,name,owner,sector,contact,phone,email,address,branch,company_size,revision)
    SELECT value->>'$.code',value->>'$.name',value->>'$.owner',value->>'$.sector',value->>'$.contact',
    value->>'$.phone',value->>'$.email',value->>'$.address',value->>'$.branch',value->>'$.company_size',value->>'$.revision' FROM json_each(?)`,
    customerRows.filter(row => !result.seenCustomerCodes.has(row.code)));
  appendInsert(db,statements,`INSERT INTO product_directory (code,name,group_code,unit,specs,enabled,price,product_code,revision)
    SELECT value->>'$.code',value->>'$.name',value->>'$.group_code',value->>'$.unit',value->>'$.specs',
    value->>'$.enabled',value->>'$.price',NULL,value->>'$.revision' FROM json_each(?)`,
    productRows.filter(row => !result.seenProductCodes.has(row.code)));
  const asSales = account.role === 'sales';
  appendInsert(db,statements,`INSERT INTO orders (code,sale_date,customer,batch,branch,status)
    SELECT value->>'$.order',value->>'$.date',${asSales ?
      `CASE WHEN COALESCE((SELECT CASE WHEN d.code IS NULL THEN c.owner ELSE d.owner END
        FROM customers c LEFT JOIN customer_directory d ON d.code=c.code WHERE c.code=value->>'$.customer'),'')
        = value->>'$.operator' THEN value->>'$.customer' ELSE NULL END` : "value->>'$.customer'"},
    value->>'$.batch',value->>'$.branch',value->>'$.status' FROM json_each(?)`,
    [...result.orderMap.values()].map(row => ({...row,batch:id,operator:account.username})));
  appendInsert(db,statements,`INSERT INTO sales_lines (order_code,line_code,sku,quantity,unit_price)
    SELECT value->>'$.order',value->>'$.line',value->>'$.sku',value->>'$.qty',value->>'$.price' FROM json_each(?)`,result.clean);
  statements.push(auditRow(db,account.username,'Nhập dữ liệu bán hàng',id,name + ' · ' + result.clean.length + ' dòng'));
  try {
    await db.batch(statements);
  } catch (error) {
    if (/constraint/i.test(String(error))) throw new HttpError(409,'Dữ liệu đã thay đổi trong lúc nhập. Hãy kiểm tra lại tệp.');
    throw error;
  }
}

async function limitedBody(request,limit) {
  if (!request.body) throw new HttpError(400,'Yêu cầu không có nội dung.');
  const reader=request.body.getReader();
  const parts=[];
  let length=0;
  for (;;) {
    const {done,value}=await reader.read();
    if (done) break;
    length+=value.byteLength;
    if (length>limit) {
      await reader.cancel();
      throw new HttpError(413,'Nội dung tải lên vượt giới hạn cho phép.');
    }
    parts.push(value);
  }
  const output=new Uint8Array(length);
  let offset=0;
  for (const part of parts) {
    output.set(part,offset);
    offset+=part.length;
  }
  return output;
}
async function importBody(request) {
  let filename;
  try {
    filename=decodeURIComponent(request.headers.get('x-dkb-filename')??'');
  } catch {
    throw new HttpError(400,'Tên tệp không hợp lệ.');
  }
  if (!isName(filename) || !/\.(csv|xlsx)$/i.test(filename) || /[\\/]/.test(filename)) throw new HttpError(400,'Hãy chọn tệp .CSV hoặc .XLSX.');
  const bytes=await limitedBody(request,maxUpload);
  try {
    const csv=/\.xlsx$/i.test(filename) ? await readWorkbook(bytes) : new TextDecoder('utf-8',{fatal:true}).decode(bytes);
    return {filename,csv};
  } catch (error) {
    throw new HttpError(422,/\.xlsx$/i.test(filename) ? (error instanceof RangeError ? 'Tệp Excel bị hỏng.' : error.message) : 'Hãy lưu tệp ở định dạng CSV UTF-8.');
  }
}
async function importWorkbookBody(request) {
  let filename;
  try {
    filename=decodeURIComponent(request.headers.get('x-dkb-filename')??'');
  } catch {
    throw new HttpError(400,'Tên tệp không hợp lệ.');
  }
  if (!isName(filename) || !/\.xlsx$/i.test(filename) || /[\\/]/.test(filename)) throw new HttpError(400,'Hãy chọn tệp .XLSX có nhiều trang tính.');
  const bytes=await limitedBody(request,maxUpload);
  try {
    const sheets=await readWorkbookSheets(bytes);
    return {filename,sheets};
  } catch (error) {
    throw new HttpError(422, error instanceof RangeError ? 'Tệp Excel bị hỏng.' : error.message);
  }
}
function requiredSheets(sheets,...names) {
  const found=names.map(name => sheets.get(name));
  if (found.some(csv => csv===undefined)) throw new HttpError(422,'Tệp Excel cần có đủ các trang tính: '+names.join(', ')+'.');
  return found;
}
async function jsonBody(request) {
  const bytes=await limitedBody(request,66000);
  try {
    const value=JSON.parse(new TextDecoder().decode(bytes));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('invalid object');
    return value;
  } catch {
    throw new HttpError(400,'Dữ liệu gửi lên không hợp lệ.');
  }
}

async function api(request, db, url, visitor, env) {
  const method=request.method;
  const route=url.pathname;
  if (method==='POST' && (request.headers.get('x-dkb-request')!=='1' ||
      (request.headers.has('origin') && request.headers.get('origin')!==url.origin))) {
    throw new HttpError(403,'Yêu cầu cần được gửi từ trang Đại Kinh Bắc.');
  }
  if (method==='POST' && route==='/api/password/recover') {
    await requestPasswordRecovery(db,await jsonBody(request));
    return json({message:'Nếu tài khoản đủ điều kiện, yêu cầu đã được gửi. Vui lòng liên hệ quản trị viên để xác minh và nhận mật khẩu tạm.'},202);
  }
  const session=await readSession(db,request,visitor);
  if (method==='GET' && route==='/api/workspace') {
    if (session) return json(await sessionView(db,session.account));
    return json({locked:true,needsSetup:!(await findAccount(db,'admin'))?.password_hash});
  }
  if (method==='POST' && route==='/api/logout') {
    if (session) await db.prepare('DELETE FROM dkb_sessions WHERE id=? AND visitor=?').bind(session.id,visitor).run();
    return json({locked:true,needsSetup:false},200,{'Set-Cookie':sessionCookie(request,'',0)});
  }
  if (method==='POST' && route==='/api/setup') {
    if ((await findAccount(db,'admin'))?.password_hash) throw new HttpError(409,'Tài khoản quản trị đã được thiết lập. Hãy đăng nhập.');
    const account=await bootstrapAdmin(db,await jsonBody(request));
    const {headers}=await newSession(db,request,visitor,account,session,'Thiết lập tài khoản quản trị');
    return json(await sessionView(db,account),201,headers);
  }
  if (method==='POST' && route==='/api/login') {
    const body=await jsonBody(request);
    const account=await authenticateAccount(db,body);
    const {headers}=await newSession(db,request,visitor,account,session,'Đăng nhập tài khoản nội bộ',body.remember===true||body.remember==='on');
    return json(await sessionView(db,account),200,headers);
  }
  if (!session) throw new HttpError(401,'Bạn cần đăng nhập để tiếp tục.');
  const account=session.account;
  if (method==='POST' && route==='/api/password/change') {
    const changed=await changeTemporaryPassword(db,account,await jsonBody(request));
    const {headers}=await newSession(db,request,visitor,changed,session);
    return json(await sessionView(db,changed),200,headers);
  }
  if (account.must_change_password) throw new HttpError(403,'Hãy đặt mật khẩu mới trước khi sử dụng hệ thống.');
  if (method==='POST' && route==='/api/password/request') {
    await submitPasswordRequest(db,account,await jsonBody(request));
    return json(await readBusinessWorkspace(db,account),201);
  }
  if (method==='POST' && (route==='/api/import/validate' || route==='/api/import/commit')) {
    if (!baseView(account).canImport) throw new HttpError(403,'Tài khoản chưa được cấp quyền nhập dữ liệu.');
    const {filename,csv}=await importBody(request);
    const result=await validateCsv(db,csv,account);
    const summary=csvSummary(result);
    if (route==='/api/import/validate') return json(summary);
    if (summary.needsFix) throw new HttpError(422,'Tệp có dữ liệu cần sửa. Hãy sửa lỗi và kiểm tra lại.',
      result.rows.filter(row=>row.status!=='valid').slice(0,15).map(row=>'Dòng '+row.line+': '+row.message));
    await persistImport(db,filename,result,account);
    return json({...summary,workspace:await readBusinessWorkspace(db,account)},201);
  }
  if (method==='POST' && (route==='/api/warehouse/opening-import/validate' || route==='/api/warehouse/opening-import/commit')) {
    const warehouse=url.searchParams.get('warehouse') ?? '';
    const asOfDate=url.searchParams.get('asOfDate') ?? '';
    const {filename,csv}=await importBody(request);
    const directory=await catalog(db);
    if (route==='/api/warehouse/opening-import/validate') return json(await previewOpeningBalanceImport(db,account,directory,warehouse,asOfDate,csv));
    const result=await commitOpeningBalanceImport(db,account,directory,warehouse,asOfDate,filename,csv);
    return json({...result,workspace:await readBusinessWorkspace(db,account)},201);
  }
  if (method==='POST' && (route==='/api/warehouse/opening-import-batch/validate' || route==='/api/warehouse/opening-import-batch/commit')) {
    const {filename,csv}=await importBody(request);
    const directory=await catalog(db);
    if (route==='/api/warehouse/opening-import-batch/validate') return json(await previewOpeningImportBatch(db,account,directory,csv));
    const result=await commitOpeningImportBatch(db,account,directory,filename,csv);
    return json({...result,workspace:await readBusinessWorkspace(db,account)},201);
  }
  if (method==='POST' && (route==='/api/warehouse/directory-import/validate' || route==='/api/warehouse/directory-import/commit')) {
    const {filename,csv}=await importBody(request);
    const directory=await catalog(db);
    if (route==='/api/warehouse/directory-import/validate') return json(await previewWarehouseDirectoryImport(db,account,directory,csv));
    const result=await commitWarehouseDirectoryImport(db,account,directory,filename,csv);
    return json({...result,workspace:await readBusinessWorkspace(db,account)},201);
  }
  if (method==='POST' && (route==='/api/suppliers/import/validate' || route==='/api/suppliers/import/commit')) {
    const {filename,csv}=await importBody(request);
    const directory=await catalog(db);
    if (route==='/api/suppliers/import/validate') return json(await previewSupplierImport(db,account,directory,csv));
    const result=await commitSupplierImport(db,account,directory,filename,csv);
    return json({...result,workspace:await readBusinessWorkspace(db,account)},201);
  }
  if (method==='POST' && (route==='/api/customers/b2b-import/validate' || route==='/api/customers/b2b-import/commit')) {
    const {filename,csv}=await importBody(request);
    const directory=await catalog(db);
    if (route==='/api/customers/b2b-import/validate') return json(await previewCustomerB2BImport(db,account,directory,csv));
    const result=await commitCustomerB2BImport(db,account,directory,filename,csv);
    return json({...result,workspace:await readBusinessWorkspace(db,account)},201);
  }
  if (method==='POST' && (route==='/api/warehouse/receipts/import/validate' || route==='/api/warehouse/receipts/import/commit')) {
    const {filename,sheets}=await importWorkbookBody(request);
    const [headerCsv,detailCsv]=requiredSheets(sheets,'Receipt_Header','Receipt_Detail');
    const directory=await catalog(db);
    if (route==='/api/warehouse/receipts/import/validate') return json(await previewReceiptImport(db,account,directory,headerCsv,detailCsv));
    const result=await commitReceiptImport(db,account,directory,filename,headerCsv,detailCsv);
    return json({...result,workspace:await readBusinessWorkspace(db,account)},201);
  }
  if (method==='POST' && (route==='/api/warehouse/issues/import/validate' || route==='/api/warehouse/issues/import/commit')) {
    const {filename,sheets}=await importWorkbookBody(request);
    const [headerCsv,detailCsv]=requiredSheets(sheets,'Issue_Header','Issue_Detail');
    const directory=await catalog(db);
    if (route==='/api/warehouse/issues/import/validate') return json(await previewIssueImport(db,account,directory,headerCsv,detailCsv));
    const result=await commitIssueImport(db,account,directory,filename,headerCsv,detailCsv);
    return json({...result,workspace:await readBusinessWorkspace(db,account)},201);
  }
  if (method==='POST' && (route==='/api/warehouse/stocktakings/import/validate' || route==='/api/warehouse/stocktakings/import/commit')) {
    const {filename,sheets}=await importWorkbookBody(request);
    const [headerCsv,detailCsv]=requiredSheets(sheets,'Stocktaking_Header','Stocktaking_Detail');
    const directory=await catalog(db);
    if (route==='/api/warehouse/stocktakings/import/validate') return json(await previewStocktakingImport(db,account,directory,headerCsv,detailCsv));
    const result=await commitStocktakingImport(db,account,directory,filename,headerCsv,detailCsv);
    return json({...result,workspace:await readBusinessWorkspace(db,account)},201);
  }
  if (method==='GET' && route==='/api/rfm/preview') return json(await previewRfm(db,account,await catalog(db)));
  if (method==='GET' && route==='/api/rfm/run') return json(await readRfmRun(db,account,await catalog(db),url.searchParams.get('id')));
  if (method==='GET' && route==='/api/clusters/run') return json(await readClusterRun(db,account,await catalog(db),url.searchParams.get('id')));
  if (method==='GET' && route==='/api/clusters/compare') return json(await compareClusterRuns(db,account,await catalog(db),url.searchParams.get('a'),url.searchParams.get('b')));
  if (method==='GET' && route==='/api/ai/history') return json(await readAiHistory(db,account));
  if (method==='POST' && route==='/api/ai/ask') return json(await askAI(db,account,await jsonBody(request),env));
  if (method==='POST' && [
    '/api/customers/save','/api/customers/assign','/api/products/save','/api/groups/save','/api/prices/save',
    '/api/quotes/save','/api/quotes/convert','/api/requests/save','/api/sales-orders/save','/api/sales-orders/cancel','/api/sales-orders/status',
    '/api/payments/save','/api/account/save','/api/rfm/run','/api/rfm/config','/api/clusters/scan','/api/clusters/run','/api/clusters/label',
    '/api/orders/delivery','/api/orders/revenue','/api/product-lines/save',
    '/api/suppliers/save','/api/warehouses/save','/api/warehouse/receipts/save','/api/warehouse/receipts/confirm','/api/warehouse/receipts/cancel',
    '/api/warehouse/issues/save','/api/warehouse/issues/confirm','/api/warehouse/issues/cancel','/api/warehouse/issues/start-picking',
    '/api/warehouse/stocktakings/save','/api/warehouse/stocktakings/confirm','/api/warehouse/stocktakings/cancel',
    '/api/warehouse/min-levels/save','/api/warehouse/opening-balance/save',
    '/api/warehouse/demo/generate','/api/warehouse/demo/clear','/api/clusters/demo/generate','/api/clusters/demo/clear'
  ].includes(route)) {
    const data=await jsonBody(request);
    if (route==='/api/account/save') await setAccount(db,account,data);
    else if (route==='/api/rfm/config') await saveRfmConfig(db,account,data);
    else {
      const directory=await catalog(db);
      if (route==='/api/rfm/run') {
        const id=await saveRfm(db,account,directory,data);
        return json({...await readRfmRun(db,account,directory,id),workspace:await readBusinessWorkspace(db,account)},201);
      }
      if (route==='/api/clusters/scan') return json(await scanClusters(db,account,directory,data));
      if (route==='/api/clusters/run') {
        const id=await saveClusterRun(db,account,directory,data);
        return json({...await readClusterRun(db,account,directory,id),workspace:await readBusinessWorkspace(db,account)},201);
      }
      if (route==='/api/clusters/label') await saveClusterLabel(db,account,data);
      if (route==='/api/customers/save' || route==='/api/customers/assign') await updateCustomer(db,account,directory,data,route.endsWith('assign'));
      if (route==='/api/products/save' || route==='/api/prices/save') await updateProduct(db,account,directory,data,route.includes('prices'));
      if (route==='/api/groups/save') await updateGroup(db,account,directory,data);
      if (route==='/api/product-lines/save') await updateProductLine(db,account,directory,data);
      if (route==='/api/quotes/save') await updateQuote(db,account,directory,data);
      if (route==='/api/quotes/convert') await convertQuote(db,account,directory,data);
      if (route==='/api/requests/save') await updateCustomerRequest(db,account,directory,data);
      if (route==='/api/sales-orders/save') await updateOrder(db,account,directory,data);
      if (route==='/api/sales-orders/cancel') await cancelOrder(db,account,directory,data);
      if (route==='/api/sales-orders/status') await advanceOrderStatus(db,account,directory,data);
      if (route==='/api/payments/save') await postPayment(db,account,directory,data);
      if (route==='/api/orders/delivery') await setDeliveryStatus(db,account,directory,data);
      if (route==='/api/orders/revenue') await setRevenueRecorded(db,account,directory,data);
      if (route==='/api/suppliers/save') await updateSupplier(db,account,data);
      if (route==='/api/warehouses/save') await updateWarehouse(db,account,directory,data);
      if (route==='/api/warehouse/receipts/save') await updateGoodsReceipt(db,account,directory,data);
      if (route==='/api/warehouse/receipts/confirm') await confirmGoodsReceipt(db,account,directory,data);
      if (route==='/api/warehouse/receipts/cancel') await cancelGoodsReceipt(db,account,data);
      if (route==='/api/warehouse/issues/save') await updateGoodsIssue(db,account,directory,data);
      if (route==='/api/warehouse/issues/confirm') await confirmGoodsIssue(db,account,directory,data);
      if (route==='/api/warehouse/issues/cancel') await cancelGoodsIssue(db,account,data);
      if (route==='/api/warehouse/issues/start-picking') await startPicking(db,account,data);
      if (route==='/api/warehouse/stocktakings/save') await updateStocktaking(db,account,directory,data);
      if (route==='/api/warehouse/stocktakings/confirm') await confirmStocktaking(db,account,directory,data);
      if (route==='/api/warehouse/stocktakings/cancel') await cancelStocktaking(db,account,data);
      if (route==='/api/warehouse/min-levels/save') await saveMinLevel(db,account,directory,data);
      if (route==='/api/warehouse/opening-balance/save') await saveOpeningBalance(db,account,directory,data);
      if (route==='/api/warehouse/demo/generate') await generateWarehouseDemo(db,account,directory,data);
      if (route==='/api/warehouse/demo/clear') await clearWarehouseDemo(db,account,data);
      if (route==='/api/clusters/demo/generate') await generateClusterDemo(db,account,directory,data);
      if (route==='/api/clusters/demo/clear') await clearClusterDemo(db,account,data);
    }
    const updated=await findAccount(db,account.username);
    if (updated.auth_version !== account.auth_version) {
      return json({locked:true,needsSetup:false},200,{'Set-Cookie':sessionCookie(request,'',0)});
    }
    return json(await sessionView(db,updated));
  }
  throw new HttpError(404,'Không tìm thấy trang.');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method==='GET' && url.pathname==='/api/health') {
      try {
        await env.DB.prepare('SELECT count(*) AS ready FROM password_requests').first();
        return json({status:'ready',version:3});
      } catch {
        return json({status:'unavailable',version:3},503);
      }
    }
    const visitor = request.headers.get('oai-authenticated-user-id');
    if (!visitor) {
      if (request.method === 'GET' && url.pathname === '/') {
        return new Response(null, { status: 302, headers: { ...baseHeaders, Location: '/signin-with-chatgpt?return_to=%2F' } });
      }
      return json({ error: 'Vui lòng đăng nhập vào website riêng tư.' }, 401);
    }

    try {
      if (url.pathname.startsWith('/api/')) return await api(request, env.DB, url, visitor, env);
      if (url.pathname.startsWith('/templates/')) {
        const signedIn=await readSession(env.DB,request,visitor);
        if (!signedIn || signedIn.account.must_change_password) throw new HttpError(401,'Đăng nhập để tải tệp mẫu.');
        const warehouseTemplate=url.pathname.startsWith('/templates/ton-kho-mau');
        const customerB2BTemplate=url.pathname.startsWith('/templates/khach-hang-b2b-mau');
        const profile=baseView(signedIn.account);
        if (warehouseTemplate ? !profile.canWarehouseOps : customerB2BTemplate ? !profile.canCustomers : !profile.canImport) {
          throw new HttpError(403,warehouseTemplate ? 'Tài khoản chưa có quyền thao tác kho.' :
            customerB2BTemplate ? 'Tài khoản chưa có quyền quản lý khách hàng.' : 'Tài khoản chưa có quyền nhập dữ liệu.');
        }
      }
      if (request.method !== 'GET') throw new HttpError(405, 'Phương thức không được hỗ trợ.');
      switch (url.pathname) {
        case '/': return respond(assets.html, 'text/html; charset=utf-8');
        case '/style.css': return respond(assets.css, 'text/css; charset=utf-8');
        case '/app.js': return respond(assets.js, 'text/javascript; charset=utf-8');
        case '/templates/ban-hang-mau.xlsx':
          return respond(makeWorkbook(sampleCsv.trim().split(/\r?\n/).map(row => row.split(','))), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 200, {
            'Content-Disposition': 'attachment; filename="dai-kinh-bac-ban-hang-mau.xlsx"'
          });
        case '/templates/ban-hang-mau.csv':
          return respond('\uFEFF' + sampleCsv, 'text/csv; charset=utf-8', 200, {
            'Content-Disposition': 'attachment; filename="dai-kinh-bac-ban-hang-mau.csv"'
          });
        case '/templates/ton-kho-mau.xlsx':
          return respond(makeWorkbook(openingBalanceTemplateRows), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 200, {
            'Content-Disposition': 'attachment; filename="dai-kinh-bac-ton-kho-mau.xlsx"'
          });
        case '/templates/khach-hang-b2b-mau.xlsx':
          return respond(makeWorkbook(customerB2BTemplateRows), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 200, {
            'Content-Disposition': 'attachment; filename="dai-kinh-bac-khach-hang-b2b-mau.xlsx"'
          });
        case '/templates/ton-kho-mau.csv':
          return respond('\uFEFF' + openingBalanceTemplateCsv, 'text/csv; charset=utf-8', 200, {
            'Content-Disposition': 'attachment; filename="dai-kinh-bac-ton-kho-mau.csv"'
          });
        case '/templates/khach-hang-b2b-mau.csv':
          return respond('﻿' + customerB2BTemplateCsv, 'text/csv; charset=utf-8', 200, {
            'Content-Disposition': 'attachment; filename="dai-kinh-bac-khach-hang-b2b-mau.csv"'
          });
        default: throw new HttpError(404, 'Không tìm thấy trang.');
      }
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message, details: error.details }, error.status);
      console.error('DKB request failed',url.pathname,error instanceof Error ? error.message.slice(0,200) : 'unknown');
      return json({ error: 'Máy chủ tạm thời không xử lý được yêu cầu. Vui lòng thử lại.' }, 500);
    }
  }
};
