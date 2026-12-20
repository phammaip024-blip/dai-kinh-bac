import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker, { orderAggregates, productPairCounts, purchaseBehaviorCustomerRows } from '../dist/server/index.js';
import { localDatabase } from '../backend/local-server.mjs';
import { sampleCsv } from '../backend/demo-data.js';

const workbookSource=readFileSync(new URL('../shared/workbook.js',import.meta.url),'utf8');
const { makeWorkbook }=new Function(workbookSource+'\nreturn { makeWorkbook };')();
const sheetsWorkbook=sheets=>makeWorkbook(sheets.map(([name,rows])=>({name,rows})));

const env={DB:localDatabase()};
const base='https://dkb.example';
let cookie='';
async function call(path,{method='GET',payload,upload,filename='mau.csv',headers:{visitor='owner',...extra}={}}={}) {
  const headers=new Headers(extra);
  if (visitor) headers.set('oai-authenticated-user-id',visitor);
  if (cookie) headers.set('cookie',cookie);
  if (method==='POST') {
    headers.set('x-dkb-request','1');
    if (!headers.has('origin')) headers.set('origin',base);
  }
  if (upload) headers.set('x-dkb-filename',encodeURIComponent(filename));
  if (payload) headers.set('content-type','application/json');
  const response=await worker.fetch(new Request(base+path,{method,headers,body:upload??(payload?JSON.stringify(payload):undefined)}),env);
  if (response.headers.has('set-cookie')) cookie=response.headers.get('set-cookie').split(';')[0];
  const data=response.headers.get('content-type')?.includes('json')?await response.json():new Uint8Array(await response.arrayBuffer());
  return {status:response.status,data};
}
const get=(route='/api/workspace')=>call(route);
async function expect(promise,status) {
  const result=await promise;
  assert.equal(result.status,status,JSON.stringify(result.data).slice(0,450));
  return result.data;
}
const post=(path,payload,status=200)=>expect(call('/api/'+path,{method:'POST',payload}),status);
const credential='Synthetic-test-' + crypto.randomUUID();
const role=username=>post('login',{username,password:credential});
const editAccount=(username,role,name,extra={})=>({username,role,name,enabled:true,create:false,...extra});
const file=(kind,body,filename='mau.csv',status=200)=>expect(call('/api/import/'+kind,{method:'POST',upload:body,filename}),status);

assert.deepEqual(await expect(get('/api/health'),200),{status:'ready',version:3});
await expect(call('/api/workspace',{headers:{visitor:null}}),401);
assert.deepEqual(await expect(get(),200),{locked:true,needsSetup:true});
await file('validate',sampleCsv,'mau.csv',401);
await expect(call('/templates/ban-hang-mau.xlsx'),401);
await post('login',{username:'',password:''},422);
await post('setup',{password:credential,confirmation:'mismatch'},422);
const admin=await post('setup',{password:credential,confirmation:credential},201);
await post('setup',{password:credential,confirmation:credential},409);
assert.equal(admin.profile.role,'admin');
assert.ok(admin.accounts.some(item=>item.role==='accounting'&&!item.passwordSet));
assert.equal(admin.profile.canAnalyze,false);
for (const [name,role,nameLabel] of [['manager','manager','Trưởng phòng Kinh doanh'],['ketoan','accounting','Kế toán Đại Kinh Bắc'],['lan','sales','Nguyễn Lan'],['minh','sales','Trần Minh']]) {
  await post('account/save',editAccount(name,role,nameLabel,{password:credential}));
}
let manager=await role('manager');
assert.equal(manager.profile.role,'manager');
assert.ok(manager.rows.some(row=>row.branch==='BAC')&&manager.rows.some(row=>row.branch==='NAM'));
assert.ok(manager.rows.some(row=>row.status==='canceled'));
assert.equal(manager.profile.canImport,false);
await file('validate',sampleCsv,'mau.csv',403);
await post('persona',{persona:'admin'},404);
await role('admin');
const group={code:'QA-GROUP',name:'Nhóm kiểm thử',notes:'Kiểm tra tạo danh mục.',enabled:true,create:true};
await post('groups/save',group);
let fresh=await post('products/save',{code:'QA-SKU',name:'Động cơ QA',group_code:group.code,unit:'Cái',specs:'3 kW',enabled:true,create:true});
let sku=fresh.products.find(item=>item.code==='QA-SKU');
assert.equal(sku.price,null);
fresh=await post('prices/save',{code:sku.code,revision:sku.revision,price:8600000});
assert.equal(fresh.products.find(item=>item.code===sku.code).price,8600000);
assert.ok(fresh.prices.some(item=>item.sku===sku.code&&item.to_price===8600000));
await post('prices/save',{code:sku.code,revision:sku.revision,price:8700000},409);
let skuAfterPrice=fresh.products.find(item=>item.code===sku.code);

const otherGroup={code:'QA-GROUP-2',name:'Nhóm kiểm thử 2',notes:'',enabled:true,create:true};
await post('groups/save',otherGroup);
const line={code:'QA-LINE',name:'Động cơ QA dòng sản phẩm',group_code:group.code,enabled:true,create:true};
fresh=await post('product-lines/save',line);
assert.ok(fresh.productLines.some(item=>item.code==='QA-LINE'&&item.groupName===group.name));
await post('product-lines/save',line,409);
await post('products/save',{code:sku.code,name:sku.name,group_code:group.code,product_code:otherGroup.code,unit:'Cái',specs:'',enabled:true,revision:skuAfterPrice.revision,create:false},422);
fresh=await post('products/save',{code:sku.code,name:sku.name,group_code:group.code,product_code:'QA-LINE',unit:'Cái',specs:'3 kW',enabled:true,revision:skuAfterPrice.revision,create:false});
sku=fresh.products.find(item=>item.code==='QA-SKU');
assert.equal(sku.productCode,'QA-LINE');
assert.equal(sku.productName,'Động cơ QA dòng sản phẩm');
manager=await role('manager');
await post('product-lines/save',{code:'QA-LINE-2',name:'Khác',group_code:group.code,enabled:true,create:true},403);
await role('admin');

fresh=await post('account/save',{username:'nv.qa',name:'Nhân viên mẫu',role:'sales',enabled:true,import_allowed:true,password:credential,create:true});
assert.ok(fresh.accounts.some(item=>item.username==='nv.qa'&&item.passwordSet));
assert.ok(fresh.accounts.every(item=>!Object.hasOwn(item,'password_hash')));
const config=fresh.config;
fresh=await post('rfm/config',{...config,method:'quantile'});
assert.equal(fresh.config.method,'quantile');

manager=await role('manager');
assert.ok(!manager.accounts.length);
await post('groups/save',group,403);
manager=await post('customers/save',{code:'QA-CUSTOMER',name:'Công ty mô phỏng QA',sector:'Sản xuất',branch:'NAM',owner:'',create:true});
let customer=manager.customers.find(item=>item.code==='QA-CUSTOMER');
assert.equal(customer.owner,null);
manager=await post('customers/assign',{code:customer.code,owner:'nv.qa',revision:customer.revision,create:false});
customer=manager.customers.find(item=>item.code==='QA-CUSTOMER');
assert.equal(customer.owner,'nv.qa');
const quote={create:true,customer:'QA-CUSTOMER',created:'2026-11-29',expires:'2026-12-31',status:'draft',note:'Báo giá mô phỏng.',lines:[{sku:'QA-SKU',qty:2,price:8600000,discount:10}]};
manager=await post('quotes/save',quote);
let saved=manager.quotes.find(item=>item.customer===quote.customer);
assert.equal(saved.total,15480000);
manager=await post('quotes/save',{...quote,create:false,code:saved.code,revision:saved.revision,status:'sent'});
saved=manager.quotes.find(item=>item.customer===quote.customer);
manager=await post('quotes/save',{...quote,create:false,code:saved.code,revision:saved.revision,status:'accepted'});
assert.equal(manager.quotes.find(item=>item.code===saved.code).status,'accepted');
await post('quotes/save',{...quote,create:false,code:saved.code,revision:manager.quotes.find(item=>item.code===saved.code).revision,status:'sent'},422);

const convertRevision=manager.quotes.find(item=>item.code===saved.code).revision;
await post('quotes/convert',{code:'BG-UNKNOWN',revision:convertRevision},404);
let converted=await post('quotes/convert',{code:saved.code,revision:convertRevision});
let convertedQuote=converted.quotes.find(item=>item.code===saved.code);
assert.equal(convertedQuote.status,'converted');
assert.ok(convertedQuote.order_code);
const generatedOrder=convertedQuote.order_code;
assert.ok(converted.rows.some(row=>row.order===generatedOrder&&row.customer==='QA-CUSTOMER'&&row.sku==='QA-SKU'&&row.qty===2&&row.status==='pending'));
await post('quotes/convert',{code:saved.code,revision:convertedQuote.revision},422);

const taxQuote={create:true,customer:'QA-CUSTOMER',created:'2026-11-29',expires:'2026-12-31',status:'draft',
  paymentTerms:'Chuyển khoản 50% trước, 50% sau giao hàng.',deliveryTerms:'Giao tại nhà máy khách hàng.',
  note:'Báo giá có thuế.',lines:[{sku:'QA-SKU',qty:1,price:8600000,discount:0,tax:10}]};
manager=await post('quotes/save',taxQuote);
let taxSaved=manager.quotes.find(item=>item.customer==='QA-CUSTOMER'&&item.note===taxQuote.note);
assert.equal(taxSaved.total,9460000);
assert.equal(taxSaved.payment_terms,taxQuote.paymentTerms);
assert.equal(taxSaved.delivery_terms,taxQuote.deliveryTerms);
manager=await post('quotes/save',{...taxQuote,create:false,code:taxSaved.code,revision:taxSaved.revision,status:'pending_approval'});
taxSaved=manager.quotes.find(item=>item.code===taxSaved.code);
assert.equal(taxSaved.status,'pending_approval');
await post('quotes/save',{...taxQuote,create:false,code:taxSaved.code,revision:taxSaved.revision,status:'accepted'},422);
manager=await post('quotes/save',{...taxQuote,create:false,code:taxSaved.code,revision:taxSaved.revision,status:'sent'});
taxSaved=manager.quotes.find(item=>item.code===taxSaved.code);
manager=await post('quotes/save',{...taxQuote,create:false,code:taxSaved.code,revision:taxSaved.revision,status:'rejected'});
taxSaved=manager.quotes.find(item=>item.code===taxSaved.code);
assert.equal(taxSaved.status,'rejected');
await post('quotes/convert',{code:taxSaved.code,revision:taxSaved.revision},422);

