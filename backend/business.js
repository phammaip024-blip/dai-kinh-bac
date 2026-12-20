const roles = {
  admin:'Quản trị viên', manager:'Trưởng phòng kinh doanh', sales:'Nhân viên kinh doanh', accounting:'Kế toán', warehouse:'Nhân viên kho'
};
const branches = [{code:'BAC',name:'Miền Bắc'},{code:'NAM',name:'Miền Nam'}];
function allowedWarehouse(directory,code,previousCode) {
  const warehouse = directory.warehouseMap.get(code);
  return !!warehouse && (!!warehouse.enabled || previousCode === code);
}
const openingBalanceTemplateRows = [
  ['SKU','TenSanPham','DonViTinh','SoLuongTonBanDau','DonGiaVon','GhiChu'],
  ['MA-SKU-VI-DU','Tên sản phẩm (chỉ để đối chiếu; không dùng để liên kết)','Cái','100','150000','Xóa dòng ví dụ này trước khi nhập dữ liệu thật.']
];
const openingBalanceTemplateCsv = openingBalanceTemplateRows.map(row => row.join(',')).join('\r\n') + '\r\n';
const customerB2BTemplateRows = [
  ['MaKhachHang','NganhNghe','QuyMoDoanhNghiep','KhuVuc','NguoiLienHe','DienThoai','Email','DiaChi'],
  ['KH-001','Sản xuất','Vừa','BAC','Nguyễn Văn A','0901234567','lienhe@khachhang.vn','123 Đường ABC, Hà Nội']
];
const customerB2BTemplateCsv = customerB2BTemplateRows.map(row => row.join(',')).join('\r\n') + '\r\n';
const sectors = ['Sản xuất','Thương mại','Chế tạo máy','Dịch vụ kỹ thuật','Khác'];
const companySizes = [{code:'micro',name:'Siêu nhỏ'},{code:'small',name:'Nhỏ'},{code:'medium',name:'Vừa'},{code:'large',name:'Lớn'}];
const allowedCompanySize = value => !value || companySizes.some(item => item.code === value);
function companySizeFromText(value) {
  const text = normalizeImportText(value);
  if (!text) return { ok:true, value:null };
  const byCode = companySizes.find(item => item.code === text);
  if (byCode) return { ok:true, value:byCode.code };
  const byName = companySizes.find(item => normalizeImportText(item.name) === text);
  if (byName) return { ok:true, value:byName.code };
  return { ok:false, value:null };
}
const paymentMethods = { transfer:'Chuyển khoản', cash:'Tiền mặt', other:'Khác' };
const orderStatuses = { pending:'Mới', confirmed:'Đã xác nhận', completed:'Hoàn thành', canceled:'Đã hủy' };
const deliveryStatuses = { delivered:'Hoàn thành', pending:'Chưa hoàn thành' };
const standardGroups = categories.map((name,index) => ({code:['DONG-CO','HOP-SO','BIEN-TAN','NHONG-XICH','KHAC'][index],name,notes:'',enabled:1,revision:''}));
const groupCodeByName = new Map(standardGroups.map(group => [group.name,group.code]));
const extraDemoSkus = [
  {code:'BRG-001',name:'Vòng bi chặn',category:'Khác',price:185000},
  {code:'BRG-002',name:'Vòng bi chặn',category:'Khác',price:210000}
];
const standardProductLines = [
  {code:'PRD-MTR-075',name:'Động cơ giảm tốc 0.75 kW',group:'Động cơ giảm tốc'},
  {code:'PRD-MTR-150',name:'Động cơ giảm tốc 1.5 kW',group:'Động cơ giảm tốc'},
  {code:'PRD-MTR-220',name:'Động cơ giảm tốc 2.2 kW',group:'Động cơ giảm tốc'},
  {code:'PRD-MTR-370',name:'Động cơ giảm tốc 3.7 kW',group:'Động cơ giảm tốc'},
  {code:'PRD-GBX-NMRV',name:'Hộp số trục vít NMRV',group:'Hộp số'},
  {code:'PRD-INV-075',name:'Biến tần 0.75 kW',group:'Biến tần'},
  {code:'PRD-INV-220',name:'Biến tần 2.2 kW',group:'Biến tần'},
  {code:'PRD-INV-550',name:'Biến tần 5.5 kW',group:'Biến tần'},
  {code:'PRD-SPR-040',name:'Nhông xích tải 40 răng',group:'Nhông xích'},
  {code:'PRD-CHN-080',name:'Xích con lăn 08B',group:'Nhông xích'},
  {code:'PRD-BRG-A',name:'Vòng bi chặn',group:'Khác'},
  {code:'PRD-BRG-B',name:'Vòng bi chặn',group:'Khác'}
].map(item => ({code:item.code,name:item.name,group_code:groupCodeByName.get(item.group) ?? 'KHAC',enabled:1,revision:''}));
const skuProductCode = {
  'MTR-075':'PRD-MTR-075','MTR-150':'PRD-MTR-150','MTR-220':'PRD-MTR-220','MTR-370':'PRD-MTR-370',
  'GBX-050':'PRD-GBX-NMRV','GBX-063':'PRD-GBX-NMRV','GBX-090':'PRD-GBX-NMRV',
  'INV-075':'PRD-INV-075','INV-220':'PRD-INV-220','INV-550':'PRD-INV-550',
  'SPR-040':'PRD-SPR-040','CHN-080':'PRD-CHN-080',
  'BRG-001':'PRD-BRG-A','BRG-002':'PRD-BRG-B'
};
const starterAccounts = [
  {username:'admin',name:'Quản trị hệ thống',role:'admin'},
  {username:'manager',name:'Trưởng phòng Kinh doanh',role:'manager'},
  {username:'lan',name:'Nguyễn Lan',role:'sales'},
  {username:'minh',name:'Trần Minh',role:'sales'},
  {username:'ketoan',name:'Kế toán Đại Kinh Bắc',role:'accounting'}
].map(account => ({...account,enabled:1,import_allowed:0,analyze_allowed:1,password_hash:'',salt:'',auth_version:'',must_change_password:0}));
const starterCustomers = customers.map((item,index) => ({
  ...item, branch:index % 4 < 2 ? 'BAC' : 'NAM', sector:sectors[index % 4],
  contact:'', phone:'', email:'', address:'', revision:''
}));
const starterOwnership = new Map(starterCustomers.map(item => [item.code,item]));
const archivedOrders = sales.map(row => {
  const index = +row.order.slice(-3);
  const status = index % 29 === 0 ? 'canceled' : index % 23 === 0 ? 'pending' : index % 17 === 0 ? 'confirmed' : 'completed';
  return { ...row, branch:starterOwnership.get(row.customer).branch, status,
    deliveryStatus: status === 'canceled' ? null : index % 13 === 0 ? null : index % 11 === 0 ? 'pending' : 'delivered',
    revenueRecorded: status === 'canceled' ? null : index % 19 === 0 ? null : index % 7 === 0 ? 0 : 1 };
});

const allowedBranch = value => branches.some(item => item.code === value);
const nowIso = () => new Date().toISOString();
const dbRows = async (db,sql,...args) => (await (args.length ? db.prepare(sql).bind(...args) : db.prepare(sql)).all()).results;
const baseView = account => {
  const initials = account.name.split(/\s+/).slice(-2).map(word => word[0]).join('').toUpperCase().slice(0,2);
  return {
    id:account.username, name:account.name, initials, role:account.role, label:roles[account.role],
    scope:account.role === 'sales' ? 'Khách hàng ' + account.name.split(' ').at(-1) + ' phụ trách' :
      account.role === 'admin' ? 'Quản trị và đối soát kỹ thuật' : account.role === 'accounting' ? 'Nhập liệu, giao dịch và công nợ' :
      account.role === 'warehouse' ? 'Nhập, xuất và kiểm kê kho' : 'Toàn bộ khách hàng',
    canImport:account.role === 'accounting' || (account.role === 'sales' && !!account.import_allowed),
    canAnalyze:account.role==='manager'||(account.role==='sales'&&!!account.analyze_allowed),
    canCustomers:['manager','sales'].includes(account.role),
    canProducts:['manager','sales','admin'].includes(account.role),
    canQuotes:['manager','sales'].includes(account.role),
    canRequests:['manager','sales'].includes(account.role),
    canOrders:['manager','sales'].includes(account.role),
    canFinance:['manager','accounting'].includes(account.role),
    canWarehouseOps:account.role==='warehouse',
    canWarehouseFull:['admin','manager','accounting','warehouse'].includes(account.role),
    canWarehouseBasic:account.role==='sales'
  };
};
function requireRole(account,...allowed) {
  if (!allowed.includes(account.role)) throw new HttpError(403,'Vai trò hiện tại chưa được cấp quyền thực hiện thao tác này.');
}
function asText(value,limit=120) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (text.length > limit || /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)) throw new HttpError(422,'Một trường văn bản vượt quá độ dài cho phép hoặc chứa ký tự không hợp lệ.');
  return text;
}
function asCode(value) {
  const code = asText(value,30).toUpperCase();
  if (!isCode(code)) throw new HttpError(422,'Mã cần bắt đầu bằng chữ hoặc số và chỉ chứa ký tự hợp lệ.');
  return code;
}
function asInteger(value,min,max) {
  if ((typeof value !== 'number' && typeof value !== 'string') || String(value).trim() === '' || !Number.isSafeInteger(Number(value)) || +value < min || +value > max) {
    throw new HttpError(422,'Giá trị số nằm ngoài phạm vi hợp lệ.');
  }
  return +value;
}
function auditRow(db,actor,action,target,note='') {
  return db.prepare('INSERT INTO dkb_audit VALUES (?,?,?,?,?,?)').bind(crypto.randomUUID(),nowIso(),actor,action,target,note);
}
function mergeByCode(base, legacy, overrides) {
  const map = new Map();
  for (const item of [...base,...legacy,...overrides]) map.set(item.code, {...map.get(item.code),...item});
  return map;
}
async function accountDirectory(db) {
  const overrides = await dbRows(db,'SELECT * FROM dkb_accounts');
  const users = new Map(starterAccounts.map(item => [item.username,item]));
  for (const account of overrides) users.set(account.username,{...users.get(account.username),...account});
  return users;
}
async function findAccount(db, username) {
  const item = starterAccounts.find(account => account.username === username);
  const override = await db.prepare('SELECT * FROM dkb_accounts WHERE username=?').bind(username).first();
  return override ? {...item,...override} : item ?? null;
}
async function catalog(db) {
  const [legacyCustomers,customerUpdates,legacyProducts,productUpdates,groupUpdates,productLineUpdates,warehouseRows] = await Promise.all([
    dbRows(db,'SELECT * FROM customers'), dbRows(db,'SELECT * FROM customer_directory'),
    dbRows(db,'SELECT * FROM products'), dbRows(db,'SELECT * FROM product_directory'), dbRows(db,'SELECT * FROM product_groups'),
    dbRows(db,'SELECT * FROM product_lines'), dbRows(db,'SELECT * FROM warehouses ORDER BY code')
  ]);
  const warehouseMap = new Map(warehouseRows.map(item => [item.code,item]));
  const groupMap = mergeByCode(standardGroups,[],groupUpdates);
  const productLineMap = mergeByCode(standardProductLines,[],productLineUpdates);
  const legacyCustomerRows = legacyCustomers
    .filter(item => !starterOwnership.has(item.code))
    .map(item => ({branch:'BAC',sector:'Khác',contact:'',phone:'',email:'',address:'',revision:'',...item}));
  const customerMap = mergeByCode(starterCustomers,legacyCustomerRows,customerUpdates);
  const originalByName = new Map(standardGroups.map(group => [group.name,group]));
  const seededProducts = [...products,...extraDemoSkus].map(item => ({
    code:item.code,name:item.name,group_code:originalByName.get(item.category)?.code ?? 'KHAC',
    unit:'Cái',specs:'',enabled:1,price:item.price,revision:'',product_code:skuProductCode[item.code] ?? null
  }));
  const knownSku = new Set(seededProducts.map(item => item.code));
  const legacyProductRows = legacyProducts.filter(item => !knownSku.has(item.code)).map(item => ({
    code:item.code,name:item.name,group_code:originalByName.get(item.category)?.code ?? 'KHAC',unit:'Cái',
    specs:'',enabled:1,price:null,revision:''
  }));
  const productMap = mergeByCode(seededProducts,legacyProductRows,productUpdates);
  for (const product of productMap.values()) {
    const group = groupMap.get(product.group_code);
    product.category = group?.name ?? 'Khác';
    product.groupEnabled = group?.enabled ?? 0;
    const line = product.product_code ? productLineMap.get(product.product_code) : null;
    product.productCode = line ? line.code : null;
    product.productName = line?.name ?? null;
    product.productEnabled = line?.enabled ?? 0;
  }
  return {customerMap,productMap,groupMap,productLineMap,warehouseMap};
}
async function updateWarehouse(db,account,directory,data) {
  requireRole(account,'warehouse');
  const code = asCode(data.code);
  const current = data.create ? null : directory.warehouseMap.get(code);
  if (data.create && current) throw new HttpError(409,'Mã kho đã tồn tại.');
  if (!data.create && !current) throw new HttpError(404,'Không tìm thấy kho.');
  verifiedRevision(current,data);
  const name = asText(data.name,120);
  const branch = asText(data.branch,4);
  if (!name || !allowedBranch(branch)) throw new HttpError(422,'Cần tên kho và chi nhánh hợp lệ.');
  return saveRecord(db,'warehouses',{
    code,name,branch,address:asText(data.address,250),description:asText(data.description,250),enabled:data.enabled?1:0
  },current?.revision,account.username,current?'Cập nhật kho':'Thêm kho');
}
function canSeeCustomer(account,customer) {
  return !!customer && (account.role !== 'sales' || customer.owner === account.username);
}
function permittedCustomer(account, customerMap, code) {
  const customer = customerMap.get(code);
  if (!canSeeCustomer(account,customer)) throw new HttpError(404,'Không tìm thấy khách hàng trong phạm vi được cấp.');
  return customer;
}

async function allSales(db,account,customerMap,{demoMode='real'}={}) {
  const salesScope = account.role === 'sales';
  const demoFilter = demoMode==='all' ? '1=1' : demoMode==='demo' ? 'o.demo_batch IS NOT NULL' : 'o.demo_batch IS NULL';
  const query = 'SELECT l.order_code AS "order", o.sale_date AS date, o.customer, l.line_code AS line, l.sku, l.quantity AS qty, l.unit_price AS price, o.branch, o.status, o.delivery_status AS deliveryStatus, o.revenue_recorded AS revenueRecorded, o.sales_rep AS salesRep FROM sales_lines l JOIN orders o ON o.code=l.order_code JOIN customers c ON c.code=o.customer LEFT JOIN customer_directory d ON d.code=o.customer WHERE ' + demoFilter;
  const scopedQuery = query + ' AND (CASE WHEN d.code IS NULL THEN c.owner ELSE d.owner END) = ?';
  const imports = salesScope ? await dbRows(db,scopedQuery,account.username) : await dbRows(db,query);
  const archived = demoMode==='demo' ? [] : archivedOrders;
  return [...archived.filter(row => canSeeCustomer(account,customerMap.get(row.customer))),...imports]
    .filter(row => canSeeCustomer(account,customerMap.get(row.customer)))
    .map(row => row.salesRep ? row : {...row,salesRep:customerMap.get(row.customer)?.owner ?? null});
}

async function getConfig(db) {
  const item = await db.prepare('SELECT value, revision FROM analytics_settings WHERE id=?').bind('rfm').first();
  // Gộp với rfmDefaults để cấu hình đã lưu trước khi thêm trường mới (vd. newDays) vẫn có giá trị mặc định hợp lệ.
  return item ? {...rfmDefaults,...JSON.parse(item.value),revision:item.revision} : {...rfmDefaults,revision:''};
}
function decodeQuote(item) {
  return {...item,lines:JSON.parse(item.lines)};
}
function demoQuotes(customerMap,productMap) {
  return [['BG-DEMO-001','KH-001','MTR-150','sent'], ['BG-DEMO-002','KH-002','INV-220','draft']].map(([code,customer,sku,status]) => {
    const product = products.find(item=>item.code===sku);
    return {code,customer,created:'2026-11-25',expires:'2026-12-15',creator:customerMap.get(customer)?.owner ?? 'manager',status,note:'Thiết bị truyền động theo yêu cầu.',revision:'',
      payment_terms:'Chuyển khoản trong 30 ngày kể từ ngày giao hàng.',delivery_terms:'Giao tại kho khách hàng trong 7 ngày làm việc.',order_code:null,
      lines:[{sku,name:product.name,qty:2,price:product.price,discount:0,tax:10,total:Math.round(2*product.price*1.1)}], total:Math.round(2*product.price*1.1)};
  });
}

async function paymentList(db,rows) {
  const amounts = new Map();
  for (const row of rows) {
    if (!validSale(row)) continue;
    const entry = amounts.get(row.order) ?? {total:0,date:row.date};
    entry.total += rowValue(row);
    amounts.set(row.order,entry);
  }
  const posted = await dbRows(db,'SELECT * FROM payments ORDER BY date DESC,id');
  const synthetic = [];
  for (const [order, entry] of amounts.entries()) {
    const n = +order.slice(-3);
    if (!order.startsWith('DKB-') || entry.total <= 0 || n % 9 === 0) continue;
    synthetic.push({id:'MP-' + order,order_code:order,date:entry.date,amount:n % 5 ? entry.total : Math.floor(entry.total/2),method:'transfer',note:'Thanh toán mô phỏng',actor:'ketoan'});
  }
  return [...posted,...synthetic].filter(item => amounts.has(item.order_code));
}

async function readBusinessWorkspace(db,account) {
  const profile = baseView(account);
  const [directory,users,config] = await Promise.all([catalog(db),accountDirectory(db),getConfig(db)]);
  const {customerMap,productMap,groupMap,productLineMap} = directory;
  const rows = await allSales(db,account,customerMap);
  const allowedCustomers = [...customerMap.values()].filter(c => canSeeCustomer(account,c));
  const allowedIds = new Set(allowedCustomers.map(c => c.code));
  const allowedBranches = new Set([...allowedCustomers.map(c => c.branch),...rows.map(row => row.branch)]);
  const openRequests = account.role === 'admin'
    ? await dbRows(db,'SELECT id,username,requested_at,note,source FROM password_requests WHERE completed_at IS NULL ORDER BY requested_at')
    : await dbRows(db,'SELECT id,username,requested_at,note,source FROM password_requests WHERE username=? AND completed_at IS NULL',account.username);
  const requestsByUser = new Map(openRequests.map(item=>[item.username,item]));
  const quoteItems = !profile.canQuotes ? [] : account.role === 'sales' ? await dbRows(db,
    'SELECT q.* FROM quotes q LEFT JOIN customer_directory d ON d.code=q.customer LEFT JOIN customers c ON c.code=q.customer WHERE d.owner=? OR (d.code IS NULL AND c.owner=?) OR (d.code IS NULL AND c.code IS NULL) ORDER BY q.created DESC,q.code DESC',
    account.username, account.username) : await dbRows(db,'SELECT * FROM quotes ORDER BY created DESC,code DESC');
  const quoteMap = profile.canQuotes ? mergeByCode(demoQuotes(customerMap,productMap),[],quoteItems.map(decodeQuote)) : new Map();
  const requestItems = profile.canRequests ? await (account.role === 'sales' ?
    dbRows(db,'SELECT * FROM customer_requests WHERE assignee=? ORDER BY received_date DESC,code DESC',account.username) :
    dbRows(db,'SELECT * FROM customer_requests ORDER BY received_date DESC,code DESC')) : [];
  const periods = profile.canAnalyze ? await dbRows(db,'SELECT id,start_date,end_date,as_of,branch,product,created FROM rfm_runs ORDER BY created DESC,id DESC LIMIT 30') : [];
  const clusterRuns = profile.canAnalyze ? await dbRows(db,
    'SELECT id,start_date,end_date,as_of,k,inertia,silhouette,iterations,converged,included_count,excluded_count,attributes,created FROM cluster_runs ORDER BY created DESC,id DESC LIMIT 30') : [];
  const clusterDemoBatch = profile.canAnalyze ? await db.prepare('SELECT * FROM cluster_demo_batches ORDER BY created_at DESC LIMIT 1').first() : null;
  const ownerNames = Object.fromEntries([...users.values()].filter(user => user.role === 'sales').map(user => [user.username,user.name]));
  const warehouseNames = Object.fromEntries([...users.values()].filter(user => user.role === 'warehouse').map(user => [user.username,user.name]));
  return {
    profile, passwordRequest:requestsByUser.get(account.username) ?? null,
    rows, customers:allowedCustomers, products:[...productMap.values()], groups:[...groupMap.values()],
    productLines:[...productLineMap.values()].map(line => ({...line, groupName:groupMap.get(line.group_code)?.name ?? 'Khác'})),
    categories:[...groupMap.values()].map(group => group.name), branches:branches.filter(branch => account.role !== 'sales' || allowedBranches.has(branch.code)),
    sectors, companySizes, ownerNames, warehouseNames, date:rows.reduce((last,row) => row.date > last ? row.date : last,snapshotDate),
    batches:profile.canImport || account.role === 'admin'
      ? await (account.role === 'sales' ?
        dbRows(db,'SELECT filename,created_at AS date,lines,orders,operator FROM batches WHERE operator=? ORDER BY created_at DESC LIMIT 40',account.username) :
        dbRows(db,'SELECT filename,created_at AS date,lines,orders,operator FROM batches ORDER BY created_at DESC LIMIT 40')) : [],
    quotes:[...quoteMap.values()].filter(item => allowedIds.has(item.customer)),
    requests:requestItems.filter(item => allowedIds.has(item.customer)),
    salesOrders:profile.canOrders ? await orderList(db,account,directory) : [],
    payments:profile.canFinance ? await paymentList(db,rows) : [],
    warehouses:profile.canWarehouseFull || profile.canWarehouseBasic ? [...directory.warehouseMap.values()] : [],
    suppliers:profile.canWarehouseFull ? await dbRows(db,'SELECT * FROM suppliers ORDER BY name') : [],
    goodsReceipts:profile.canWarehouseFull ? await goodsReceiptList(db) : [],
    goodsIssues:profile.canWarehouseFull ? await goodsIssueList(db) : [],
    stocktakings:profile.canWarehouseFull ? await stocktakingList(db) : [],
    stockMovements:profile.canWarehouseFull ? await dbRows(db,'SELECT * FROM stock_movements ORDER BY at DESC LIMIT 500') : [],
    stock:profile.canWarehouseFull ? await warehouseStockRows(db,directory)
      : profile.canWarehouseBasic ? (await warehouseStockRows(db,directory)).map(row => ({sku:row.sku,name:row.name,available:row.available,status:row.status}))
      : [],
    warehouseImports:profile.canWarehouseFull ? await dbRows(db,'SELECT * FROM warehouse_imports ORDER BY created_at DESC LIMIT 200') : [],
    warehouseDemoBatch:profile.canWarehouseFull ? await db.prepare('SELECT * FROM warehouse_demo_batches ORDER BY created_at DESC LIMIT 1').first() : null,
    accounts:account.role === 'admin' ? [...users.values()].map(({username,name,role,enabled,import_allowed,analyze_allowed,password_hash}) => ({
      username,name,role,enabled,import_allowed,analyze_allowed,passwordSet:!!password_hash,passwordRequest:requestsByUser.get(username) ?? null
    })) : [],
    salespeople:account.role === 'manager' ? [...users.values()].filter(user => user.role === 'sales' && user.enabled).map(({username,name}) => ({username,name})) : [],
    warehouseStaff:profile.canWarehouseOps ? [...users.values()].filter(user => user.role === 'warehouse' && user.enabled).map(({username,name}) => ({username,name})) : [],
    audit:account.role === 'admin' ? await dbRows(db,'SELECT at,actor,action,target,note FROM dkb_audit ORDER BY at DESC,id DESC LIMIT 80') : [],
    prices:profile.canProducts ? await dbRows(db,'SELECT * FROM price_changes ORDER BY at DESC LIMIT 150') : [],
    periods, clusterRuns, clusterDemoBatch, config
  };
}