const expiringQuote={create:true,customer:'QA-CUSTOMER',created:'2026-11-29',expires:'2026-12-31',status:'sent',note:'Báo giá kiểm tra hết hiệu lực.',lines:[{sku:'QA-SKU',qty:1,price:8600000,discount:0}]};
manager=await post('quotes/save',expiringQuote);
let expiring=manager.quotes.find(item=>item.customer==='QA-CUSTOMER'&&item.note===expiringQuote.note);
manager=await post('quotes/save',{...expiringQuote,create:false,code:expiring.code,revision:expiring.revision,status:'accepted'});
expiring=manager.quotes.find(item=>item.code===expiring.code);
await env.DB.prepare("UPDATE quotes SET expires='2020-01-01' WHERE code=?").bind(expiring.code).run();
await post('quotes/convert',{code:expiring.code,revision:expiring.revision},422);
await post('quotes/save',{...expiringQuote,create:false,code:expiring.code,revision:expiring.revision,status:'accepted'},422);

const demandRequest={create:true,customer:'QA-CUSTOMER',product:'QA-SKU',qtyExpected:5,note:'Cần lắp đặt kèm hướng dẫn kỹ thuật.',receivedDate:'2026-11-29',status:'moi',assignee:'nv.qa'};
manager=await post('requests/save',demandRequest);
let savedRequest=manager.requests.find(item=>item.customer==='QA-CUSTOMER');
assert.equal(savedRequest.status,'moi');
assert.equal(savedRequest.assignee,'nv.qa');
await post('requests/save',{...demandRequest,create:true,assignee:'ketoan'},422);
manager=await post('requests/save',{...demandRequest,create:false,code:savedRequest.code,revision:savedRequest.revision,status:'dang_xu_ly'});
savedRequest=manager.requests.find(item=>item.code===savedRequest.code);
assert.equal(savedRequest.status,'dang_xu_ly');
await post('requests/save',{...demandRequest,create:false,code:savedRequest.code,revision:savedRequest.revision,status:'hoan_tat'},422);

const directOrder={create:true,customer:'QA-CUSTOMER',status:'pending',saleDate:'2026-11-29',salesRep:'nv.qa',
  deliveryAddress:'123 Đường ABC, Quận 1',paymentTerms:'Thanh toán 30 ngày.',note:'Đơn hàng tạo trực tiếp.',
  lines:[{sku:'QA-SKU',qty:2,price:8600000,discount:5,tax:10}]};
manager=await post('sales-orders/save',directOrder);
let savedOrder=manager.salesOrders.find(item=>item.customer==='QA-CUSTOMER'&&item.note===directOrder.note);
const directOrderCode=savedOrder.code;
assert.equal(savedOrder.total,17974000);
assert.equal(savedOrder.salesRep,'nv.qa');
await post('sales-orders/save',{...directOrder,create:true,salesRep:'ketoan'},422);
manager=await post('sales-orders/save',{...directOrder,create:false,code:savedOrder.code,revision:savedOrder.revision,note:'Đơn hàng đã sửa.'});
savedOrder=manager.salesOrders.find(item=>item.code===savedOrder.code);
assert.equal(savedOrder.note,'Đơn hàng đã sửa.');
manager=await post('sales-orders/status',{code:savedOrder.code,revision:savedOrder.revision,status:'confirmed'});
savedOrder=manager.salesOrders.find(item=>item.code===savedOrder.code);
assert.equal(savedOrder.status,'confirmed');
await post('sales-orders/save',{...directOrder,create:false,code:savedOrder.code,revision:savedOrder.revision,note:'Không được sửa nữa.'},422);
await post('sales-orders/status',{code:savedOrder.code,revision:savedOrder.revision,status:'completed'},422);
await post('sales-orders/status',{code:savedOrder.code,revision:savedOrder.revision,status:'canceled'},422);
manager=await post('sales-orders/status',{code:savedOrder.code,revision:savedOrder.revision,status:'processing'});
savedOrder=manager.salesOrders.find(item=>item.code===savedOrder.code);
manager=await post('sales-orders/cancel',{code:savedOrder.code,revision:savedOrder.revision,reason:'Khách hàng đổi ý.'});
savedOrder=manager.salesOrders.find(item=>item.code===savedOrder.code);
assert.equal(savedOrder.status,'canceled');
await post('sales-orders/cancel',{code:savedOrder.code,revision:savedOrder.revision},422);

await role('lan');
await post('sales-orders/save',{...directOrder,create:true,salesRep:'lan'},404);
await role('manager');

// Phân hệ 2.4 — Quản lý kho
await role('admin');
await post('account/save',{username:'kho',name:'Nguyễn Kho',role:'warehouse',enabled:true,import_allowed:false,password:credential,create:true});
await role('manager');
await post('suppliers/save',{code:'QA-SUP',name:'Nhà cung cấp QA',contact:'Ông A',phone:'0901234567',email:'supplier@example.com',address:'Hà Nội',enabled:true,create:true},403);

manager=await post('customers/save',{code:'QA-CUSTOMER-WH',name:'Công ty mô phỏng kho',sector:'Sản xuất',branch:'NAM',owner:'',create:true});
const whOrderPayload={create:true,customer:'QA-CUSTOMER-WH',status:'pending',saleDate:'2026-11-29',salesRep:'minh',
  deliveryAddress:'123 Đường ABC',paymentTerms:'Thanh toán 30 ngày.',note:'Đơn hàng phục vụ kiểm thử kho.',
  lines:[{sku:'QA-SKU',qty:10,price:8600000,discount:0,tax:0}]};
manager=await post('sales-orders/save',whOrderPayload);
let whOrder=manager.salesOrders.find(item=>item.note===whOrderPayload.note);
const whOrderCode=whOrder.code;
manager=await post('sales-orders/status',{code:whOrderCode,revision:whOrder.revision,status:'confirmed'});
whOrder=manager.salesOrders.find(item=>item.code===whOrderCode);
assert.equal(whOrder.status,'confirmed');
await post('sales-orders/status',{code:whOrderCode,revision:whOrder.revision,status:'partially_delivered'},422);

let kho=await role('kho');
assert.ok(kho.warehouses.some(item=>item.code==='WH-MB'&&item.address.includes('Hưng Yên')&&item.enabled));
assert.ok(kho.warehouses.some(item=>item.code==='WH-MN'&&item.address.includes('Hồ Chí Minh')&&item.enabled));

await role('manager');
await post('warehouses/save',{code:'QA-KHO',name:'Kho kiểm thử',branch:'BAC',address:'Địa chỉ kiểm thử',description:'',enabled:true,create:true},403);
await role('kho');
kho=await post('warehouses/save',{code:'QA-KHO',name:'Kho kiểm thử',branch:'BAC',address:'Địa chỉ kiểm thử',description:'',enabled:true,create:true});
let qaWarehouse=kho.warehouses.find(item=>item.code==='QA-KHO');
assert.equal(qaWarehouse.enabled,1);
await post('warehouses/save',{code:'QA-KHO',name:'Trùng mã',branch:'BAC',address:'',description:'',enabled:true,create:true},409);
kho=await post('warehouses/save',{code:'QA-KHO',name:'Kho kiểm thử (sửa)',branch:'NAM',address:'Địa chỉ mới',description:'Mô tả kiểm thử',enabled:true,revision:qaWarehouse.revision,create:false});
qaWarehouse=kho.warehouses.find(item=>item.code==='QA-KHO');
assert.equal(qaWarehouse.name,'Kho kiểm thử (sửa)');
assert.equal(qaWarehouse.branch,'NAM');

await post('suppliers/save',{code:'QA-SUP',name:'X',enabled:true,create:true,phone:'bad-phone'},422);
kho=await post('suppliers/save',{code:'QA-SUP',name:'Nhà cung cấp QA',contact:'Ông A',phone:'0901234567',email:'supplier@example.com',address:'Hà Nội',taxCode:'0101234567',enabled:true,create:true});
assert.ok(kho.suppliers.some(item=>item.code==='QA-SUP'&&item.tax_code==='0101234567'));

kho=await post('warehouse/receipts/save',{create:true,warehouse:'QA-KHO',supplier:'QA-SUP',receivedDate:'2026-12-01',note:'Phiếu kho kiểm thử vô hiệu hóa.',lines:[{sku:'QA-SKU',qtyExpected:3}]});
let qaKhoDraft=kho.goodsReceipts.find(item=>item.note==='Phiếu kho kiểm thử vô hiệu hóa.');
kho=await post('warehouses/save',{code:'QA-KHO',name:'Kho kiểm thử (sửa)',branch:'NAM',address:'Địa chỉ mới',description:'Mô tả kiểm thử',enabled:false,revision:qaWarehouse.revision,create:false});
qaWarehouse=kho.warehouses.find(item=>item.code==='QA-KHO');
assert.equal(qaWarehouse.enabled,0);
await post('warehouse/receipts/save',{create:true,warehouse:'QA-KHO',supplier:'QA-SUP',receivedDate:'2026-12-01',lines:[{sku:'QA-SKU',qtyExpected:1}]},422);
kho=await post('warehouse/receipts/save',{create:false,code:qaKhoDraft.code,revision:qaKhoDraft.revision,warehouse:'QA-KHO',supplier:'QA-SUP',receivedDate:'2026-12-01',note:'Phiếu kho kiểm thử vô hiệu hóa (đã sửa).',lines:[{sku:'QA-SKU',qtyExpected:3}]});
assert.ok(kho.goodsReceipts.some(item=>item.code===qaKhoDraft.code&&item.note==='Phiếu kho kiểm thử vô hiệu hóa (đã sửa).'));