const revisionChanges = result => Number(result.meta?.changes ?? result.changes ?? 0);
const fieldsByTable = {
  customer_directory:['code','name','owner','sector','contact','phone','email','address','branch','company_size','revision'],
  product_directory:['code','name','group_code','unit','specs','enabled','price','product_code','revision'],
  product_groups:['code','name','notes','enabled','revision'],
  product_lines:['code','name','group_code','enabled','revision'],
  quotes:['code','customer','created','expires','creator','status','lines','note','total','payment_terms','delivery_terms','revision'],
  customer_requests:['code','customer','product','qty_expected','note','received_date','status','assignee','creator','created','revision'],
  analytics_settings:['id','value','revision'],
  suppliers:['code','name','contact','phone','email','address','tax_code','enabled','revision','demo_batch'],
  warehouses:['code','name','branch','address','description','enabled','revision']
};
async function saveRecord(db,table,record,previous,actor,action,note='',extras=[]) {
  const fields = fieldsByTable[table];
  const key = fields[0];
  const updated = {...record, revision:crypto.randomUUID()};
  const set = fields.slice(1).map(field => field + '=excluded.' + field).join(',');
  const statement = db.prepare('INSERT INTO ' + table + '(' + fields.join(',') + ') VALUES (' + fields.map(() => '?').join(',') +
    ') ON CONFLICT(' + key + ') DO UPDATE SET ' + set + ' WHERE ' + table + '.revision=?')
    .bind(...fields.map(field => updated[field]),previous ?? '');
  const audit = db.prepare('INSERT INTO dkb_audit SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM '+table+' WHERE '+key+'=? AND revision=?)')
    .bind(crypto.randomUUID(),nowIso(),actor,action,record[key],note,record[key],updated.revision);
  const results = await db.batch([statement, audit, ...extras.map(make => make(updated.revision))]);
  if (!revisionChanges(results[0])) throw new HttpError(409,'Bản ghi đã thay đổi. Hãy tải lại dữ liệu trước khi lưu.');
  return updated;
}

function verifiedRevision(current,data) {
  if (current && data.revision !== current.revision) throw new HttpError(409,'Bản ghi đã thay đổi. Tải lại dữ liệu trước khi lưu.');
}

async function updateCustomer(db,account,directory,data,assignOnly) {
  requireRole(account,...(assignOnly ? ['manager'] : ['manager','sales']));
  const {customerMap} = directory;
  const code = asCode(data.code);
  const current = customerMap.get(code);
  if (data.create && current) throw new HttpError(409,'Mã khách hàng đã tồn tại.');
  if (!data.create || assignOnly) permittedCustomer(account,customerMap,code);
  verifiedRevision(current,data);
  let owner = current?.owner ?? (account.role === 'sales' ? account.username : null);
  if (assignOnly || (data.create && account.role === 'manager')) {
    owner = asText(data.owner,32) || null;
    if (owner) {
      const eligible = await findAccount(db,owner);
      if (eligible?.role !== 'sales' || !eligible.enabled) throw new HttpError(422,'Nhân viên nhận phân công cần có tài khoản đang hoạt động.');
    }
  }
  if (assignOnly) return saveRecord(db,'customer_directory',{...current,owner},current.revision,account.username,'Đổi người phụ trách',owner ?? 'Chưa phân công');

  const name = asText(data.name);
  const sector = asText(data.sector,32);
  const branch = asText(data.branch,4);
  const phone = asText(data.phone,32);
  const email = asText(data.email);
  const companySize = asText(data.company_size,8) || null;
  if (!name || !sectors.includes(sector) || !allowedBranch(branch) || !allowedCompanySize(companySize) ||
      (phone && !/^[+\d() .-]{7,32}$/.test(phone)) || (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))) {
    throw new HttpError(422,'Hãy kiểm tra tên, lĩnh vực, chi nhánh, quy mô, số điện thoại và email.');
  }
  return saveRecord(db,'customer_directory',{
    code,name,owner,sector,branch,company_size:companySize,phone,email,contact:asText(data.contact),address:asText(data.address,250)
  },current?.revision,account.username,current ? 'Sửa hồ sơ khách hàng' : 'Thêm khách hàng');
}

async function updateGroup(db,account,directory,data) {
  requireRole(account,'admin');
  const code = asCode(data.code);
  const current = directory.groupMap.get(code);
  if (data.create === !!current) throw new HttpError(409,'Mã nhóm đã tồn tại hoặc không còn khả dụng.');
  verifiedRevision(current,data);
  const name = asText(data.name,70);
  if (!name || [...directory.groupMap.values()].some(group => group.code !== code && group.name.localeCompare(name,'vi',{sensitivity:'accent'}) === 0)) {
    throw new HttpError(422,'Tên nhóm cần có giá trị và không trùng nhóm khác.');
  }
  return saveRecord(db,'product_groups',{code,name,notes:asText(data.notes,250),enabled:data.enabled ? 1 : 0},current?.revision,account.username,current ? 'Cập nhật nhóm hàng' : 'Thêm nhóm hàng');
}

async function updateProduct(db,account,directory,data,priceOnly) {
  requireRole(account,'admin');
  const code = asCode(data.code);
  const current = directory.productMap.get(code);
  if (priceOnly ? !current : data.create === !!current) throw new HttpError(409,'Mã sản phẩm đã tồn tại hoặc không còn khả dụng.');
  verifiedRevision(current,data);
  if (priceOnly) {
    const price = asInteger(data.price,0,100000000);
    if (price === current.price) throw new HttpError(422,'Đơn giá mới phải khác đơn giá hiện hành.');
    return saveRecord(db,'product_directory',{...current,price},current.revision,account.username,'Cập nhật đơn giá',
      String(price),[revision => db.prepare('INSERT INTO price_changes SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM product_directory WHERE code=? AND revision=?)')
        .bind(crypto.randomUUID(),code,current.price,price,nowIso(),account.username,code,revision)]);
  }

  const name = asText(data.name);
  const unit = asText(data.unit,24);
  const group = directory.groupMap.get(data.group_code);
  if (!name || !unit || !group || (!group.enabled && current?.group_code !== group.code)) {
    throw new HttpError(422,'Cần tên, đơn vị tính và nhóm sản phẩm đang hoạt động.');
  }
  const productCode = asText(data.product_code,30).toUpperCase() || null;
  if (productCode) {
    const line = directory.productLineMap.get(productCode);
    if (!line || line.group_code !== group.code) throw new HttpError(422,'Sản phẩm cần thuộc cùng nhóm với mã hàng.');
  }
  return saveRecord(db,'product_directory',{
    code,name,group_code:group.code,unit,specs:asText(data.specs,250),enabled:data.enabled ? 1 : 0,price:current?.price ?? null,product_code:productCode
  },current?.revision,account.username,current ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm');
}

async function updateProductLine(db,account,directory,data) {
  requireRole(account,'admin');
  const code = asCode(data.code);
  const current = directory.productLineMap.get(code);
  if (data.create === !!current) throw new HttpError(409,'Mã sản phẩm đã tồn tại hoặc không còn khả dụng.');
  verifiedRevision(current,data);
  const name = asText(data.name,120);
  const group = directory.groupMap.get(data.group_code);
  if (!name || !group) throw new HttpError(422,'Cần tên sản phẩm và nhóm sản phẩm hợp lệ.');
  return saveRecord(db,'product_lines',{code,name,group_code:group.code,enabled:data.enabled ? 1 : 0},current?.revision,account.username,current ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm');
}

async function hashPassword(password,salt) {
  const key = await crypto.subtle.importKey('raw',new TextEncoder().encode(password),{name:'PBKDF2'},false,['deriveBits']);
  const result = await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,salt:new TextEncoder().encode(salt)},key,256);
  return Array.from(new Uint8Array(result), n => n.toString(16).padStart(2,'0')).join('');
}
function sameHash(actual,expected) {
  if (actual.length !== expected.length) return false;
  let difference = 0;
  for (let i=0;i<actual.length;i++) difference |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}
const loginName = value => typeof value === 'string' ? value.trim().toLowerCase() : '';
const loginNameValid = value => /^[a-z][a-z0-9._-]{1,31}$/.test(value);
const passwordValid = value => typeof value === 'string' && value.trim().length > 0 && value.length >= 10 && value.length <= 100;

async function passwordFields(password) {
  if (!passwordValid(password)) throw new HttpError(422,'Mật khẩu cần từ 10 đến 100 ký tự và có ký tự khác dấu cách.');
  const salt=crypto.randomUUID();
  return {salt,hash:await hashPassword(password,salt),version:crypto.randomUUID()};
}

async function bootstrapAdmin(db,data) {
  if (data.password !== data.confirmation) throw new HttpError(422,'Hai mật khẩu không khớp.');
  const {salt,hash,version}=await passwordFields(data.password);
  const result=await db.prepare(`INSERT INTO dkb_accounts
    (username,name,role,enabled,import_allowed,analyze_allowed,password_hash,salt,auth_version)
    VALUES ('admin','Quản trị hệ thống','admin',1,0,1,?,?,?)
    ON CONFLICT(username) DO UPDATE SET password_hash=excluded.password_hash,salt=excluded.salt,auth_version=excluded.auth_version,
    enabled=1,role='admin',failed=0,retry_at=0 WHERE dkb_accounts.password_hash=''`)
    .bind(hash,salt,version).run();
  if (!revisionChanges(result)) throw new HttpError(409,'Tài khoản quản trị đã được thiết lập. Hãy đăng nhập.');
  return findAccount(db,'admin');
}

async function authenticateAccount(db,data) {
  const username=loginName(data.username);
  const password=data.password;
  if (!username || typeof password!=='string' || !password.trim()) throw new HttpError(422,'Nhập tên đăng nhập và mật khẩu.');
  if (!loginNameValid(username) || password.length>100) throw new HttpError(401,'Tên đăng nhập hoặc mật khẩu không đúng.');
  const account=await findAccount(db,username);
  if (account?.retry_at>clock()) {
    await db.batch([auditRow(db,username,'Đăng nhập thất bại',username,'Tài khoản đang tạm khóa do nhập sai nhiều lần')]);
    throw new HttpError(429,'Đã có nhiều lần thử. Hãy thử lại sau 5 phút.');
  }
  const hash=await hashPassword(password,account?.salt || 'dkb-unknown-account');
  if (!account?.password_hash || !sameHash(hash,account.password_hash)) {
    if (account?.password_hash) {
      await db.prepare('UPDATE dkb_accounts SET failed=CASE WHEN failed>=4 THEN 0 ELSE failed+1 END,retry_at=CASE WHEN failed>=4 THEN ? ELSE 0 END WHERE username=? AND auth_version=? AND retry_at<=?')
        .bind(clock()+300,username,account.auth_version,clock()).run();
    }
    await db.batch([auditRow(db,username,'Đăng nhập thất bại',username,
      !account ? 'Tài khoản không tồn tại' : !account.password_hash ? 'Tài khoản chưa được cấp mật khẩu' : 'Sai mật khẩu')]);
    throw new HttpError(401,'Tên đăng nhập hoặc mật khẩu không đúng.');
  }
  const current=await findAccount(db,username);
  if (!current || current.auth_version!==account.auth_version) throw new HttpError(401,'Thông tin tài khoản đã thay đổi. Hãy thử lại.');
  if (!current.enabled) throw new HttpError(403,'Tài khoản đang bị khóa hoặc ngừng hoạt động. Hãy liên hệ quản trị viên.');
  if (current.retry_at>clock()) throw new HttpError(429,'Đã có nhiều lần thử. Hãy thử lại sau 5 phút.');
  await db.prepare('UPDATE dkb_accounts SET failed=0,retry_at=0 WHERE username=? AND auth_version=?')
    .bind(username,current.auth_version).run();
  return current;
}

async function recordPasswordRequest(db,username,note,source,actor) {
  const id=crypto.randomUUID();
  const insert=db.prepare(`INSERT INTO password_requests(id,username,requested_at,note,source)
    SELECT ?,username,?,?,? FROM dkb_accounts WHERE username=? AND enabled=1 AND password_hash<>''
    ON CONFLICT DO NOTHING`).bind(id,nowIso(),note,source,username);
  const audit=db.prepare('INSERT INTO dkb_audit SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM password_requests WHERE id=?)')
    .bind(crypto.randomUUID(),nowIso(),actor,'Yêu cầu đổi mật khẩu',username,source==='recovery'?'Gửi từ màn hình đăng nhập':'',id);
  const [result]=await db.batch([insert,audit]);
  return revisionChanges(result)>0;
}

async function submitPasswordRequest(db,account,data) {
  const recorded=await recordPasswordRequest(db,account.username,asText(data.note,250),'account',account.username);
  if (!recorded) throw new HttpError(409,'Tài khoản đã có yêu cầu đang chờ xử lý.');
}

async function requestPasswordRecovery(db,data) {
  const username=loginName(data.username);
  if (!loginNameValid(username)) throw new HttpError(422,'Hãy nhập tên đăng nhập hợp lệ.');
  await recordPasswordRequest(db,username,'','recovery','Khách chưa đăng nhập');
}

async function changeTemporaryPassword(db,account,data) {
  if (!account.must_change_password) throw new HttpError(403,'Hãy gửi yêu cầu đổi mật khẩu để quản trị viên xử lý.');
  if (data.password !== data.confirmation) throw new HttpError(422,'Hai mật khẩu không khớp.');
  if (!passwordValid(data.password)) throw new HttpError(422,'Mật khẩu cần từ 10 đến 100 ký tự.');
  if (sameHash(await hashPassword(data.password,account.salt),account.password_hash)) {
    throw new HttpError(422,'Mật khẩu mới cần khác mật khẩu tạm.');
  }
  const {salt,hash,version}=await passwordFields(data.password);
  const update=db.prepare('UPDATE dkb_accounts SET password_hash=?,salt=?,auth_version=?,must_change_password=0,failed=0,retry_at=0 WHERE username=? AND auth_version=? AND enabled=1')
    .bind(hash,salt,version,account.username,account.auth_version);
  const audit=db.prepare('INSERT INTO dkb_audit SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM dkb_accounts WHERE username=? AND auth_version=?)')
    .bind(crypto.randomUUID(),nowIso(),account.username,'Đặt mật khẩu mới',account.username,'',account.username,version);
  const [result]=await db.batch([update,audit]);
  if (!revisionChanges(result)) throw new HttpError(409,'Tài khoản đã thay đổi. Hãy đăng nhập lại.');
  return findAccount(db,account.username);
}

async function setAccount(db,account,data) {
  requireRole(account,'admin');
  const username=loginName(data.username);
  const name=asText(data.name);
  const role=data.role;
  const password=typeof data.password==='string' ? data.password : '';
  if (!loginNameValid(username) || !name || !Object.hasOwn(roles,role)) throw new HttpError(422,'Tên đăng nhập, họ tên hoặc vai trò không hợp lệ.');
  const previous=await findAccount(db,username);
  if (data.create===!!previous) throw new HttpError(409,'Tài khoản đã tồn tại hoặc đã thay đổi.');
  if ((username===account.username || username==='admin') && (!data.enabled || role!=='admin')) {
    throw new HttpError(422,'Tài khoản quản trị đang sử dụng và tài khoản admin phải duy trì quyền quản trị.');
  }
  if (!previous?.password_hash && !password) throw new HttpError(422,'Cần cấp mật khẩu ban đầu cho tài khoản.');
  const isReset=Boolean(password && previous?.password_hash);
  const requestId=isReset && typeof data.requestId==='string' ? data.requestId : '';
  if (isReset) {
    const pending=await db.prepare('SELECT source FROM password_requests WHERE id=? AND username=? AND completed_at IS NULL').bind(requestId,username).first();
    if (!pending) throw new HttpError(409,'Chỉ được đặt lại mật khẩu khi có yêu cầu đang chờ xử lý.');
    if (pending.source==='recovery' && data.identityVerified!==true) {
      throw new HttpError(422,'Hãy xác minh danh tính người yêu cầu trước khi cấp mật khẩu tạm.');
    }
    if (!passwordValid(password)) throw new HttpError(422,'Mật khẩu cần từ 10 đến 100 ký tự.');
    if (sameHash(await hashPassword(password,previous.salt),previous.password_hash)) {
      throw new HttpError(422,'Mật khẩu tạm cần khác mật khẩu đang dùng.');
    }
  }
  const fields=password ? await passwordFields(password) :
    {hash:previous.password_hash,salt:previous.salt,version:previous.auth_version};
  const enabled=data.enabled ? 1 : 0;
  const authVersion=!enabled && previous?.enabled && !password ? crypto.randomUUID() : fields.version;
  const needsChange=isReset ? 1 : (previous?.must_change_password ?? 0);
  const importAllowed=role==='sales' && data.import_allowed ? 1 : 0;
  const analyzeAllowed=data.analyze_allowed===false ? 0 : 1;
  const update='ON CONFLICT(username) DO UPDATE SET name=excluded.name,role=excluded.role,enabled=excluded.enabled,import_allowed=excluded.import_allowed,analyze_allowed=excluded.analyze_allowed,password_hash=excluded.password_hash,salt=excluded.salt,auth_version=excluded.auth_version,must_change_password=excluded.must_change_password,failed=0,retry_at=0 WHERE dkb_accounts.auth_version=?';
  const base=`INSERT INTO dkb_accounts(username,name,role,enabled,import_allowed,analyze_allowed,password_hash,salt,auth_version,must_change_password)
    SELECT ?,?,?,?,?,?,?,?,?,?`;
  const predicate=isReset ? ' WHERE EXISTS(SELECT 1 FROM password_requests WHERE id=? AND username=? AND completed_at IS NULL)' : ' WHERE 1';
  const args=[username,name,role,enabled,importAllowed,analyzeAllowed,fields.hash,fields.salt,authVersion,needsChange];
  if (isReset) args.push(requestId,username);
  if (!data.create) args.push(previous.auth_version);
  const statement=db.prepare(base+predicate+(data.create?'':' '+update)).bind(...args);
  const action=isReset?'Đặt lại mật khẩu':previous?'Cập nhật tài khoản':'Tạo tài khoản';
  if (isReset) {
    const complete=db.prepare(`UPDATE password_requests SET completed_at=?,completed_by=?
      WHERE id=? AND completed_at IS NULL AND EXISTS(SELECT 1 FROM dkb_accounts WHERE username=? AND auth_version=?)`)
      .bind(nowIso(),account.username,requestId,username,authVersion);
    const audit=db.prepare('INSERT INTO dkb_audit SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM dkb_accounts WHERE username=? AND auth_version=?)')
      .bind(crypto.randomUUID(),nowIso(),account.username,action,username,'',username,authVersion);
    const [result]=await db.batch([statement,complete,audit]);
    if (!revisionChanges(result)) throw new HttpError(409,'Yêu cầu hoặc tài khoản đã thay đổi. Hãy tải lại dữ liệu.');
  } else {
    const [result]=await db.batch([statement,auditRow(db,account.username,action,username,roles[role]+(enabled?' · Hoạt động':' · Khóa'))]);
    if (!revisionChanges(result)) throw new HttpError(409,'Thông tin tài khoản đã thay đổi. Hãy tải lại dữ liệu.');
  }
}