assert.equal(await env.DB.prepare('SELECT qty FROM inventory_balance WHERE warehouse=? AND sku=?').bind('WH-MN','QA-SKU').first(),null);
kho=await post('warehouse/receipts/save',{create:true,warehouse:'WH-MN',supplier:'QA-SUP',receivedDate:'2026-12-01',note:'Nhập hàng kiểm thử.',lines:[{sku:'QA-SKU',qtyExpected:20,unitCost:5000000}]});
let whReceipt=kho.goodsReceipts.find(item=>item.note==='Nhập hàng kiểm thử.');
assert.equal(whReceipt.status,'draft');
await post('warehouse/receipts/save',{create:true,warehouse:'WH-MN',supplier:'QA-SUP',receivedDate:'2026-12-02',lines:[{sku:'QA-SKU',qtyExpected:0}]},422);
await post('warehouse/receipts/save',{create:true,warehouse:'WH-MN',supplier:'QA-SUP',receivedDate:'2026-12-02',lines:[{sku:'UNKNOWN-SKU',qtyExpected:1}]},422);
assert.equal(await env.DB.prepare('SELECT qty FROM inventory_balance WHERE warehouse=? AND sku=?').bind('WH-MN','QA-SKU').first(),null);

kho=await post('warehouse/receipts/confirm',{code:whReceipt.code,revision:whReceipt.revision,lines:[{sku:'QA-SKU',qty:20}]});
let whReceiptAfter=kho.goodsReceipts.find(item=>item.code===whReceipt.code);
assert.equal(whReceiptAfter.status,'confirmed');
assert.equal(whReceiptAfter.confirmed_by,'kho');
assert.equal((await env.DB.prepare('SELECT qty FROM inventory_balance WHERE warehouse=? AND sku=?').bind('WH-MN','QA-SKU').first()).qty,20);
await post('warehouse/receipts/confirm',{code:whReceipt.code,revision:whReceiptAfter.revision},422);

await post('warehouse/issues/save',{create:true,warehouse:'WH-MN',picker:'lan',orderCode:whOrderCode,issuedDate:'2026-12-01',note:'NV xuất kho không hợp lệ.',lines:[{sku:'QA-SKU',qty:1}]},422);
kho=await post('warehouse/issues/save',{create:true,warehouse:'WH-MN',orderCode:whOrderCode,issuedDate:'2026-12-01',note:'Không chọn NV xuất kho, mặc định người lập.',lines:[{sku:'QA-SKU',qty:1}]});
let whIssueDefaultPicker=kho.goodsIssues.find(item=>item.note==='Không chọn NV xuất kho, mặc định người lập.');
assert.equal(whIssueDefaultPicker.picker,'kho');
kho=await post('warehouse/issues/cancel',{code:whIssueDefaultPicker.code,revision:whIssueDefaultPicker.revision});
await post('warehouse/issues/save',{create:true,warehouse:'WH-MN',picker:'kho',orderCode:whOrderCode,issuedDate:'2026-12-01',note:'Vượt đơn.',lines:[{sku:'QA-SKU',qty:11}]},422);
await post('warehouse/issues/save',{create:true,warehouse:'WH-MN',picker:'kho',issuedDate:'2026-12-01',note:'Xuất không đơn, vượt khả dụng.',lines:[{sku:'QA-SKU',qty:15}]},422);

kho=await post('warehouse/issues/save',{create:true,warehouse:'WH-MN',picker:'kho',orderCode:whOrderCode,issuedDate:'2026-12-01',note:'Xuất đợt 1.',lines:[{sku:'QA-SKU',qty:4}]});
let whIssue1=kho.goodsIssues.find(item=>item.note==='Xuất đợt 1.');
assert.equal(whIssue1.status,'draft');
assert.equal(whIssue1.pick_status,'pending');
assert.equal(whIssue1.picker,'kho');
assert.equal((await env.DB.prepare('SELECT qty FROM inventory_balance WHERE warehouse=? AND sku=?').bind('WH-MN','QA-SKU').first()).qty,20);

await post('warehouse/issues/confirm',{code:whIssue1.code,revision:whIssue1.revision},422);
kho=await post('warehouse/issues/start-picking',{code:whIssue1.code,revision:whIssue1.revision});
whIssue1=kho.goodsIssues.find(item=>item.code===whIssue1.code);
assert.equal(whIssue1.pick_status,'picking');
await post('warehouse/issues/start-picking',{code:whIssue1.code,revision:whIssue1.revision},422);

kho=await post('warehouse/issues/confirm',{code:whIssue1.code,revision:whIssue1.revision});
let whIssue1After=kho.goodsIssues.find(item=>item.code===whIssue1.code);
assert.equal(whIssue1After.status,'confirmed');
assert.equal(whIssue1After.pick_status,'issued');
assert.equal((await env.DB.prepare('SELECT qty FROM inventory_balance WHERE warehouse=? AND sku=?').bind('WH-MN','QA-SKU').first()).qty,16);
let whOrderAfterIssue1=await env.DB.prepare('SELECT status,revision FROM orders WHERE code=?').bind(whOrderCode).first();
assert.equal(whOrderAfterIssue1.status,'partially_delivered');
await post('warehouse/issues/confirm',{code:whIssue1.code,revision:whIssue1After.revision},422);
await role('manager');
await post('sales-orders/status',{code:whOrderCode,revision:whOrderAfterIssue1.revision,status:'completed'},422);
await role('kho');

kho=await post('warehouse/issues/save',{create:true,warehouse:'WH-MN',picker:'kho',orderCode:whOrderCode,issuedDate:'2026-12-02',note:'Xuất đợt 2.',lines:[{sku:'QA-SKU',qty:6}]});
let whIssue2=kho.goodsIssues.find(item=>item.note==='Xuất đợt 2.');
kho=await post('warehouse/issues/start-picking',{code:whIssue2.code,revision:whIssue2.revision});
whIssue2=kho.goodsIssues.find(item=>item.code===whIssue2.code);
kho=await post('warehouse/issues/confirm',{code:whIssue2.code,revision:whIssue2.revision});
let whIssue2After=kho.goodsIssues.find(item=>item.code===whIssue2.code);
assert.equal((await env.DB.prepare('SELECT qty FROM inventory_balance WHERE warehouse=? AND sku=?').bind('WH-MN','QA-SKU').first()).qty,10);
let whOrderAfterIssue2=await env.DB.prepare('SELECT status,revision FROM orders WHERE code=?').bind(whOrderCode).first();
assert.equal(whOrderAfterIssue2.status,'completed');

kho=await post('warehouse/issues/cancel',{code:whIssue2.code,revision:whIssue2After.revision,reason:'Kiểm thử đảo kho.'});
let whIssue2Reversed=kho.goodsIssues.find(item=>item.code===whIssue2.code);
assert.equal(whIssue2Reversed.status,'confirmed');
assert.equal(whIssue2Reversed.reversed_by,'kho');
assert.equal((await env.DB.prepare('SELECT qty FROM inventory_balance WHERE warehouse=? AND sku=?').bind('WH-MN','QA-SKU').first()).qty,16);
let whOrderAfterReversal=await env.DB.prepare('SELECT status,revision FROM orders WHERE code=?').bind(whOrderCode).first();
assert.equal(whOrderAfterReversal.status,'partially_delivered');
await post('warehouse/issues/cancel',{code:whIssue2.code,revision:whIssue2Reversed.revision,reason:'Thử đảo lần 2.'},422);

kho=await post('warehouse/issues/save',{create:true,warehouse:'WH-MN',picker:'kho',issuedDate:'2026-12-02',note:'Phiếu xuất sẽ hủy.',lines:[{sku:'QA-SKU',qty:2}]});
let whDraftIssue=kho.goodsIssues.find(item=>item.note==='Phiếu xuất sẽ hủy.');
kho=await post('warehouse/issues/cancel',{code:whDraftIssue.code,revision:whDraftIssue.revision});
let whDraftIssueAfter=kho.goodsIssues.find(item=>item.code===whDraftIssue.code);
assert.equal(whDraftIssueAfter.status,'canceled');
assert.equal((await env.DB.prepare('SELECT qty FROM inventory_balance WHERE warehouse=? AND sku=?').bind('WH-MN','QA-SKU').first()).qty,16);

kho=await post('warehouse/stocktakings/save',{create:true,warehouse:'WH-MN',takenDate:'2026-12-03',note:'Kiểm kê kiểm thử.',lines:[{sku:'QA-SKU',actualQty:18,reason:'Kiểm đếm lại.'}]});
let whStocktaking=kho.stocktakings.find(item=>item.note==='Kiểm kê kiểm thử.');
assert.equal(whStocktaking.lines[0].system_qty,16);
kho=await post('warehouse/stocktakings/confirm',{code:whStocktaking.code,revision:whStocktaking.revision});
let whStocktakingAfter=kho.stocktakings.find(item=>item.code===whStocktaking.code);
assert.equal(whStocktakingAfter.status,'confirmed');
assert.equal((await env.DB.prepare('SELECT qty FROM inventory_balance WHERE warehouse=? AND sku=?').bind('WH-MN','QA-SKU').first()).qty,18);
await post('warehouse/stocktakings/confirm',{code:whStocktaking.code,revision:whStocktakingAfter.revision},422);

kho=await post('warehouse/min-levels/save',{warehouse:'WH-MN',sku:'QA-SKU',minQty:20,staleDays:30});
let whStockRow=kho.stock.find(item=>item.warehouse==='WH-MN'&&item.sku==='QA-SKU');
assert.equal(whStockRow.status,'low');
assert.equal(whStockRow.minQty,20);
assert.equal(whStockRow.actualQty,18);