async function lookupQuote(db,directory,code) {
  const saved = await db.prepare('SELECT * FROM quotes WHERE code=?').bind(code).first();
  return saved ? decodeQuote(saved) : demoQuotes(directory.customerMap,directory.productMap).find(row => row.code === code);
}
const quoteTransitions = {
  draft:['draft','pending_approval','sent'], pending_approval:['pending_approval','draft','sent'],
  sent:['sent','accepted','rejected'], accepted:['accepted'], rejected:[], converted:[]
};
function quoteExpired(quote) {
  return ['draft','pending_approval','sent','accepted'].includes(quote.status) && quote.expires < nowIso().slice(0,10);
}
async function updateQuote(db,account,directory,data) {
  requireRole(account,'manager','sales');
  const code = data.create ? 'BG-' + crypto.randomUUID().slice(0,12).toUpperCase() : asCode(data.code);
  const current = data.create ? null : await lookupQuote(db,directory,code);
  if (!current && !data.create) throw new HttpError(404,'Không tìm thấy báo giá.');
  if (current) permittedCustomer(account,directory.customerMap,current.customer);
  verifiedRevision(current,data);
  if (current && quoteExpired(current)) throw new HttpError(422,'Báo giá đã hết hiệu lực, không thể cập nhật.');
  const customer = asCode(data.customer);
  permittedCustomer(account,directory.customerMap,customer);
  if (!quoteTransitions[current?.status ?? 'draft'].includes(data.status)) throw new HttpError(422,'Không thể cập nhật báo giá ở trạng thái này.');
  if (!validDate(data.created) || !validDate(data.expires) || data.created > data.expires ||
      !Array.isArray(data.lines) || data.lines.length < 1 || data.lines.length > 40) {
    throw new HttpError(422,'Kiểm tra ngày lập, hạn báo giá và số dòng sản phẩm.');
  }
  const used = new Set();
  const lines = data.lines.map(line => {
    const sku = asCode(line.sku);
    const product = directory.productMap.get(sku);
    if (!product || used.has(sku) || ((!product.enabled || !product.groupEnabled) && !current?.lines.some(item => item.sku === sku))) {
      throw new HttpError(422,'Sản phẩm trong báo giá cần tồn tại, đang hoạt động và không trùng dòng.');
    }
    used.add(sku);
    const qty = asInteger(line.qty,1,100000);
    const price = asInteger(line.price,0,100000000);
    const discount = asInteger(line.discount,0,100);
    const tax = asInteger(line.tax ?? 0,0,100);
    const total = Math.round(Math.round(qty*price*(100-discount)/100)*(100+tax)/100);
    return {sku,name:product.name,qty,price,discount,tax,total};
  });
  return saveRecord(db,'quotes',{
    code,customer,created:data.created,expires:data.expires,creator:current?.creator ?? account.username,
    status:data.status,lines:JSON.stringify(lines),note:asText(data.note,500),total:lines.reduce((sum,line) => sum+line.total,0),
    payment_terms:asText(data.paymentTerms,250),delivery_terms:asText(data.deliveryTerms,250)
  },current?.revision,account.username,current ? 'Cập nhật báo giá' : 'Lập báo giá',data.status);
}
function ensureLegacyCustomer(db,customer) {
  return db.prepare("INSERT INTO customers(code,name,owner) VALUES (?,?,CASE WHEN ?='minh' THEN 'minh' ELSE 'lan' END) ON CONFLICT(code) DO NOTHING")
    .bind(customer.code,customer.name,customer.owner);
}
function ensureLegacyProduct(db,sku,product) {
  return db.prepare('INSERT INTO products(code,name,category) VALUES (?,?,?) ON CONFLICT(code) DO NOTHING')
    .bind(sku,product?.name ?? sku,product?.category ?? 'Khác');
}
async function convertQuote(db,account,directory,data) {
  requireRole(account,'manager','sales');
  const code = asCode(data.code);
  const quote = await lookupQuote(db,directory,code);
  if (!quote) throw new HttpError(404,'Không tìm thấy báo giá.');
  permittedCustomer(account,directory.customerMap,quote.customer);
  verifiedRevision(quote,data);
  if (quote.status !== 'accepted') throw new HttpError(422,'Chỉ có thể chuyển thành đơn hàng khi báo giá đã được khách hàng chấp nhận.');
  if (quoteExpired(quote)) throw new HttpError(422,'Báo giá đã hết hiệu lực, không thể chuyển thành đơn hàng.');
  const customer = directory.customerMap.get(quote.customer);
  if (data.expectedDelivery && !validDate(data.expectedDelivery)) throw new HttpError(422,'Ngày giao dự kiến không hợp lệ.');
  const deliveryAddress = asText(data.deliveryAddress ?? customer.address,250);
  const orderCode = 'DH-' + code.slice(3);
  const orderRevision = crypto.randomUUID();
  const newQuoteRevision = crypto.randomUUID();
  const [lockResult] = await db.batch([db.prepare(
    "UPDATE quotes SET status='converted',order_code=?,revision=? WHERE code=? AND revision=? AND status='accepted'"
  ).bind(orderCode,newQuoteRevision,code,quote.revision)]);
  if (!revisionChanges(lockResult)) throw new HttpError(409,'Báo giá đã được chuyển đổi hoặc đã thay đổi. Hãy tải lại dữ liệu.');
  const batchId = crypto.randomUUID();
  const statements = [
    ensureLegacyCustomer(db,customer),
    db.prepare('INSERT INTO batches(id,filename,created_at,lines,orders,operator) VALUES (?,?,?,?,?,?)')
      .bind(batchId,'Chuyển đổi báo giá ' + code,nowIso(),quote.lines.length,1,account.username),
    db.prepare(`INSERT INTO orders(code,sale_date,customer,batch,branch,status,sales_rep,delivery_address,expected_delivery,payment_terms,note,quote_code,revision)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(orderCode,nowIso().slice(0,10),customer.code,batchId,customer.branch,'pending',quote.creator,deliveryAddress,
        data.expectedDelivery||null,quote.payment_terms,quote.note,code,orderRevision),
    auditRow(db,account.username,'Chuyển báo giá thành đơn hàng',orderCode,code)
  ];
  for (const line of quote.lines) {
    const product = directory.productMap.get(line.sku);
    statements.push(ensureLegacyProduct(db,line.sku,product));
    statements.push(db.prepare('INSERT INTO sales_lines(order_code,line_code,sku,quantity,unit_price,list_price,discount,tax) VALUES (?,?,?,?,?,?,?,?)')
      .bind(orderCode,line.sku,line.sku,line.qty,Math.round(line.total/line.qty),line.price,line.discount,line.tax??0));
  }
  try {
    await db.batch(statements);
  } catch (error) {
    await db.batch([db.prepare("UPDATE quotes SET status='accepted',order_code=NULL,revision=? WHERE code=? AND revision=?")
      .bind(crypto.randomUUID(),code,newQuoteRevision)]);
    throw error;
  }
  return orderCode;
}

const orderTransitions = {
  draft:['draft','pending','canceled'], pending:['pending','confirmed','canceled'],
  confirmed:['confirmed','processing','canceled'], processing:['processing','partially_delivered','completed','canceled'],
  partially_delivered:['partially_delivered','completed','canceled'], completed:[], canceled:[]
};
function orderEditable(order) { return ['draft','pending'].includes(order.status); }
async function lookupOrder(db,code) {
  return db.prepare('SELECT * FROM orders WHERE code=?').bind(code).first();
}
async function orderList(db,account,directory) {
  const headers = await dbRows(db,'SELECT * FROM orders WHERE demo_batch IS NULL ORDER BY sale_date DESC,code DESC LIMIT 300');
  const visible = headers.filter(header => canSeeCustomer(account,directory.customerMap.get(header.customer)));
  if (!visible.length) return [];
  const codes = visible.map(header => header.code);
  const lineRows = await dbRows(db,'SELECT * FROM sales_lines WHERE order_code IN (' + codes.map(() => '?').join(',') + ')',...codes);
  const linesByOrder = new Map();
  for (const line of lineRows) {
    const list = linesByOrder.get(line.order_code) ?? [];
    const price = line.list_price ?? line.unit_price;
    const qty = line.quantity;
    list.push({sku:line.sku,name:directory.productMap.get(line.sku)?.name ?? line.sku,qty,price,
      discount:line.discount,tax:line.tax,total:line.unit_price*qty});
    linesByOrder.set(line.order_code,list);
  }
  return visible.map(header => {
    const lines = linesByOrder.get(header.code) ?? [];
    return {
      code:header.code,date:header.sale_date,customer:header.customer,branch:header.branch,status:header.status,
      salesRep:header.sales_rep,quoteCode:header.quote_code,deliveryAddress:header.delivery_address,
      expectedDelivery:header.expected_delivery,paymentTerms:header.payment_terms,note:header.note,revision:header.revision,
      lines,total:lines.reduce((sum,line) => sum+line.total,0)
    };
  });
}
async function updateOrder(db,account,directory,data) {
  requireRole(account,'manager','sales');
  const code = data.create ? 'DH-' + crypto.randomUUID().slice(0,12).toUpperCase() : asCode(data.code);
  const current = data.create ? null : await lookupOrder(db,code);
  if (!current && !data.create) throw new HttpError(404,'Không tìm thấy đơn hàng.');
  if (current) permittedCustomer(account,directory.customerMap,current.customer);
  if (current && !orderEditable(current)) throw new HttpError(422,'Chỉ có thể sửa đơn hàng khi còn ở trạng thái Nháp hoặc Chờ xác nhận.');
  verifiedRevision(current,data);
  const customer = asCode(data.customer);
  const customerRecord = directory.customerMap.get(customer);
  if (!customerRecord) throw new HttpError(422,'Không tìm thấy khách hàng.');
  permittedCustomer(account,directory.customerMap,customer);
  const status = data.status;
  if (!(current ? orderTransitions[current.status] : ['draft','pending']).includes(status)) {
    throw new HttpError(422,'Không thể lưu đơn hàng ở trạng thái này.');
  }
  if (!validDate(data.saleDate)) throw new HttpError(422,'Ngày đặt không hợp lệ.');
  if (data.expectedDelivery && (!validDate(data.expectedDelivery) || data.expectedDelivery < data.saleDate)) {
    throw new HttpError(422,'Ngày giao dự kiến không hợp lệ.');
  }
  if (!Array.isArray(data.lines) || data.lines.length < 1 || data.lines.length > 40) {
    throw new HttpError(422,'Đơn hàng cần ít nhất một dòng sản phẩm.');
  }
  const used = new Set();
  const lines = data.lines.map(line => {
    const sku = asCode(line.sku);
    const product = directory.productMap.get(sku);
    if (!product || used.has(sku) || !product.enabled || !product.groupEnabled) {
      throw new HttpError(422,'Sản phẩm trong đơn hàng cần tồn tại, đang hoạt động và không trùng dòng.');
    }
    used.add(sku);
    const qty = asInteger(line.qty,1,100000);
    const price = asInteger(line.price,0,100000000);
    const discount = asInteger(line.discount ?? 0,0,100);
    const tax = asInteger(line.tax ?? 0,0,100);
    const total = Math.round(Math.round(qty*price*(100-discount)/100)*(100+tax)/100);
    return {sku,qty,price,discount,tax,total};
  });
  let salesRep = account.username;
  if (account.role !== 'sales') {
    salesRep = asText(data.salesRep,32);
    const eligible = await findAccount(db,salesRep);
    if (eligible?.role !== 'sales' || !eligible.enabled) throw new HttpError(422,'Nhân viên kinh doanh phụ trách cần có tài khoản đang hoạt động.');
  }
  const deliveryAddress = asText(data.deliveryAddress,250);
  const paymentTerms = asText(data.paymentTerms,250);
  const note = asText(data.note,500);
  const revision = crypto.randomUUID();
  const statements = [];
  if (!current) {
    const batchId = crypto.randomUUID();
    statements.push(ensureLegacyCustomer(db,customerRecord));
    statements.push(db.prepare('INSERT INTO batches(id,filename,created_at,lines,orders,operator) VALUES (?,?,?,?,?,?)')
      .bind(batchId,'Tạo đơn hàng trực tiếp ' + code,nowIso(),lines.length,1,account.username));
    statements.push(db.prepare(`INSERT INTO orders(code,sale_date,customer,batch,branch,status,sales_rep,delivery_address,expected_delivery,payment_terms,note,quote_code,revision)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(code,data.saleDate,customer,batchId,customerRecord.branch,status,salesRep,deliveryAddress,data.expectedDelivery||null,paymentTerms,note,null,revision));
  } else {
    statements.push(db.prepare(`UPDATE orders SET sale_date=?,status=?,sales_rep=?,delivery_address=?,expected_delivery=?,payment_terms=?,note=?,revision=?
      WHERE code=? AND revision=?`)
      .bind(data.saleDate,status,salesRep,deliveryAddress,data.expectedDelivery||null,paymentTerms,note,revision,code,current.revision));
    statements.push(db.prepare('DELETE FROM sales_lines WHERE order_code=?').bind(code));
  }
  for (const line of lines) {
    const product = directory.productMap.get(line.sku);
    statements.push(ensureLegacyProduct(db,line.sku,product));
    statements.push(db.prepare('INSERT INTO sales_lines(order_code,line_code,sku,quantity,unit_price,list_price,discount,tax) VALUES (?,?,?,?,?,?,?,?)')
      .bind(code,line.sku,line.sku,line.qty,Math.round(line.total/line.qty),line.price,line.discount,line.tax));
  }
  statements.push(auditRow(db,account.username,current?'Cập nhật đơn hàng':'Tạo đơn hàng trực tiếp',code,status));
  const results = await db.batch(statements);
  if (current && !revisionChanges(results[0])) throw new HttpError(409,'Đơn hàng đã thay đổi. Hãy tải lại dữ liệu.');
  return code;
}
async function advanceOrderStatus(db,account,directory,data) {
  requireRole(account,'manager','sales');
  const code = asCode(data.code);
  const current = await lookupOrder(db,code);
  if (!current) throw new HttpError(404,'Không tìm thấy đơn hàng.');
  permittedCustomer(account,directory.customerMap,current.customer);
  verifiedRevision(current,data);
  if (['canceled','partially_delivered','completed'].includes(data.status) || !(orderTransitions[current.status]??[]).includes(data.status)) {
    throw new HttpError(422,'Không thể chuyển đơn hàng sang trạng thái này. Giao một phần/Hoàn thành do hệ thống tự cập nhật theo phiếu xuất kho.');
  }
  const revision = crypto.randomUUID();
  const result = await db.prepare('UPDATE orders SET status=?,revision=? WHERE code=? AND revision=?').bind(data.status,revision,code,current.revision).run();
  if (!revisionChanges(result)) throw new HttpError(409,'Đơn hàng đã thay đổi. Hãy tải lại dữ liệu.');
  await db.batch([auditRow(db,account.username,'Cập nhật trạng thái đơn hàng',code,data.status)]);
}
async function cancelOrder(db,account,directory,data) {
  requireRole(account,'manager','sales');
  const code = asCode(data.code);
  const current = await lookupOrder(db,code);
  if (!current) throw new HttpError(404,'Không tìm thấy đơn hàng.');
  permittedCustomer(account,directory.customerMap,current.customer);
  verifiedRevision(current,data);
  if (!(orderTransitions[current.status]??[]).includes('canceled')) throw new HttpError(422,'Không thể hủy đơn hàng ở trạng thái này.');
  const revision = crypto.randomUUID();
  const result = await db.prepare("UPDATE orders SET status='canceled',revision=? WHERE code=? AND revision=?").bind(revision,code,current.revision).run();
  if (!revisionChanges(result)) throw new HttpError(409,'Đơn hàng đã thay đổi. Hãy tải lại dữ liệu.');
  await db.batch([auditRow(db,account.username,'Hủy đơn hàng',code,asText(data.reason,250))]);
}