kho=await post('warehouse/opening-balance/save',{warehouse:'WH-MB',asOfDate:'2026-12-01',lines:[{sku:'QA-SKU',qty:50,unitCost:4800000}]});
let whStockRowBac=kho.stock.find(item=>item.warehouse==='WH-MB'&&item.sku==='QA-SKU');
assert.equal(whStockRowBac.actualQty,50);
assert.equal(whStockRowBac.openingQty,50);
await post('warehouse/opening-balance/save',{warehouse:'WH-MB',asOfDate:'2026-12-01',lines:[{sku:'QA-SKU',qty:10}]},422);

await role('lan');
await post('warehouse/min-levels/save',{warehouse:'WH-MN',sku:'QA-SKU',minQty:5,staleDays:30},403);
await post('warehouse/receipts/confirm',{code:whReceipt.code,revision:whReceiptAfter.revision},403);
const staffWarehouseView=await expect(get(),200);
assert.equal(staffWarehouseView.goodsReceipts.length,0);
assert.equal(staffWarehouseView.suppliers.length,0);
const staffStockRows=staffWarehouseView.stock.filter(item=>item.sku==='QA-SKU');
assert.ok(staffStockRows.length>=2);
assert.ok(staffStockRows.every(item=>Object.keys(item).sort().join(',')===['available','name','sku','status'].sort().join(',')));

const whReconcile=await env.DB.prepare(
  "SELECT SUM(CASE WHEN direction='in' THEN qty ELSE -qty END) AS total FROM stock_movements WHERE warehouse=? AND sku=?"
).bind('WH-MN','QA-SKU').first();
const whBalance=await env.DB.prepare('SELECT qty FROM inventory_balance WHERE warehouse=? AND sku=?').bind('WH-MN','QA-SKU').first();
assert.equal(whBalance.qty,whReconcile.total);

await role('admin');
await post('products/save',{code:'QA-SKU-IMPORT',name:'SKU nhập Excel',group_code:group.code,unit:'Cái',specs:'',enabled:true,create:true});
await post('products/save',{code:'QA-SKU-DEMO-1',name:'SKU demo 1',group_code:group.code,unit:'Cái',specs:'',enabled:true,create:true});
await post('products/save',{code:'QA-SKU-DEMO-2',name:'SKU demo 2',group_code:group.code,unit:'Cái',specs:'',enabled:true,create:true});
await role('kho');

const openingHeader='SKU,TenSanPham,DonViTinh,SoLuongTonBanDau,DonGiaVon,GhiChu';
const openingImport=(kind,csv,{warehouse='WH-MN',asOfDate='2026-12-05',filename='ton-kho.csv'}={},status=200)=>
  expect(call('/api/warehouse/opening-import/'+kind+'?warehouse='+warehouse+'&asOfDate='+asOfDate,{method:'POST',upload:csv,filename}),status);

await openingImport('validate',openingHeader+'\r\nQA-SKU-IMPORT,X,Cái,30,120000,OK\r\n',{filename:'bad.txt'},400);
await openingImport('validate','SKU,TenSanPham,DonViTinh,DonGiaVon,GhiChu\r\nQA-SKU-IMPORT,X,Cái,120000,OK\r\n',{},422);

const unknownSkuPreview=await openingImport('validate',openingHeader+'\r\nUNKNOWN-SKU,X,Cái,10,,\r\n');
assert.equal(unknownSkuPreview.rows[0].status,'unknown_sku');
assert.equal(unknownSkuPreview.unknownSku,1);
assert.equal(unknownSkuPreview.valid,0);

const dupSkuPreview=await openingImport('validate',openingHeader+'\r\nQA-SKU-IMPORT,X,Cái,10,,\r\nQA-SKU-IMPORT,X,Cái,20,,\r\n');
assert.equal(dupSkuPreview.rows[1].status,'duplicate_sku');
assert.equal(dupSkuPreview.duplicateSku,1);

const negQtyPreview=await openingImport('validate',openingHeader+'\r\nQA-SKU-IMPORT,X,Cái,-5,,\r\n');
assert.equal(negQtyPreview.rows[0].status,'invalid_qty');

const emptyQtyPreview=await openingImport('validate',openingHeader+'\r\nQA-SKU-IMPORT,X,Cái,,,\r\n');
assert.equal(emptyQtyPreview.rows[0].status,'invalid_qty');

const validPreview=await openingImport('validate',openingHeader+'\r\nQA-SKU-IMPORT,X,Cái,30,120000,Nhập từ Excel\r\n');
assert.equal(validPreview.valid,1);
assert.equal(validPreview.needsFix,0);

await openingImport('commit',openingHeader+'\r\nQA-SKU-IMPORT,X,Cái,30,120000,OK\r\nUNKNOWN-SKU,X,Cái,10,,\r\n',{},422);
assert.equal((await env.DB.prepare('SELECT COUNT(*) AS n FROM opening_balances WHERE warehouse=? AND sku=?').bind('WH-MN','QA-SKU-IMPORT').first()).n,0);

const committed=await openingImport('commit',openingHeader+'\r\nQA-SKU-IMPORT,X,Cái,30,120000,Nhập từ Excel\r\n',{filename:'ton-kho-nam.csv'},201);
assert.equal(committed.valid,1);
assert.ok(committed.workspace.warehouseImports.some(item=>item.id===committed.importId));
const importedRow=await env.DB.prepare('SELECT * FROM opening_balances WHERE warehouse=? AND sku=?').bind('WH-MN','QA-SKU-IMPORT').first();
assert.equal(importedRow.source,'excel_import');
assert.equal(importedRow.qty,30);
assert.equal(importedRow.import_id,committed.importId);
const importLog=await env.DB.prepare('SELECT * FROM warehouse_imports WHERE id=?').bind(committed.importId).first();
assert.equal(importLog.filename,'ton-kho-nam.csv');
assert.equal(importLog.total_rows,1);
assert.equal(importLog.valid_rows,1);

await openingImport('commit',openingHeader+'\r\nQA-SKU-IMPORT,X,Cái,5,,\r\n',{},422);

await role('lan');
await openingImport('commit',openingHeader+'\r\nQA-SKU-IMPORT,X,Cái,5,,\r\n',{warehouse:'WH-MB'},403);
await expect(call('/templates/ton-kho-mau.csv'),403);
await role('kho');
await expect(call('/templates/ton-kho-mau.xlsx'),200);
await expect(call('/templates/ton-kho-mau.csv'),200);

const warehouseImportHeader='WarehouseCode,WarehouseName,Address,Description,Status';
await role('lan');
await expect(call('/api/warehouse/directory-import/validate',{method:'POST',upload:warehouseImportHeader+'\r\nQA-KHO-IMPORT,Kho kiểm thử Excel,Dia chi,,Hoat dong\r\n',filename:'kho.csv'}),403);
await role('kho');
await expect(call('/api/warehouse/directory-import/validate',{method:'POST',upload:'WarehouseCode,Status\r\nQA-KHO-IMPORT,Hoat dong\r\n',filename:'kho.csv'}),422);
const whImportBadStatus=await expect(call('/api/warehouse/directory-import/validate',{method:'POST',upload:warehouseImportHeader+'\r\nQA-KHO-IMPORT,Kho kiểm thử Excel,Dia chi,,Trang thai la\r\n',filename:'kho.csv'}),200);
assert.equal(whImportBadStatus.rows[0].status,'invalid');
const whImportDup=await expect(call('/api/warehouse/directory-import/validate',{method:'POST',
  upload:warehouseImportHeader+'\r\nQA-KHO-IMPORT,Kho A,,,Hoat dong\r\nQA-KHO-IMPORT,Kho B,,,Hoat dong\r\n',filename:'kho.csv'}),200);
assert.equal(whImportDup.rows[1].status,'invalid');
const whImportCommit=await expect(call('/api/warehouse/directory-import/commit',{method:'POST',
  upload:warehouseImportHeader+'\r\nQA-KHO-IMPORT,Kho kiểm thử Excel,Dia chi test,Mo ta test,Hoat dong\r\n',filename:'kho.csv'}),201);
assert.equal(whImportCommit.valid,1);
const qaKhoImport=whImportCommit.workspace.warehouses.find(item=>item.code==='QA-KHO-IMPORT');
assert.ok(qaKhoImport);
assert.equal(qaKhoImport.enabled,1);
assert.equal(qaKhoImport.branch,'BAC');
assert.equal(qaKhoImport.address,'Dia chi test');

const supplierImportHeader='SupplierCode,SupplierName,TaxCode,Phone,Address,ContactPerson,Status';
await role('lan');
await expect(call('/api/suppliers/import/validate',{method:'POST',upload:supplierImportHeader+'\r\nQA-SUP-IMPORT,NCC Excel,0101234999,0909000111,,,Hoat dong\r\n',filename:'ncc.csv'}),403);
await role('kho');
const supplierImportBadPhone=await expect(call('/api/suppliers/import/validate',{method:'POST',
  upload:supplierImportHeader+'\r\nQA-SUP-IMPORT,NCC Excel,0101234999,bad,,,Hoat dong\r\n',filename:'ncc.csv'}),200);
assert.equal(supplierImportBadPhone.rows[0].status,'invalid');
const supplierImportCommit=await expect(call('/api/suppliers/import/commit',{method:'POST',
  upload:supplierImportHeader+'\r\nQA-SUP-IMPORT,NCC Excel,0101234999,0909000111,Dia chi NCC,Nguyen Van A,Hoat dong\r\n',filename:'ncc.csv'}),201);
const qaSupImport=supplierImportCommit.workspace.suppliers.find(item=>item.code==='QA-SUP-IMPORT');
assert.equal(qaSupImport.tax_code,'0101234999');
assert.equal(qaSupImport.enabled,1);

const receiptWorkbook=(headerRows,detailRows)=>sheetsWorkbook([
  ['Receipt_Header',[['ReceiptCode','ReceiptDate','SupplierCode','WarehouseCode','CreatedBy','Status','Note'],...headerRows]],
  ['Receipt_Detail',[['ReceiptCode','SKU','ProductName','Unit','Quantity','UnitCost','Amount'],...detailRows]]
]);
await role('lan');
await expect(call('/api/warehouse/receipts/import/validate',{method:'POST',
  upload:receiptWorkbook([['QA-RCV-001','2026-12-06','QA-SUP','WH-MB','demo','Đã xác nhận','']],[['QA-RCV-001','QA-SKU-IMPORT','','Cái',25,100000,2500000]]),filename:'pn.xlsx'}),403);
await role('kho');
const receiptImportUnknownSku=await expect(call('/api/warehouse/receipts/import/validate',{method:'POST',
  upload:receiptWorkbook([['QA-RCV-901','2026-12-06','QA-SUP','WH-MB','demo','Đã xác nhận','']],[['QA-RCV-901','UNKNOWN-SKU','','Cái',5,1000,5000]]),filename:'pn.xlsx'}),200);
assert.equal(receiptImportUnknownSku.rows[0].status,'invalid');
const receiptImportBadAmount=await expect(call('/api/warehouse/receipts/import/validate',{method:'POST',
  upload:receiptWorkbook([['QA-RCV-902','2026-12-06','QA-SUP','WH-MB','demo','Đã xác nhận','']],[['QA-RCV-902','QA-SKU-IMPORT','','Cái',5,1000,9999]]),filename:'pn.xlsx'}),200);
assert.equal(receiptImportBadAmount.rows[0].status,'invalid');
const receiptImportCommit=await expect(call('/api/warehouse/receipts/import/commit',{method:'POST',
  upload:receiptWorkbook([['QA-RCV-001','2026-12-06','QA-SUP','WH-MB','demo','Đã xác nhận','DEMO/MÔ PHỎNG']],
    [['QA-RCV-001','QA-SKU-IMPORT','','Cái',25,100000,2500000]]),filename:'pn.xlsx'}),201);
assert.equal(receiptImportCommit.valid,1);
assert.equal((await env.DB.prepare('SELECT qty FROM inventory_balance WHERE warehouse=? AND sku=?').bind('WH-MB','QA-SKU-IMPORT').first()).qty,25);
const importedReceipt=await env.DB.prepare('SELECT status,note FROM goods_receipts WHERE code=?').bind('QA-RCV-001').first();
assert.equal(importedReceipt.status,'confirmed');
assert.ok(importedReceipt.note.includes('DEMO/MÔ PHỎNG'));
await expect(call('/api/warehouse/receipts/import/commit',{method:'POST',
  upload:receiptWorkbook([['QA-RCV-001','2026-12-06','QA-SUP','WH-MB','demo','Đã xác nhận','']],
    [['QA-RCV-001','QA-SKU-IMPORT','','Cái',1,100000,100000]]),filename:'pn.xlsx'}),422);
const receiptImportDraft=await expect(call('/api/warehouse/receipts/import/commit',{method:'POST',
  upload:receiptWorkbook([['QA-RCV-003','2026-12-06','QA-SUP','WH-MB','demo','Nháp','']],
    [['QA-RCV-003','QA-SKU-IMPORT','','Cái',5,100000,500000]]),filename:'pn.xlsx'}),201);
assert.equal(receiptImportDraft.valid,1);
assert.equal((await env.DB.prepare('SELECT qty FROM inventory_balance WHERE warehouse=? AND sku=?').bind('WH-MB','QA-SKU-IMPORT').first()).qty,25);
assert.equal((await env.DB.prepare('SELECT status FROM goods_receipts WHERE code=?').bind('QA-RCV-003').first()).status,'draft');

const issueWorkbook=(headerRows,detailRows)=>sheetsWorkbook([
  ['Issue_Header',[['IssueCode','IssueDate','WarehouseCode','SalesOrderCode','CreatedBy','Status','Note'],...headerRows]],
  ['Issue_Detail',[['IssueCode','SKU','ProductName','Unit','Quantity','Note'],...detailRows]]
]);
const issueImportCommit=await expect(call('/api/warehouse/issues/import/commit',{method:'POST',
  upload:issueWorkbook([['QA-ISS-001','2026-12-07','WH-MB','','demo','Đã xác nhận','']],
    [['QA-ISS-001','QA-SKU-IMPORT','','Cái',10,'']]),filename:'px.xlsx'}),201);
assert.equal(issueImportCommit.valid,1);
assert.equal((await env.DB.prepare('SELECT qty FROM inventory_balance WHERE warehouse=? AND sku=?').bind('WH-MB','QA-SKU-IMPORT').first()).qty,15);
const issueImportNegative=await expect(call('/api/warehouse/issues/import/commit',{method:'POST',
  upload:issueWorkbook([['QA-ISS-002','2026-12-07','WH-MB','','demo','Đã xác nhận','']],
    [['QA-ISS-002','QA-SKU-IMPORT','','Cái',999,'']]),filename:'px.xlsx'}),422);
assert.ok(issueImportNegative.error.startsWith('Phiếu QA-ISS-002:'));
assert.equal(await env.DB.prepare('SELECT status FROM goods_issues WHERE code=?').bind('QA-ISS-002').first(),null);
assert.equal((await env.DB.prepare('SELECT qty FROM inventory_balance WHERE warehouse=? AND sku=?').bind('WH-MB','QA-SKU-IMPORT').first()).qty,15);

const stocktakingWorkbook=(headerRows,detailRows)=>sheetsWorkbook([
  ['Stocktaking_Header',[['StocktakingCode','StocktakingDate','WarehouseCode','CreatedBy','Status','Note'],...headerRows]],
  ['Stocktaking_Detail',[['StocktakingCode','SKU','SystemQuantity','ActualQuantity','Difference','Reason'],...detailRows]]
]);
const stocktakingImportCommit=await expect(call('/api/warehouse/stocktakings/import/commit',{method:'POST',
  upload:stocktakingWorkbook([['QA-STK-001','2026-12-08','WH-MB','demo','Đã xác nhận','']],
    [['QA-STK-001','QA-SKU-IMPORT',999,20,0,'Kiểm kê kiểm thử Excel']]),filename:'kk.xlsx'}),201);
assert.equal(stocktakingImportCommit.valid,1);
assert.equal((await env.DB.prepare('SELECT qty FROM inventory_balance WHERE warehouse=? AND sku=?').bind('WH-MB','QA-SKU-IMPORT').first()).qty,20);
const stocktakingLine=await env.DB.prepare('SELECT system_qty,actual_qty FROM stocktaking_lines WHERE stocktaking_code=?').bind('QA-STK-001').first();
assert.equal(stocktakingLine.system_qty,15);
assert.equal(stocktakingLine.actual_qty,20);

const beforeDemoOrder=await env.DB.prepare('SELECT status,revision FROM orders WHERE code=?').bind(whOrderCode).first();
const beforeDemoNamBalance=(await env.DB.prepare('SELECT qty FROM inventory_balance WHERE warehouse=? AND sku=?').bind('WH-MN','QA-SKU').first()).qty;

kho=await post('warehouse/demo/generate',{});
assert.ok(kho.warehouseDemoBatch);
const demoBatchId=kho.warehouseDemoBatch.id;
assert.ok(kho.suppliers.some(item=>item.demo_batch===demoBatchId));
assert.ok(kho.goodsReceipts.some(item=>item.demo_batch===demoBatchId));

await post('warehouse/demo/generate',{},422);

assert.equal((await env.DB.prepare('SELECT COUNT(*) AS n FROM goods_issues WHERE demo_batch IS NOT NULL AND order_code IS NOT NULL').first()).n,0);
const orderDuringDemo=await env.DB.prepare('SELECT status,revision FROM orders WHERE code=?').bind(whOrderCode).first();
assert.equal(orderDuringDemo.status,beforeDemoOrder.status);
assert.equal(orderDuringDemo.revision,beforeDemoOrder.revision);

await role('manager');
await post('warehouse/demo/generate',{},403);
await role('kho');

kho=await post('warehouse/demo/clear',{});
assert.equal(kho.warehouseDemoBatch,null);
assert.equal((await env.DB.prepare('SELECT COUNT(*) AS n FROM warehouse_demo_batches').first()).n,0);
assert.equal((await env.DB.prepare('SELECT COUNT(*) AS n FROM suppliers WHERE demo_batch=?').bind(demoBatchId).first()).n,0);
assert.equal((await env.DB.prepare('SELECT COUNT(*) AS n FROM goods_receipts WHERE demo_batch=?').bind(demoBatchId).first()).n,0);
assert.equal((await env.DB.prepare('SELECT COUNT(*) AS n FROM stock_movements WHERE demo_batch=?').bind(demoBatchId).first()).n,0);

const namBalanceAfterClear=(await env.DB.prepare('SELECT qty FROM inventory_balance WHERE warehouse=? AND sku=?').bind('WH-MN','QA-SKU').first()).qty;
assert.equal(namBalanceAfterClear,beforeDemoNamBalance);

await post('warehouse/demo/clear',{},404);

await role('manager');

await post('payments/save',{order:'DKB-202611-009',date:'2026-11-30',amount:1000,method:'transfer'},403);

const accountant=await role('ketoan');
assert.equal(accountant.profile.canImport,true);
assert.equal(accountant.profile.canAnalyze,false);
assert.equal(accountant.quotes.length,0);
assert.equal(accountant.requests.length,0);
const invalid=sampleCsv.replace('5100000','5.100.000');
assert.equal((await file('validate',invalid)).needsFix,1);
await file('commit',invalid,'bad.csv',422);
const checked=await file('validate',sampleCsv);
assert.deepEqual([checked.valid,checked.orderCount,checked.revenue],[4,3,26800000]);
let imported=await file('commit',sampleCsv,'sale.csv',201);
assert.ok(imported.workspace.rows.some(row=>row.order==='NHAP-MAU-001'));
const newCustomer=await env.DB.prepare('SELECT * FROM customer_directory WHERE code=?').bind('KH-MAU-901').first();
assert.equal(newCustomer.sector,'Thương mại');
assert.equal(newCustomer.company_size,'small');
assert.equal(newCustomer.phone,'0901234567');
assert.equal(newCustomer.email,'lienhe@mautest.vn');