function pushStockMovement(db,statements,{warehouse,sku,direction,qty,reason,refTable,refCode,actor,demoBatch=null}) {
  const at = nowIso();
  statements.push(db.prepare('INSERT INTO stock_movements(id,warehouse,sku,direction,qty,reason,ref_table,ref_code,at,actor,demo_batch) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .bind(crypto.randomUUID(),warehouse,sku,direction,qty,reason,refTable,refCode,at,actor,demoBatch));
  const delta = direction === 'in' ? qty : -qty;
  statements.push(db.prepare(`INSERT INTO inventory_balance(warehouse,sku,qty,updated_at) VALUES (?,?,?,?)
    ON CONFLICT(warehouse,sku) DO UPDATE SET qty=inventory_balance.qty+?,updated_at=excluded.updated_at`)
    .bind(warehouse,sku,Math.max(delta,0),at,delta));
}

async function orderRemainingBySku(db,orderCode) {
  const lines = await dbRows(db,'SELECT sku,quantity AS qty FROM sales_lines WHERE order_code=?',orderCode);
  const issued = await dbRows(db,`SELECT il.sku,SUM(il.qty) AS qty FROM goods_issue_lines il JOIN goods_issues gi ON gi.code=il.issue_code
    WHERE gi.order_code=? AND gi.status='confirmed' AND gi.reversed_at IS NULL GROUP BY il.sku`,orderCode);
  const issuedMap = new Map(issued.map(row => [row.sku,row.qty]));
  return new Map(lines.map(line => [line.sku, line.qty - (issuedMap.get(line.sku) ?? 0)]));
}

async function heldBySku(db,directory) {
  const warehouses = [...directory.warehouseMap.values()];
  const branchWarehouse = new Map(warehouses.map(item => [item.branch,item.code]));
  const fallbackWarehouse = branchWarehouse.get('BAC') ?? warehouses[0]?.code;
  const rows = await dbRows(db, `SELECT o.code AS orderCode, o.branch, l.sku, l.quantity AS qty,
      COALESCE((SELECT SUM(il.qty) FROM goods_issue_lines il JOIN goods_issues gi ON gi.code=il.issue_code
        WHERE gi.status='confirmed' AND gi.reversed_at IS NULL AND gi.order_code=o.code AND il.sku=l.sku),0) AS issued
    FROM orders o JOIN sales_lines l ON l.order_code=o.code
    WHERE o.revision<>'' AND o.status IN ('confirmed','processing','partially_delivered')`);
  const held = new Map();
  for (const row of rows) {
    const remaining = row.qty - row.issued;
    if (remaining <= 0) continue;
    const key = (branchWarehouse.get(row.branch) ?? fallbackWarehouse) + '|' + row.sku;
    const entry = held.get(key) ?? {total:0,byOrder:new Map()};
    entry.total += remaining;
    entry.byOrder.set(row.orderCode,(entry.byOrder.get(row.orderCode) ?? 0)+remaining);
    held.set(key,entry);
  }
  return held;
}
function heldExcluding(held,warehouse,sku,excludeOrder) {
  const entry = held.get(warehouse+'|'+sku);
  if (!entry) return 0;
  return entry.total - (excludeOrder ? (entry.byOrder.get(excludeOrder) ?? 0) : 0);
}

async function orderStatusAfterIssueStatements(db,orderCode) {
  const order = await lookupOrder(db,orderCode);
  const lines = await dbRows(db,'SELECT sku,quantity AS qty FROM sales_lines WHERE order_code=?',orderCode);
  const issuedRows = await dbRows(db,`SELECT il.sku,SUM(il.qty) AS qty FROM goods_issue_lines il JOIN goods_issues gi ON gi.code=il.issue_code
    WHERE gi.order_code=? AND gi.status='confirmed' AND gi.reversed_at IS NULL GROUP BY il.sku`,orderCode);
  const issuedMap = new Map(issuedRows.map(row => [row.sku,row.qty]));
  const totalOrdered = lines.reduce((sum,line) => sum+line.qty,0);
  const totalIssued = lines.reduce((sum,line) => sum+Math.min(issuedMap.get(line.sku) ?? 0,line.qty),0);
  const newStatus = totalIssued <= 0 ? (['completed','partially_delivered'].includes(order.status) ? 'processing' : order.status) :
    totalIssued >= totalOrdered ? 'completed' : 'partially_delivered';
  if (order.status === newStatus) return [];
  return [db.prepare('UPDATE orders SET status=?,revision=? WHERE code=? AND revision=?').bind(newStatus,crypto.randomUUID(),orderCode,order.revision)];
}

async function updateSupplier(db,account,data) {
  requireRole(account,'warehouse');
  const code = asCode(data.code);
  const current = data.create ? null : await db.prepare('SELECT * FROM suppliers WHERE code=?').bind(code).first();
  if (data.create && current) throw new HttpError(409,'Mã nhà cung cấp đã tồn tại.');
  if (!data.create && !current) throw new HttpError(404,'Không tìm thấy nhà cung cấp.');
  verifiedRevision(current,data);
  const name = asText(data.name);
  const phone = asText(data.phone,32);
  const email = asText(data.email);
  if (!name || (phone && !/^[+\d() .-]{7,32}$/.test(phone)) || (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))) {
    throw new HttpError(422,'Hãy kiểm tra tên, số điện thoại và email nhà cung cấp.');
  }
  return saveRecord(db,'suppliers',{
    code,name,contact:asText(data.contact),phone,email,address:asText(data.address,250),tax_code:asText(data.taxCode,20),enabled:data.enabled ? 1 : 0,
    demo_batch:current?.demo_batch ?? (typeof data.demoBatch === 'string' ? data.demoBatch : null)
  },current?.revision,account.username,current ? 'Cập nhật nhà cung cấp' : 'Thêm nhà cung cấp');
}

async function lookupReceipt(db,code) {
  const header = await db.prepare('SELECT * FROM goods_receipts WHERE code=?').bind(code).first();
  if (!header) return null;
  return {...header,lines:await dbRows(db,'SELECT * FROM goods_receipt_lines WHERE receipt_code=? ORDER BY line_code',code)};
}
async function docList(db,headerTable,lineTable,lineKey,orderColumn) {
  const headers = await dbRows(db,'SELECT * FROM '+headerTable+' ORDER BY '+orderColumn+' DESC,code DESC LIMIT 300');
  if (!headers.length) return [];
  const codes = headers.map(header => header.code);
  const lineRows = await dbRows(db,'SELECT * FROM '+lineTable+' WHERE '+lineKey+' IN (' + codes.map(() => '?').join(',') + ')',...codes);
  const byDoc = new Map();
  for (const line of lineRows) {
    const list = byDoc.get(line[lineKey]) ?? [];
    list.push(line);
    byDoc.set(line[lineKey],list);
  }
  return headers.map(header => ({...header,lines:byDoc.get(header.code) ?? []}));
}
const goodsReceiptList = db => docList(db,'goods_receipts','goods_receipt_lines','receipt_code','received_date');

async function updateGoodsReceipt(db,account,directory,data) {
  requireRole(account,'warehouse');
  const code = data.create ? (data.importCode ? asCode(data.importCode) : 'PN-' + crypto.randomUUID().slice(0,12).toUpperCase()) : asCode(data.code);
  const current = data.create ? null : await lookupReceipt(db,code);
  if (data.create && data.importCode && await lookupReceipt(db,code)) throw new HttpError(409,'Mã phiếu nhập đã tồn tại.');
  if (!current && !data.create) throw new HttpError(404,'Không tìm thấy phiếu nhập.');
  if (current && current.status !== 'draft') throw new HttpError(422,'Chỉ có thể sửa phiếu nhập khi còn ở trạng thái Nháp.');
  verifiedRevision(current,data);
  if (!allowedWarehouse(directory,data.warehouse,current?.warehouse)) throw new HttpError(422,'Kho không hợp lệ.');
  const supplier = await db.prepare('SELECT * FROM suppliers WHERE code=?').bind(asText(data.supplier,30).toUpperCase()).first();
  if (!supplier || (!supplier.enabled && current?.supplier !== supplier.code)) throw new HttpError(422,'Nhà cung cấp cần tồn tại và đang hoạt động.');
  if (!validDate(data.receivedDate)) throw new HttpError(422,'Ngày nhập không hợp lệ.');
  if (!Array.isArray(data.lines) || data.lines.length < 1 || data.lines.length > 40) throw new HttpError(422,'Phiếu nhập cần ít nhất một dòng sản phẩm.');
  const used = new Set();
  const lines = data.lines.map(line => {
    const sku = asCode(line.sku);
    const product = directory.productMap.get(sku);
    if (!product || used.has(sku) || !product.enabled || !product.groupEnabled) {
      throw new HttpError(422,'Sản phẩm trong phiếu nhập cần tồn tại, đang hoạt động và không trùng dòng.');
    }
    used.add(sku);
    const qtyExpected = asInteger(line.qtyExpected,1,100000);
    const unitCost = line.unitCost === null || line.unitCost === undefined || line.unitCost === '' ? null : asInteger(line.unitCost,0,100000000);
    return {sku,qtyExpected,unitCost};
  });
  const note = asText(data.note,500);
  const revision = crypto.randomUUID();
  const statements = [];
  if (!current) {
    statements.push(db.prepare('INSERT INTO goods_receipts(code,warehouse,supplier,received_date,creator,status,note,revision,demo_batch) VALUES (?,?,?,?,?,?,?,?,?)')
      .bind(code,data.warehouse,supplier.code,data.receivedDate,account.username,'draft',note,revision,typeof data.demoBatch === 'string' ? data.demoBatch : null));
  } else {
    statements.push(db.prepare(`UPDATE goods_receipts SET warehouse=?,supplier=?,received_date=?,note=?,revision=?
      WHERE code=? AND revision=? AND status='draft'`).bind(data.warehouse,supplier.code,data.receivedDate,note,revision,code,current.revision));
    statements.push(db.prepare('DELETE FROM goods_receipt_lines WHERE receipt_code=?').bind(code));
  }
  lines.forEach((line,index) => {
    statements.push(ensureLegacyProduct(db,line.sku,directory.productMap.get(line.sku)));
    statements.push(db.prepare('INSERT INTO goods_receipt_lines(receipt_code,line_code,sku,qty_expected,qty_received,unit_cost) VALUES (?,?,?,?,0,?)')
      .bind(code,'L'+(index+1),line.sku,line.qtyExpected,line.unitCost));
  });
  statements.push(auditRow(db,account.username,current ? 'Cập nhật phiếu nhập' : 'Lập phiếu nhập',code));
  const results = await db.batch(statements);
  if (current && !revisionChanges(results[0])) throw new HttpError(409,'Phiếu nhập đã thay đổi. Hãy tải lại dữ liệu.');
  return code;
}

async function confirmGoodsReceipt(db,account,directory,data) {
  requireRole(account,'warehouse');
  const code = asCode(data.code);
  const current = await lookupReceipt(db,code);
  if (!current) throw new HttpError(404,'Không tìm thấy phiếu nhập.');
  if (current.status !== 'draft') throw new HttpError(422,'Phiếu nhập đã được xác nhận hoặc đã hủy.');
  verifiedRevision(current,data);
  const receivedBySku = new Map((data.lines ?? []).map(line => [asCode(line.sku),asInteger(line.qty,0,100000)]));
  const revision = crypto.randomUUID();
  const [lockResult] = await db.batch([db.prepare(
    "UPDATE goods_receipts SET status='confirmed',confirmed_by=?,confirmed_at=?,revision=? WHERE code=? AND revision=? AND status='draft'"
  ).bind(account.username,nowIso(),revision,code,current.revision)]);
  if (!revisionChanges(lockResult)) throw new HttpError(409,'Phiếu nhập đã được xác nhận hoặc đã thay đổi. Hãy tải lại dữ liệu.');
  const statements = [];
  for (const line of current.lines) {
    const qtyReceived = receivedBySku.has(line.sku) ? receivedBySku.get(line.sku) : line.qty_expected;
    statements.push(db.prepare('UPDATE goods_receipt_lines SET qty_received=? WHERE receipt_code=? AND line_code=?').bind(qtyReceived,code,line.line_code));
    if (qtyReceived > 0) {
      pushStockMovement(db,statements,{warehouse:current.warehouse,sku:line.sku,direction:'in',qty:qtyReceived,
        reason:'receipt',refTable:'goods_receipts',refCode:code,actor:account.username,demoBatch:current.demo_batch});
    }
  }
  statements.push(auditRow(db,account.username,'Xác nhận nhập kho',code));
  try {
    await db.batch(statements);
  } catch (error) {
    await db.batch([db.prepare("UPDATE goods_receipts SET status='draft',confirmed_by=NULL,confirmed_at=NULL,revision=? WHERE code=? AND revision=?")
      .bind(crypto.randomUUID(),code,revision)]);
    throw error;
  }
  return code;
}

async function cancelGoodsReceipt(db,account,data) {
  requireRole(account,'warehouse');
  const code = asCode(data.code);
  const current = await db.prepare('SELECT * FROM goods_receipts WHERE code=?').bind(code).first();
  if (!current) throw new HttpError(404,'Không tìm thấy phiếu nhập.');
  if (current.status !== 'draft') throw new HttpError(422,'Chỉ có thể hủy phiếu nhập khi còn ở trạng thái Nháp.');
  verifiedRevision(current,data);
  const revision = crypto.randomUUID();
  const result = await db.prepare("UPDATE goods_receipts SET status='canceled',revision=? WHERE code=? AND revision=? AND status='draft'")
    .bind(revision,code,current.revision).run();
  if (!revisionChanges(result)) throw new HttpError(409,'Phiếu nhập đã thay đổi. Hãy tải lại dữ liệu.');
  await db.batch([auditRow(db,account.username,'Hủy phiếu nhập',code,asText(data.reason,250))]);
}

async function lookupIssue(db,code) {
  const header = await db.prepare('SELECT * FROM goods_issues WHERE code=?').bind(code).first();
  if (!header) return null;
  return {...header,lines:await dbRows(db,'SELECT * FROM goods_issue_lines WHERE issue_code=? ORDER BY line_code',code)};
}
const goodsIssueList = db => docList(db,'goods_issues','goods_issue_lines','issue_code','issued_date');

async function validateIssueLines(db,directory,warehouse,orderCode,rawLines) {
  const remaining = orderCode ? await orderRemainingBySku(db,orderCode) : null;
  const held = await heldBySku(db,directory);
  const skus = rawLines.map(line => line.sku);
  const balances = skus.length ? await dbRows(db,'SELECT sku,qty FROM inventory_balance WHERE warehouse=? AND sku IN (' +
    skus.map(() => '?').join(',') + ')',warehouse,...skus) : [];
  const balanceMap = new Map(balances.map(row => [row.sku,row.qty]));
  for (const line of rawLines) {
    if (remaining && line.qty > (remaining.get(line.sku) ?? 0)) {
      throw new HttpError(422,'Số lượng xuất của ' + line.sku + ' vượt số lượng còn phải xuất của đơn hàng.');
    }
    const actual = balanceMap.get(line.sku) ?? 0;
    const available = actual - heldExcluding(held,warehouse,line.sku,orderCode);
    if (line.qty > available) throw new HttpError(422,'Số lượng xuất của ' + line.sku + ' vượt tồn khả dụng hiện tại.');
  }
}

async function updateGoodsIssue(db,account,directory,data) {
  requireRole(account,'warehouse');
  const code = data.create ? (data.importCode ? asCode(data.importCode) : 'PX-' + crypto.randomUUID().slice(0,12).toUpperCase()) : asCode(data.code);
  const current = data.create ? null : await lookupIssue(db,code);
  if (data.create && data.importCode && await lookupIssue(db,code)) throw new HttpError(409,'Mã phiếu xuất đã tồn tại.');
  if (!current && !data.create) throw new HttpError(404,'Không tìm thấy phiếu xuất.');
  if (current && current.status !== 'draft') throw new HttpError(422,'Chỉ có thể sửa phiếu xuất khi còn ở trạng thái Nháp.');
  verifiedRevision(current,data);
  if (!allowedWarehouse(directory,data.warehouse,current?.warehouse)) throw new HttpError(422,'Kho không hợp lệ.');
  const orderCode = asText(data.orderCode,30).toUpperCase() || null;
  if (orderCode) {
    const order = await lookupOrder(db,orderCode);
    if (!order || order.revision === '' || !['confirmed','processing','partially_delivered'].includes(order.status)) {
      throw new HttpError(422,'Đơn hàng cần đang ở trạng thái Đã xác nhận, Đang xử lý hoặc Giao một phần để tạo phiếu xuất.');
    }
    permittedCustomer(account,directory.customerMap,order.customer);
  }
  if (!validDate(data.issuedDate)) throw new HttpError(422,'Ngày xuất không hợp lệ.');
  const picker = asText(data.picker,32).toLowerCase() || account.username;
  const pickerAccount = await db.prepare("SELECT username FROM dkb_accounts WHERE username=? AND role='warehouse' AND enabled=1").bind(picker).first();
  if (!pickerAccount) throw new HttpError(422,'Cần chọn nhân viên xuất kho hợp lệ đang hoạt động.');
  if (!Array.isArray(data.lines) || data.lines.length < 1 || data.lines.length > 40) throw new HttpError(422,'Phiếu xuất cần ít nhất một dòng sản phẩm.');
  const used = new Set();
  const rawLines = data.lines.map(line => {
    const sku = asCode(line.sku);
    if (!directory.productMap.get(sku) || used.has(sku)) throw new HttpError(422,'Sản phẩm trong phiếu xuất cần tồn tại và không trùng dòng.');
    used.add(sku);
    return {sku,qty:asInteger(line.qty,1,100000),note:asText(line.note,200)};
  });
  await validateIssueLines(db,directory,data.warehouse,orderCode,rawLines);
  const note = asText(data.note,500);
  const revision = crypto.randomUUID();
  const statements = [];
  if (!current) {
    statements.push(db.prepare('INSERT INTO goods_issues(code,warehouse,order_code,issued_date,creator,status,picker,note,revision,demo_batch) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .bind(code,data.warehouse,orderCode,data.issuedDate,account.username,'draft',pickerAccount.username,note,revision,typeof data.demoBatch === 'string' ? data.demoBatch : null));
  } else {
    statements.push(db.prepare(`UPDATE goods_issues SET warehouse=?,order_code=?,issued_date=?,picker=?,note=?,revision=?
      WHERE code=? AND revision=? AND status='draft'`).bind(data.warehouse,orderCode,data.issuedDate,pickerAccount.username,note,revision,code,current.revision));
    statements.push(db.prepare('DELETE FROM goods_issue_lines WHERE issue_code=?').bind(code));
  }
  rawLines.forEach((line,index) => {
    statements.push(ensureLegacyProduct(db,line.sku,directory.productMap.get(line.sku)));
    statements.push(db.prepare('INSERT INTO goods_issue_lines(issue_code,line_code,sku,qty,note) VALUES (?,?,?,?,?)').bind(code,'L'+(index+1),line.sku,line.qty,line.note));
  });
  statements.push(auditRow(db,account.username,current ? 'Cập nhật phiếu xuất' : 'Lập phiếu xuất',code));
  const results = await db.batch(statements);
  if (current && !revisionChanges(results[0])) throw new HttpError(409,'Phiếu xuất đã thay đổi. Hãy tải lại dữ liệu.');
  return code;
}

async function confirmGoodsIssue(db,account,directory,data) {
  requireRole(account,'warehouse');
  const code = asCode(data.code);
  const current = await lookupIssue(db,code);
  if (!current) throw new HttpError(404,'Không tìm thấy phiếu xuất.');
  if (current.status !== 'draft') throw new HttpError(422,'Phiếu xuất đã được xác nhận hoặc đã hủy.');
  if (current.pick_status !== 'picking') throw new HttpError(422,'Phiếu cần ở trạng thái Đang lấy hàng trước khi xác nhận xuất kho.');
  verifiedRevision(current,data);
  await validateIssueLines(db,directory,current.warehouse,current.order_code,current.lines.map(line => ({sku:line.sku,qty:line.qty})));
  const revision = crypto.randomUUID();
  const [lockResult] = await db.batch([db.prepare(
    "UPDATE goods_issues SET status='confirmed',pick_status='issued',confirmed_by=?,confirmed_at=?,revision=? WHERE code=? AND revision=? AND status='draft' AND pick_status='picking'"
  ).bind(account.username,nowIso(),revision,code,current.revision)]);
  if (!revisionChanges(lockResult)) throw new HttpError(409,'Phiếu xuất đã được xác nhận hoặc đã thay đổi. Hãy tải lại dữ liệu.');
  const statements = [];
  for (const line of current.lines) {
    statements.push(ensureLegacyProduct(db,line.sku,directory.productMap.get(line.sku)));
    pushStockMovement(db,statements,{warehouse:current.warehouse,sku:line.sku,direction:'out',qty:line.qty,
      reason:'issue',refTable:'goods_issues',refCode:code,actor:account.username,demoBatch:current.demo_batch});
  }
  if (current.order_code) statements.push(...await orderStatusAfterIssueStatements(db,current.order_code));
  statements.push(auditRow(db,account.username,'Xác nhận xuất kho',code));
  try {
    await db.batch(statements);
  } catch (error) {
    await db.batch([db.prepare("UPDATE goods_issues SET status='draft',pick_status='picking',confirmed_by=NULL,confirmed_at=NULL,revision=? WHERE code=? AND revision=?")
      .bind(crypto.randomUUID(),code,revision)]);
    throw error;
  }
  return code;
}

async function startPicking(db,account,data) {
  requireRole(account,'warehouse');
  const code = asCode(data.code);
  const current = await lookupIssue(db,code);
  if (!current) throw new HttpError(404,'Không tìm thấy phiếu xuất.');
  if (current.status !== 'draft' || current.pick_status !== 'pending') {
    throw new HttpError(422,'Phiếu cần ở trạng thái Chờ lấy hàng để bắt đầu lấy hàng.');
  }
  verifiedRevision(current,data);
  const revision = crypto.randomUUID();
  const result = await db.prepare(
    "UPDATE goods_issues SET pick_status='picking',revision=? WHERE code=? AND revision=? AND status='draft' AND pick_status='pending'"
  ).bind(revision,code,current.revision).run();
  if (!revisionChanges(result)) throw new HttpError(409,'Phiếu xuất đã thay đổi. Hãy tải lại dữ liệu.');
  await db.batch([auditRow(db,account.username,'Bắt đầu lấy hàng',code)]);
  return code;
}

async function cancelGoodsIssue(db,account,data) {
  requireRole(account,'warehouse');
  const code = asCode(data.code);
  const current = await lookupIssue(db,code);
  if (!current) throw new HttpError(404,'Không tìm thấy phiếu xuất.');
  verifiedRevision(current,data);
  if (current.status === 'draft') {
    const revision = crypto.randomUUID();
    const result = await db.prepare("UPDATE goods_issues SET status='canceled',revision=? WHERE code=? AND revision=? AND status='draft'")
      .bind(revision,code,current.revision).run();
    if (!revisionChanges(result)) throw new HttpError(409,'Phiếu xuất đã thay đổi. Hãy tải lại dữ liệu.');
    await db.batch([auditRow(db,account.username,'Hủy phiếu xuất nháp',code,asText(data.reason,250))]);
    return;
  }
  if (current.status !== 'confirmed' || current.reversed_at) throw new HttpError(422,'Phiếu xuất này không thể đảo kho.');
  const revision = crypto.randomUUID();
  const [lockResult] = await db.batch([db.prepare(
    "UPDATE goods_issues SET reversed_by=?,reversed_at=?,revision=? WHERE code=? AND revision=? AND status='confirmed' AND reversed_at IS NULL"
  ).bind(account.username,nowIso(),revision,code,current.revision)]);
  if (!revisionChanges(lockResult)) throw new HttpError(409,'Phiếu xuất đã được đảo kho hoặc đã thay đổi. Hãy tải lại dữ liệu.');
  const statements = [];
  for (const line of current.lines) {
    pushStockMovement(db,statements,{warehouse:current.warehouse,sku:line.sku,direction:'in',qty:line.qty,
      reason:'issue_reversal',refTable:'goods_issues',refCode:code,actor:account.username,demoBatch:current.demo_batch});
  }
  if (current.order_code) statements.push(...await orderStatusAfterIssueStatements(db,current.order_code));
  statements.push(auditRow(db,account.username,'Đảo kho phiếu xuất',code,asText(data.reason,250)));
  try {
    await db.batch(statements);
  } catch (error) {
    await db.batch([db.prepare("UPDATE goods_issues SET reversed_by=NULL,reversed_at=NULL,revision=? WHERE code=? AND revision=?")
      .bind(crypto.randomUUID(),code,revision)]);
    throw error;
  }
}

async function lookupStocktaking(db,code) {
  const header = await db.prepare('SELECT * FROM stocktakings WHERE code=?').bind(code).first();
  if (!header) return null;
  return {...header,lines:await dbRows(db,'SELECT * FROM stocktaking_lines WHERE stocktaking_code=? ORDER BY sku',code)};
}
const stocktakingList = db => docList(db,'stocktakings','stocktaking_lines','stocktaking_code','taken_date');

async function updateStocktaking(db,account,directory,data) {
  requireRole(account,'warehouse');
  const code = data.create ? (data.importCode ? asCode(data.importCode) : 'KK-' + crypto.randomUUID().slice(0,12).toUpperCase()) : asCode(data.code);
  const current = data.create ? null : await lookupStocktaking(db,code);
  if (data.create && data.importCode && await lookupStocktaking(db,code)) throw new HttpError(409,'Mã phiếu kiểm kê đã tồn tại.');
  if (!current && !data.create) throw new HttpError(404,'Không tìm thấy phiếu kiểm kê.');
  if (current && current.status !== 'draft') throw new HttpError(422,'Chỉ có thể sửa phiếu kiểm kê khi còn ở trạng thái Nháp.');
  verifiedRevision(current,data);
  if (!allowedWarehouse(directory,data.warehouse,current?.warehouse)) throw new HttpError(422,'Kho không hợp lệ.');
  if (!validDate(data.takenDate)) throw new HttpError(422,'Ngày kiểm kê không hợp lệ.');
  if (!Array.isArray(data.lines) || data.lines.length < 1 || data.lines.length > 100) throw new HttpError(422,'Phiếu kiểm kê cần ít nhất một dòng sản phẩm.');
  const used = new Set();
  const skus = data.lines.map(line => {
    const sku = asCode(line.sku);
    if (used.has(sku)) throw new HttpError(422,'Sản phẩm trong phiếu kiểm kê không được trùng dòng.');
    if (!directory.productMap.get(sku)) throw new HttpError(422,'SKU ' + sku + ' không tồn tại trong danh mục sản phẩm.');
    used.add(sku);
    return sku;
  });
  const balances = skus.length ? await dbRows(db,'SELECT sku,qty FROM inventory_balance WHERE warehouse=? AND sku IN (' +
    skus.map(() => '?').join(',') + ')',data.warehouse,...skus) : [];
  const balanceMap = new Map(balances.map(row => [row.sku,row.qty]));
  const lines = data.lines.map(line => ({
    sku:asCode(line.sku),systemQty:balanceMap.get(asCode(line.sku)) ?? 0,
    actualQty:asInteger(line.actualQty,0,10000000),reason:asText(line.reason,250)
  }));
  const note = asText(data.note,500);
  const revision = crypto.randomUUID();
  const statements = [];
  if (!current) {
    statements.push(db.prepare('INSERT INTO stocktakings(code,warehouse,taken_date,creator,status,note,revision,demo_batch) VALUES (?,?,?,?,?,?,?,?)')
      .bind(code,data.warehouse,data.takenDate,account.username,'draft',note,revision,typeof data.demoBatch === 'string' ? data.demoBatch : null));
  } else {
    statements.push(db.prepare(`UPDATE stocktakings SET warehouse=?,taken_date=?,note=?,revision=? WHERE code=? AND revision=? AND status='draft'`)
      .bind(data.warehouse,data.takenDate,note,revision,code,current.revision));
    statements.push(db.prepare('DELETE FROM stocktaking_lines WHERE stocktaking_code=?').bind(code));
  }
  for (const line of lines) {
    statements.push(ensureLegacyProduct(db,line.sku,directory.productMap.get(line.sku)));
    statements.push(db.prepare('INSERT INTO stocktaking_lines(stocktaking_code,sku,system_qty,actual_qty,reason) VALUES (?,?,?,?,?)')
      .bind(code,line.sku,line.systemQty,line.actualQty,line.reason));
  }
  statements.push(auditRow(db,account.username,current ? 'Cập nhật phiếu kiểm kê' : 'Lập phiếu kiểm kê',code));
  const results = await db.batch(statements);
  if (current && !revisionChanges(results[0])) throw new HttpError(409,'Phiếu kiểm kê đã thay đổi. Hãy tải lại dữ liệu.');
  return code;
}

async function confirmStocktaking(db,account,directory,data) {
  requireRole(account,'warehouse');
  const code = asCode(data.code);
  const current = await lookupStocktaking(db,code);
  if (!current) throw new HttpError(404,'Không tìm thấy phiếu kiểm kê.');
  if (current.status !== 'draft') throw new HttpError(422,'Phiếu kiểm kê đã được xác nhận hoặc đã hủy.');
  verifiedRevision(current,data);
  const revision = crypto.randomUUID();
  const [lockResult] = await db.batch([db.prepare(
    "UPDATE stocktakings SET status='confirmed',confirmed_by=?,confirmed_at=?,revision=? WHERE code=? AND revision=? AND status='draft'"
  ).bind(account.username,nowIso(),revision,code,current.revision)]);
  if (!revisionChanges(lockResult)) throw new HttpError(409,'Phiếu kiểm kê đã được xác nhận hoặc đã thay đổi. Hãy tải lại dữ liệu.');
  const statements = [];
  for (const line of current.lines) {
    const diff = line.actual_qty - line.system_qty;
    if (diff === 0) continue;
    statements.push(ensureLegacyProduct(db,line.sku,directory.productMap.get(line.sku)));
    pushStockMovement(db,statements,{warehouse:current.warehouse,sku:line.sku,direction:diff>0?'in':'out',qty:Math.abs(diff),
      reason:diff>0?'adjustment_in':'adjustment_out',refTable:'stocktakings',refCode:code,actor:account.username,demoBatch:current.demo_batch});
  }
  statements.push(auditRow(db,account.username,'Xác nhận kiểm kê',code));
  try {
    await db.batch(statements);
  } catch (error) {
    await db.batch([db.prepare("UPDATE stocktakings SET status='draft',confirmed_by=NULL,confirmed_at=NULL,revision=? WHERE code=? AND revision=?")
      .bind(crypto.randomUUID(),code,revision)]);
    throw error;
  }
  return code;
}

async function cancelStocktaking(db,account,data) {
  requireRole(account,'warehouse');
  const code = asCode(data.code);
  const current = await db.prepare('SELECT * FROM stocktakings WHERE code=?').bind(code).first();
  if (!current) throw new HttpError(404,'Không tìm thấy phiếu kiểm kê.');
  if (current.status !== 'draft') throw new HttpError(422,'Chỉ có thể hủy phiếu kiểm kê khi còn ở trạng thái Nháp.');
  verifiedRevision(current,data);
  const revision = crypto.randomUUID();
  const result = await db.prepare("UPDATE stocktakings SET status='canceled',revision=? WHERE code=? AND revision=? AND status='draft'")
    .bind(revision,code,current.revision).run();
  if (!revisionChanges(result)) throw new HttpError(409,'Phiếu kiểm kê đã thay đổi. Hãy tải lại dữ liệu.');
  await db.batch([auditRow(db,account.username,'Hủy phiếu kiểm kê',code,asText(data.reason,250))]);
}

async function saveMinLevel(db,account,directory,data) {
  requireRole(account,'manager','warehouse');
  if (!allowedWarehouse(directory,data.warehouse)) throw new HttpError(422,'Kho không hợp lệ.');
  const sku = asCode(data.sku);
  if (!directory.productMap.get(sku)) throw new HttpError(422,'SKU không tồn tại trong danh mục sản phẩm.');
  const minQty = asInteger(data.minQty,0,10000000);
  const staleDays = asInteger(data.staleDays,1,3650);
  const demoBatch = typeof data.demoBatch === 'string' ? data.demoBatch : null;
  await db.prepare(`INSERT INTO stock_min_levels(warehouse,sku,min_qty,stale_days,updated_by,updated_at,demo_batch) VALUES (?,?,?,?,?,?,?)
    ON CONFLICT(warehouse,sku) DO UPDATE SET min_qty=excluded.min_qty,stale_days=excluded.stale_days,updated_by=excluded.updated_by,updated_at=excluded.updated_at,demo_batch=excluded.demo_batch`)
    .bind(data.warehouse,sku,minQty,staleDays,account.username,nowIso(),demoBatch).run();
  await db.batch([auditRow(db,account.username,'Thiết lập mức tồn tối thiểu',sku,data.warehouse+': tối thiểu '+minQty+', tồn lâu sau '+staleDays+' ngày')]);
}

function cleanOpeningText(value,limit) {
  const text = typeof value === 'string' ? value.trim() : (value === null || value === undefined ? '' : String(value).trim());
  if (text.length > limit || /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)) return text.slice(0,limit);
  return text;
}
function classifyOpeningBalanceRow(directory,existingSkus,seenSkus,raw,line) {
  const skuRaw = typeof raw.sku === 'string' ? raw.sku.trim().toUpperCase() : '';
  const name = cleanOpeningText(raw.name,200);
  const unit = cleanOpeningText(raw.unit,40);
  const note = cleanOpeningText(raw.note,250);
  const base = {line,sku:skuRaw,name,unit,qty:null,unitCost:null,note};
  if (!skuRaw || !isCode(skuRaw)) return {...base,status:'invalid_sku',message:'Dòng '+line+': thiếu mã SKU hoặc SKU không hợp lệ.'};
  const product = directory.productMap.get(skuRaw);
  if (!product) return {...base,status:'unknown_sku',message:'SKU '+skuRaw+' không tồn tại trong danh mục sản phẩm.'};
  const resolved = {...base,name:product.name,unit:product.unit};
  if (seenSkus.has(skuRaw)) return {...resolved,status:'duplicate_sku',message:'SKU '+skuRaw+' bị trùng trong lần nhập này.'};
  if (existingSkus.has(skuRaw)) return {...resolved,status:'already_exists',message:'SKU '+skuRaw+' đã có tồn đầu kỳ. Hãy dùng Kiểm kê để điều chỉnh.'};
  const qty = Number(raw.qty);
  if (raw.qty === '' || raw.qty === null || raw.qty === undefined || !Number.isSafeInteger(qty) || qty < 1 || qty > 10000000) {
    return {...resolved,status:'invalid_qty',message:'Số lượng tồn ban đầu của SKU '+skuRaw+' phải là số nguyên dương.'};
  }
  let unitCost = null;
  if (raw.unitCost !== '' && raw.unitCost !== null && raw.unitCost !== undefined) {
    const cost = Number(raw.unitCost);
    if (!Number.isSafeInteger(cost) || cost < 0 || cost > 100000000) {
      return {...resolved,qty,status:'invalid_cost',message:'Đơn giá vốn của SKU '+skuRaw+' không hợp lệ.'};
    }
    unitCost = cost;
  }
  seenSkus.add(skuRaw);
  return {...resolved,qty,unitCost,status:'valid',message:''};
}
function buildOpeningBalanceRows(directory,existingSkus,rawLines) {
  const seen = new Set();
  return rawLines.map((raw,index) => classifyOpeningBalanceRow(directory,existingSkus,seen,raw,raw.line ?? index+1));
}
function openingImportSummary(rows) {
  const summary = {total:rows.length,valid:0,needsFix:0,unknownSku:0,duplicateSku:0,invalidQty:0};
  for (const row of rows) {
    if (row.status === 'valid') { summary.valid++; continue; }
    summary.needsFix++;
    if (row.status === 'unknown_sku') summary.unknownSku++;
    else if (row.status === 'duplicate_sku' || row.status === 'already_exists') summary.duplicateSku++;
    else summary.invalidQty++;
  }
  return summary;
}
async function openingBalanceStatements(db,account,directory,warehouse,asOfDate,rows,source,importId,demoBatch) {
  const statements = [];
  for (const row of rows) {
    const id = crypto.randomUUID();
    statements.push(ensureLegacyProduct(db,row.sku,directory.productMap.get(row.sku)));
    statements.push(db.prepare(`INSERT INTO opening_balances(id,warehouse,sku,qty,unit_cost,as_of_date,source,entered_by,entered_at,note,import_id,demo_batch)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).bind(id,warehouse,row.sku,row.qty,row.unitCost,asOfDate,source,account.username,nowIso(),row.note,importId,demoBatch));
    pushStockMovement(db,statements,{warehouse,sku:row.sku,direction:'in',qty:row.qty,
      reason:'opening_balance',refTable:'opening_balances',refCode:id,actor:account.username,demoBatch});
  }
  return statements;
}
async function saveOpeningBalance(db,account,directory,data) {
  requireRole(account,'warehouse');
  if (!allowedWarehouse(directory,data.warehouse)) throw new HttpError(422,'Kho không hợp lệ.');
  if (!validDate(data.asOfDate)) throw new HttpError(422,'Ngày ghi nhận không hợp lệ.');
  if (!Array.isArray(data.lines) || data.lines.length < 1 || data.lines.length > 200) throw new HttpError(422,'Cần ít nhất một dòng tồn đầu kỳ.');
  const existing = await dbRows(db,'SELECT sku FROM opening_balances WHERE warehouse=?',data.warehouse);
  const existingSkus = new Set(existing.map(row => row.sku));
  const rows = buildOpeningBalanceRows(directory,existingSkus,data.lines);
  const firstError = rows.find(row => row.status !== 'valid');
  if (firstError) throw new HttpError(422,firstError.message);
  const statements = await openingBalanceStatements(db,account,directory,data.warehouse,data.asOfDate,rows,'manual',null,null);
  statements.push(auditRow(db,account.username,'Nhập tồn đầu kỳ',data.warehouse,rows.length+' SKU'));
  await db.batch(statements);
}

const openingImportRequired = ['sku','soluongtonbandau'];
const openingImportAliases = new Map([
  ['masanpham','sku'],['masku','sku'],['soluong','soluongtonbandau'],['soluongton','soluongtonbandau'],['soluongtonkho','soluongtonbandau']
]);
function parseOpeningBalanceCsv(csv) {
  const [header, ...records] = parseCsv(csv);
  const columns = header.cells.map(label => {
    const normalized = label.toLowerCase().replace(/[^a-z0-9]/g,'');
    return openingImportAliases.get(normalized) ?? normalized;
  });
  const missing = openingImportRequired.filter(key => !columns.includes(key));
  if (missing.length) throw new HttpError(422,'Tệp thiếu cột bắt buộc: '+missing.join(', ')+'.');
  const colIndex = key => columns.indexOf(key);
  const skuIndex = colIndex('sku');
  const qtyIndex = colIndex('soluongtonbandau');
  const nameIndex = colIndex('tensanpham');
  const unitIndex = colIndex('donvitinh');
  const costIndex = colIndex('dongiavon');
  const noteIndex = colIndex('ghichu');
  if (records.length > 500) throw new HttpError(422,'Mỗi lần import tồn đầu kỳ tối đa 500 dòng.');
  return records.map(record => ({
    line:record.line, sku:record.cells[skuIndex] ?? '',
    name:nameIndex>=0 ? record.cells[nameIndex] ?? '' : '', unit:unitIndex>=0 ? record.cells[unitIndex] ?? '' : '',
    qty:record.cells[qtyIndex] ?? '', unitCost:costIndex>=0 ? record.cells[costIndex] ?? '' : '',
    note:noteIndex>=0 ? record.cells[noteIndex] ?? '' : ''
  }));
}
async function previewOpeningBalanceImport(db,account,directory,warehouse,asOfDate,csv) {
  requireRole(account,'warehouse');
  if (!allowedWarehouse(directory,warehouse)) throw new HttpError(422,'Kho không hợp lệ.');
  if (!validDate(asOfDate)) throw new HttpError(422,'Ngày chốt tồn kho ban đầu không hợp lệ.');
  const rawLines = parseOpeningBalanceCsv(csv);
  const existing = await dbRows(db,'SELECT sku FROM opening_balances WHERE warehouse=?',warehouse);
  const existingSkus = new Set(existing.map(row => row.sku));
  const rows = buildOpeningBalanceRows(directory,existingSkus,rawLines);
  return {...openingImportSummary(rows),rows};
}
async function commitOpeningBalanceImport(db,account,directory,warehouse,asOfDate,filename,csv) {
  const preview = await previewOpeningBalanceImport(db,account,directory,warehouse,asOfDate,csv);
  if (preview.needsFix) throw new HttpError(422,'Tệp có dữ liệu cần sửa. Hãy sửa lỗi và kiểm tra lại.',
    preview.rows.filter(row => row.status !== 'valid').slice(0,15).map(row => row.message));
  const importId = crypto.randomUUID();
  const statements = [db.prepare(`INSERT INTO warehouse_imports(id,warehouse,as_of_date,filename,operator,created_at,total_rows,valid_rows,note)
    VALUES (?,?,?,?,?,?,?,?,?)`).bind(importId,warehouse,asOfDate,filename,account.username,nowIso(),preview.total,preview.valid,'')];
  statements.push(...await openingBalanceStatements(db,account,directory,warehouse,asOfDate,preview.rows,'excel_import',importId,null));
  statements.push(auditRow(db,account.username,'Nhập tồn đầu kỳ từ Excel',warehouse,preview.valid+'/'+preview.total+' dòng, tệp '+filename));
  await db.batch(statements);
  return {...preview,importId};
}

function classifyOpeningImportRow(directory,existingKeys,seenKeys,raw) {
  const warehouseCode = String(raw.warehousecode ?? '').trim().toUpperCase();
  const sku = String(raw.sku ?? '').trim().toUpperCase();
  const base = {line:raw.line,code:warehouseCode+'|'+sku,status:'invalid',message:''};
  if (!warehouseCode || !allowedWarehouse(directory,warehouseCode)) return {...base,message:'Dòng '+raw.line+': mã kho '+warehouseCode+' không hợp lệ.'};
  if (!sku || !isCode(sku)) return {...base,message:'Dòng '+raw.line+': thiếu SKU hoặc SKU không hợp lệ.'};
  const product = directory.productMap.get(sku);
  if (!product) return {...base,message:'Dòng '+raw.line+': SKU '+sku+' không tồn tại trong danh mục sản phẩm.'};
  const key = warehouseCode+'|'+sku;
  if (seenKeys.has(key)) return {...base,message:'Dòng '+raw.line+': cặp kho/SKU '+key+' bị trùng trong tệp.'};
  if (existingKeys.has(key)) return {...base,message:'Dòng '+raw.line+': SKU '+sku+' đã có tồn đầu kỳ tại kho '+warehouseCode+'. Hãy dùng Kiểm kê để điều chỉnh.'};
  const qty = Number(raw.openingquantity);
  if (raw.openingquantity === '' || raw.openingquantity === null || raw.openingquantity === undefined || !Number.isSafeInteger(qty) || qty < 0 || qty > 10000000) {
    return {...base,message:'Dòng '+raw.line+': OpeningQuantity của SKU '+sku+' phải là số nguyên không âm.'};
  }
  let unitCost = null;
  if (raw.unitcost !== '' && raw.unitcost !== null && raw.unitcost !== undefined) {
    const cost = Number(raw.unitcost);
    if (!Number.isSafeInteger(cost) || cost < 0 || cost > 100000000) return {...base,message:'Dòng '+raw.line+': UnitCost của SKU '+sku+' không hợp lệ.'};
    unitCost = cost;
  }
  if (raw.openingvalue !== '' && raw.openingvalue !== null && raw.openingvalue !== undefined && unitCost !== null) {
    const value = Number(raw.openingvalue);
    const expected = qty * unitCost;
    if (!Number.isSafeInteger(value) || value !== expected) {
      return {...base,message:'Dòng '+raw.line+': OpeningValue của SKU '+sku+' ('+raw.openingvalue+') không khớp OpeningQuantity×UnitCost = '+expected+'.'};
    }
  }
  if (!validDate(raw.stockdate)) return {...base,message:'Dòng '+raw.line+': StockDate của SKU '+sku+' không hợp lệ (định dạng YYYY-MM-DD).'};
  seenKeys.add(key);
  return {line:raw.line,code:key,status:'valid',message:'',warehouseCode,sku,qty,unitCost,asOfDate:raw.stockdate};
}
const openingImportBatchKeys = ['warehousecode','sku','productname','unit','openingquantity','unitcost','openingvalue','stockdate'];
async function previewOpeningImportBatch(db,account,directory,csv) {
  requireRole(account,'warehouse');
  const rawRows = parseAliasedSheet(csv,openingImportBatchKeys,['warehousecode','sku','openingquantity','stockdate'],new Map(),1000);
  const existing = await dbRows(db,'SELECT warehouse,sku FROM opening_balances');
  const existingKeys = new Set(existing.map(row => row.warehouse+'|'+row.sku));
  const seen = new Set();
  const rows = rawRows.map(raw => classifyOpeningImportRow(directory,existingKeys,seen,raw));
  return {...importRowSummary(rows),rows};
}
async function commitOpeningImportBatch(db,account,directory,filename,csv) {
  const preview = await previewOpeningImportBatch(db,account,directory,csv);
  if (preview.needsFix) throw new HttpError(422,'Tệp có dữ liệu cần sửa. Hãy sửa lỗi và kiểm tra lại.',failedImportDetails(preview));
  const statements = [];
  for (const row of preview.rows) {
    const id = crypto.randomUUID();
    statements.push(ensureLegacyProduct(db,row.sku,directory.productMap.get(row.sku)));
    statements.push(db.prepare(`INSERT INTO opening_balances(id,warehouse,sku,qty,unit_cost,as_of_date,source,entered_by,entered_at,note,import_id,demo_batch)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).bind(id,row.warehouseCode,row.sku,row.qty,row.unitCost,row.asOfDate,'excel_import',account.username,nowIso(),'',null,null));
    if (row.qty > 0) {
      pushStockMovement(db,statements,{warehouse:row.warehouseCode,sku:row.sku,direction:'in',qty:row.qty,
        reason:'opening_balance',refTable:'opening_balances',refCode:id,actor:account.username,demoBatch:null});
    }
  }
  statements.push(auditRow(db,account.username,'Nhập tồn đầu kỳ nhiều kho từ Excel',filename,preview.valid+'/'+preview.total+' dòng'));
  await db.batch(statements);
  return preview;
}

function stripDiacritics(text) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D');
}
function normalizeImportText(value) {
  return stripDiacritics(String(value ?? '').trim().toLowerCase());
}
function isActiveStatusText(value) {
  const normalized = normalizeImportText(value);
  return normalized === '' || normalized === 'hoat dong';
}
function isConfirmedDocStatus(value) {
  return normalizeImportText(value) === 'da xac nhan';
}
function isDraftDocStatus(value) {
  const normalized = normalizeImportText(value);
  return normalized === '' || normalized === 'nhap';
}
function parseAliasedSheet(csv,keys,requiredKeys,aliasMap,maxRowCount) {
  const [header, ...records] = parseCsv(csv);
  const columns = header.cells.map(label => {
    const normalized = label.toLowerCase().replace(/[^a-z0-9]/g,'');
    return aliasMap.get(normalized) ?? normalized;
  });
  const missing = requiredKeys.filter(key => !columns.includes(key));
  if (missing.length) throw new HttpError(422,'Tệp thiếu cột bắt buộc: '+missing.join(', ')+'.');
  if (records.length > maxRowCount) throw new HttpError(422,'Tệp vượt quá '+maxRowCount+' dòng cho phép.');
  return records.map(record => {
    const row = {line:record.line};
    for (const key of keys) {
      const index = columns.indexOf(key);
      row[key] = index>=0 ? record.cells[index] ?? '' : '';
    }
    return row;
  });
}
function groupDetailRows(detailRows,codeKey) {
  const map = new Map();
  for (const row of detailRows) {
    const code = String(row[codeKey] ?? '').trim().toUpperCase();
    const list = map.get(code) ?? [];
    list.push(row);
    map.set(code,list);
  }
  return map;
}
function importRowSummary(rows) {
  const valid = rows.filter(row => row.status === 'valid').length;
  return {total:rows.length,valid,needsFix:rows.length-valid};
}
function failedImportDetails(preview) {
  return preview.rows.filter(row => row.status !== 'valid').slice(0,15).map(row => row.message);
}

function classifyWarehouseImportRow(existingCodes,seenCodes,raw) {
  const code = String(raw.warehousecode ?? '').trim().toUpperCase();
  const base = {line:raw.line,code,status:'invalid',message:''};
  if (!code || !isCode(code)) return {...base,message:'Dòng '+raw.line+': thiếu mã kho hoặc mã kho không hợp lệ.'};
  const name = cleanOpeningText(raw.warehousename,120);
  if (!name) return {...base,message:'Dòng '+raw.line+': thiếu tên kho.'};
  if (seenCodes.has(code)) return {...base,message:'Mã kho '+code+' bị trùng trong tệp.'};
  const normalizedStatus = normalizeImportText(raw.status);
  if (normalizedStatus && normalizedStatus !== 'hoat dong' && normalizedStatus !== 'ngung hoat dong') {
    return {...base,message:'Trạng thái của kho '+code+' không hợp lệ. Dùng "Hoạt động" hoặc "Ngừng hoạt động".'};
  }
  seenCodes.add(code);
  return {line:raw.line,code,status:'valid',message:'',name,address:cleanOpeningText(raw.address,250),
    description:cleanOpeningText(raw.description,250),enabled:isActiveStatusText(raw.status)?1:0,isNew:!existingCodes.has(code)};
}
const warehouseImportKeys = ['warehousecode','warehousename','address','description','status'];
async function previewWarehouseDirectoryImport(db,account,directory,csv) {
  requireRole(account,'warehouse');
  const rawRows = parseAliasedSheet(csv,warehouseImportKeys,['warehousecode','warehousename'],new Map(),500);
  const existingCodes = new Set(directory.warehouseMap.keys());
  const seen = new Set();
  const rows = rawRows.map(raw => classifyWarehouseImportRow(existingCodes,seen,raw));
  return {...importRowSummary(rows),rows};
}
async function commitWarehouseDirectoryImport(db,account,directory,filename,csv) {
  const preview = await previewWarehouseDirectoryImport(db,account,directory,csv);
  if (preview.needsFix) throw new HttpError(422,'Tệp có dữ liệu cần sửa. Hãy sửa lỗi và kiểm tra lại.',failedImportDetails(preview));
  for (const row of preview.rows) {
    const current = row.isNew ? null : directory.warehouseMap.get(row.code);
    try {
      await updateWarehouse(db,account,directory,{
        code:row.code,name:row.name,branch:current?.branch ?? 'BAC',address:row.address,description:row.description,
        enabled:!!row.enabled,revision:current?.revision ?? '',create:row.isNew
      });
    } catch (error) {
      if (error instanceof HttpError) throw new HttpError(error.status,'Kho '+row.code+': '+error.message,error.details);
      throw error;
    }
  }
  await db.batch([auditRow(db,account.username,'Nhập danh mục kho từ Excel',filename,preview.valid+'/'+preview.total+' dòng')]);
  return preview;
}

function classifySupplierImportRow(seenCodes,raw) {
  const code = String(raw.suppliercode ?? '').trim().toUpperCase();
  const base = {line:raw.line,code,status:'invalid',message:''};
  if (!code || !isCode(code)) return {...base,message:'Dòng '+raw.line+': thiếu mã nhà cung cấp hoặc mã không hợp lệ.'};
  const name = cleanOpeningText(raw.suppliername,120);
  if (!name) return {...base,message:'Dòng '+raw.line+': thiếu tên nhà cung cấp.'};
  if (seenCodes.has(code)) return {...base,message:'Mã nhà cung cấp '+code+' bị trùng trong tệp.'};
  const phone = cleanOpeningText(raw.phone,32);
  if (phone && !/^[+\d() .-]{7,32}$/.test(phone)) return {...base,message:'Số điện thoại của nhà cung cấp '+code+' không hợp lệ.'};
  const normalizedStatus = normalizeImportText(raw.status);
  if (normalizedStatus && normalizedStatus !== 'hoat dong' && normalizedStatus !== 'ngung hoat dong') {
    return {...base,message:'Trạng thái của nhà cung cấp '+code+' không hợp lệ. Dùng "Hoạt động" hoặc "Ngừng hoạt động".'};
  }
  seenCodes.add(code);
  return {line:raw.line,code,status:'valid',message:'',name,taxCode:cleanOpeningText(raw.taxcode,20),phone,
    address:cleanOpeningText(raw.address,250),contact:cleanOpeningText(raw.contactperson,120),enabled:isActiveStatusText(raw.status)?1:0};
}
const supplierImportKeys = ['suppliercode','suppliername','taxcode','phone','address','contactperson','status'];
async function previewSupplierImport(db,account,directory,csv) {
  requireRole(account,'warehouse');
  const rawRows = parseAliasedSheet(csv,supplierImportKeys,['suppliercode','suppliername'],new Map(),500);
  const seen = new Set();
  const rows = rawRows.map(raw => classifySupplierImportRow(seen,raw));
  return {...importRowSummary(rows),rows};
}
async function commitSupplierImport(db,account,directory,filename,csv) {
  const preview = await previewSupplierImport(db,account,directory,csv);
  if (preview.needsFix) throw new HttpError(422,'Tệp có dữ liệu cần sửa. Hãy sửa lỗi và kiểm tra lại.',failedImportDetails(preview));
  for (const row of preview.rows) {
    const current = await db.prepare('SELECT * FROM suppliers WHERE code=?').bind(row.code).first();
    try {
      await updateSupplier(db,account,{
        code:row.code,name:row.name,contact:row.contact,phone:row.phone,email:current?.email ?? '',address:row.address,
        taxCode:row.taxCode,enabled:!!row.enabled,revision:current?.revision ?? '',create:!current
      });
    } catch (error) {
      if (error instanceof HttpError) throw new HttpError(error.status,'Nhà cung cấp '+row.code+': '+error.message,error.details);
      throw error;
    }
  }
  await db.batch([auditRow(db,account.username,'Nhập nhà cung cấp từ Excel',filename,preview.valid+'/'+preview.total+' dòng')]);
  return preview;
}

const customerB2BImportKeys = ['makhachhang','nganhnghe','quymodoanhnghiep','khuvuc','nguoilienhe','dienthoai','email','diachi'];
function classifyCustomerB2BImportRow(account,customerMap,seenCodes,raw) {
  const code = String(raw.makhachhang ?? '').trim().toUpperCase();
  const base = {line:raw.line,code,status:'invalid',message:''};
  if (!code || !isCode(code)) return {...base,message:'Dòng '+raw.line+': thiếu mã khách hàng hoặc mã không hợp lệ.'};
  const current = customerMap.get(code);
  if (!current) return {...base,message:'Dòng '+raw.line+': khách hàng '+code+' chưa tồn tại trong hệ thống. Hãy tạo khách hàng trước (qua màn hình Khách hàng hoặc nhập bán hàng), sau đó mới cập nhật thuộc tính.'};
  if (!canSeeCustomer(account,current)) return {...base,message:'Dòng '+raw.line+': khách hàng '+code+' nằm ngoài phạm vi phụ trách của tài khoản đang nhập.'};
  if (seenCodes.has(code)) return {...base,message:'Mã khách hàng '+code+' bị trùng trong tệp.'};
  const sector = cleanOpeningText(raw.nganhnghe,32);
  if (sector && !sectors.includes(sector)) return {...base,message:'Dòng '+raw.line+': Ngành nghề "'+sector+'" không hợp lệ. Dùng một trong: '+sectors.join(', ')+'.'};
  const sizeResult = companySizeFromText(raw.quymodoanhnghiep);
  if (raw.quymodoanhnghiep && !sizeResult.ok) return {...base,message:'Dòng '+raw.line+': Quy mô doanh nghiệp "'+raw.quymodoanhnghiep+'" không hợp lệ. Dùng Siêu nhỏ, Nhỏ, Vừa hoặc Lớn.'};
  const branch = cleanOpeningText(raw.khuvuc,4).toUpperCase();
  if (branch && !allowedBranch(branch)) return {...base,message:'Dòng '+raw.line+': Khu vực "'+raw.khuvuc+'" không hợp lệ. Dùng BAC hoặc NAM.'};
  const contact = cleanOpeningText(raw.nguoilienhe,120);
  const phone = cleanOpeningText(raw.dienthoai,32);
  if (phone && !/^[+\d() .-]{7,32}$/.test(phone)) return {...base,message:'Dòng '+raw.line+': Số điện thoại "'+phone+'" không hợp lệ.'};
  const email = cleanOpeningText(raw.email,120);
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return {...base,message:'Dòng '+raw.line+': Email "'+email+'" không hợp lệ.'};
  const address = cleanOpeningText(raw.diachi,250);
  seenCodes.add(code);
  const sizeName = c => companySizes.find(item => item.code === c)?.name ?? '(chưa có)';
  const changes = [];
  if (sector && sector !== current.sector) changes.push('Ngành nghề: '+(current.sector||'(chưa có)')+' → '+sector);
  if (raw.quymodoanhnghiep && sizeResult.value !== (current.company_size ?? null)) changes.push('Quy mô: '+sizeName(current.company_size)+' → '+sizeName(sizeResult.value));
  if (branch && branch !== current.branch) changes.push('Khu vực: '+branchName(current.branch)+' → '+branchName(branch));
  if (contact && contact !== current.contact) changes.push('Người liên hệ: '+(current.contact||'(chưa có)')+' → '+contact);
  if (phone && phone !== current.phone) changes.push('Điện thoại: '+(current.phone||'(chưa có)')+' → '+phone);
  if (email && email !== current.email) changes.push('Email: '+(current.email||'(chưa có)')+' → '+email);
  if (address && address !== current.address) changes.push('Địa chỉ: '+(current.address||'(chưa có)')+' → '+address);
  return {line:raw.line,code,status:'valid',message:changes.length?changes.join('; '):'Không có thay đổi.',
    sector:sector||null,companySize:raw.quymodoanhnghiep?sizeResult.value:undefined,branch:branch||null,
    contact:contact||null,phone:phone||null,email:email||null,address:address||null,hasChanges:changes.length>0};
}
async function previewCustomerB2BImport(db,account,directory,csv) {
  requireRole(account,'manager','sales');
  const rawRows = parseAliasedSheet(csv,customerB2BImportKeys,['makhachhang'],new Map(),500);
  const seen = new Set();
  const rows = rawRows.map(raw => classifyCustomerB2BImportRow(account,directory.customerMap,seen,raw));
  return {...importRowSummary(rows),rows};
}
async function commitCustomerB2BImport(db,account,directory,filename,csv) {
  const preview = await previewCustomerB2BImport(db,account,directory,csv);
  if (preview.needsFix) throw new HttpError(422,'Tệp có dữ liệu cần sửa. Hãy sửa lỗi và kiểm tra lại.',failedImportDetails(preview));
  let updated = 0;
  for (const row of preview.rows) {
    if (!row.hasChanges) continue;
    const current = directory.customerMap.get(row.code);
    try {
      await updateCustomer(db,account,directory,{
        code:row.code,name:current.name,
        sector:row.sector ?? current.sector,
        branch:row.branch ?? current.branch,
        phone:row.phone ?? current.phone,
        email:row.email ?? current.email,
        company_size:row.companySize !== undefined ? row.companySize : (current.company_size ?? null),
        contact:row.contact ?? current.contact,
        address:row.address ?? current.address,
        revision:current.revision
      },false);
      updated++;
    } catch (error) {
      if (error instanceof HttpError) throw new HttpError(error.status,'Khách hàng '+row.code+': '+error.message,error.details);
      throw error;
    }
  }
  await db.batch([auditRow(db,account.username,'Cập nhật thuộc tính B2B khách hàng từ Excel',filename,updated+'/'+preview.total+' dòng')]);
  return preview;
}

function classifyReceiptImportRow(directory,existingCodes,existingSupplierCodes,seenCodes,header,lines) {
  const code = String(header.receiptcode ?? '').trim().toUpperCase();
  const base = {line:header.line,code,status:'invalid',message:''};
  if (!code || !isCode(code)) return {...base,message:'Dòng '+header.line+': thiếu mã phiếu nhập hoặc mã không hợp lệ.'};
  if (seenCodes.has(code)) return {...base,message:'Mã phiếu nhập '+code+' bị trùng trong tệp.'};
  if (existingCodes.has(code)) return {...base,message:'Mã phiếu nhập '+code+' đã tồn tại trong hệ thống.'};
  if (!validDate(header.receiptdate)) return {...base,message:'Phiếu '+code+': ngày nhập không hợp lệ (định dạng YYYY-MM-DD).'};
  const supplierCode = String(header.suppliercode ?? '').trim().toUpperCase();
  if (!existingSupplierCodes.has(supplierCode)) return {...base,message:'Phiếu '+code+': mã nhà cung cấp '+supplierCode+' không tồn tại hoặc đang ngừng hoạt động.'};
  const warehouseCode = String(header.warehousecode ?? '').trim().toUpperCase();
  if (!allowedWarehouse(directory,warehouseCode)) return {...base,message:'Phiếu '+code+': mã kho '+warehouseCode+' không hợp lệ.'};
  const confirmed = isConfirmedDocStatus(header.status);
  if (!confirmed && !isDraftDocStatus(header.status)) return {...base,message:'Phiếu '+code+': Status phải là "Đã xác nhận" hoặc "Nháp".'};
  if (!lines.length) return {...base,message:'Phiếu '+code+': không có dòng chi tiết (Receipt_Detail).'};
  if (lines.length > 40) return {...base,message:'Phiếu '+code+': tối đa 40 dòng chi tiết.'};
  const usedSkus = new Set();
  const builtLines = [];
  for (const line of lines) {
    const sku = String(line.sku ?? '').trim().toUpperCase();
    if (!directory.productMap.get(sku)) return {...base,message:'Phiếu '+code+': SKU '+sku+' không tồn tại trong danh mục sản phẩm.'};
    if (usedSkus.has(sku)) return {...base,message:'Phiếu '+code+': SKU '+sku+' bị trùng dòng.'};
    usedSkus.add(sku);
    const qty = Number(line.quantity);
    if (!Number.isSafeInteger(qty) || qty < 1 || qty > 100000) return {...base,message:'Phiếu '+code+': số lượng của SKU '+sku+' không hợp lệ.'};
    let unitCost = null;
    if (line.unitcost !== '' && line.unitcost !== undefined && line.unitcost !== null) {
      const cost = Number(line.unitcost);
      if (!Number.isSafeInteger(cost) || cost < 0 || cost > 100000000) return {...base,message:'Phiếu '+code+': đơn giá của SKU '+sku+' không hợp lệ.'};
      unitCost = cost;
    }
    if (line.amount !== '' && line.amount !== undefined && line.amount !== null && unitCost !== null) {
      const amount = Number(line.amount);
      const expected = qty * unitCost;
      if (!Number.isSafeInteger(amount) || amount !== expected) {
        return {...base,message:'Phiếu '+code+': Amount của SKU '+sku+' ('+line.amount+') không khớp Quantity×UnitCost = '+expected+'.'};
      }
    }
    builtLines.push({sku,qtyExpected:qty,unitCost});
  }
  seenCodes.add(code);
  return {line:header.line,code,status:'valid',message:'',receiptDate:header.receiptdate,supplierCode,warehouseCode,
    createdBy:cleanOpeningText(header.createdby,60),note:cleanOpeningText(header.note,480),confirmed,lines:builtLines};
}
const receiptHeaderKeys = ['receiptcode','receiptdate','suppliercode','warehousecode','createdby','status','note'];
const receiptDetailKeys = ['receiptcode','sku','productname','unit','quantity','unitcost','amount'];
async function previewReceiptImport(db,account,directory,headerCsv,detailCsv) {
  requireRole(account,'warehouse');
  const headerRows = parseAliasedSheet(headerCsv,receiptHeaderKeys,['receiptcode','receiptdate','suppliercode','warehousecode'],new Map(),200);
  const detailRows = parseAliasedSheet(detailCsv,receiptDetailKeys,['receiptcode','sku','quantity'],new Map(),2000);
  const linesByCode = groupDetailRows(detailRows,'receiptcode');
  const [existing,suppliers] = await Promise.all([
    dbRows(db,'SELECT code FROM goods_receipts'), dbRows(db,'SELECT code FROM suppliers WHERE enabled=1')
  ]);
  const existingCodes = new Set(existing.map(row => row.code));
  const existingSupplierCodes = new Set(suppliers.map(row => row.code));
  const seen = new Set();
  const rows = headerRows.map(header => classifyReceiptImportRow(directory,existingCodes,existingSupplierCodes,seen,header,
    linesByCode.get(String(header.receiptcode ?? '').trim().toUpperCase()) ?? []));
  return {...importRowSummary(rows),rows};
}
async function commitReceiptImport(db,account,directory,filename,headerCsv,detailCsv) {
  const preview = await previewReceiptImport(db,account,directory,headerCsv,detailCsv);
  if (preview.needsFix) throw new HttpError(422,'Tệp có dữ liệu cần sửa. Hãy sửa lỗi và kiểm tra lại.',failedImportDetails(preview));
  for (const row of preview.rows) {
    try {
      await updateGoodsReceipt(db,account,directory,{
        create:true,importCode:row.code,warehouse:row.warehouseCode,supplier:row.supplierCode,receivedDate:row.receiptDate,
        note:(row.note?row.note+' ':'')+(row.createdBy?'(Người tạo trong tệp: '+row.createdBy+')':''),
        lines:row.lines.map(line => ({sku:line.sku,qtyExpected:line.qtyExpected,unitCost:line.unitCost}))
      });
      if (row.confirmed) {
        const saved = await lookupReceipt(db,row.code);
        await confirmGoodsReceipt(db,account,directory,{code:row.code,revision:saved.revision});
      }
    } catch (error) {
      if (error instanceof HttpError) throw new HttpError(error.status,'Phiếu '+row.code+': '+error.message,error.details);
      throw error;
    }
  }
  await db.batch([auditRow(db,account.username,'Nhập phiếu nhập kho từ Excel',filename,preview.valid+'/'+preview.total+' phiếu')]);
  return preview;
}

function classifyIssueImportRow(directory,existingCodes,seenCodes,header,lines) {
  const code = String(header.issuecode ?? '').trim().toUpperCase();
  const base = {line:header.line,code,status:'invalid',message:''};
  if (!code || !isCode(code)) return {...base,message:'Dòng '+header.line+': thiếu mã phiếu xuất hoặc mã không hợp lệ.'};
  if (seenCodes.has(code)) return {...base,message:'Mã phiếu xuất '+code+' bị trùng trong tệp.'};
  if (existingCodes.has(code)) return {...base,message:'Mã phiếu xuất '+code+' đã tồn tại trong hệ thống.'};
  if (!validDate(header.issuedate)) return {...base,message:'Phiếu '+code+': ngày xuất không hợp lệ (định dạng YYYY-MM-DD).'};
  const warehouseCode = String(header.warehousecode ?? '').trim().toUpperCase();
  if (!allowedWarehouse(directory,warehouseCode)) return {...base,message:'Phiếu '+code+': mã kho '+warehouseCode+' không hợp lệ.'};
  const orderCode = String(header.salesordercode ?? '').trim().toUpperCase() || null;
  const confirmed = isConfirmedDocStatus(header.status);
  if (!confirmed && !isDraftDocStatus(header.status)) return {...base,message:'Phiếu '+code+': Status phải là "Đã xác nhận" hoặc "Nháp".'};
  if (!lines.length) return {...base,message:'Phiếu '+code+': không có dòng chi tiết (Issue_Detail).'};
  if (lines.length > 40) return {...base,message:'Phiếu '+code+': tối đa 40 dòng chi tiết.'};
  const usedSkus = new Set();
  const builtLines = [];
  for (const line of lines) {
    const sku = String(line.sku ?? '').trim().toUpperCase();
    if (!directory.productMap.get(sku)) return {...base,message:'Phiếu '+code+': SKU '+sku+' không tồn tại trong danh mục sản phẩm.'};
    if (usedSkus.has(sku)) return {...base,message:'Phiếu '+code+': SKU '+sku+' bị trùng dòng.'};
    usedSkus.add(sku);
    const qty = Number(line.quantity);
    if (!Number.isSafeInteger(qty) || qty < 1 || qty > 100000) return {...base,message:'Phiếu '+code+': số lượng của SKU '+sku+' không hợp lệ.'};
    builtLines.push({sku,qty});
  }
  seenCodes.add(code);
  return {line:header.line,code,status:'valid',message:'',issuedDate:header.issuedate,warehouseCode,orderCode,
    createdBy:cleanOpeningText(header.createdby,60),note:cleanOpeningText(header.note,480),confirmed,lines:builtLines};
}
const issueHeaderKeys = ['issuecode','issuedate','warehousecode','salesordercode','createdby','status','note'];
const issueDetailKeys = ['issuecode','sku','productname','unit','quantity','note'];
async function previewIssueImport(db,account,directory,headerCsv,detailCsv) {
  requireRole(account,'warehouse');
  const headerRows = parseAliasedSheet(headerCsv,issueHeaderKeys,['issuecode','issuedate','warehousecode'],new Map(),200);
  const detailRows = parseAliasedSheet(detailCsv,issueDetailKeys,['issuecode','sku','quantity'],new Map(),2000);
  const linesByCode = groupDetailRows(detailRows,'issuecode');
  const existing = await dbRows(db,'SELECT code FROM goods_issues');
  const existingCodes = new Set(existing.map(row => row.code));
  const seen = new Set();
  const rows = headerRows.map(header => classifyIssueImportRow(directory,existingCodes,seen,header,
    linesByCode.get(String(header.issuecode ?? '').trim().toUpperCase()) ?? []));
  return {...importRowSummary(rows),rows};
}
async function commitIssueImport(db,account,directory,filename,headerCsv,detailCsv) {
  const preview = await previewIssueImport(db,account,directory,headerCsv,detailCsv);
  if (preview.needsFix) throw new HttpError(422,'Tệp có dữ liệu cần sửa. Hãy sửa lỗi và kiểm tra lại.',failedImportDetails(preview));
  for (const row of preview.rows) {
    try {
      let effectiveOrderCode = null;
      let orderNote = '';
      if (row.orderCode) {
        const order = await lookupOrder(db,row.orderCode);
        const valid = order && order.revision !== '' && ['confirmed','processing','partially_delivered'].includes(order.status) &&
          canSeeCustomer(account,directory.customerMap.get(order.customer));
        if (valid) effectiveOrderCode = row.orderCode;
        else orderNote = ' (Mã đơn hàng bán trong tệp: '+row.orderCode+' — không khớp đơn hàng thật đang mở trong hệ thống, chỉ lưu tham khảo.)';
      }
      await updateGoodsIssue(db,account,directory,{
        create:true,importCode:row.code,warehouse:row.warehouseCode,orderCode:effectiveOrderCode,issuedDate:row.issuedDate,
        note:(row.note?row.note+' ':'')+(row.createdBy?'(Người tạo trong tệp: '+row.createdBy+')':'')+orderNote,
        lines:row.lines
      });
      if (row.confirmed) {
        const saved = await lookupIssue(db,row.code);
        await startPicking(db,account,{code:row.code,revision:saved.revision});
        const picking = await lookupIssue(db,row.code);
        await confirmGoodsIssue(db,account,directory,{code:row.code,revision:picking.revision});
      }
    } catch (error) {
      if (error instanceof HttpError) throw new HttpError(error.status,'Phiếu '+row.code+': '+error.message,error.details);
      throw error;
    }
  }
  await db.batch([auditRow(db,account.username,'Nhập phiếu xuất kho từ Excel',filename,preview.valid+'/'+preview.total+' phiếu')]);
  return preview;
}

function classifyStocktakingImportRow(directory,existingCodes,seenCodes,header,lines) {
  const code = String(header.stocktakingcode ?? '').trim().toUpperCase();
  const base = {line:header.line,code,status:'invalid',message:''};
  if (!code || !isCode(code)) return {...base,message:'Dòng '+header.line+': thiếu mã phiếu kiểm kê hoặc mã không hợp lệ.'};
  if (seenCodes.has(code)) return {...base,message:'Mã phiếu kiểm kê '+code+' bị trùng trong tệp.'};
  if (existingCodes.has(code)) return {...base,message:'Mã phiếu kiểm kê '+code+' đã tồn tại trong hệ thống.'};
  if (!validDate(header.stocktakingdate)) return {...base,message:'Phiếu '+code+': ngày kiểm kê không hợp lệ (định dạng YYYY-MM-DD).'};
  const warehouseCode = String(header.warehousecode ?? '').trim().toUpperCase();
  if (!allowedWarehouse(directory,warehouseCode)) return {...base,message:'Phiếu '+code+': mã kho '+warehouseCode+' không hợp lệ.'};
  const confirmed = isConfirmedDocStatus(header.status);
  if (!confirmed && !isDraftDocStatus(header.status)) return {...base,message:'Phiếu '+code+': Status phải là "Đã xác nhận" hoặc "Nháp".'};
  if (!lines.length) return {...base,message:'Phiếu '+code+': không có dòng chi tiết (Stocktaking_Detail).'};
  if (lines.length > 100) return {...base,message:'Phiếu '+code+': tối đa 100 dòng chi tiết.'};
  const usedSkus = new Set();
  const builtLines = [];
  for (const line of lines) {
    const sku = String(line.sku ?? '').trim().toUpperCase();
    if (!directory.productMap.get(sku)) return {...base,message:'Phiếu '+code+': SKU '+sku+' không tồn tại trong danh mục sản phẩm.'};
    if (usedSkus.has(sku)) return {...base,message:'Phiếu '+code+': SKU '+sku+' bị trùng dòng.'};
    usedSkus.add(sku);
    const actual = Number(line.actualquantity);
    if (!Number.isSafeInteger(actual) || actual < 0 || actual > 10000000) return {...base,message:'Phiếu '+code+': số lượng thực tế của SKU '+sku+' không hợp lệ.'};
    builtLines.push({sku,actualQty:actual,reason:cleanOpeningText(line.reason,250)});
  }
  seenCodes.add(code);
  return {line:header.line,code,status:'valid',message:'',takenDate:header.stocktakingdate,warehouseCode,
    createdBy:cleanOpeningText(header.createdby,60),note:cleanOpeningText(header.note,480),confirmed,lines:builtLines};
}
const stocktakingHeaderKeys = ['stocktakingcode','stocktakingdate','warehousecode','createdby','status','note'];
const stocktakingDetailKeys = ['stocktakingcode','sku','systemquantity','actualquantity','difference','reason'];
async function previewStocktakingImport(db,account,directory,headerCsv,detailCsv) {
  requireRole(account,'warehouse');
  const headerRows = parseAliasedSheet(headerCsv,stocktakingHeaderKeys,['stocktakingcode','stocktakingdate','warehousecode'],new Map(),200);
  const detailRows = parseAliasedSheet(detailCsv,stocktakingDetailKeys,['stocktakingcode','sku','actualquantity'],new Map(),2000);
  const linesByCode = groupDetailRows(detailRows,'stocktakingcode');
  const existing = await dbRows(db,'SELECT code FROM stocktakings');
  const existingCodes = new Set(existing.map(row => row.code));
  const seen = new Set();
  const rows = headerRows.map(header => classifyStocktakingImportRow(directory,existingCodes,seen,header,
    linesByCode.get(String(header.stocktakingcode ?? '').trim().toUpperCase()) ?? []));
  return {...importRowSummary(rows),rows};
}
async function commitStocktakingImport(db,account,directory,filename,headerCsv,detailCsv) {
  const preview = await previewStocktakingImport(db,account,directory,headerCsv,detailCsv);
  if (preview.needsFix) throw new HttpError(422,'Tệp có dữ liệu cần sửa. Hãy sửa lỗi và kiểm tra lại.',failedImportDetails(preview));
  for (const row of preview.rows) {
    try {
      await updateStocktaking(db,account,directory,{
        create:true,importCode:row.code,warehouse:row.warehouseCode,takenDate:row.takenDate,
        note:(row.note?row.note+' ':'')+(row.createdBy?'(Người tạo trong tệp: '+row.createdBy+')':''),
        lines:row.lines.map(line => ({sku:line.sku,actualQty:line.actualQty,reason:line.reason}))
      });
      if (row.confirmed) {
        const saved = await lookupStocktaking(db,row.code);
        await confirmStocktaking(db,account,directory,{code:row.code,revision:saved.revision});
      }
    } catch (error) {
      if (error instanceof HttpError) throw new HttpError(error.status,'Phiếu '+row.code+': '+error.message,error.details);
      throw error;
    }
  }
  await db.batch([auditRow(db,account.username,'Nhập phiếu kiểm kê từ Excel',filename,preview.valid+'/'+preview.total+' phiếu')]);
  return preview;
}

async function generateWarehouseDemo(db,account,directory,data) {
  requireRole(account,'warehouse');
  const activeBatch = await db.prepare('SELECT id FROM warehouse_demo_batches ORDER BY created_at DESC LIMIT 1').first();
  if (activeBatch) throw new HttpError(422,'Đã có dữ liệu demo kho. Hãy xóa dữ liệu demo hiện tại trước khi tạo mới.');
  const products = [...directory.productMap.values()].filter(product => product.enabled && product.groupEnabled);
  if (products.length < 4) throw new HttpError(422,'Danh mục sản phẩm chưa có đủ SKU đang hoạt động để tạo dữ liệu demo.');
  const activeWarehouses = [...directory.warehouseMap.values()].filter(item => item.enabled);
  if (!activeWarehouses.length) throw new HttpError(422,'Cần có ít nhất một kho đang hoạt động để tạo dữ liệu demo.');
  const batchId = crypto.randomUUID();
  const asOfDate = validDate(data?.asOfDate) ? data.asOfDate : nowIso().slice(0,10);
  await db.prepare('INSERT INTO warehouse_demo_batches(id,created_by,created_at,note) VALUES (?,?,?,?)')
    .bind(batchId,account.username,nowIso(),asText(data?.note ?? '',250)).run();
  const supplierCode = 'NCC-DEMO-' + batchId.slice(0,8).toUpperCase();
  await updateSupplier(db,account,{code:supplierCode,name:'(Demo) Nhà cung cấp mô phỏng',contact:'',phone:'',email:'',address:'',
    enabled:true,create:true,demoBatch:batchId});
  const picks = products.slice(0,Math.min(10,products.length));
  for (let index = 0; index < picks.length; index++) {
    const product = picks[index];
    const warehouse = activeWarehouses[index % activeWarehouses.length].code;
    const receiptQty = 40 + (index % 5) * 10;
    const receiptCode = await updateGoodsReceipt(db,account,directory,{create:true,warehouse,supplier:supplierCode,receivedDate:asOfDate,
      note:'(Demo) Phiếu nhập mô phỏng',lines:[{sku:product.code,qtyExpected:receiptQty,unitCost:10000+index*1000}],demoBatch:batchId});
    const receiptRow = await lookupReceipt(db,receiptCode);
    await confirmGoodsReceipt(db,account,directory,{code:receiptCode,revision:receiptRow.revision,lines:[{sku:product.code,qty:receiptQty}]});
    if (index % 4 !== 3) {
      const issueQty = Math.max(1,Math.floor(receiptQty * (index % 3 === 0 ? 0.9 : 0.3)));
      const issueCode = await updateGoodsIssue(db,account,directory,{create:true,warehouse,issuedDate:asOfDate,picker:account.username,
        note:'(Demo) Phiếu xuất mô phỏng',lines:[{sku:product.code,qty:issueQty}],demoBatch:batchId});
      const issueRow = await lookupIssue(db,issueCode);
      await startPicking(db,account,{code:issueCode,revision:issueRow.revision});
      const issuePicking = await lookupIssue(db,issueCode);
      await confirmGoodsIssue(db,account,directory,{code:issueCode,revision:issuePicking.revision});
    }
    if (index % 3 === 0) {
      await saveMinLevel(db,account,directory,{warehouse,sku:product.code,minQty:Math.floor(receiptQty*0.5),staleDays:30,demoBatch:batchId});
    }
  }
  await db.batch([auditRow(db,account.username,'Tạo dữ liệu demo kho',batchId,picks.length+' SKU')]);
  return batchId;
}

async function clearWarehouseDemo(db,account,data) {
  requireRole(account,'warehouse');
  const batch = data?.batchId ? await db.prepare('SELECT id FROM warehouse_demo_batches WHERE id=?').bind(data.batchId).first()
    : await db.prepare('SELECT id FROM warehouse_demo_batches ORDER BY created_at DESC LIMIT 1').first();
  if (!batch) throw new HttpError(404,'Không có dữ liệu demo để xóa.');
  const batchId = batch.id;
  const affected = await dbRows(db,'SELECT DISTINCT warehouse,sku FROM stock_movements WHERE demo_batch=?',batchId);
  const statements = [
    db.prepare('DELETE FROM goods_receipt_lines WHERE receipt_code IN (SELECT code FROM goods_receipts WHERE demo_batch=?)').bind(batchId),
    db.prepare('DELETE FROM goods_issue_lines WHERE issue_code IN (SELECT code FROM goods_issues WHERE demo_batch=?)').bind(batchId),
    db.prepare('DELETE FROM stocktaking_lines WHERE stocktaking_code IN (SELECT code FROM stocktakings WHERE demo_batch=?)').bind(batchId),
    db.prepare('DELETE FROM goods_receipts WHERE demo_batch=?').bind(batchId),
    db.prepare('DELETE FROM goods_issues WHERE demo_batch=?').bind(batchId),
    db.prepare('DELETE FROM stocktakings WHERE demo_batch=?').bind(batchId),
    db.prepare('DELETE FROM opening_balances WHERE demo_batch=?').bind(batchId),
    db.prepare('DELETE FROM stock_min_levels WHERE demo_batch=?').bind(batchId),
    db.prepare('DELETE FROM stock_movements WHERE demo_batch=?').bind(batchId),
    db.prepare('DELETE FROM suppliers WHERE demo_batch=?').bind(batchId)
  ];
  for (const row of affected) {
    const remaining = await db.prepare(`SELECT COALESCE(SUM(CASE WHEN direction='in' THEN qty ELSE -qty END),0) AS qty
      FROM stock_movements WHERE warehouse=? AND sku=? AND demo_batch IS NULL`).bind(row.warehouse,row.sku).first();
    statements.push(db.prepare('UPDATE inventory_balance SET qty=?,updated_at=? WHERE warehouse=? AND sku=?')
      .bind(Math.max(0,remaining.qty),nowIso(),row.warehouse,row.sku));
  }
  statements.push(db.prepare('DELETE FROM warehouse_demo_batches WHERE id=?').bind(batchId));
  statements.push(auditRow(db,account.username,'Xóa dữ liệu demo kho',batchId,''));
  await db.batch(statements);
}

async function warehouseCostMap(db) {
  const rows = await dbRows(db, `SELECT warehouse,sku,SUM(qty*unit_cost) AS costTotal,SUM(qty) AS qtyTotal FROM (
      SELECT warehouse,sku,qty,unit_cost FROM opening_balances WHERE unit_cost IS NOT NULL
      UNION ALL
      SELECT gr.warehouse AS warehouse,grl.sku AS sku,grl.qty_received AS qty,grl.unit_cost AS unit_cost
        FROM goods_receipt_lines grl JOIN goods_receipts gr ON gr.code=grl.receipt_code
        WHERE grl.unit_cost IS NOT NULL AND grl.qty_received>0 AND gr.status='confirmed'
    ) GROUP BY warehouse,sku`);
  return new Map(rows.filter(row => row.qtyTotal > 0).map(row => [row.warehouse+'|'+row.sku,Math.round(row.costTotal/row.qtyTotal)]));
}

async function warehouseStockRows(db,directory) {
  const [balances,minLevels,lastOut,openings,movementTotals,costMap] = await Promise.all([
    dbRows(db,'SELECT warehouse,sku,qty,updated_at FROM inventory_balance'),
    dbRows(db,'SELECT warehouse,sku,min_qty,stale_days FROM stock_min_levels'),
    dbRows(db,"SELECT warehouse,sku,MAX(at) AS last_out FROM stock_movements WHERE direction='out' GROUP BY warehouse,sku"),
    dbRows(db,'SELECT warehouse,sku,SUM(qty) AS qty FROM opening_balances GROUP BY warehouse,sku'),
    dbRows(db,"SELECT warehouse,sku,direction,SUM(qty) AS qty FROM stock_movements WHERE reason<>'opening_balance' GROUP BY warehouse,sku,direction"),
    warehouseCostMap(db)
  ]);
  const held = await heldBySku(db,directory);
  const balanceMap = new Map(balances.map(row => [row.warehouse+'|'+row.sku,row]));
  const minMap = new Map(minLevels.map(row => [row.warehouse+'|'+row.sku,row]));
  const lastOutMap = new Map(lastOut.map(row => [row.warehouse+'|'+row.sku,row.last_out]));
  const openingMap = new Map(openings.map(row => [row.warehouse+'|'+row.sku,row.qty]));
  const inMap = new Map(), outMap = new Map();
  for (const row of movementTotals) (row.direction === 'in' ? inMap : outMap).set(row.warehouse+'|'+row.sku,row.qty);
  const today = nowIso().slice(0,10);
  const products = [...directory.productMap.values()].filter(product => product.enabled && product.groupEnabled);
  const rows = [];
  for (const warehouse of directory.warehouseMap.values()) {
    for (const product of products) {
      const key = warehouse.code+'|'+product.code;
      if (!balanceMap.has(key) && !minMap.has(key) && !openingMap.has(key)) continue;
      const actualQty = balanceMap.get(key)?.qty ?? 0;
      const min = minMap.get(key);
      const heldQty = held.get(key)?.total ?? 0;
      const lastOutAt = lastOutMap.get(key);
      const staleDays = min?.stale_days ?? 90;
      const stale = actualQty > 0 && (!lastOutAt || (new Date(today) - new Date(lastOutAt.slice(0,10))) / 86400000 >= staleDays);
      const status = actualQty === 0 ? 'out' : (min && min.min_qty > 0 && actualQty < min.min_qty) ? 'low' : stale ? 'stale' : 'ok';
      const avgCost = costMap.get(key) ?? null;
      rows.push({
        warehouse:warehouse.code,warehouseName:warehouse.name,sku:product.code,name:product.name,category:product.category,unit:product.unit,
        openingQty:openingMap.get(key) ?? 0,totalIn:inMap.get(key) ?? 0,totalOut:outMap.get(key) ?? 0,
        actualQty,held:heldQty,available:actualQty-heldQty,minQty:min?.min_qty ?? 0,staleDays,lastOutAt:lastOutAt ?? null,status,
        avgCost,value:avgCost!==null ? avgCost*actualQty : null,updatedAt:balanceMap.get(key)?.updated_at ?? null
      });
    }
  }
  return rows;
}

async function lookupRequest(db,code) {
  return db.prepare('SELECT * FROM customer_requests WHERE code=?').bind(code).first();
}
async function updateCustomerRequest(db,account,directory,data) {
  requireRole(account,'manager','sales');
  const code = data.create ? 'YC-' + crypto.randomUUID().slice(0,12).toUpperCase() : asCode(data.code);
  const current = data.create ? null : await lookupRequest(db,code);
  if (!current && !data.create) throw new HttpError(404,'Không tìm thấy yêu cầu khách hàng.');
  verifiedRevision(current,data);
  const customer = asCode(data.customer);
  permittedCustomer(account,directory.customerMap,customer);
  const transitions = {moi:['moi','dang_xu_ly','huy'],dang_xu_ly:['dang_xu_ly','da_bao_gia','huy'],da_bao_gia:['da_bao_gia','hoan_tat','huy'],hoan_tat:[],huy:[]};
  if (!(transitions[current?.status ?? 'moi'] ?? []).includes(data.status)) throw new HttpError(422,'Không thể cập nhật yêu cầu ở trạng thái này.');
  const product = asCode(data.product);
  const productItem = directory.productMap.get(product);
  if (!productItem || ((!productItem.enabled || !productItem.groupEnabled) && current?.product !== product)) {
    throw new HttpError(422,'Sản phẩm quan tâm cần tồn tại trong danh mục và đang hoạt động.');
  }
  const qtyExpected = asInteger(data.qtyExpected,1,1000000);
  if (!validDate(data.receivedDate)) throw new HttpError(422,'Ngày tiếp nhận không hợp lệ.');
  let assignee = account.username;
  if (account.role !== 'sales') {
    assignee = asText(data.assignee,32);
    const eligible = await findAccount(db,assignee);
    if (eligible?.role !== 'sales' || !eligible.enabled) throw new HttpError(422,'Nhân viên phụ trách cần có tài khoản đang hoạt động.');
  }
  return saveRecord(db,'customer_requests',{
    code,customer,product,qty_expected:qtyExpected,note:asText(data.note,500),received_date:data.receivedDate,
    status:data.status,assignee,creator:current?.creator ?? account.username,created:current?.created ?? nowIso()
  },current?.revision,account.username,current ? 'Cập nhật yêu cầu khách hàng' : 'Tiếp nhận yêu cầu khách hàng',data.status);
}

async function postPayment(db,account,directory,data) {
  requireRole(account,'accounting');
  const code = asCode(data.order);
  const rows = (await allSales(db,account,directory.customerMap)).filter(row => row.order === code && validSale(row));
  if (!rows.length) throw new HttpError(404,'Không tìm thấy đơn hợp lệ để ghi nhận thanh toán.');
  const total = rows.reduce((sum,row) => sum+rowValue(row),0);
  const seededPaid = (await paymentList(db,rows)).filter(row => row.id.startsWith('MP-')).reduce((sum,row) => sum+row.amount,0);
  const date = data.date;
  const amount = asInteger(data.amount,1,total || 1);
  if (!validDate(date) || date < rows[0].date || !Object.hasOwn(paymentMethods,data.method)) {
    throw new HttpError(422,'Ngày thanh toán phải từ ngày mua trở đi và cần có phương thức hợp lệ.');
  }
  const id = crypto.randomUUID();
  const statement = db.prepare('INSERT INTO payments SELECT ?,?,?,?,?,?,? WHERE COALESCE((SELECT SUM(amount) FROM payments WHERE order_code=?),0) + ? <= ?')
    .bind(id,code,date,amount,data.method,asText(data.note,250),account.username,code,amount,total-seededPaid);
  const audit = db.prepare('INSERT INTO dkb_audit SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM payments WHERE id=?)')
    .bind(crypto.randomUUID(),nowIso(),account.username,'Ghi nhận thanh toán',code,String(amount),id);
  const [result] = await db.batch([statement,audit]);
  if (!revisionChanges(result)) throw new HttpError(409,'Số tiền vượt quá công nợ còn lại. Hãy cập nhật dữ liệu và kiểm tra lại.');
}

async function setDeliveryStatus(db,account,directory,data) {
  requireRole(account,'manager','sales');
  const code = asCode(data.order);
  const rows = (await allSales(db,account,directory.customerMap)).filter(row => row.order === code);
  if (!rows.length) throw new HttpError(404,'Không tìm thấy đơn hàng trong phạm vi được cấp.');
  if (rows[0].status === 'canceled') throw new HttpError(422,'Đơn đã hủy không thể cập nhật tình trạng giao hàng.');
  if (!Object.hasOwn(deliveryStatuses,data.deliveryStatus)) throw new HttpError(422,'Tình trạng giao hàng không hợp lệ.');
  const result = await db.prepare('UPDATE orders SET delivery_status=? WHERE code=?').bind(data.deliveryStatus,code).run();
  if (!revisionChanges(result)) throw new HttpError(404,'Đơn demo không có bản ghi để cập nhật.');
  await db.batch([auditRow(db,account.username,'Cập nhật tình trạng giao hàng',code,deliveryStatuses[data.deliveryStatus])]);
}

async function setRevenueRecorded(db,account,directory,data) {
  requireRole(account,'accounting');
  const code = asCode(data.order);
  const rows = (await allSales(db,account,directory.customerMap)).filter(row => row.order === code);
  if (!rows.length) throw new HttpError(404,'Không tìm thấy đơn hàng trong phạm vi được cấp.');
  if (rows[0].status === 'canceled') throw new HttpError(422,'Đơn đã hủy không thể ghi nhận doanh số.');
  if (typeof data.revenueRecorded !== 'boolean') throw new HttpError(422,'Tình trạng ghi doanh số không hợp lệ.');
  const recorded = data.revenueRecorded ? 1 : 0;
  const result = await db.prepare('UPDATE orders SET revenue_recorded=? WHERE code=?').bind(recorded,code).run();
  if (!revisionChanges(result)) throw new HttpError(404,'Đơn demo không có bản ghi để cập nhật.');
  await db.batch([auditRow(db,account.username,'Cập nhật ghi nhận doanh số',code,recorded ? 'Đã ghi' : 'Chưa ghi')]);
}

function rfmPeriod(data,directory) {
  if (![data.start,data.end,data.asOf].every(validDate) || data.start > data.end || data.end > data.asOf ||
      analyticsDay(data.end) - analyticsDay(data.start) > dayInMs * 3653) {
    throw new HttpError(422,'Cần chọn ngày bắt đầu, ngày kết thúc và ngày đánh giá hợp lệ. Kỳ có độ dài tối đa 10 năm.');
  }
  const branch = asText(data.branch,4);
  const product = asText(data.product,85);
  if ((branch && !allowedBranch(branch)) || (product && !directory.productMap.has(product) &&
      !(product.startsWith('group:') && [...directory.groupMap.values()].some(group => group.name === product.slice(6))))) {
    throw new HttpError(422,'Chi nhánh hoặc sản phẩm không hợp lệ.');
  }
  return {start:data.start,end:data.end,asOf:data.asOf,branch,product};
}
function includesProduct(row,filter,productMap) {
  return !filter || (filter.startsWith('group:') ? productMap.get(row.sku)?.category === filter.slice(6) : row.sku === filter);
}

async function saveRfm(db,account,directory,data) {
  requireRole(account,'manager');
  const period = rfmPeriod(data,directory);
  const config = await getConfig(db);
  const rows = (await allSales(db,account,directory.customerMap))
    .filter(row => (!period.branch || row.branch === period.branch) && includesProduct(row,period.product,directory.productMap));
  const result = calculateRfm(rows,period,config);
  if (!result.length) throw new HttpError(422,'Không có giao dịch hợp lệ trong phạm vi phân tích.');
  const id = crypto.randomUUID();
  const statements = [db.prepare('INSERT INTO rfm_runs VALUES (?,?,?,?,?,?,?,?,?)')
    .bind(id,period.start,period.end,period.asOf,period.branch,period.product,JSON.stringify(config),account.username,nowIso())];
  appendInsert(db,statements,`INSERT INTO rfm_results SELECT value->>'$.id',value->>'$.code',value->>'$.last',
    value->>'$.r',value->>'$.f',value->>'$.m',value->>'$.rScore',value->>'$.fScore',value->>'$.mScore',value->>'$.segment'
    FROM json_each(?)`,result.map(row => ({id,...row})));
  statements.push(auditRow(db,account.username,'Chạy phân khúc RFM',id,result.length + ' khách hàng'));
  await db.batch(statements);
  return id;
}

async function previewRfm(db,account,directory) {
  requireRole(account,'manager','sales');
  if (!baseView(account).canAnalyze) throw new HttpError(403,'Tài khoản chưa được cấp quyền phân tích.');
  const config=await getConfig(db);
  const rows=await allSales(db,{role:'manager'},directory.customerMap);
  const end=rows.reduce((last,row)=>row.date>last?row.date:last,snapshotDate);
  const period={start:analyticsDate(analyticsDay(end)-364*dayInMs),end,asOf:end,branch:'',product:''};
  return {
    run:{id:'',start_date:period.start,end_date:period.end,as_of:period.asOf,branch:'',product:'',settings:config},
    results:calculateRfm(rows,period,config).filter(item=>canSeeCustomer(account,directory.customerMap.get(item.code)))
  };
}
async function readRfmRun(db,account,directory,id) {
  requireRole(account,'manager','sales');
  if (!baseView(account).canAnalyze) throw new HttpError(403,'Tài khoản chưa được cấp quyền phân tích.');
  const run = await db.prepare('SELECT * FROM rfm_runs WHERE id=?').bind(id).first();
  if (!run) throw new HttpError(404,'Không tìm thấy kỳ RFM.');
  const rows = await dbRows(db,'SELECT customer AS code,last_date AS last,r,f,m,r_score AS rScore,f_score AS fScore,m_score AS mScore,segment FROM rfm_results WHERE run_id=? ORDER BY m DESC,r',id);
  return {run:{...run,settings:JSON.parse(run.settings)},results:rows.filter(row => canSeeCustomer(account,directory.customerMap.get(row.code)))
    .map(row => ({...row,score:''+row.rScore+row.fScore+row.mScore}))};
}
async function saveRfmConfig(db,account,data) {
  requireRole(account,'admin');
  const previous = await getConfig(db);
  verifiedRevision(previous,data);
  const method = data.method;
  const riskDays = asInteger(data.riskDays,1,1000);
  const lostDays = asInteger(data.lostDays,riskDays+1,3650);
  const newDays = asInteger(data.newDays,1,riskDays);
  function thresholds(key,min,max) {
    if (!Array.isArray(data[key]) || data[key].length !== 4) throw new HttpError(422,'Mỗi nhóm ngưỡng cần đúng bốn giá trị.');
    return data[key].map((value,index,items) => asInteger(value,index ? +items[index-1]+1 : min,max));
  }
  if (!['fixed','quantile'].includes(method)) throw new HttpError(422,'Chọn phương pháp chấm điểm hợp lệ.');
  const config = {method,riskDays,lostDays,newDays,percentiles:thresholds('percentiles',1,99),
    recency:thresholds('recency',1,3650),frequency:thresholds('frequency',1,10000),monetary:thresholds('monetary',0,1e14)};
  return saveRecord(db,'analytics_settings',{id:'rfm',value:JSON.stringify(config)},previous.revision,account.username,'Cập nhật quy tắc RFM',method);
}

function branchName(code) { return branches.find(item => item.code === code)?.name ?? code; }
function companySizeName(code) { return companySizes.find(item => item.code === code)?.name ?? code; }
function average(values) {
  const valid = values.filter(value => value !== null && value !== undefined);
  return valid.length ? valid.reduce((a,b) => a+b,0) / valid.length : null;
}
function dominant(values) {
  const counts = new Map();
  for (const raw of values) {
    const key = raw ?? null;
    counts.set(key,(counts.get(key) ?? 0) + 1);
  }
  let best = null, bestCount = -1;
  for (const [key,count] of counts) if (count > bestCount) { bestCount = count; best = key; }
  return { value:best, count:Math.max(bestCount,0), share: values.length ? Math.max(bestCount,0) / values.length : 0 };
}
const clusterDemoModes = ['real','demo','all'];
function clusterAttributeFlags(data) {
  const attrs = { rfm:!!data.rfm, industry:!!data.industry, region:!!data.region, companySize:!!data.companySize, productGroup:!!data.productGroup };
  if (!Object.values(attrs).some(Boolean)) throw new HttpError(422,'Cần chọn ít nhất một nhóm thuộc tính (RFM hoặc B2B) để phân cụm.');
  attrs.demoMode = clusterDemoModes.includes(data.demoMode) ? data.demoMode : 'real';
  return attrs;
}

// Xây dựng tập dữ liệu đầu vào cho K-Means: tái dùng calculateRfm (không sửa) để lấy R/F/M thô,
// cộng thêm các thuộc tính B2B thật đang có trong customer_directory/product_directory.
async function buildClusterDataset(db,account,directory,period,attrs,config) {
  const rows = (await allSales(db,account,directory.customerMap,{demoMode:attrs.demoMode}))
    .filter(row => (!period.branch || row.branch === period.branch) && includesProduct(row,period.product,directory.productMap));
  const validRows = rows.filter(row => validSale(row) && row.date <= period.asOf);
  const rfmByCode = new Map(calculateRfm(rows,period,config).map(item => [item.code,item]));

  const revenueByCustomerGroup = new Map();
  for (const row of validRows) {
    const groupCode = directory.productMap.get(row.sku)?.group_code ?? null;
    if (!groupCode) continue;
    if (!revenueByCustomerGroup.has(row.customer)) revenueByCustomerGroup.set(row.customer,new Map());
    const groupTotals = revenueByCustomerGroup.get(row.customer);
    groupTotals.set(groupCode,(groupTotals.get(groupCode) ?? 0) + rowValue(row));
  }
  const dominantGroupName = new Map();
  for (const [code,groupTotals] of revenueByCustomerGroup) {
    let best = null, bestValue = -Infinity;
    for (const [groupCode,value] of groupTotals) if (value > bestValue) { bestValue = value; best = groupCode; }
    if (best) dominantGroupName.set(code,directory.groupMap.get(best)?.name ?? null);
  }

  const customers = [...directory.customerMap.values()]
    .filter(customer => canSeeCustomer(account,customer))
    .filter(customer => attrs.demoMode === 'all' || (attrs.demoMode === 'demo' ? !!customer.demo_batch : !customer.demo_batch));
  const included = [];
  let excludedCount = 0;
  for (const customer of customers) {
    if (attrs.rfm && !rfmByCode.has(customer.code)) { excludedCount++; continue; }
    included.push(customer);
  }
  if (!included.length) throw new HttpError(422,'Không có khách hàng nào đủ dữ liệu để phân cụm với lựa chọn hiện tại.');

  // Frequency và Monetary lệch mạnh ở dữ liệu B2B (vài khách mua gấp hàng chục, hàng trăm lần số đông còn lại),
  // nên lấy log(1+x) trước khi chuẩn hóa z-score để K-Means không bị vài khách cực lớn chi phối khoảng cách.
  // Recency không lấy log vì đã là số ngày, không lệch theo kiểu nhân như F/M.
  const clusterTransform = { Recency:'none', Frequency:'log1p', Monetary:'log1p' };
  const parts = [];
  if (attrs.rfm) {
    parts.push({ name:'Recency', values:included.map(c => rfmByCode.get(c.code).r), block:numericBlock(included.map(c => rfmByCode.get(c.code).r)) });
    parts.push({ name:'Frequency', values:included.map(c => rfmByCode.get(c.code).f), block:numericBlock(included.map(c => Math.log1p(rfmByCode.get(c.code).f))) });
    parts.push({ name:'Monetary', values:included.map(c => rfmByCode.get(c.code).m), block:numericBlock(included.map(c => Math.log1p(rfmByCode.get(c.code).m))) });
  }
  if (attrs.industry) {
    const values = included.map(c => c.sector);
    parts.push({ name:'Industry', values, block:categoricalBlock(values,sectors) });
  }
  if (attrs.region) {
    const values = included.map(c => c.branch);
    parts.push({ name:'Region', values, block:categoricalBlock(values,branches.map(b => b.code)) });
  }
  if (attrs.companySize) {
    const values = included.map(c => c.company_size ?? null);
    parts.push({ name:'CompanySize', values, block:categoricalBlock(values,companySizes.map(s => s.code)) });
  }
  if (attrs.productGroup) {
    const values = included.map(c => dominantGroupName.get(c.code) ?? null);
    parts.push({ name:'ProductGroup', values, block:categoricalBlock(values,[...directory.groupMap.values()].map(g => g.name)) });
  }

  const points = included.map((customer,i) => parts.flatMap(part => part.block.encode(part.values[i])));
  const featureLabels = parts.flatMap(part => part.block.kind === 'numeric' ? [part.name] : part.block.categories.map(cat => part.name + ':' + cat));
  const preprocessing = {
    numeric: parts.filter(p => p.block.kind === 'numeric').map(p => ({ name:p.name, mean:p.block.mean, std:p.block.std })),
    categorical: parts.filter(p => p.block.kind === 'categorical').map(p => ({
      name:p.name, categories:p.block.categories, scale:p.block.scale,
      missing:p.values.filter(v => v === null || v === undefined || v === '').length, total:p.values.length
    })),
    sourceCounts: { real: included.filter(c => !c.demo_batch).length, demo: included.filter(c => !!c.demo_batch).length },
    transform: clusterTransform
  };
  return { points, included, featureLabels, preprocessing, excludedCount, includedCount:included.length, rfmByCode, dominantGroupName };
}

async function scanClusters(db,account,directory,data) {
  requireRole(account,'manager','sales');
  if (!baseView(account).canAnalyze) throw new HttpError(403,'Tài khoản chưa được cấp quyền phân tích.');
  const period = rfmPeriod(data,directory);
  const attrs = clusterAttributeFlags(data);
  const config = await getConfig(db);
  const dataset = await buildClusterDataset(db,account,directory,period,attrs,config);
  const seed = asInteger(data.seed ?? 1,1,2**31-1);
  const requested = Array.isArray(data.ks) && data.ks.length ? data.ks.map(k => asInteger(k,1,dataset.includedCount)) : null;
  const ks = [...new Set(requested ?? Array.from({ length:Math.max(0,Math.min(7,dataset.includedCount-1)) },(_,i) => i+2))].sort((a,b) => a-b);
  const scan = elbowScan(dataset.points,ks,{ seed });
  return { includedCount:dataset.includedCount, excludedCount:dataset.excludedCount, scan };
}

async function saveClusterRun(db,account,directory,data) {
  requireRole(account,'manager');
  const period = rfmPeriod(data,directory);
  const attrs = clusterAttributeFlags(data);
  const config = await getConfig(db);
  const dataset = await buildClusterDataset(db,account,directory,period,attrs,config);
  const k = asInteger(data.k,1,dataset.includedCount);
  const seed = asInteger(data.seed ?? 1,1,2**31-1);
  const nInit = asInteger(data.nInit ?? 10,1,100);
  const maxIter = asInteger(data.maxIter ?? 300,10,2000);
  const result = kmeans(dataset.points,k,{ seed, nInit, maxIter });
  const silhouette = silhouetteScore(dataset.points,result.labels);

  const id = crypto.randomUUID();
  const excludedReasons = JSON.stringify(dataset.excludedCount ? { noTransaction:dataset.excludedCount } : {});
  const statements = [db.prepare('INSERT INTO cluster_runs VALUES (' + '?,'.repeat(18) + '?)')
    .bind(id,period.start,period.end,period.asOf,k,seed,nInit,maxIter,
      JSON.stringify(attrs),JSON.stringify(dataset.preprocessing),result.inertia,silhouette,
      result.iterations,result.converged ? 1 : 0,dataset.includedCount,dataset.excludedCount,excludedReasons,
      account.username,nowIso())];

  const resultsPayload = dataset.included.map((customer,i) => {
    const rfm = dataset.rfmByCode.get(customer.code);
    return {
      id, customer:customer.code, cluster:result.labels[i],
      r: rfm ? rfm.r : null, f: rfm ? rfm.f : 0, m: rfm ? rfm.m : 0,
      sector:customer.sector, branch:customer.branch, company_size:customer.company_size ?? null,
      product_group: dataset.dominantGroupName.get(customer.code) ?? null,
      distance: Math.sqrt(distanceSq(dataset.points[i],result.centroids[result.labels[i]]))
    };
  });
  appendInsert(db,statements,`INSERT INTO cluster_results SELECT value->>'$.id',value->>'$.customer',value->>'$.cluster',
    value->>'$.r',value->>'$.f',value->>'$.m',value->>'$.sector',value->>'$.branch',value->>'$.company_size',
    value->>'$.product_group',value->>'$.distance' FROM json_each(?)`,resultsPayload);

  const centroidPayload = result.centroids.flatMap((centroid,cluster) => centroid.map((v,i) => ({ id, cluster, feature:dataset.featureLabels[i], v })));
  appendInsert(db,statements,`INSERT INTO cluster_centroids SELECT value->>'$.id',value->>'$.cluster',value->>'$.feature',value->>'$.v' FROM json_each(?)`,centroidPayload);

  statements.push(auditRow(db,account.username,'Chạy phân cụm K-Means',id,dataset.includedCount + ' khách hàng, K=' + k));
  await db.batch(statements);
  return id;
}

function explainCluster(members,totalMonetary,cluster) {
  const size = members.length;
  const revenue = members.reduce((sum,row) => sum + row.m,0);
  const revenueShare = totalMonetary ? revenue / totalMonetary : 0;
  const avgR = average(members.map(row => row.r));
  const avgF = average(members.map(row => row.f));
  const avgM = average(members.map(row => row.m));
  const industry = dominant(members.map(row => row.sector));
  const region = dominant(members.map(row => row.branch));
  const companySize = dominant(members.map(row => row.company_size));
  const productGroup = dominant(members.map(row => row.product_group));
  const sentences = [
    'Cụm ' + cluster + ' gồm ' + size + ' khách hàng, đóng góp ' + (Math.round(revenueShare*10000)/100) + '% tổng doanh thu trong kỳ (' + Math.round(revenue).toLocaleString('vi-VN') + 'đ).',
    'Chỉ số trung bình: Recency ' + (avgR != null ? Math.round(avgR) + ' ngày' : 'không có dữ liệu') +
      ', Frequency ' + (avgF != null ? avgF.toFixed(1) + ' đơn' : 'không có dữ liệu') +
      ', Monetary ' + (avgM != null ? Math.round(avgM).toLocaleString('vi-VN') + 'đ' : 'không có dữ liệu') + '.',
    industry.value ? 'Ngành chủ yếu: ' + industry.value + ' (' + Math.round(industry.share*100) + '% khách trong cụm).' : '',
    region.value ? 'Khu vực chủ yếu: ' + branchName(region.value) + ' (' + Math.round(region.share*100) + '%).' : '',
    companySize.value ? 'Quy mô doanh nghiệp chủ yếu: ' + companySizeName(companySize.value) + ' (' + Math.round(companySize.share*100) + '% có dữ liệu; phần còn lại chưa cập nhật).' : '',
    productGroup.value ? 'Nhóm sản phẩm nổi bật: ' + productGroup.value + ' (' + Math.round(productGroup.share*100) + '%).' : ''
  ].filter(Boolean);
  if (avgR != null && avgR > 90 && avgM != null && avgM > 0) sentences.push('Gợi ý: khách đã lâu không mua lại nhưng từng có doanh thu — nên ưu tiên liên hệ chăm sóc lại.');
  else if (avgF != null && avgF >= 5) sentences.push('Gợi ý: nhóm khách mua hàng thường xuyên — phù hợp chính sách ưu đãi khách hàng thân thiết.');
  return { cluster, size, revenue, revenueShare, avgR, avgF, avgM, industry, region, companySize, productGroup, explanation:sentences.join(' ') };
}

// Xếp hạng 1-5 theo phân vị 20/40/60/80 của chính lần chạy (allRows, trước khi lọc canSeeCustomer) — không
// dùng ngưỡng cố định của Cấu hình RFM vì dữ liệu B2B giá trị lớn khiến nhiều cụm cùng vượt ngưỡng cao nhất.
const clusterTierPercentiles = [20,40,60,80];
function clusterQuantileThresholds(values,direction) {
  const sorted = values.map(v => v*direction).sort((a,b) => a-b);
  return clusterTierPercentiles.map(p => sorted[Math.max(0,Math.ceil(sorted.length*p/100)-1)]);
}
function clusterQuantileTier(value,direction,thresholds) {
  return 1 + thresholds.filter(t => value*direction > t).length;
}
function suggestClusterCategory(rTier,fTier,mTier) {
  if (rTier<=2&&mTier>=3) return 'at_risk';
  if (rTier>=4&&fTier>=4&&mTier>=4) return 'vip';
  if (fTier>=3&&rTier>=3) return 'frequent';
  if (rTier>=4&&fTier<=2) return 'potential';
  if (fTier<=2&&mTier<=2&&rTier<=3) return 'low_activity';
  return 'neutral';
}
const clusterPrimaryName = { at_risk:'Khách hàng có nguy cơ rời bỏ', vip:'Khách hàng VIP', frequent:'Khách hàng thường xuyên',
  potential:'Khách hàng tiềm năng / mới', low_activity:'Khách hàng ít giao dịch' };
const clusterSecondaryFixedName = { at_risk:'Khách hàng có nguy cơ rời bỏ (giá trị thấp)', vip:'Khách hàng giá trị cao', frequent:'Khách hàng mua đều (giá trị vừa)' };
// Gán tên gợi ý cho từng cụm: tính hạng theo phân vị của toàn bộ khách trong lần chạy, xếp category theo đúng
// thứ tự quy tắc hiện có, rồi khử trùng tên khi nhiều cụm cùng category (xem clusterSecondaryFixedName).
function assignClusterSuggestions(clusters,allRows) {
  const rThresholds = clusterQuantileThresholds(allRows.map(row => row.r).filter(v => v != null),-1);
  const fThresholds = clusterQuantileThresholds(allRows.map(row => row.f),1);
  const mThresholds = clusterQuantileThresholds(allRows.map(row => row.m),1);
  const tiers = new Map();
  for (const cluster of clusters) {
    if (cluster.avgR == null || cluster.avgF == null || cluster.avgM == null) { tiers.set(cluster.cluster,null); continue; }
    const rTier = clusterQuantileTier(cluster.avgR,-1,rThresholds);
    const fTier = clusterQuantileTier(cluster.avgF,1,fThresholds);
    const mTier = clusterQuantileTier(cluster.avgM,1,mThresholds);
    tiers.set(cluster.cluster,{ rTier, fTier, mTier, category:suggestClusterCategory(rTier,fTier,mTier) });
  }
  const byCategory = new Map();
  for (const cluster of clusters) {
    const category = tiers.get(cluster.cluster)?.category ?? 'neutral';
    if (!byCategory.has(category)) byCategory.set(category,[]);
    byCategory.get(category).push(cluster);
  }
  for (const [category,members] of byCategory) {
    const ordered = category === 'vip' || category === 'at_risk' ? [...members].sort((a,b) => b.avgM-a.avgM)
      : category === 'frequent' ? [...members].sort((a,b) => b.avgF-a.avgF) : members;
    ordered.forEach((cluster,index) => {
      const tier = tiers.get(cluster.cluster);
      const name = category === 'neutral' ? 'Cụm '+cluster.cluster+(index>0?' (nhóm '+(index+1)+')':'')
        : clusterSecondaryFixedName[category] ? (index===0 ? clusterPrimaryName[category] : clusterSecondaryFixedName[category]+(index>1?' (nhóm '+(index+1)+')':''))
        : clusterPrimaryName[category]+(index>0?' (nhóm '+(index+1)+')':'');
      const reason = tier ? 'R hạng '+tier.rTier+'/5, F hạng '+tier.fTier+'/5, M hạng '+tier.mTier+'/5 so với các khách trong lần chạy.'
        : 'Không có đủ dữ liệu R/F/M trong cụm này để gợi ý tên nghiệp vụ.';
      cluster.suggestion = { category, name, reason };
    });
  }
}
// Dùng chung cho readClusterRun() và compareClusterRuns(): tải cụm, tên đã đặt (cluster_labels) và tên gợi ý
// (assignClusterSuggestions) của một lần chạy, rồi gộp lại thành "nhóm nghiệp vụ" hiển thị cho từng khách hàng —
// để so sánh hai lần chạy theo nhóm nghiệp vụ thay vì theo số thứ tự cụm (vốn gán ngẫu nhiên mỗi lần chạy).
async function clusterGroupAssignments(db,id) {
  const run = await db.prepare('SELECT * FROM cluster_runs WHERE id=?').bind(id).first();
  if (!run) throw new HttpError(404,'Không tìm thấy lần phân cụm.');
  const allRows = await dbRows(db,'SELECT customer AS code,cluster,r,f,m,sector,branch,company_size,product_group,distance FROM cluster_results WHERE run_id=? ORDER BY cluster,m DESC',id);
  const totalMonetary = allRows.reduce((sum,row) => sum + row.m,0);
  const clusters = Array.from({ length:run.k },(_,cluster) => explainCluster(allRows.filter(row => row.cluster === cluster),totalMonetary,cluster));
  const labelRows = await dbRows(db,'SELECT cluster,name,description,updated FROM cluster_labels WHERE run_id=?',id);
  const labelByCluster = new Map(labelRows.map(item => [item.cluster,item]));
  for (const summary of clusters) {
    const label = labelByCluster.get(summary.cluster);
    summary.name = label?.name ?? '';
    summary.description = label?.description ?? '';
  }
  assignClusterSuggestions(clusters,allRows);
  const groupByCluster = new Map(clusters.map(c => [c.cluster, c.name || c.suggestion.name]));
  const byCode = new Map(allRows.map(row => [row.code, { cluster:row.cluster, group:groupByCluster.get(row.cluster) }]));
  return { run, allRows, clusters, byCode };
}
async function readClusterRun(db,account,directory,id) {
  requireRole(account,'manager','sales');
  if (!baseView(account).canAnalyze) throw new HttpError(403,'Tài khoản chưa được cấp quyền phân tích.');
  const { run, allRows, clusters } = await clusterGroupAssignments(db,id);
  const results = allRows.filter(row => canSeeCustomer(account,directory.customerMap.get(row.code)))
    .map(row => ({ ...row, owner:directory.customerMap.get(row.code)?.owner ?? null, name:directory.customerMap.get(row.code)?.name ?? row.code }));
  const preprocessing = JSON.parse(run.preprocessing);
  // Lần chạy cũ (trước khi thêm log1p) không có trường transform — coi như chưa lấy log.
  preprocessing.transform = preprocessing.transform ?? { Recency:'none', Frequency:'none', Monetary:'none' };
  return {
    run:{ ...run, attributes:JSON.parse(run.attributes), preprocessing, excluded_reasons:JSON.parse(run.excluded_reasons) },
    clusters, results
  };
}

async function compareClusterRuns(db,account,directory,idA,idB) {
  requireRole(account,'manager','sales');
  if (!baseView(account).canAnalyze) throw new HttpError(403,'Tài khoản chưa được cấp quyền phân tích.');
  if (!idA || !idB) throw new HttpError(422,'Cần chọn hai lần phân cụm để so sánh.');
  const [a,b] = await Promise.all([clusterGroupAssignments(db,idA),clusterGroupAssignments(db,idB)]);
  const attributesA = JSON.parse(a.run.attributes), attributesB = JSON.parse(b.run.attributes);
  const preprocessingA = JSON.parse(a.run.preprocessing), preprocessingB = JSON.parse(b.run.preprocessing);
  const transformFallback = { Recency:'none', Frequency:'none', Monetary:'none' };
  const transformA = preprocessingA.transform ?? transformFallback, transformB = preprocessingB.transform ?? transformFallback;
  const sameAttributes = JSON.stringify(attributesA) === JSON.stringify(attributesB);
  const sameTransform = JSON.stringify(transformA) === JSON.stringify(transformB);

  const groups = [...new Set([...a.byCode.values(),...b.byCode.values()].map(item => item.group))].sort((x,y) => x.localeCompare(y,'vi'));
  const indexOf = new Map(groups.map((group,i) => [group,i]));
  const matrix = groups.map(() => groups.map(() => 0));
  const moved = [];
  for (const [code,infoA] of a.byCode) {
    const infoB = b.byCode.get(code);
    if (!infoB) continue;
    matrix[indexOf.get(infoA.group)][indexOf.get(infoB.group)]++;
    if (infoA.group !== infoB.group && canSeeCustomer(account,directory.customerMap.get(code))) {
      moved.push({ code, name:directory.customerMap.get(code)?.name ?? code,
        fromCluster:infoA.cluster, toCluster:infoB.cluster, fromGroup:infoA.group, toGroup:infoB.group });
    }
  }
  return { runA:idA, runB:idB, movedCount:moved.length, moved, groups, matrix, sameAttributes, sameTransform };
}

async function saveClusterLabel(db,account,data) {
  requireRole(account,'manager');
  const runId = asText(data.run_id,40);
  const cluster = asInteger(data.cluster,0,999);
  const run = await db.prepare('SELECT id FROM cluster_runs WHERE id=?').bind(runId).first();
  if (!run) throw new HttpError(404,'Không tìm thấy lần phân cụm.');
  const name = asText(data.name,80);
  const description = asText(data.description,500);
  const statement = db.prepare(`INSERT INTO cluster_labels(run_id,cluster,name,description,actor,updated) VALUES (?,?,?,?,?,?)
    ON CONFLICT(run_id,cluster) DO UPDATE SET name=excluded.name,description=excluded.description,actor=excluded.actor,updated=excluded.updated`)
    .bind(runId,cluster,name,description,account.username,nowIso());
  await db.batch([statement, auditRow(db,account.username,'Đổi tên cụm K-Means',runId + ':' + cluster,name)]);
}

// Khách hàng demo cho K-Means: 6 "archetype" khác nhau về ngành/quy mô/khu vực/hành vi RFM/nhóm sản phẩm ưa thích
// để tạo ra các cụm thật sự phân biệt được, không phải dữ liệu đồng nhất hoặc ngẫu nhiên vô nghĩa.
const clusterDemoArchetypes = [
  { sector:'Sản xuất', companySize:'large', branchChance:0.85, skus:['MTR-220','MTR-370','MTR-150'],
    orders:[8,15], lines:[1,2], qty:[2,6], recency:[10,30], span:[150,300] },
  { sector:'Thương mại', companySize:'medium', branchChance:0.15, skus:['GBX-050','GBX-063','GBX-090'],
    orders:[4,8], lines:[1,2], qty:[2,5], recency:[30,90], span:[120,260] },
  { sector:'Dịch vụ kỹ thuật', companySize:'small', branchChance:0.5, skus:['INV-075','INV-220'],
    orders:[1,3], lines:[1,1], qty:[1,3], recency:[5,15], span:[10,60] },
  { sector:'Chế tạo máy', companySize:'medium', branchChance:0.2, skus:['MTR-075','MTR-150','GBX-063'],
    orders:[5,9], lines:[1,2], qty:[1,4], recency:[180,300], span:[150,250] },
  { sector:'Khác', companySize:'micro', branchChance:0.5, skus:['SPR-040','CHN-080','BRG-001'],
    orders:[1,2], lines:[1,1], qty:[1,2], recency:[20,340], span:[20,200] },
  { sector:'Sản xuất', companySize:'large', branchChance:0.9, skus:['INV-550','INV-220','MTR-370'],
    orders:[2,4], lines:[1,2], qty:[3,8], recency:[15,45], span:[100,220] }
];
const clusterDemoNamePrefixes = ['Cơ khí','Thiết bị','Chế tạo máy','Tự động hóa','Cơ điện','Sản xuất','Kỹ thuật','Công nghiệp','Thương mại'];
const clusterDemoNameSuffixes = ['Phương Đông','Hồng Phúc','Đại Dương','Thành Công','Việt Phát','An Khánh','Tiến Đạt','Hòa Bình',
  'Minh Phát','Trường Giang','Phú Cường','Thịnh Vượng','Đông Thành','Nam Việt','Bắc Sơn','Gia Phát','Hưng Thịnh','Kim Sơn','Long Thành','Đức Minh'];
function demoRandInt(rng,[min,max]) { return min + Math.floor(rng() * (max - min + 1)); }
function demoCustomerName(rng,index) {
  const prefix = clusterDemoNamePrefixes[Math.floor(rng()*clusterDemoNamePrefixes.length)];
  const suffix = clusterDemoNameSuffixes[Math.floor(rng()*clusterDemoNameSuffixes.length)];
  return '(DEMO) ' + prefix + ' ' + suffix + ' ' + String(index).padStart(3,'0');
}
async function generateClusterDemo(db,account,directory,data) {
  requireRole(account,'manager');
  const activeBatch = await db.prepare('SELECT id FROM cluster_demo_batches ORDER BY created_at DESC LIMIT 1').first();
  if (activeBatch) throw new HttpError(422,'Đã có dữ liệu demo khách hàng cho K-Means. Hãy xóa dữ liệu demo hiện tại trước khi tạo mới.');
  const perArchetype = asInteger(data?.perArchetype ?? 20,5,40);
  const seed = asInteger(data?.seed ?? 20261207,1,2**31-1);
  const rng = mulberry32(seed);
  const batchId = crypto.randomUUID();
  const today = nowIso().slice(0,10);
  const todayMs = Date.parse(today);
  const skuPrice = new Map([...directory.productMap.values()].map(product => [product.code,product.price ?? 1000000]));
  let customerSeq = 0, orderSeq = 0;
  const customerRows = [], orderRows = [], lineRows = [];
  const skuUsed = new Set();
  for (const archetype of clusterDemoArchetypes) {
    for (let i = 0; i < perArchetype; i++) {
      customerSeq++;
      const code = 'KHDEMO-' + String(customerSeq).padStart(4,'0');
      const branch = rng() < archetype.branchChance ? 'BAC' : 'NAM';
      const owner = customerSeq % 2 === 0 ? 'minh' : 'lan';
      const name = demoCustomerName(rng,customerSeq);
      const address = (1+Math.floor(rng()*200)) + ' Đường Công Nghiệp, ' + (branch === 'BAC' ? 'Hà Nội' : 'TP. Hồ Chí Minh');
      customerRows.push({
        code,name,owner,sector:archetype.sector,contact:'Đại diện kinh doanh',
        phone:'09' + String(10000000 + Math.floor(rng()*89999999)),email:'kh' + customerSeq + '@demo.vn',
        address,branch,company_size:archetype.companySize,revision:crypto.randomUUID(),demo_batch:batchId
      });
      const orderCount = demoRandInt(rng,archetype.orders);
      const mostRecentAgo = demoRandInt(rng,archetype.recency);
      const span = demoRandInt(rng,archetype.span);
      for (let o = 0; o < orderCount; o++) {
        orderSeq++;
        const orderCode = 'CLDEMO-' + String(orderSeq).padStart(5,'0');
        const agoDays = o === 0 ? mostRecentAgo : mostRecentAgo + Math.round((o/Math.max(1,orderCount-1)) * span);
        const saleDate = new Date(todayMs - agoDays*86400000).toISOString().slice(0,10);
        const lineCount = Math.min(archetype.skus.length,demoRandInt(rng,archetype.lines));
        const pickedSkus = [...archetype.skus].sort(() => rng()-0.5).slice(0,lineCount);
        for (const sku of pickedSkus) {
          skuUsed.add(sku);
          const qty = demoRandInt(rng,archetype.qty);
          const unitPrice = Math.round(skuPrice.get(sku) * (0.9 + rng()*0.2) / 1000) * 1000;
          lineRows.push({order_code:orderCode,line_code:sku,sku,quantity:qty,unit_price:unitPrice});
        }
        orderRows.push({code:orderCode,sale_date:saleDate,customer:code,batch:batchId,branch,status:'completed',
          sales_rep:owner,delivery_address:address,demo_batch:batchId});
      }
    }
  }
  const statements = [
    db.prepare('INSERT INTO batches(id,filename,created_at,lines,orders,operator) VALUES (?,?,?,?,?,?)')
      .bind(batchId,'(DEMO) Dữ liệu mô phỏng K-Means',nowIso(),lineRows.length,orderRows.length,account.username),
    db.prepare('INSERT INTO cluster_demo_batches(id,created_by,created_at,note,customer_count,order_count) VALUES (?,?,?,?,?,?)')
      .bind(batchId,account.username,nowIso(),asText(data?.note ?? '',250),customerRows.length,orderRows.length)
  ];
  for (const sku of skuUsed) statements.push(ensureLegacyProduct(db,sku,directory.productMap.get(sku)));
  appendInsert(db,statements,`INSERT INTO customers (code,name,owner)
    SELECT value->>'$.code',value->>'$.name',value->>'$.owner' FROM json_each(?) WHERE 1
    ON CONFLICT(code) DO NOTHING`,customerRows);
  appendInsert(db,statements,`INSERT INTO customer_directory (code,name,owner,sector,contact,phone,email,address,branch,company_size,revision,demo_batch)
    SELECT value->>'$.code',value->>'$.name',value->>'$.owner',value->>'$.sector',value->>'$.contact',value->>'$.phone',
    value->>'$.email',value->>'$.address',value->>'$.branch',value->>'$.company_size',value->>'$.revision',value->>'$.demo_batch' FROM json_each(?)`,customerRows);
  appendInsert(db,statements,`INSERT INTO orders (code,sale_date,customer,batch,branch,status,sales_rep,delivery_address,demo_batch)
    SELECT value->>'$.code',value->>'$.sale_date',value->>'$.customer',value->>'$.batch',value->>'$.branch',value->>'$.status',
    value->>'$.sales_rep',value->>'$.delivery_address',value->>'$.demo_batch' FROM json_each(?)`,orderRows);
  appendInsert(db,statements,`INSERT INTO sales_lines (order_code,line_code,sku,quantity,unit_price)
    SELECT value->>'$.order_code',value->>'$.line_code',value->>'$.sku',value->>'$.quantity',value->>'$.unit_price' FROM json_each(?)`,lineRows);
  statements.push(auditRow(db,account.username,'Tạo dữ liệu demo khách hàng K-Means',batchId,
    customerRows.length + ' khách hàng, ' + orderRows.length + ' đơn hàng'));
  await db.batch(statements);
  return { batchId, customerCount:customerRows.length, orderCount:orderRows.length, lineCount:lineRows.length };
}

async function clearClusterDemo(db,account,data) {
  requireRole(account,'manager');
  const batch = data?.batchId ? await db.prepare('SELECT id FROM cluster_demo_batches WHERE id=?').bind(data.batchId).first()
    : await db.prepare('SELECT id FROM cluster_demo_batches ORDER BY created_at DESC LIMIT 1').first();
  if (!batch) throw new HttpError(404,'Không có dữ liệu demo để xóa.');
  const batchId = batch.id;
  const codes = await dbRows(db,'SELECT code FROM customer_directory WHERE demo_batch=?',batchId);
  const statements = [
    db.prepare('DELETE FROM sales_lines WHERE order_code IN (SELECT code FROM orders WHERE demo_batch=?)').bind(batchId),
    db.prepare('DELETE FROM orders WHERE demo_batch=?').bind(batchId),
    db.prepare('DELETE FROM customer_directory WHERE demo_batch=?').bind(batchId)
  ];
  if (codes.length) appendInsert(db,statements,`DELETE FROM customers WHERE code IN (SELECT value->>'$.code' FROM json_each(?))`,codes);
  statements.push(db.prepare('DELETE FROM batches WHERE id=?').bind(batchId));
  statements.push(db.prepare('DELETE FROM cluster_demo_batches WHERE id=?').bind(batchId));
  statements.push(auditRow(db,account.username,'Xóa dữ liệu demo khách hàng K-Means',batchId,codes.length+' khách hàng'));
  await db.batch(statements);
}