const legacyFormatCsv='MaDonHang,NgayBan,MaKhachHang,MaSanPham,SoLuong,DonGia,TenKhachHang,NhanVienPhuTrach\r\n'+
  'NHAP-CU-001,2026-11-30,KH-MAU-902,CHN-080,2,520000,Khach hang khong co cot B2B,lan\r\n';
const legacyImport=await file('commit',legacyFormatCsv,'legacy.csv',201);
assert.ok(legacyImport.workspace.rows.some(row=>row.order==='NHAP-CU-001'));
const legacyCustomer=await env.DB.prepare('SELECT * FROM customer_directory WHERE code=?').bind('KH-MAU-902').first();
assert.equal(legacyCustomer.sector,'Khác');
assert.equal(legacyCustomer.company_size,null);

await file('commit',sampleCsv,'sale.csv',422);
let xlsx=await expect(get('/templates/ban-hang-mau.xlsx'),200);
assert.equal(xlsx[0],0x50);
let workbookValidation=await file('validate',xlsx,'mau.xlsx');
assert.equal(workbookValidation.total,4);
assert.equal(workbookValidation.needsFix,4);
assert.equal(workbookValidation.duplicates,4);
let plan=await post('payments/save',{order:'NHAP-MAU-001',date:'2026-11-30',amount:5000000,method:'transfer'});
assert.ok(plan.payments.some(item=>item.order_code==='NHAP-MAU-001'&&item.amount===5000000));
await post('payments/save',{order:'NHAP-MAU-001',date:'2026-11-30',amount:13000000,method:'transfer'},409);

const ketoanWorkspace=await expect(get(),200);
const canceledDemoOrder=ketoanWorkspace.rows.find(row=>row.status==='canceled').order;
const activeDemoOrder=ketoanWorkspace.rows.find(row=>row.status!=='canceled'&&row.order.startsWith('DKB-')).order;
await post('orders/delivery',{order:'NHAP-MAU-001',deliveryStatus:'delivered'},403);
let revenueUpdate=await post('orders/revenue',{order:'NHAP-MAU-001',revenueRecorded:true});
assert.ok(revenueUpdate.rows.some(row=>row.order==='NHAP-MAU-001'&&row.revenueRecorded===1));
await post('orders/revenue',{order:canceledDemoOrder,revenueRecorded:true},422);
await post('orders/revenue',{order:activeDemoOrder,revenueRecorded:true},404);

manager=await role('manager');

const b2bTemplateXlsx=await expect(get('/templates/khach-hang-b2b-mau.xlsx'),200);
assert.equal(b2bTemplateXlsx[0],0x50);
const b2bCsv1='MaKhachHang,NganhNghe,QuyMoDoanhNghiep,KhuVuc,NguoiLienHe,DienThoai,Email,DiaChi\r\n'+
  'KH-001,Thương mại,Vừa,NAM,Trần Thị B,0912345678,contact@kh001.vn,45 Đường XYZ Q.1\r\n'+
  'KH-999,Khác,Nhỏ,BAC,,,,\r\n';
const b2bValidate1=await expect(call('/api/customers/b2b-import/validate',{method:'POST',upload:b2bCsv1,filename:'b2b1.csv'}),200);
assert.equal(b2bValidate1.total,2);
assert.equal(b2bValidate1.valid,1);
assert.equal(b2bValidate1.needsFix,1);
assert.ok(b2bValidate1.rows.find(row=>row.code==='KH-999').message.includes('chưa tồn tại'));
await expect(call('/api/customers/b2b-import/commit',{method:'POST',upload:b2bCsv1,filename:'b2b1.csv'}),422);
const b2bCsv1Fixed='MaKhachHang,NganhNghe,QuyMoDoanhNghiep,KhuVuc,NguoiLienHe,DienThoai,Email,DiaChi\r\n'+
  'KH-001,Thương mại,Vừa,NAM,Trần Thị B,0912345678,contact@kh001.vn,45 Đường XYZ Q.1\r\n';
const b2bCommit1=await expect(call('/api/customers/b2b-import/commit',{method:'POST',upload:b2bCsv1Fixed,filename:'b2b1.csv'}),201);
assert.equal(b2bCommit1.valid,1);
const kh001After1=await env.DB.prepare('SELECT * FROM customer_directory WHERE code=?').bind('KH-001').first();
assert.equal(kh001After1.sector,'Thương mại');
assert.equal(kh001After1.company_size,'medium');
assert.equal(kh001After1.branch,'NAM');
assert.equal(kh001After1.contact,'Trần Thị B');
assert.equal(kh001After1.phone,'0912345678');
assert.equal(kh001After1.email,'contact@kh001.vn');

const b2bCsv2='MaKhachHang,NganhNghe,QuyMoDoanhNghiep,KhuVuc,NguoiLienHe,DienThoai,Email,DiaChi\r\n'+
  'KH-001,,,,,,,\r\n';
const b2bCommit2=await expect(call('/api/customers/b2b-import/commit',{method:'POST',upload:b2bCsv2,filename:'b2b2.csv'}),201);
assert.equal(b2bCommit2.rows[0].message,'Không có thay đổi.');
const kh001After2=await env.DB.prepare('SELECT * FROM customer_directory WHERE code=?').bind('KH-001').first();
assert.equal(kh001After2.sector,'Thương mại');
assert.equal(kh001After2.company_size,'medium');
assert.equal(kh001After2.phone,'0912345678');

const b2bCsvBadSize='MaKhachHang,QuyMoDoanhNghiep\r\nKH-001,Khong hop le\r\n';
assert.equal((await expect(call('/api/customers/b2b-import/validate',{method:'POST',upload:b2bCsvBadSize,filename:'bad.csv'}),200)).needsFix,1);

await role('ketoan');
await expect(call('/api/customers/b2b-import/validate',{method:'POST',upload:b2bCsv1Fixed,filename:'b2b.csv'}),403);
manager=await role('manager');

let deliveryUpdate=await post('orders/delivery',{order:'NHAP-MAU-001',deliveryStatus:'delivered'});
assert.ok(deliveryUpdate.rows.some(row=>row.order==='NHAP-MAU-001'&&row.deliveryStatus==='delivered'));
await post('orders/revenue',{order:'NHAP-MAU-001',revenueRecorded:true},403);

let lanWorkspace=await role('lan');
assert.ok(lanWorkspace.rows.some(row=>row.order==='NHAP-MAU-001'));
await post('orders/delivery',{order:'NHAP-MAU-002',deliveryStatus:'delivered'},404);
await post('orders/revenue',{order:'NHAP-MAU-001',revenueRecorded:true},403);
lanWorkspace=await post('orders/delivery',{order:'NHAP-MAU-001',deliveryStatus:'pending'});
assert.ok(lanWorkspace.rows.some(row=>row.order==='NHAP-MAU-001'&&row.deliveryStatus==='pending'));

await post('requests/save',{create:true,customer:'QA-CUSTOMER',product:'QA-SKU',qtyExpected:1,note:'',receivedDate:'2026-11-29',status:'moi'},404);

const scoped=await post('login',{username:'nv.qa',password:credential});
assert.deepEqual(scoped.customers.map(item=>item.code),['QA-CUSTOMER']);
assert.equal(scoped.quotes.length,3);
assert.equal(scoped.requests.length,1);
assert.deepEqual(scoped.salesOrders.map(item=>item.code).sort(),[directOrderCode,generatedOrder].sort());
assert.equal(scoped.requests[0].status,'dang_xu_ly');
assert.equal(scoped.payments.length,0);
assert.equal(scoped.profile.canImport,true);
const customCsv='MaDonHang,NgayBan,MaKhachHang,MaSanPham,SoLuong,DonGia,MaChiNhanh,TrangThai\nQA-TXN-1,2026-11-29,QA-CUSTOMER,QA-SKU,3,8600000,NAM,completed';
assert.equal((await file('validate',customCsv.replace('QA-CUSTOMER','KH-002'))).needsFix,1);
imported=await file('commit',customCsv,'qa.csv',201);
assert.deepEqual(imported.workspace.rows.map(row=>row.order).sort(),[directOrderCode,generatedOrder,'QA-TXN-1'].sort());
await post('customers/assign',{code:'QA-CUSTOMER',owner:'minh',revision:customer.revision},403);
await post('rfm/run',{start:'2026-01-01',end:'2026-11-30',asOf:'2026-11-30',branch:'NAM'},403);

manager=await role('manager');
let run=await post('rfm/run',{start:'2026-01-01',end:'2026-11-30',asOf:'2026-11-30',branch:'NAM'},201);
assert.ok(run.results.some(item=>item.code==='QA-CUSTOMER'&&item.f===1&&item.m===25800000&&item.r===1&&item.segment==='new'));
assert.equal(run.run.settings.method,'quantile');
let staff=await role('lan');
assert.ok(staff.rows.every(row=>staff.customers.some(customer=>customer.code===row.customer)));
assert.ok(!staff.customers.some(item=>item.owner!=='lan'));
assert.equal(staff.profile.canImport,false);
let staffRun=await expect(get('/api/rfm/run?id='+run.run.id),200);
assert.ok(staffRun.results.length>0 && staffRun.results.every(item=>staff.customers.some(customer=>customer.code===item.code)));
assert.ok(!staffRun.results.some(item=>item.code==='QA-CUSTOMER'));
manager=await role('manager');
await post('customers/assign',{code:'QA-CUSTOMER',owner:'lan',revision:customer.revision,create:false});
staff=await role('lan');
assert.ok(staff.rows.some(row=>row.order==='QA-TXN-1'));
staffRun=await expect(get('/api/rfm/run?id='+run.run.id),200);
assert.ok(staffRun.results.some(item=>item.code==='QA-CUSTOMER'));
const lanAccount=editAccount('lan','sales','Nguyễn Lan');
const employeeCookie=cookie;
await post('password/request',{note:'Đổi mật khẩu trên tài khoản mẫu.'},201);
await post('password/request',{note:''},409);
const adminWorkspace=await role('admin');
const request=adminWorkspace.accounts.find(item=>item.username==='lan').passwordRequest;
assert.ok(request.id);
assert.equal(request.source,'account');
assert.equal(adminWorkspace.accounts.find(item=>item.username==='minh').passwordRequest,null);
const temporary='Temporary-'+crypto.randomUUID();
await post('account/save',{...editAccount('minh','sales','Trần Minh'),password:temporary,requestId:request.id},409);
const updated=await post('account/save',{...lanAccount,password:temporary,requestId:request.id});
assert.equal(updated.accounts.find(item=>item.username==='lan').passwordRequest,null);
await post('account/save',{...lanAccount,password:temporary,requestId:request.id},409);
cookie=employeeCookie;
assert.deepEqual(await expect(get(),200),{locked:true,needsSetup:false});
await post('login',{username:'lan',password:credential},401);
let restricted=await post('login',{username:'LAN',password:temporary});
assert.deepEqual(restricted,{mustChange:true,name:'Nguyễn Lan'});
await expect(get('/api/rfm/run?id='+run.run.id),403);
await post('password/change',{password:temporary,confirmation:temporary},422);
const replacement='Replacement-'+crypto.randomUUID();
const afterChange=await post('password/change',{password:replacement,confirmation:replacement});
assert.equal(afterChange.profile.id,'lan');
const openSession=cookie;
await post('logout',{});
assert.deepEqual(await expect(get(),200),{locked:true,needsSetup:false});
cookie=openSession;
assert.deepEqual(await expect(get(),200),{locked:true,needsSetup:false});
await post('login',{username:'lan',password:temporary},401);
await post('login',{username:'lan',password:replacement});
await role('admin');
const userSession=await role('nv.qa');
assert.equal(userSession.profile.id,'nv.qa');
const disabledSession=cookie;
await role('admin');
await post('account/save',editAccount('nv.qa','sales','Nhân viên mẫu',{enabled:false,import_allowed:true}));
cookie=disabledSession;
assert.deepEqual(await expect(get(),200),{locked:true,needsSetup:false});
const denied=await post('login',{username:'nv.qa',password:credential},403);
assert.match(denied.error,/tài khoản đang bị khóa/i);
for (let i=0;i<5;i++) await post('login',{username:'minh',password:'wrong'},401);
await post('login',{username:'minh',password:credential},429);
await expect(call('/api/login',{method:'POST',payload:{username:'admin',password:credential},headers:{origin:'https://elsewhere.example'}}),403);
const final=await role('admin');
assert.ok(final.audit.some(item=>item.action==='Nhập dữ liệu bán hàng'));
assert.ok(final.audit.some(item=>item.action==='Đặt lại mật khẩu'&&item.target==='lan'));
assert.ok(final.audit.some(item=>item.action==='Cập nhật tình trạng giao hàng'&&item.target==='NHAP-MAU-001'));
assert.ok(final.audit.some(item=>item.action==='Cập nhật ghi nhận doanh số'&&item.target==='NHAP-MAU-001'));

await post('logout',{});
cookie='';
await post('password/recover',{username:' '},422);
const recoveryPayload={username:' KETOAN '};
const recoveries=await Promise.all([
  call('/api/password/recover',{method:'POST',payload:recoveryPayload}),
  call('/api/password/recover',{method:'POST',payload:recoveryPayload}),
  call('/api/password/recover',{method:'POST',payload:{username:'unknown-user'}}),
  call('/api/password/recover',{method:'POST',payload:{username:'nv.qa'}})
]);
for (const receipt of recoveries) {
  assert.equal(receipt.status,202);
  assert.deepEqual(receipt.data,recoveries[0].data);
  assert.match(receipt.data.message,/xác minh/);
  assert.deepEqual(Object.keys(receipt.data),['message']);
}
assert.equal(cookie,'');
assert.deepEqual(await expect(get(),200),{locked:true,needsSetup:false});
await expect(call('/api/password/recover',{method:'POST',payload:recoveryPayload,headers:{origin:'https://elsewhere.example'}}),403);
await post('account/save',{},401);

const recoveryWorkspace=await role('admin');
const recoveryRequest=recoveryWorkspace.accounts.find(item=>item.username==='ketoan').passwordRequest;
assert.ok(recoveryRequest?.id);
assert.equal(recoveryRequest.source,'recovery');
assert.equal(recoveryWorkspace.accounts.find(item=>item.username==='nv.qa').passwordRequest,null);
const recoveryRows=await env.DB.prepare('SELECT COUNT(*) AS total FROM password_requests WHERE username=?').bind('ketoan').first();
assert.equal(recoveryRows.total,1);
const recoveryAudit=recoveryWorkspace.audit.filter(item=>item.target==='ketoan'&&item.note==='Gửi từ màn hình đăng nhập');
assert.equal(recoveryAudit.length,1);
assert.equal(recoveryAudit[0].actor,'Khách chưa đăng nhập');

const recoveryTemporary='Temporary-'+crypto.randomUUID();
const recoveryReset=editAccount('ketoan','accounting','Kế toán Đại Kinh Bắc',{password:recoveryTemporary,requestId:recoveryRequest.id});
await post('login',{username:'lan',password:replacement});
await post('account/save',{...recoveryReset,identityVerified:true},403);
await role('admin');
await post('account/save',recoveryReset,422);
const recoveryAdmin=await post('account/save',{...recoveryReset,identityVerified:true});
assert.equal(recoveryAdmin.accounts.find(item=>item.username==='ketoan').passwordRequest,null);
await post('login',{username:'ketoan',password:credential},401);
assert.deepEqual(await post('login',{username:'ketoan',password:recoveryTemporary}),{mustChange:true,name:'Kế toán Đại Kinh Bắc'});
await post('import/validate',{},403);
const recoveryReplacement='Replacement-'+crypto.randomUUID();
const recovered=await post('password/change',{password:recoveryReplacement,confirmation:recoveryReplacement});
assert.equal(recovered.profile.id,'ketoan');
await post('logout',{});
await post('login',{username:'ketoan',password:recoveryTemporary},401);
assert.equal((await post('login',{username:'ketoan',password:recoveryReplacement})).profile.id,'ketoan');

const clusterPeriod={start:'2026-01-01',end:'2026-11-30',asOf:'2026-11-30',branch:'NAM'};
await post('clusters/run',{...clusterPeriod,rfm:true,k:3},403);
manager=await role('manager');
await post('clusters/run',{...clusterPeriod,k:3},422);
let clusterScan=await post('clusters/scan',{...clusterPeriod,rfm:true,ks:[1,2,3]});
assert.ok(clusterScan.includedCount>0 && clusterScan.excludedCount>0);
assert.equal(clusterScan.scan.find(item=>item.k===1).silhouette,null);
const n=clusterScan.includedCount;
await post('clusters/run',{...clusterPeriod,rfm:true,industry:true,k:n+1,seed:42},422);
const clusterAttrs={...clusterPeriod,rfm:true,industry:true,region:true,k:Math.min(3,n),seed:42};
let clusterRun=await post('clusters/run',clusterAttrs,201);
assert.equal(clusterRun.run.k,clusterAttrs.k);
assert.equal(clusterRun.clusters.length,clusterAttrs.k);
assert.equal(clusterRun.clusters.reduce((sum,item)=>sum+item.size,0),clusterRun.run.included_count);
assert.equal(clusterRun.run.excluded_reasons.noTransaction,clusterRun.run.excluded_count);
assert.ok(clusterRun.clusters.every(item=>item.explanation.length>0));
assert.ok(clusterRun.clusters.every(item=>item.suggestion&&item.suggestion.category&&item.suggestion.name&&item.suggestion.reason));
assert.deepEqual(clusterRun.run.preprocessing.transform,{Recency:'none',Frequency:'log1p',Monetary:'log1p'});
let clusterRun2=await post('clusters/run',clusterAttrs,201);
assert.equal(clusterRun.run.inertia,clusterRun2.run.inertia);
const clusterLabelsA=new Map(clusterRun.results.map(item=>[item.code,item.cluster]));
assert.ok(clusterRun2.results.every(item=>clusterLabelsA.get(item.code)===item.cluster));

let clusterEdge=await post('clusters/run',{...clusterPeriod,rfm:true,k:n},201);
assert.ok(clusterEdge.run.silhouette===null || (clusterEdge.run.silhouette>=-1 && clusterEdge.run.silhouette<=1));

let clusterCompare=await expect(get('/api/clusters/compare?a='+clusterRun.run.id+'&b='+clusterRun2.run.id),200);
assert.equal(clusterCompare.movedCount,0);
assert.ok(clusterCompare.sameAttributes&&clusterCompare.sameTransform);
assert.ok(Array.isArray(clusterCompare.groups)&&clusterCompare.groups.length>0);
const clusterCompareTotal=clusterCompare.matrix.flat().reduce((sum,v)=>sum+v,0);
const clusterCompareDiagonal=clusterCompare.groups.reduce((sum,_,i)=>sum+clusterCompare.matrix[i][i],0);
assert.equal(clusterCompareDiagonal+clusterCompare.movedCount,clusterCompareTotal);

await post('clusters/label',{run_id:clusterRun.run.id,cluster:0,name:'Khách hàng tiềm năng',description:'Ghi chú kiểm thử.'});
let clusterLabeled=await expect(get('/api/clusters/run?id='+clusterRun.run.id),200);
assert.equal(clusterLabeled.clusters[0].name,'Khách hàng tiềm năng');
assert.equal(clusterLabeled.clusters[0].cluster,0);

let clusterSizeRun=await post('clusters/run',{...clusterPeriod,rfm:false,companySize:true,industry:true,k:2,seed:7},201);
const sizeStats=clusterSizeRun.run.preprocessing.categorical.find(item=>item.name==='CompanySize');
assert.equal(sizeStats.missing,sizeStats.total-2);

let clusterCompareMismatch=await expect(get('/api/clusters/compare?a='+clusterRun.run.id+'&b='+clusterSizeRun.run.id),200);
assert.equal(clusterCompareMismatch.sameAttributes,false);

let clusterStaff=await post('login',{username:'lan',password:replacement});
let clusterStaffRead=await expect(get('/api/clusters/run?id='+clusterRun.run.id),200);
assert.ok(clusterStaffRead.results.length<=clusterRun.results.length);
assert.ok(clusterStaffRead.results.every(item=>clusterStaff.customers.some(customer=>customer.code===item.code)));
await post('clusters/run',{...clusterAttrs,seed:9},403);

await role('admin');
await post('clusters/run',{...clusterAttrs,seed:9},403);
await expect(get('/api/clusters/run?id='+clusterRun.run.id),403);
await post('account/save',editAccount('minh','sales','Trần Minh',{analyze_allowed:false}));
await post('login',{username:'minh',password:credential});
await expect(get('/api/clusters/run?id='+clusterRun.run.id),403);
await post('clusters/scan',clusterPeriod,403);

await post('login',{username:'lan',password:replacement});
await post('clusters/demo/generate',{},403);
await role('manager');
assert.equal((await env.DB.prepare("SELECT COUNT(*) AS n FROM customers WHERE code LIKE 'KHDEMO-%'").first()).n,0);
let clusterDemo=await post('clusters/demo/generate',{perArchetype:5,seed:99});
assert.ok(clusterDemo.clusterDemoBatch);
const clusterDemoBatchId=clusterDemo.clusterDemoBatch.id;
assert.equal(clusterDemo.clusterDemoBatch.customer_count,30);
assert.ok(clusterDemo.customers.some(item=>item.code==='KHDEMO-0001'&&item.demo_batch===clusterDemoBatchId));
assert.equal((await env.DB.prepare('SELECT COUNT(*) AS n FROM customer_directory WHERE demo_batch=?').bind(clusterDemoBatchId).first()).n,30);
const demoOrderCount=(await env.DB.prepare('SELECT COUNT(*) AS n FROM orders WHERE demo_batch=?').bind(clusterDemoBatchId).first()).n;
assert.ok(demoOrderCount>30);
const demoLineCount=(await env.DB.prepare('SELECT COUNT(*) AS n FROM sales_lines WHERE order_code IN (SELECT code FROM orders WHERE demo_batch=?)').bind(clusterDemoBatchId).first()).n;
assert.ok(demoLineCount>=demoOrderCount);
await post('clusters/demo/generate',{},422);

assert.ok(!clusterDemo.rows.some(row=>row.order.startsWith('CLDEMO-')));
assert.ok(!clusterDemo.salesOrders.some(order=>order.code.startsWith('CLDEMO-')));
assert.ok(!clusterDemo.payments.some(p=>p.order_code&&p.order_code.startsWith('CLDEMO-')));

const demoPeriod={start:'2025-01-01',end:'2026-12-07',asOf:'2026-12-07'};
let demoScanExcluded=await post('clusters/scan',{...demoPeriod,rfm:true,industry:true,demoMode:'real',ks:[2,3]});
let demoScanOnlyDemo=await post('clusters/scan',{...demoPeriod,rfm:true,industry:true,demoMode:'demo',ks:[2,3]});
let demoScanIncluded=await post('clusters/scan',{...demoPeriod,rfm:true,industry:true,demoMode:'all',ks:[2,3]});
assert.ok(demoScanIncluded.includedCount>demoScanExcluded.includedCount);
assert.equal(demoScanExcluded.includedCount+demoScanOnlyDemo.includedCount,demoScanIncluded.includedCount);
assert.equal(demoScanIncluded.includedCount-demoScanExcluded.includedCount<=30,true);

let demoRun=await post('clusters/run',{...demoPeriod,rfm:true,industry:true,region:true,companySize:true,productGroup:true,demoMode:'all',k:6,seed:5},201);
assert.equal(demoRun.run.included_count,demoScanIncluded.includedCount);
assert.equal(demoRun.run.attributes.demoMode,'all');
assert.equal(demoRun.run.preprocessing.sourceCounts.real+demoRun.run.preprocessing.sourceCounts.demo,demoRun.run.included_count);
assert.ok(demoRun.results.some(item=>item.code.startsWith('KHDEMO-')));
assert.ok(demoRun.clusters.every(item=>item.explanation.length>0));
assert.ok(demoRun.clusters.every(item=>item.suggestion&&item.suggestion.category&&item.suggestion.name));
const demoSuggestionNames=demoRun.clusters.map(item=>item.suggestion.name);
assert.equal(new Set(demoSuggestionNames).size,demoSuggestionNames.length,'Tên gợi ý cụm không được trùng nhau khi nhiều cụm cùng category.');
const demoSizeStats=demoRun.run.preprocessing.categorical.find(item=>item.name==='CompanySize');
assert.ok(demoSizeStats.missing<demoSizeStats.total);
assert.deepEqual(demoRun.run.preprocessing.transform,{Recency:'none',Frequency:'log1p',Monetary:'log1p'});

let demoOnlyRun=await post('clusters/run',{...demoPeriod,rfm:true,industry:true,demoMode:'demo',k:2,seed:3},201);
assert.ok(demoOnlyRun.results.every(item=>item.code.startsWith('KHDEMO-')));
assert.equal(demoOnlyRun.run.preprocessing.sourceCounts.real,0);

await post('login',{username:'lan',password:replacement});
await post('clusters/demo/clear',{},403);
await role('manager');
let clusterDemoCleared=await post('clusters/demo/clear',{});
assert.equal(clusterDemoCleared.clusterDemoBatch,null);
assert.equal((await env.DB.prepare('SELECT COUNT(*) AS n FROM cluster_demo_batches').first()).n,0);
assert.equal((await env.DB.prepare("SELECT COUNT(*) AS n FROM customers WHERE code LIKE 'KHDEMO-%'").first()).n,0);
assert.equal((await env.DB.prepare('SELECT COUNT(*) AS n FROM customer_directory WHERE demo_batch=?').bind(clusterDemoBatchId).first()).n,0);
assert.equal((await env.DB.prepare('SELECT COUNT(*) AS n FROM orders WHERE demo_batch=?').bind(clusterDemoBatchId).first()).n,0);
await post('clusters/demo/clear',{},404);

const pbGroupOf=sku=>({'SKU-A':'Nhóm A','SKU-B':'Nhóm A','SKU-C':'Nhóm B'})[sku];

const multiLineRows=[
  {order:'O1',date:'2026-01-01',customer:'C1',sku:'SKU-A',qty:2,price:100,status:'completed'},
  {order:'O1',date:'2026-01-01',customer:'C1',sku:'SKU-B',qty:1,price:300,status:'completed'},
  {order:'O1',date:'2026-01-01',customer:'C1',sku:'SKU-C',qty:1,price:50,status:'completed'}
];
const multiLineOrders=orderAggregates(multiLineRows,pbGroupOf);
assert.equal(multiLineOrders.length,1);
assert.equal(multiLineOrders[0].skuCount,3);
assert.equal(multiLineOrders[0].revenue,2*100+1*300+1*50);

const onePurchase=purchaseBehaviorCustomerRows(multiLineRows,'2026-01-10',pbGroupOf,{minPurchaseDates:2});
assert.equal(onePurchase.length,1);
assert.equal(onePurchase[0].orders,1);
assert.equal(onePurchase[0].revenue,550);
assert.equal(onePurchase[0].cycle,null);
assert.equal(onePurchase[0].status,'insufficient');

const sameDayRows=[
  {order:'O1',date:'2026-01-01',customer:'C2',sku:'SKU-A',qty:1,price:100,status:'completed'},
  {order:'O2',date:'2026-01-01',customer:'C2',sku:'SKU-B',qty:1,price:200,status:'completed'}
];
const sameDay=purchaseBehaviorCustomerRows(sameDayRows,'2026-01-10',pbGroupOf,{minPurchaseDates:2});
assert.equal(sameDay.length,1);
assert.equal(sameDay[0].orders,2);
assert.equal(sameDay[0].cycle,null);
assert.equal(sameDay[0].status,'insufficient');

const twoDatesRows=[
  {order:'O1',date:'2026-01-01',customer:'C3',sku:'SKU-A',qty:1,price:100,status:'completed'},
  {order:'O2',date:'2026-01-11',customer:'C3',sku:'SKU-A',qty:1,price:100,status:'completed'}
];
const twoDates=purchaseBehaviorCustomerRows(twoDatesRows,'2026-01-11',pbGroupOf,{minPurchaseDates:2,nearDays:14});
assert.equal(twoDates[0].cycle,10);
assert.equal(twoDates[0].daysSince,0);
assert.equal(twoDates[0].nextDue,'2026-01-21');
assert.equal(twoDates[0].status,'near');

const overdue=purchaseBehaviorCustomerRows(twoDatesRows,'2026-02-01',pbGroupOf,{minPurchaseDates:2,nearDays:14});
assert.equal(overdue[0].daysSince,21);
assert.equal(overdue[0].cycle,10);
assert.equal(overdue[0].nextDue,'2026-01-21');
assert.equal(overdue[0].status,'overdue');

const pairs=productPairCounts(multiLineOrders,10);
assert.equal(pairs.length,3);
assert.ok(pairs.every(p=>p.count===1&&Math.abs(p.support-1)<1e-9));
assert.deepEqual(pairs.map(p=>p.pair).sort(),['SKU-A + SKU-B','SKU-A + SKU-C','SKU-B + SKU-C']);

const canceledRows=[{order:'O9',date:'2026-01-01',customer:'C5',sku:'SKU-A',qty:1,price:100,status:'canceled'}];
assert.deepEqual(orderAggregates(canceledRows,pbGroupOf),[]);
assert.deepEqual(orderAggregates([],pbGroupOf),[]);
assert.deepEqual(productPairCounts([],10),[]);
assert.deepEqual(purchaseBehaviorCustomerRows([],'2026-01-01',pbGroupOf,{}),[]);

console.log('Passed authentication, password recovery, logout, account lock, temporary-password workflow, role scopes, eight business modules, K-Means demo data generation and B2B purchasing-behavior formulas.');
