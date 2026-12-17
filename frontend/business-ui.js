const uiRoles={admin:'Quản trị viên',manager:'Trưởng phòng kinh doanh',sales:'Nhân viên kinh doanh',accounting:'Kế toán',warehouse:'Nhân viên kho'};
const uiOrderStatuses={draft:'Nháp',pending:'Chờ xác nhận',confirmed:'Đã xác nhận',processing:'Đang xử lý',
  partially_delivered:'Giao một phần',completed:'Hoàn thành',canceled:'Đã hủy'};
const uiQuoteStatuses={draft:'Bản nháp',pending_approval:'Chờ phê duyệt',sent:'Đã gửi',accepted:'Khách hàng chấp nhận',rejected:'Khách hàng từ chối',converted:'Đã chuyển thành đơn hàng'};
const uiRequestStatuses={moi:'Mới',dang_xu_ly:'Đang xử lý',da_bao_gia:'Đã báo giá',hoan_tat:'Hoàn tất',huy:'Đã hủy'};
const uiPaymentMethods={transfer:'Chuyển khoản',cash:'Tiền mặt',other:'Khác'};
const uiDebtStatuses={unpaid:'Chưa thanh toán',partial:'Thanh toán một phần',paid:'Đã thanh toán'};
const uiDocStatuses={draft:'Nháp',confirmed:'Đã xác nhận',canceled:'Đã hủy'};
const pickStages=[['pending','Chờ lấy hàng'],['picking','Đang lấy hàng'],['issued','Đã xuất kho']];
const uiStockStatuses={ok:'Bình thường',low:'Dưới mức tối thiểu',out:'Hết hàng',stale:'Tồn lâu'};
const warehouseGroupPalette=['#991b1b','#dc4128','#c8913f','#8e6109','#c1a95d'];
const uiMovementReasons={receipt:'Nhập kho',issue:'Xuất kho',issue_reversal:'Đảo phiếu xuất',adjustment_in:'Điều chỉnh tăng (kiểm kê)',
  adjustment_out:'Điều chỉnh giảm (kiểm kê)',opening_balance:'Tồn đầu kỳ'};
const uiSections=[
  ['analysis','Phân tích kinh doanh','grid',['overview','analytics','behavior','productAnalytics','customerAnalytics','churnRisk']],
  ['customers','Quản lý khách hàng','users',['customers','assignment']],
  ['products','Sản phẩm và bảng giá','box',['products','productLines','groups','prices']],
  ['sales','Bán hàng và dữ liệu','orders',['requests','quotes','salesOrders','orders','import','finance']],
  ['warehouse','Quản lý kho','box',['warehouseDirectory','warehouseDashboard','warehouseReceipts','warehouseIssues','warehouseStock','warehouseImport','warehouseStocktaking','warehouseAlerts','warehouseReports','suppliers']],
  ['insights','Phân khúc và báo cáo','repeat',['rfm','clusters','aiAssistant','reports']],
  ['admin','Quản trị hệ thống','shield',['accounts','config','audit']]
];
const byId=(arr,key,value)=>arr.find(item=>item[key]===value);
const branchName=code=>({BAC:'Miền Bắc',NAM:'Miền Nam'})[code]??'—';
const isAdmin=()=>state.data?.profile?.role==='admin';
const isManager=()=>state.data?.profile?.role==='manager';
const isAccounting=()=>state.data?.profile?.role==='accounting';
const isWarehouseOps=()=>!!state.data?.profile?.canWarehouseOps;
const screen=name=>state.screens[name]??(state.screens[name]={});
const textMatch=(term,...values)=>{
  const normalize=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('vi').replaceAll('đ','d');
  const keyword=normalize(term).trim();
  return !keyword || values.some(value=>normalize(value).includes(keyword));
};
const button=(label,action,key='',primary=false)=>`<button type="button" class="btn ${primary?'primary':''}" data-business="${action}" data-key="${html(key)}">${html(label)}</button>`;
const linkButton=(label,action,key)=>`<button type="button" class="link-button" data-business="${action}" data-key="${html(key)}">${html(label)}</button>`;
const notYet='Chưa thiết lập';
const statusBadge=(label,tone='')=>`<span class="badge ${tone?'badge-'+tone:''}">${html(label??'—')}</span>`;
const enabledBadge=enabled=>statusBadge(enabled?'Hoạt động':'Ngừng hoạt động',enabled?'':'muted');
const demoTag=item=>item?.demo_batch?' '+statusBadge('Demo','muted'):'';
const td=(value,style='')=>`<td${style?' class="'+style+'"':''}>${value}</td>`;
const cell=value=>td(html(value??'—'));
const numberCell=value=>td(nf.format(value),'num');
const moneyCell=value=>td(showMoney(value),'num');
const actionCell=(...actions)=>td(`<div class="row-actions">${actions.filter(Boolean).join('')}</div>`);
const ownerLabel=item=>state.data.ownerNames[item?.owner]??'Chưa phân công';
const customerName=code=>state.customers.get(code)?.name??code;
const today=()=>state.data.date;
const btnIcon=key=>icon(key);
const textWithIcon=(label,symbol)=>`${btnIcon(symbol)} <span>${html(label)}</span>`;

function defaultPage(profile) {
  return profile.role==='admin'?'accounts':profile.role==='warehouse'?'warehouseDashboard':
    profile.role==='accounting'?'import':profile.canAnalyze?'overview':'customers';
}
function pageAllowed(page,profile) {
  if (!profile) return false;
  if (['overview','analytics','behavior','productAnalytics','customerAnalytics','churnRisk','rfm','clusters','aiAssistant','reports'].includes(page)) return profile.canAnalyze;
  if (page==='customers') return profile.canCustomers;
  if (page==='assignment') return profile.role==='manager';
  if (['products','productLines','groups','prices'].includes(page)) return profile.canProducts;
  if (page==='quotes') return profile.canQuotes;
  if (page==='requests') return profile.canRequests;
  if (page==='salesOrders') return profile.canOrders;
  if (page==='finance') return profile.canFinance;
  if (['warehouseDirectory','warehouseDashboard','warehouseReceipts','warehouseIssues','warehouseStocktaking','warehouseAlerts','warehouseReports','suppliers'].includes(page)) return profile.canWarehouseFull;
  if (page==='warehouseStock') return profile.canWarehouseFull || profile.canWarehouseBasic;
  if (page==='warehouseImport') return profile.canWarehouseOps;
  if (page==='import') return profile.canImport;
  if (['accounts','config','audit'].includes(page)) return profile.role==='admin';
  return page==='orders';
}

function renderNavigation(profile) {
  if (!profile) return '<nav class="nav" aria-label="Chức năng"></nav>';
  return `<nav class="nav nav-modules" aria-label="Chức năng">
    ${uiSections.map(([key,title,symbol,pages])=>{
      const valid=pages.filter(page=>pageAllowed(page,profile));
      if (!valid.length) return '';
      const focused=valid.includes(state.page);
      return `<details class="module-group" data-module="${key}" ${focused||state.sectionOpen.has(key)?'open':''}>
        <summary>${icon(symbol)}<span>${title}</span>${icon('down')}</summary>
        <div class="module-links">${valid.map(page=>`<a href="#${page}" data-nav="${page}" class="nav-link" ${state.page===page?'aria-current="page"':''}>${navigation[page].title}</a>`).join('')}</div>
      </details>`;
    }).join('')}</nav>`;
}
sidebar.addEventListener('toggle',event=>{
  const key=event.target.dataset?.module;
  if (!key || !sidebar.contains(event.target)) return;
  if (event.target.open) state.sectionOpen.add(key);
  else state.sectionOpen.delete(key);
},true);

function formField(key,label,value='',options={}) {
  const list=options.list;
  const inputType=options.type??'text';
  const constraints=(options.required?' required':'')+(options.readonly?' readonly':'')+
    (options.max!==undefined?' max="'+options.max+'"':'')+(options.min!==undefined?' min="'+options.min+'"':'')+
    (options.placeholder?' placeholder="'+html(options.placeholder)+'"':'');
  const control=list ? `<select name="${key}" ${options.required?'required':''}>
    ${list.map(([id,title])=>`<option value="${html(id)}" ${String(id)===String(value)?'selected':''}>${html(title)}</option>`).join('')}
  </select>` : inputType==='textarea' ? `<textarea name="${key}" rows="3"${constraints}>${html(value)}</textarea>` :
    `<input name="${key}" type="${inputType}" value="${html(value)}"${constraints} ${inputType==='password'?'autocomplete="new-password"':''}>`;
  return `<label class="form-field ${options.wide?'wide':''}"><span>${html(label)}</span>${control}</label>`;
}
function formValue(form,key) { return new FormData(form).get(key); }
function formObject(form) { return Object.fromEntries(new FormData(form)); }
function inlineFilter(page,key,label,options,value) {
  return `<label class="mini-select"><span>${html(label)}</span><select data-screen="${page}" data-select="${key}">
    ${options.map(([v,name])=>`<option value="${html(v)}" ${String(v)===String(value??'')?'selected':''}>${html(name)}</option>`).join('')}
  </select>${icon('down')}</label>`;
}
function inlineSearch(page,value,placeholder) {
  return `<label class="search-input utility-search">${icon('search')}<input type="search" aria-label="${html(placeholder)}" data-search="${page}" placeholder="${html(placeholder)}" value="${html(value)}"></label>`;
}
function filterDate(page,key,label,value) {
  return `<label class="date-input">${html(label)}<input type="date" data-screen="${page}" data-select="${key}" value="${html(value)}"></label>`;
}
function gridTable(headers,rows) {
  return `<div class="table-scroll"><table><thead><tr>${headers.map(item=>{
    const [label,numeric]=Array.isArray(item)?item:[item,false];
    return `<th scope="col" ${numeric?'class="num"':''}>${html(label)}</th>`;
  }).join('')}</tr></thead><tbody>${rows.map(cells=>`<tr>${cells.join('')}</tr>`).join('')}</tbody></table></div>`;
}
function emptyTable(message='Không có dữ liệu khớp điều kiện.') {
  return `<div class="empty">${html(message)}</div>`;
}
function tableSection(title,caption,headers,rows,toolbar='',page='',size=12,extra='') {
  const tableState=screen(page);
  const pages=Math.max(1,Math.ceil(rows.length/size));
  const index=page?Math.min(tableState.page??1,pages):1;
  const visible=page?rows.slice((index-1)*size,index*size):rows;
  const paging=page&&rows.length ? `<div class="table-foot"><span>${(index-1)*size+1}–${Math.min(rows.length,index*size)} trên ${nf.format(rows.length)}</span>
  <div class="paging"><button type="button" class="btn" data-page-name="${page}" data-page-value="${index-1}" ${index<=1?'disabled':''}>Trước</button><button type="button" class="btn" data-page-name="${page}" data-page-value="${index+1}" ${index>=pages?'disabled':''}>Sau</button></div></div>` : '';
  return `<section class="panel table-panel"><div class="panel-head"><div><h2>${html(title)}</h2><p>${html(caption)}</p></div>${extra}</div>
    ${toolbar?`<div class="table-tools">${toolbar}</div>`:''}
    ${visible.length?gridTable(headers,visible):emptyTable()}${paging}</section>`;
}
function metricStrip(entries) {
  return `<div class="summary-cards">${entries.map(([label,value,unit])=>`<article class="panel metric-small">
    <span>${html(label)}</span><strong>${html(value)}${unit?` <small>${html(unit)}</small>`:''}</strong></article>`).join('')}</div>`;
}

let dialogSubmit=null;
let dialogRestore=null;
function openDialog(title,subtitle,content,submit=null,submitText='Lưu thay đổi',wide=false) {
  if (!dialog.open) dialogRestore=document.activeElement;
  dialogSubmit=submit;
  dialog.classList.toggle('large-dialog',wide);
  dialog.setAttribute('aria-labelledby','business-title');
  dialog.innerHTML=`<div class="dialog-header"><div><h2 id="business-title">${html(title)}</h2>${subtitle?`<p>${html(subtitle)}</p>`:''}</div>
    <button class="btn quiet" type="button" data-action="close-dialog" aria-label="Đóng">${icon('close')}</button></div>
    ${submit?`<form id="work-form"><div class="dialog-body">${content}<p class="form-error" role="alert" hidden></p></div>
      <div class="dialog-actions"><button class="btn" type="button" data-action="close-dialog">Hủy</button><button class="btn primary" type="submit">${html(submitText)}</button></div></form>`:
      `<div class="dialog-body">${content}</div>`}`;
  if (!dialog.open) dialog.showModal();
}
dialog.addEventListener('close',()=>{
  dialog.classList.remove('large-dialog');
  dialogSubmit=null;
  dialogRestore?.focus();
  dialogRestore=null;
});
dialog.addEventListener('submit',async event=>{
  if (event.target.id!=='work-form' || !dialogSubmit) return;
  event.preventDefault();
  const form=event.target;
  const submit=form.querySelector('[type=submit]');
  const error=form.querySelector('.form-error');
  submit.disabled=true;
  error.hidden=true;
  try {
    await dialogSubmit(form);
    dialog.close();
  } catch (issue) {
    error.textContent=issue.message;
    error.hidden=false;
  } finally {
    submit.disabled=false;
  }
});
function post(path,data) {
  return api(path,{method:'POST',headers:{'Content-Type':'application/json','X-DKB-Request':'1'},body:JSON.stringify(data)});
}
async function save(path,payload,message) {
  const next=await post(path,payload);
  if (next.locked || next.mustChange) applyAuthView(next);
  else {
    installData(next,false);
    render();
  }
  notify(message);
}
function applyAuthView(next) {
  state.upload={};
  state.whUpload={};
  state.sectionOpen=new Set();
  if (next.locked || next.mustChange) {
    state.data=next;
    state.customers=null;
    state.products=null;
    state.rfmRun=null;
    state.screens={};
    render();
    main.querySelector('input')?.focus();
    return;
  }
  installData(next,true);
  state.page=defaultPage(next.profile);
  history.replaceState(null,'','#'+state.page);
  syncPage();
  render();
  main.focus({preventScroll:true});
}

function passwordField(name,autocomplete,{minlength,describedBy}={}) {
  return `<span class="password-field">
    <input name="${name}" type="password" autocomplete="${autocomplete}" required maxlength="100"${minlength?' minlength="'+minlength+'"':''}${describedBy?' aria-describedby="'+describedBy+'"':''}>
    <button type="button" class="password-toggle" data-pw-toggle aria-label="Hiện mật khẩu" aria-pressed="false">${icon('eye')}</button>
  </span>`;
}
function loginLanding() {
  const setup=state.data.needsSetup;
  const replace=state.data.mustChange;
  const title=replace?'Đặt mật khẩu mới':setup?'Thiết lập tài khoản quản trị':'Đăng nhập';
  const caption=replace?'Mật khẩu tạm chỉ dùng để đặt mật khẩu mới cho tài khoản '+state.data.name+'.':
    setup?'Đặt mật khẩu cho tài khoản admin. Sau khi đăng nhập, bạn có thể cấp tài khoản cho các vai trò còn lại.':
    'Sử dụng tài khoản nội bộ được quản trị viên cấp.';
  const fields=setup||replace ? `
    ${setup?'<label class="form-field"><span>Tên đăng nhập</span><input value="admin" readonly autocomplete="username"></label>':''}
    <label class="form-field"><span>Mật khẩu mới</span>${passwordField('password','new-password',{minlength:10,describedBy:'password-help'})}</label>
    <p id="password-help" class="panel-caption">Dùng từ 10 đến 100 ký tự.</p>
    <label class="form-field"><span>Xác nhận mật khẩu mới</span>${passwordField('confirmation','new-password',{minlength:10})}</label>` :
    `<label class="form-field"><span>Tên đăng nhập</span><input name="username" autocomplete="username" spellcheck="false" required maxlength="32"></label>
     <label class="form-field"><span>Mật khẩu</span>${passwordField('password','current-password')}</label>
     <label class="checkbox-field"><input type="checkbox" name="remember"> Ghi nhớ đăng nhập trên thiết bị này</label>`;
  return `<section class="panel login-panel"><div class="auth-brand">${brandIdentity()}</div>
    <h1>${title}</h1><p class="panel-caption">${html(caption)}</p>
    <form id="auth-form" class="auth-form" data-mode="${setup?'setup':replace?'password/change':'login'}">
      ${fields}
      <p class="form-error" role="alert" hidden></p>
      <button type="submit" class="btn primary">${setup?'Tạo tài khoản quản trị':replace?'Lưu mật khẩu mới':'Đăng nhập'}</button>
      ${replace?button('Đăng xuất','logout'):''}
      ${!setup&&!replace?linkButton('Quên mật khẩu?','password-recover',''):''}
      ${!setup&&!replace?'<p id="recovery-message" class="panel-caption" role="status"></p>':''}
    </form></section>`;
}

function passwordRecoveryDialog() {
  const message=main.querySelector('#recovery-message');
  if (!message) return;
  const username=main.querySelector('#auth-form input[name="username"]').value;
  message.textContent='';
  openDialog('Quên mật khẩu?','Nhập tên đăng nhập để gửi yêu cầu khôi phục.',
    `<label class="form-field"><span>Tên đăng nhập</span><input name="username" value="${html(username)}" autocomplete="username" spellcheck="false" required maxlength="32" autofocus></label>`,
    async form=>{
      const result=await post('/api/password/recover',formObject(form));
      if (form.isConnected && dialog.open) {
        dialog.addEventListener('close',()=>{ message.textContent=result.message; },{once:true});
      }
    },'Gửi yêu cầu');
}

async function logout() {
  if (state.upload.busy) {notify('Hãy chờ thao tác nhập hoàn tất.');return;}
  try {
    applyAuthView(await post('/api/logout',{}));
    notify('Đã đăng xuất.');
  } catch(error) {
    notify(error.message);
  }
}
function passwordRequestDialog() {
  const current=state.data.passwordRequest;
  if (current) {
    openDialog('Yêu cầu đổi mật khẩu','Quản trị viên chưa xử lý yêu cầu này.',
      detailFields([['Gửi lúc',fullTimestamp(current.requested_at)],['Ghi chú',current.note]]));
    return;
  }
  openDialog('Yêu cầu đổi mật khẩu','Quản trị viên sẽ xử lý yêu cầu trong phần chỉnh sửa tài khoản.',
    formField('note','Ghi chú (tùy chọn)','',{type:'textarea',wide:true,placeholder:'Không nhập mật khẩu vào ghi chú'}),
    form=>save('/api/password/request',formObject(form),'Đã gửi yêu cầu đổi mật khẩu.'),'Gửi yêu cầu');
}

function renderCustomers(assign=false) {
  const page=assign?'assignment':'customers';
  const filters=screen(page);
  const items=state.data.customers.filter(item=>
    textMatch(filters.term,item.code,item.name,item.contact,item.phone,ownerLabel(item)) &&
    (!filters.sector||item.sector===filters.sector) && (!filters.branch||item.branch===filters.branch) &&
    (!filters.owner||String(item.owner??'unassigned')===filters.owner));
  const toolbar=inlineSearch(page,filters.term,'Tìm mã, tên hoặc liên hệ')+
    inlineFilter(page,'sector','Lĩnh vực',[['','Tất cả'],...state.data.sectors.map(item=>[item,item])],filters.sector)+
    inlineFilter(page,'branch','Chi nhánh',[['','Tất cả'],...state.data.branches.map(item=>[item.code,item.name])],filters.branch)+
    (assign?inlineFilter(page,'owner','Phụ trách',[['','Tất cả'],['unassigned','Chưa phân công'],...state.data.salespeople.map(item=>[item.username,item.name])],filters.owner):'');
  return (assign?metricStrip([['Khách hàng',nf.format(state.data.customers.length)],['Đã phân công',nf.format(state.data.customers.filter(row=>row.owner).length)],
    ['Chưa phân công',nf.format(state.data.customers.filter(row=>!row.owner).length)]]):'')+
    tableSection(assign?'Danh sách phân công':'Danh bạ khách hàng',nf.format(items.length)+' khách hàng',
      ['Mã khách hàng','Tên khách hàng','Lĩnh vực','Chi nhánh','Phụ trách',assign?'Phân công':'Điện thoại','Thao tác'],
      items.map(item=>[
        cell(item.code),td(linkButton(item.name,'customer-detail',item.code)),cell(item.sector),cell(branchName(item.branch)),
        cell(ownerLabel(item)),assign?td(statusBadge(item.owner?'Đã phân công':'Chưa phân công',item.owner?'':'warn')):cell(item.phone||'—'),
        actionCell(assign?button('Phân công','assign',item.code):button('Chỉnh sửa','customer-edit',item.code))
      ]),toolbar,page,12,assign?'':button('Thêm khách hàng','customer-new','',true)+importToggleButton('customers'))+
    (!assign&&filters.showImport?importWidget('importCustomersB2B'):'');
}
function customerDialog(code,mode) {
  const item=state.customers.get(code);
  const assigning=mode==='assign';
  const empty={code:'',name:'',branch:'BAC',sector:'Sản xuất',revision:'',owner:null};
  const customer=item??empty;
  if (mode==='detail'&&item) {
    const customerRows=state.data.rows.filter(row=>row.customer===code&&validSale(row));
    const counts=measure(customerRows);
    const dateRange=customerRows.length?dateLabel(customerRows.reduce((min,row)=>row.date<min?row.date:min,customerRows[0].date))+' – '+dateLabel(customerRows.reduce((max,row)=>row.date>max?row.date:max,customerRows[0].date)):'';
    const productRows=aggregateBy(customerRows,row=>row.sku).slice(0,8);
    const rfmItem=state.customerRfmLookup?.results?.find(r=>r.code===code)??null;
    const rfmSegment=rfmItem?byId(segments,'id',rfmItem.segment):null;
    const clusterItem=state.clusterRun?.results?.find(r=>r.code===code)??null;
    const clusterSummary=clusterItem?state.clusterRun.clusters.find(c=>c.cluster===clusterItem.cluster):null;
    const fields=[['Mã khách hàng',item.code],['Lĩnh vực',item.sector||'Chưa phân loại'],['Chi nhánh',branchName(item.branch)],
      ['Phụ trách',ownerLabel(item)],['Người liên hệ',item.contact],['Điện thoại',item.phone],['Email',item.email],['Địa chỉ',item.address]];
    openDialog(item.name,code,detailFields(fields)+metricStrip([['Đơn hàng hợp lệ',nf.format(counts.orders)],['Doanh số',...compactMoney(counts.revenue)]])+
      `<section class="dialog-subsection"><h3>Sản phẩm đã mua${dateRange?' · '+dateRange:''}</h3>
        ${productRows.length?gridTable(['SKU',['Sản lượng',true],['Doanh số',true]],productRows.map(p=>[cell(p.key),numberCell(p.units),moneyCell(p.revenue)])):emptyTable('Chưa có giao dịch.')}</section>`+
      `<section class="dialog-subsection"><h3>Phân khúc RFM</h3>
        ${rfmItem?detailFields([['Phân khúc',rfmSegment.label],['Điểm R · F · M',rfmItem.rScore+' · '+rfmItem.fScore+' · '+rfmItem.mScore],
          ['Khoảng thời gian',dateLabel(state.customerRfmLookup.run.start_date)+' – '+dateLabel(state.customerRfmLookup.run.end_date)],
          ['Ngày đánh giá',dateLabel(state.customerRfmLookup.run.as_of)]]):'<p class="empty">Chưa có kết quả phân khúc.</p>'}</section>`+
      `<section class="dialog-subsection"><h3>Cụm K-Means</h3>
        ${clusterItem?detailFields([['Cụm',clusterSummary?.name||('Cụm '+clusterItem.cluster)],
          ['Khoảng cách tới trọng tâm',one.format(clusterItem.distance)],
          ['Kỳ phân tích',dateLabel(state.clusterRun.run.start_date)+' – '+dateLabel(state.clusterRun.run.end_date)]]):
          '<p class="empty">Chưa có dữ liệu phân cụm đang hiển thị. Hãy mở trang Phân cụm K-Means và chạy hoặc chọn một lần phân cụm.</p>'}</section>`+
      `<div class="row-actions">${button('Xem lịch sử mua hàng','customer-orders',code,true)}${button('Chỉnh sửa','customer-edit',code)}</div>`,
      null,undefined,true);
    return;
  }
  const owners=[['','Chưa phân công'],...state.data.salespeople.map(person=>[person.username,person.name])];
  const fields=assigning?formField('owner','Nhân viên phụ trách',customer.owner??'',{list:owners,wide:true}):
    formField('code','Mã khách hàng',customer.code,{required:true,readonly:!!item})+formField('name','Tên khách hàng',customer.name,{required:true})+
    formField('sector','Lĩnh vực',customer.sector,{list:state.data.sectors.map(s=>[s,s]),required:true})+
    formField('branch','Chi nhánh',customer.branch,{list:state.data.branches.map(b=>[b.code,b.name]),required:true})+
    formField('company_size','Quy mô doanh nghiệp',customer.company_size??'',{list:[['','Chưa cập nhật'],...state.data.companySizes.map(s=>[s.code,s.name])]})+
    formField('contact','Người liên hệ',customer.contact??'')+formField('phone','Điện thoại',customer.phone??'',{type:'tel'})+
    formField('email','Email',customer.email??'',{type:'email'})+(!item&&isManager()?formField('owner','Nhân viên phụ trách','',{list:owners}):'')+
    formField('address','Địa chỉ',customer.address??'',{type:'textarea',wide:true});
  openDialog(assigning?'Phân công phụ trách':item?'Chỉnh sửa hồ sơ':'Thêm khách hàng',
    assigning?customer.name:'',`<div class="form-grid">${fields}</div>`,form=>save(
      assigning?'/api/customers/assign':'/api/customers/save',
      {...formObject(form),code:assigning?code:formValue(form,'code'),revision:customer.revision,create:!item},
      assigning?'Đã lưu phân công.':'Đã lưu hồ sơ khách hàng.'),assigning?'Xác nhận phân công':'Lưu khách hàng');
}
function detailFields(rows) {
  return `<dl class="detail-grid">${rows.map(([label,value])=>`<div><dt>${html(label)}</dt><dd>${html(value||'—')}</dd></div>`).join('')}</dl>`;
}

function renderProducts(mode='products') {
  const f=screen(mode);
  const {groups,products}=state.data;
  const available=[['','Tất cả'],['1','Hoạt động'],['0','Ngừng hoạt động']];
  let tools=inlineSearch(mode,f.term,mode==='groups'?'Tìm mã hoặc tên nhóm':'Tìm SKU hoặc tên sản phẩm')+
    inlineFilter(mode,'enabled','Trạng thái',available,f.enabled);
  const statusMatches=item=>!f.enabled||String(item.enabled)===f.enabled;
  if (mode==='groups') {
    const rows=groups.filter(group=>statusMatches(group)&&textMatch(f.term,group.code,group.name,group.notes));
    return tableSection('Danh sách nhóm',rows.length+' nhóm',['Mã nhóm','Tên nhóm','Mô tả','Sản phẩm','Trạng thái','Thao tác'],
      rows.map(group=>[cell(group.code),td(linkButton(group.name,'group-detail',group.code)),
        td(`<span class="truncate-cell" title="${html(group.notes)}">${html(group.notes||'—')}</span>`),
        numberCell(products.filter(item=>item.group_code===group.code).length),td(enabledBadge(group.enabled)),
        actionCell(isAdmin()&&button('Chỉnh sửa','group-edit',group.code))]),
      tools,mode,12,isAdmin()?button('Thêm nhóm','group-new','',true):'');
  }
  tools+=inlineFilter(mode,'group','Nhóm sản phẩm',[['','Tất cả'],...groups.map(item=>[item.code,item.name])],f.group);
  if (mode==='lines') {
    const lines=state.data.productLines.filter(line=>statusMatches(line)&&(!f.group||f.group===line.group_code)&&textMatch(f.term,line.code,line.name,line.groupName));
    return tableSection('Danh sách sản phẩm',lines.length+' sản phẩm',
      ['Mã sản phẩm','Tên sản phẩm','Nhóm','Số mã hàng','Trạng thái','Thao tác'],
      lines.map(line=>[cell(line.code),td(linkButton(line.name,'line-detail',line.code)),cell(line.groupName),
        numberCell(products.filter(item=>item.productCode===line.code).length),td(enabledBadge(line.enabled)),
        actionCell(isAdmin()&&button('Chỉnh sửa','line-edit',line.code))]),
      tools,mode,12,isAdmin()?button('Thêm sản phẩm','line-new','',true):'');
  }
  const rows=products.filter(item=>statusMatches(item)&&(!f.group||f.group===item.group_code)&&textMatch(f.term,item.code,item.name));
  const price=mode==='prices';
  const first=tableSection(price?'Đơn giá hiện hành':'Danh sách SKU',rows.length+' sản phẩm',
    ['SKU','Sản phẩm','Nhóm','Thuộc sản phẩm','Đơn vị',price?['Đơn giá',true]:'Trạng thái','Thao tác'],rows.map(item=>[
      cell(item.code),td(linkButton(item.name,'product-detail',item.code)),cell(item.category),
      cell(item.productName??'Chưa gán sản phẩm'),cell(item.unit),
      price?item.price===null?td(html(notYet),'num'):moneyCell(item.price):td(enabledBadge(item.enabled&&item.groupEnabled)),
      actionCell(isAdmin()&&button(price?(item.price===null?'Thiết lập giá':'Đổi đơn giá'):'Chỉnh sửa',price?'price-edit':'product-edit',item.code))
    ]),tools,mode,12,isAdmin()&&!price?button('Thêm sản phẩm','product-new','',true):'');
  if (!price) return first;
  const changes=state.data.prices.filter(item=>(!f.group||state.products.get(item.sku)?.group_code===f.group)&&textMatch(f.term,item.sku,state.products.get(item.sku)?.name));
  return first+tableSection('Lịch sử điều chỉnh giá','Các thay đổi đã ghi nhận',
    ['Thời điểm','SKU',['Giá cũ',true],['Giá mới',true],'Người cập nhật'],changes.map(item=>[
      cell(fullTimestamp(item.at)),cell(item.sku),item.from_price===null?td('—','num'):moneyCell(item.from_price),moneyCell(item.to_price),cell(item.actor)
    ]),'','pricehistory',8);
}

function productDialog(code,mode) {
  const kind=mode.startsWith('group')?'group':mode.startsWith('line')?'line':'sku';
  const item=kind==='group'?byId(state.data.groups,'code',code):kind==='line'?byId(state.data.productLines,'code',code):state.products.get(code);
  if (mode.endsWith('detail')&&item) {
    const detail=kind==='group'?[['Mã nhóm',item.code],['Mô tả',item.notes],['Trạng thái',item.enabled?'Hoạt động':'Ngừng hoạt động']]:
      kind==='line'?[['Mã sản phẩm',item.code],['Nhóm',item.groupName],['Số mã hàng',state.data.products.filter(p=>p.productCode===item.code).length],['Trạng thái',item.enabled?'Hoạt động':'Ngừng hoạt động']]:
      [['SKU',item.code],['Nhóm sản phẩm',item.category],['Thuộc sản phẩm',item.productName??'Chưa gán sản phẩm'],['Đơn vị tính',item.unit],['Thông số kỹ thuật',item.specs],
      ['Đơn giá',item.price===null?notYet:showMoney(item.price)],['Trạng thái',item.enabled&&item.groupEnabled?'Hoạt động':'Ngừng hoạt động']];
    openDialog(item.name,code,detailFields(detail)+(isAdmin()?button('Chỉnh sửa',kind==='group'?'group-edit':kind==='line'?'line-edit':'product-edit',code):''));
    return;
  }
  if (mode==='price-edit') {
    openDialog(item.price===null?'Thiết lập đơn giá':'Điều chỉnh đơn giá',item.code+' · '+item.name,
      `<div class="form-grid">${formField('price','Đơn giá mới (VND)',item.price??'',{required:true,type:'number',min:0,max:100000000,wide:true})}</div>`,
      form=>save('/api/prices/save',{code,revision:item.revision,price:formValue(form,'price')},'Đã ghi nhận đơn giá mới.'),'Lưu đơn giá');
    return;
  }
  const groupOptions=[['','Chọn nhóm'],...state.data.groups.filter(g=>g.enabled||g.code===item?.group_code).map(g=>[g.code,g.name])];
  const formFields=kind==='group'
    ? formField('code','Mã nhóm',item?.code??'',{required:true,readonly:!!item})+formField('name','Tên nhóm',item?.name??'',{required:true})+
      formField('notes','Mô tả',item?.notes??'',{type:'textarea',wide:true})+formField('enabled','Trạng thái',item?.enabled??1,{list:[['1','Hoạt động'],['0','Ngừng hoạt động']]})
    : kind==='line'
    ? formField('code','Mã sản phẩm',item?.code??'',{required:true,readonly:!!item})+formField('name','Tên sản phẩm',item?.name??'',{required:true})+
      formField('group_code','Nhóm sản phẩm',item?.group_code??'',{list:groupOptions,required:true})+
      formField('enabled','Trạng thái',item?.enabled??1,{list:[['1','Hoạt động'],['0','Ngừng hoạt động']]})
    : formField('code','Mã SKU',item?.code??'',{required:true,readonly:!!item})+formField('name','Tên sản phẩm',item?.name??'',{required:true})+
      formField('group_code','Nhóm sản phẩm',item?.group_code??'',{list:groupOptions,required:true})+
      formField('product_code','Thuộc sản phẩm',item?.product_code??'',{list:[['','Chưa gán sản phẩm'],...state.data.productLines.filter(l=>l.enabled||l.code===item?.product_code).map(l=>[l.code,l.name+' · '+l.groupName])]})+
      formField('unit','Đơn vị tính',item?.unit??'Cái',{required:true})+
      formField('specs','Thông số kỹ thuật',item?.specs??'',{type:'textarea',wide:true})+
      formField('enabled','Trạng thái',item?.enabled??1,{list:[['1','Hoạt động'],['0','Ngừng hoạt động']]});
  const endpoint=kind==='group'?'/api/groups/save':kind==='line'?'/api/product-lines/save':'/api/products/save';
  const title=(item?'Chỉnh sửa ':'Thêm ')+(kind==='group'?'nhóm sản phẩm':kind==='line'?'sản phẩm':'SKU');
  openDialog(title,'',`<div class="form-grid">${formFields}</div>`,form=>{
    const data=formObject(form);
    return save(endpoint,{...data,enabled:data.enabled==='1',revision:item?.revision??'',create:!item},'Đã lưu danh mục.');
  },'Lưu danh mục');
}

function requestTransitions(current) {
  return {moi:['moi','dang_xu_ly','huy'],dang_xu_ly:['dang_xu_ly','da_bao_gia','huy'],da_bao_gia:['da_bao_gia','hoan_tat','huy'],hoan_tat:[],huy:[]}[current];
}
function renderRequests() {
  const f=screen('requests');
  const matched=state.data.requests.filter(item=>textMatch(f.term,item.code,customerName(item.customer),item.product,state.products.get(item.product)?.name)&&
    (!f.status||item.status===f.status)&&(!f.start||item.received_date>=f.start)&&(!f.end||item.received_date<=f.end))
    .sort((a,b)=>b.received_date.localeCompare(a.received_date)||b.code.localeCompare(a.code));
  const toolbar=inlineSearch('requests',f.term,'Tìm mã yêu cầu, khách hàng hoặc sản phẩm')+
    inlineFilter('requests','status','Trạng thái',[['','Tất cả'],...Object.entries(uiRequestStatuses)],f.status)+
    filterDate('requests','start','Từ ngày',f.start)+filterDate('requests','end','Đến ngày',f.end);
  return tableSection('Nhu cầu khách hàng',matched.length+' yêu cầu',
    ['Mã yêu cầu','Khách hàng','Sản phẩm quan tâm',['Số lượng dự kiến',true],'Ngày tiếp nhận','Phụ trách','Trạng thái','Thao tác'],
    matched.map(item=>[td(linkButton(item.code,'request-detail',item.code)),cell(customerName(item.customer)),
      cell(state.products.get(item.product)?.name??item.product),numberCell(item.qty_expected),cell(dateLabel(item.received_date)),
      cell(state.data.ownerNames[item.assignee]??item.assignee),
      td(statusBadge(uiRequestStatuses[item.status],item.status==='huy'?'muted':item.status==='moi'?'warn':'')),
      actionCell(requestTransitions(item.status).length>0&&button('Chỉnh sửa','request-edit',item.code))
    ]),toolbar,'requests',10,button('Tiếp nhận yêu cầu','request-new','',true));
}
function requestDetail(code) {
  const item=byId(state.data.requests,'code',code);
  if (!item) return;
  openDialog('Yêu cầu '+code,customerName(item.customer),
    detailFields([['Sản phẩm quan tâm',state.products.get(item.product)?.name??item.product],['Số lượng dự kiến',nf.format(item.qty_expected)],
      ['Ngày tiếp nhận',dateLabel(item.received_date)],['Phụ trách',state.data.ownerNames[item.assignee]??item.assignee],
      ['Trạng thái',uiRequestStatuses[item.status]],['Ghi chú yêu cầu kỹ thuật',item.note]])+
    (requestTransitions(item.status).length>0?`<div class="row-actions">${button('Chỉnh sửa','request-edit',code,true)}</div>`:''),
    null,undefined,true);
}
function requestEditor(code) {
  const item=byId(state.data.requests,'code',code);
  const options=requestTransitions(item?.status??'moi');
  const date=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'});
  const fields=formField('customer','Khách hàng',item?.customer??'',{list:[['','Chọn khách hàng'],...state.data.customers.map(c=>[c.code,c.name+' · '+c.code])],required:true})+
    formField('product','Sản phẩm quan tâm',item?.product??'',{list:[['','Chọn sản phẩm'],...state.data.products.filter(p=>
      (p.enabled&&p.groupEnabled)||p.code===item?.product).map(p=>[p.code,p.code+' · '+p.name])],required:true})+
    formField('qtyExpected','Số lượng dự kiến',item?.qty_expected??1,{type:'number',min:1,max:1000000,required:true})+
    formField('receivedDate','Ngày tiếp nhận',item?.received_date??date,{type:'date',required:true})+
    (isManager()?formField('assignee','Nhân viên phụ trách',item?.assignee??'',{list:state.data.salespeople.map(p=>[p.username,p.name]),required:true}):'')+
    formField('status','Trạng thái xử lý',item?.status??'moi',{list:options.map(status=>[status,uiRequestStatuses[status]])})+
    formField('note','Ghi chú yêu cầu kỹ thuật',item?.note??'',{type:'textarea',wide:true});
  openDialog(item?'Cập nhật yêu cầu khách hàng':'Tiếp nhận yêu cầu khách hàng',item?.code??'',
    `<div class="form-grid">${fields}</div>`,
    form=>save('/api/requests/save',{...formObject(form),code:item?.code??'',revision:item?.revision??'',create:!item},'Đã lưu yêu cầu khách hàng.'),'Lưu yêu cầu');
}
const quoteTransitions={draft:['draft','pending_approval','sent'],pending_approval:['pending_approval','draft','sent'],
  sent:['sent','accepted','rejected'],accepted:['accepted'],rejected:[],converted:[]};
function nowDate() { return new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}); }
function quoteExpired(item) {
  return ['draft','pending_approval','sent','accepted'].includes(item.status) && item.expires<nowDate();
}
function quoteStatusLabel(item) { return quoteExpired(item)?'Hết hiệu lực':uiQuoteStatuses[item.status]; }
function quoteStatusTone(item) {
  if (quoteExpired(item)) return 'muted';
  return ['rejected'].includes(item.status)?'muted':['draft','pending_approval'].includes(item.status)?'warn':'';
}
function quoteEditable(item) { return !quoteExpired(item) && quoteTransitions[item.status].length>0; }
function renderQuotes() {
  const f=screen('quotes');
  const matched=state.data.quotes.filter(item=>textMatch(f.term,item.code,customerName(item.customer))&&
    (!f.status||(f.status==='expired'?quoteExpired(item):item.status===f.status&&!quoteExpired(item)))&&
    (!f.start||item.created>=f.start)&&(!f.end||item.created<=f.end)).sort((a,b)=>b.created.localeCompare(a.created)||b.code.localeCompare(a.code));
  const toolbar=inlineSearch('quotes',f.term,'Tìm mã báo giá hoặc khách hàng')+
    inlineFilter('quotes','status','Trạng thái',[['','Tất cả'],...Object.entries(uiQuoteStatuses),['expired','Hết hiệu lực']],f.status)+
    filterDate('quotes','start','Từ ngày',f.start)+filterDate('quotes','end','Đến ngày',f.end);
  return tableSection('Danh sách báo giá',matched.length+' báo giá',['Mã báo giá','Khách hàng','Ngày lập','Hạn hiệu lực','Trạng thái',['Tổng giá trị',true],'Thao tác'],
    matched.map(item=>[td(linkButton(item.code,'quote-detail',item.code)),cell(customerName(item.customer)),cell(dateLabel(item.created)),cell(dateLabel(item.expires)),
      td(statusBadge(quoteStatusLabel(item),quoteStatusTone(item))),moneyCell(item.total),
      actionCell(quoteEditable(item)&&button('Chỉnh sửa','quote-edit',item.code),
        item.status==='accepted'&&!quoteExpired(item)&&button('Chuyển đơn hàng','quote-convert',item.code),
        button('Tải PDF','quote-pdf',item.code))
    ]),toolbar,'quotes',10,button('Lập báo giá','quote-new','',true));
}

function quoteDetail(code) {
  const item=byId(state.data.quotes,'code',code);
  if (!item) return;
  openDialog('Báo giá '+code,customerName(item.customer),
    detailFields([['Ngày lập',dateLabel(item.created)],['Hiệu lực đến',dateLabel(item.expires)],['Trạng thái',quoteStatusLabel(item)],
      ['Điều kiện thanh toán',item.payment_terms],['Điều kiện giao hàng',item.delivery_terms],['Ghi chú',item.note],
      ...(item.order_code?[['Đơn hàng phát sinh',item.order_code]]:[])])+
    gridTable(['SKU','Sản phẩm',['Số lượng',true],['Đơn giá',true],['Chiết khấu',true],['Thuế',true],['Thành tiền',true]],
      item.lines.map(line=>[cell(line.sku),cell(line.name),numberCell(line.qty),moneyCell(line.price),td(percent(line.discount),'num'),td(percent(line.tax??0),'num'),moneyCell(line.total)]))+
    `<p class="quote-total">Tổng giá trị <strong>${showMoney(item.total)}</strong></p><div class="row-actions">${button('Tải PDF','quote-pdf',code,true)}
    ${quoteEditable(item)?button('Chỉnh sửa','quote-edit',code):''}
    ${item.status==='accepted'&&!quoteExpired(item)?button('Chuyển đơn hàng','quote-convert',code):''}
    ${item.order_code?button('Xem đơn hàng','quote-view-order',item.order_code):''}</div>`,null,undefined,true);
}

function quoteLine(item={}) {
  const options=[['','Chọn sản phẩm'],...state.data.products.filter(product=>
    (product.enabled&&product.groupEnabled)||product.code===item.sku).map(product=>[product.code,product.code+' · '+product.name])];
  return `<div class="quote-line">
    ${formField('sku','Sản phẩm',item.sku??'',{list:options,required:true})}
    ${formField('qty','SL',item.qty??1,{type:'number',min:1,max:100000,required:true})}
    ${formField('price','Đơn giá (VND)',item.price??'',{type:'number',min:0,max:100000000,required:true})}
    ${formField('discount','CK (%)',item.discount??0,{type:'number',min:0,max:100,required:true})}
    ${formField('tax','Thuế (%)',item.tax??0,{type:'number',min:0,max:100,required:true})}
    <button type="button" class="btn quiet quote-remove" data-business="quote-remove" aria-label="Bỏ dòng sản phẩm">${icon('close')}</button>
  </div>`;
}
function quoteEditor(code) {
  const item=byId(state.data.quotes,'code',code);
  const options=quoteTransitions[item?.status??'draft'];
  const date=nowDate();
  const fields=formField('customer','Khách hàng',item?.customer??'',{list:[['','Chọn khách hàng'],...state.data.customers.map(customer=>[customer.code,customer.name+' · '+customer.code])],required:true})+
    formField('status','Trạng thái',item?.status??'draft',{list:options.map(status=>[status,uiQuoteStatuses[status]])})+
    formField('created','Ngày lập',item?.created??date,{type:'date',required:true})+
    formField('expires','Hiệu lực đến',item?.expires??shiftDays(date,15),{type:'date',required:true})+
    formField('paymentTerms','Điều kiện thanh toán',item?.payment_terms??'',{wide:true})+
    formField('deliveryTerms','Điều kiện giao hàng',item?.delivery_terms??'',{wide:true})+
    formField('note','Ghi chú',item?.note??'',{type:'textarea',wide:true});
  openDialog(item?'Chỉnh sửa báo giá':'Lập báo giá',item?.code??'',
    `<div class="form-grid">${fields}</div><div class="quote-lines" id="quote-lines">${(item?.lines??[{}]).map(quoteLine).join('')}</div>
    <div class="quote-footer">${button('Thêm dòng sản phẩm','quote-add')}<span>Tổng sau chiết khấu và thuế <strong id="quote-calculation">${showMoney(item?.total??0)}</strong></span></div>`,
    form=>{
      const data=formObject(form);
      const lines=[...form.querySelectorAll('.quote-line')].map(row=>Object.fromEntries([...row.querySelectorAll('[name]')].map(field=>[field.name,field.value])));
      return save('/api/quotes/save',{...data,lines,code:item?.code??'',revision:item?.revision??'',create:!item},'Đã lưu báo giá.');
    },'Lưu báo giá',true);
}
function updateQuoteTotal(form) {
  const rows=[...form.querySelectorAll('.quote-line')];
  const total=rows.reduce((sum,row)=>{
    const value=name=>Number(row.querySelector('[name="'+name+'"]').value);
    return sum+Math.round(Math.round(value('qty')*value('price')*(100-value('discount'))/100)*(100+value('tax'))/100);
  },0);
  form.querySelector('#quote-calculation').textContent=showMoney(total);
  for (const row of rows) row.querySelector('.quote-remove').disabled=rows.length<=1;
}
function quoteConvertDialog(code) {
  const item=byId(state.data.quotes,'code',code);
  if (!item) return;
  const customer=state.customers.get(item.customer);
  openDialog('Chuyển báo giá thành đơn hàng',code,
    `<p>Hệ thống sẽ tạo một đơn hàng mới từ nội dung báo giá này cho khách hàng ${html(customerName(item.customer))}.
    Sau khi chuyển đổi, báo giá sẽ không thể sửa hoặc chuyển đổi lại.</p>
    <div class="form-grid">
      ${formField('deliveryAddress','Địa chỉ giao hàng',customer?.address??'',{wide:true})}
      ${formField('expectedDelivery','Ngày giao dự kiến','',{type:'date'})}
    </div>`,
    form=>save('/api/quotes/convert',{...formObject(form),code,revision:item.revision},'Đã chuyển báo giá thành đơn hàng.'),'Xác nhận chuyển đổi');
}
function viewConvertedOrder(code) {
  if (dialog.open) dialog.close();
  if (state.data.profile.canOrders && state.data.salesOrders.some(item=>item.code===code)) {
    replacePage('salesOrders');
    salesOrderDetail(code);
    return;
  }
  const row=state.data.rows.find(item=>item.order===code);
  if (!row) { notify('Không tìm thấy đơn hàng.'); return; }
  const f=state.filters;
  f.range='custom';f.start=row.date;f.end=today();f.customer=row.customer;f.product='';f.status='';f.branch='';
  state.search=code;
  replacePage('orders');
}

const orderTransitions={draft:['draft','pending','canceled'],pending:['pending','confirmed','canceled'],
  confirmed:['confirmed','processing','canceled'],processing:['processing','partially_delivered','completed','canceled'],
  partially_delivered:['partially_delivered','completed','canceled'],completed:[],canceled:[]};
function orderEditable(item) { return ['draft','pending'].includes(item.status); }
function orderAdvanceOptions(status) {
  return (orderTransitions[status]??[]).filter(s=>!['canceled','partially_delivered','completed'].includes(s)&&s!==status);
}
function orderStatusTone(item) {
  return item.status==='canceled'?'muted':['draft','pending'].includes(item.status)?'warn':'';
}
function renderSalesOrders() {
  const f=screen('salesOrders');
  const matched=state.data.salesOrders.filter(item=>textMatch(f.term,item.code,customerName(item.customer),state.data.ownerNames[item.salesRep])&&
    (!f.status||item.status===f.status)&&(!f.rep||item.salesRep===f.rep)&&(!f.start||item.date>=f.start)&&(!f.end||item.date<=f.end))
    .sort((a,b)=>b.date.localeCompare(a.date)||b.code.localeCompare(a.code));
  const toolbar=inlineSearch('salesOrders',f.term,'Tìm mã đơn, khách hàng hoặc nhân viên')+
    inlineFilter('salesOrders','status','Trạng thái',[['','Tất cả'],...Object.entries(uiOrderStatuses)],f.status)+
    inlineFilter('salesOrders','rep','Nhân viên phụ trách',[['','Tất cả'],...state.data.salespeople.map(p=>[p.username,p.name])],f.rep)+
    filterDate('salesOrders','start','Từ ngày',f.start)+filterDate('salesOrders','end','Đến ngày',f.end);
  return tableSection('Đơn hàng bán',matched.length+' đơn hàng',
    ['Mã đơn hàng','Khách hàng','Ngày đặt','Nhân viên phụ trách','Trạng thái',['Tổng giá trị',true],'Thao tác'],
    matched.map(item=>[td(linkButton(item.code,'sales-order-detail',item.code)),cell(customerName(item.customer)),cell(dateLabel(item.date)),
      cell(state.data.ownerNames[item.salesRep]??item.salesRep??'—'),td(statusBadge(uiOrderStatuses[item.status],orderStatusTone(item))),moneyCell(item.total),
      actionCell(orderEditable(item)&&button('Chỉnh sửa','sales-order-edit',item.code),
        !orderEditable(item)&&orderAdvanceOptions(item.status).length>0&&button('Cập nhật trạng thái','sales-order-status',item.code),
        (orderTransitions[item.status]??[]).includes('canceled')&&button('Hủy đơn','sales-order-cancel',item.code),
        button('Tải PDF','sales-order-pdf',item.code))
    ]),toolbar,'salesOrders',10,button('Tạo đơn hàng','sales-order-new','',true));
}
function salesOrderDetail(code) {
  const item=byId(state.data.salesOrders,'code',code);
  if (!item) return;
  openDialog('Đơn hàng '+code,customerName(item.customer),
    detailFields([['Ngày đặt',dateLabel(item.date)],['Nhân viên phụ trách',state.data.ownerNames[item.salesRep]??item.salesRep??'—'],
      ['Báo giá liên quan',item.quoteCode||'—'],['Trạng thái',uiOrderStatuses[item.status]],
      ['Địa chỉ giao hàng',item.deliveryAddress||'—'],['Ngày giao dự kiến',item.expectedDelivery?dateLabel(item.expectedDelivery):'—'],
      ['Điều khoản thanh toán',item.paymentTerms||'—'],['Ghi chú',item.note||'—']])+
    gridTable(['SKU','Sản phẩm',['Số lượng',true],['Đơn giá',true],['Chiết khấu',true],['Thuế',true],['Thành tiền',true]],
      item.lines.map(line=>[cell(line.sku),cell(line.name),numberCell(line.qty),moneyCell(line.price),td(percent(line.discount),'num'),td(percent(line.tax),'num'),moneyCell(line.total)]))+
    `<p class="quote-total">Tổng giá trị <strong>${showMoney(item.total)}</strong></p><div class="row-actions">
    ${orderEditable(item)?button('Chỉnh sửa','sales-order-edit',code,true):''}
    ${!orderEditable(item)&&orderAdvanceOptions(item.status).length>0?button('Cập nhật trạng thái','sales-order-status',code):''}
    ${(orderTransitions[item.status]??[]).includes('canceled')?button('Hủy đơn','sales-order-cancel',code):''}
    ${button('Tải PDF','sales-order-pdf',code)}</div>`,null,undefined,true);
}
function salesOrderLine(item={}) {
  const options=[['','Chọn sản phẩm'],...state.data.products.filter(product=>
    (product.enabled&&product.groupEnabled)||product.code===item.sku).map(product=>[product.code,product.code+' · '+product.name])];
  return `<div class="quote-line order-line">
    ${formField('sku','Sản phẩm',item.sku??'',{list:options,required:true})}
    ${formField('qty','SL',item.qty??1,{type:'number',min:1,max:100000,required:true})}
    ${formField('price','Đơn giá (VND)',item.price??'',{type:'number',min:0,max:100000000,required:true})}
    ${formField('discount','CK (%)',item.discount??0,{type:'number',min:0,max:100,required:true})}
    ${formField('tax','Thuế (%)',item.tax??0,{type:'number',min:0,max:100,required:true})}
    <button type="button" class="btn quiet quote-remove" data-business="sales-order-line-remove" aria-label="Bỏ dòng sản phẩm">${icon('close')}</button>
  </div>`;
}
function salesOrderEditor(code) {
  const item=byId(state.data.salesOrders,'code',code);
  const options=item?orderTransitions[item.status]:['draft','pending'];
  const date=nowDate();
  const fields=formField('customer','Khách hàng',item?.customer??'',{list:[['','Chọn khách hàng'],...state.data.customers.map(c=>[c.code,c.name+' · '+c.code])],required:true})+
    formField('status','Trạng thái',item?.status??'draft',{list:options.map(status=>[status,uiOrderStatuses[status]])})+
    formField('saleDate','Ngày đặt',item?.date??date,{type:'date',required:true})+
    formField('expectedDelivery','Ngày giao dự kiến',item?.expectedDelivery??'',{type:'date'})+
    (isManager()?formField('salesRep','Nhân viên kinh doanh phụ trách',item?.salesRep??'',{list:state.data.salespeople.map(p=>[p.username,p.name]),required:true}):'')+
    formField('deliveryAddress','Địa chỉ giao hàng',item?.deliveryAddress??'',{wide:true})+
    formField('paymentTerms','Điều khoản thanh toán',item?.paymentTerms??'',{wide:true})+
    formField('note','Ghi chú',item?.note??'',{type:'textarea',wide:true});
  openDialog(item?'Chỉnh sửa đơn hàng':'Tạo đơn hàng',item?.code??'',
    `<div class="form-grid">${fields}</div><div class="quote-lines" id="sales-order-lines">${(item?.lines??[{}]).map(salesOrderLine).join('')}</div>
    <div class="quote-footer">${button('Thêm dòng sản phẩm','sales-order-add')}<span>Tổng sau chiết khấu và thuế <strong id="sales-order-calculation">${showMoney(item?.total??0)}</strong></span></div>`,
    form=>{
      const data=formObject(form);
      const lines=[...form.querySelectorAll('.order-line')].map(row=>Object.fromEntries([...row.querySelectorAll('[name]')].map(field=>[field.name,field.value])));
      return save('/api/sales-orders/save',{...data,lines,code:item?.code??'',revision:item?.revision??'',create:!item},item?'Đã lưu đơn hàng.':'Đã tạo đơn hàng.');
    },'Lưu đơn hàng',true);
}
function updateSalesOrderTotal(form) {
  const rows=[...form.querySelectorAll('.order-line')];
  const total=rows.reduce((sum,row)=>{
    const value=name=>Number(row.querySelector('[name="'+name+'"]').value);
    return sum+Math.round(Math.round(value('qty')*value('price')*(100-value('discount'))/100)*(100+value('tax'))/100);
  },0);
  form.querySelector('#sales-order-calculation').textContent=showMoney(total);
  for (const row of rows) row.querySelector('.quote-remove').disabled=rows.length<=1;
}
function salesOrderStatusDialog(code) {
  const item=byId(state.data.salesOrders,'code',code);
  if (!item) return;
  const options=orderAdvanceOptions(item.status);
  if (!options.length) return;
  openDialog('Cập nhật trạng thái đơn hàng',code,
    `<div class="form-grid">${formField('status','Trạng thái mới',options[0],{list:options.map(s=>[s,uiOrderStatuses[s]]),required:true,wide:true})}</div>`,
    form=>save('/api/sales-orders/status',{code,revision:item.revision,status:formValue(form,'status')},'Đã cập nhật trạng thái đơn hàng.'),'Lưu trạng thái');
}
function salesOrderCancelDialog(code) {
  const item=byId(state.data.salesOrders,'code',code);
  if (!item) return;
  openDialog('Hủy đơn hàng',code,
    `<p>Đơn hàng sẽ chuyển sang trạng thái Đã hủy và không thể khôi phục. Dữ liệu đơn hàng vẫn được lưu lại trong lịch sử.</p>
    <div class="form-grid">${formField('reason','Lý do hủy (tùy chọn)','',{type:'textarea',wide:true})}</div>`,
    form=>save('/api/sales-orders/cancel',{code,revision:item.revision,reason:formValue(form,'reason')},'Đã hủy đơn hàng.'),'Xác nhận hủy đơn');
}
async function salesOrderPdf(code) {
  const item=byId(state.data.salesOrders,'code',code);
  if (!item) return;
  return exportReport('pdf',{
    title:'Đơn hàng '+code,key:code,filename:'don-hang-'+code,
    caption:customerName(item.customer)+' · Ngày đặt '+dateLabel(item.date)+' · '+uiOrderStatuses[item.status],
    table:[['SKU','Sản phẩm','Số lượng','Đơn giá (VND)','Chiết khấu','Thuế','Thành tiền (VND)'],
      ...item.lines.map(line=>[line.sku,line.name,line.qty,line.price,percent(line.discount),percent(line.tax),line.total])],
    footer:'Tổng giá trị '+showMoney(item.total)+
      (item.deliveryAddress?' · Giao tại: '+item.deliveryAddress:'')+
      (item.paymentTerms?' · ĐK thanh toán: '+item.paymentTerms:'')+(item.note?' · '+item.note:'')
  });
}

const warehouseName=code=>state.data.warehouses?.find(w=>w.code===code)?.name??code;
const enabledWarehouses=current=>(state.data.warehouses??[]).filter(w=>w.enabled||w.code===current);
const defaultWarehouse=()=>state.data.warehouses?.find(w=>w.enabled)?.code??state.data.warehouses?.[0]?.code??'';
const supplierName=code=>state.data.suppliers?.find(s=>s.code===code)?.name??code;
const productName=sku=>state.products.get(sku)?.name??sku;
function docStatusTone(item) { return item.status==='canceled'?'muted':item.status==='draft'?'warn':''; }
function stockStatusTone(status) { return status==='ok'?'':status==='stale'?'muted':'warn'; }
function barList(title,caption,rows,variant) {
  const max=Math.max(1,...rows.map(row=>row.value));
  const wide=variant==='wide';
  const listClass=wide?'bar-list bar-list-wide':'bar-list';
  const labelCol=wide?Math.min(34,Math.max(12,...rows.map(row=>row.label.length)))+'ch':'';
  const listStyle=wide?` style="--label-col:${labelCol}"`:'';
  return `<section class="panel"><div class="panel-head"><div><h2>${html(title)}</h2><p>${html(caption)}</p></div></div>
    ${rows.length?`<div class="${listClass}"${listStyle}>${rows.map((row,i)=>`<div class="bar-row" style="--i:${i}">
      <span class="bar-label" title="${html(row.label)}">${html(row.label)}</span>
      <div class="bar-track"><div class="bar-fill" style="--w:${Math.max(2,row.value/max*100)}%"></div></div>
      <span class="bar-value">${nf.format(row.value)}</span>
    </div>`).join('')}</div>` : '<p class="empty">Chưa có dữ liệu trong kỳ.</p>'}</section>`;
}

const importTypes={
  importWarehouses:{title:'Danh mục kho',path:'warehouse/directory-import',codeLabel:'Mã kho',
    notes:['Cột bắt buộc: WarehouseCode, WarehouseName.','Cột tùy chọn: Address, Description, Status ("Hoạt động" hoặc "Ngừng hoạt động"; bỏ trống = Hoạt động).',
      'Kho đã có mã trong hệ thống sẽ được cập nhật; mã mới sẽ được tạo thêm.']},
  importSuppliers:{title:'Nhà cung cấp',path:'suppliers/import',codeLabel:'Mã NCC',
    notes:['Cột bắt buộc: SupplierCode, SupplierName.','Cột tùy chọn: TaxCode, Phone, Address, ContactPerson, Status.',
      'Nhà cung cấp đã có mã trong hệ thống sẽ được cập nhật; mã mới sẽ được tạo thêm.']},
  importCustomersB2B:{title:'Cập nhật thuộc tính B2B khách hàng',path:'customers/b2b-import',codeLabel:'Mã khách hàng',
    notes:['Cột bắt buộc: MaKhachHang (khách hàng phải đã có trong hệ thống — không tạo khách hàng mới qua đây).',
      'Cột tùy chọn: NganhNghe, QuyMoDoanhNghiep (Siêu nhỏ/Nhỏ/Vừa/Lớn), KhuVuc (BAC/NAM), NguoiLienHe, DienThoai, Email, DiaChi.',
      'Để trống một ô = giữ nguyên giá trị hiện tại, không xóa dữ liệu đã có.',
      'Bảng xem trước hiển thị đúng các thay đổi sẽ áp dụng cho từng khách hàng trước khi xác nhận import.']},
  importReceipts:{title:'Phiếu nhập kho',path:'warehouse/receipts/import',codeLabel:'Mã phiếu nhập',binary:true,
    notes:['Tệp Excel cần đúng 2 trang tính: Receipt_Header và Receipt_Detail.','SKU, mã kho và mã nhà cung cấp phải đã có trong hệ thống và đang hoạt động.',
      'Chỉ phiếu có Status "Đã xác nhận" mới cập nhật tồn kho; "Nháp" chỉ lưu phiếu, không đổi tồn kho.','Mã phiếu trong tệp phải chưa tồn tại trong hệ thống.']},
  importIssues:{title:'Phiếu xuất kho',path:'warehouse/issues/import',codeLabel:'Mã phiếu xuất',binary:true,
    notes:['Tệp Excel cần đúng 2 trang tính: Issue_Header và Issue_Detail.','Không cho phép xuất vượt tồn khả dụng; dòng/phiếu vi phạm sẽ bị báo lỗi và dừng lại.',
      'Chỉ phiếu có Status "Đã xác nhận" mới trừ tồn kho; "Nháp" chỉ lưu phiếu.']},
  importStocktaking:{title:'Phiếu kiểm kê',path:'warehouse/stocktakings/import',codeLabel:'Mã phiếu kiểm kê',binary:true,
    notes:['Tệp Excel cần đúng 2 trang tính: Stocktaking_Header và Stocktaking_Detail.',
      'Cột SystemQuantity và Difference trong tệp chỉ để tham khảo; hệ thống luôn tự tính theo tồn kho hiện tại, chỉ dùng ActualQuantity và Reason.',
      'Chỉ phiếu có Status "Đã xác nhận" mới ghi nhận chênh lệch tồn kho.']},
  importOpeningBatch:{title:'Tồn đầu kỳ nhiều kho',path:'warehouse/opening-import-batch',codeLabel:'Kho/SKU',
    notes:['Cột bắt buộc: WarehouseCode, SKU, OpeningQuantity, StockDate. Mỗi dòng có thể thuộc một kho khác nhau (không cần chọn kho trước khi tải tệp).',
      'Cột UnitCost, OpeningValue tùy chọn; nếu có cả hai, OpeningValue phải khớp OpeningQuantity×UnitCost.',
      'Mỗi cặp (kho, SKU) chỉ nhập tồn đầu kỳ một lần. Cặp đã có tồn đầu kỳ cần dùng Kiểm kê để điều chỉnh.']}
};
function importOptions(slotKey) {
  const info=importTypes[slotKey];
  return {slot:slotKey,buildPath:kind=>'/api/'+info.path+'/'+kind,
    successMessage:result=>'Đã nhập '+result.valid+'/'+result.total+' dòng từ tệp.'};
}
function importWidget(slotKey) {
  const info=importTypes[slotKey];
  const upload=state[slotKey]??(state[slotKey]={});
  const summary=upload.summary;
  const rows=summary?.rows??[];
  const f=screen(slotKey);
  const visibleRows=f.onlyIssues?rows.filter(row=>row.status!=='valid'):rows;
  return `<section class="panel import-main">
    <h2>Nhập từ Excel — ${html(info.title)}</h2>
    <label class="dropzone" data-slot="${slotKey}" for="import-file-${slotKey}">${icon('upload')}<strong>${html(upload.file?.name??'Chọn hoặc kéo tệp vào đây')}</strong>
      <span>${upload.file?nf.format(upload.file.size)+' byte':(info.binary?'XLSX · Tối đa 1 MB':'XLSX hoặc CSV UTF-8 · Tối đa 1 MB')}</span>
      <input class="visually-hidden" type="file" id="import-file-${slotKey}" data-slot="${slotKey}"
        accept="${info.binary?'.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'.xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}"
        ${upload.busy?'disabled':''}></label>
    <div class="import-actions">
      <button type="button" class="btn" data-business="import-validate" data-key="${slotKey}" ${!upload.file||upload.busy?'disabled':''}>${icon('check')} ${upload.busy==='validate'?'Đang kiểm tra…':'Kiểm tra tệp'}</button>
      <button type="button" class="btn primary" data-business="import-commit" data-key="${slotKey}" ${!summary||summary.needsFix||upload.busy||!upload.file||upload.error?'disabled':''}>${icon('upload')} ${upload.busy==='commit'?'Đang lưu…':'Xác nhận import'}</button>
      ${upload.file?'<button type="button" class="btn quiet" data-business="import-clear" data-key="'+slotKey+'" '+(upload.busy?'disabled':'')+'>Bỏ chọn</button>':''}
    </div>
    ${upload.message?`<p class="feedback" role="status">${html(upload.message)}</p>`:''}
    ${upload.error?`<div class="feedback error" role="alert"><strong>${html(upload.error.message)}</strong>
      ${upload.error.details?.length?'<ul>'+upload.error.details.map(message=>'<li>'+html(message)+'</li>').join('')+'</ul>':''}</div>`:
      summary?(summary.needsFix?`<div class="feedback error" role="alert"><strong>${nf.format(summary.total)} dòng · ${nf.format(summary.valid)} hợp lệ · ${nf.format(summary.needsFix)} dòng cần sửa.</strong>
        <p>Xem chi tiết từng dòng trong bảng xem trước bên dưới. Hãy sửa tệp nguồn rồi chọn lại tệp để kiểm tra lại.</p></div>`:
        `<p class="feedback" role="status">${nf.format(summary.total)} dòng, tất cả đã hợp lệ. Bạn có thể xác nhận import.</p>`):''}
    <div class="import-notes"><ul>${info.notes.map(note=>'<li>'+html(note)+'</li>').join('')}</ul></div>
    ${summary?`<div class="table-tools">${inlineFilter(slotKey,'onlyIssues','Hiển thị',[['','Tất cả dòng'],['1','Chỉ xem dòng lỗi']],f.onlyIssues)}</div>
      ${visibleRows.length?gridTable(['Dòng',info.codeLabel,'Kết quả kiểm tra'],
        visibleRows.map(row=>[numberCell(row.line),cell(row.code),
          td(statusBadge(row.status==='valid'?'Hợp lệ':'Cần sửa',row.status==='valid'?'':'warn')+(row.message?'<div class="import-row-message">'+html(row.message)+'</div>':''))]))
        :emptyTable('Không có dòng nào khớp bộ lọc.')}` : ''}
  </section>`;
}
function importToggleButton(page) {
  return button('Nhập từ Excel','import-toggle',page);
}

function renderSuppliers() {
  const f=screen('suppliers');
  const items=(state.data.suppliers??[]).filter(item=>textMatch(f.term,item.code,item.name,item.contact,item.phone));
  return tableSection('Nhà cung cấp',items.length+' nhà cung cấp',
    ['Mã','Tên nhà cung cấp','Mã số thuế','Liên hệ','Điện thoại','Trạng thái','Thao tác'],
    items.map(item=>[cell(item.code),td(html(item.name)+demoTag(item)),cell(item.tax_code||'—'),cell(item.contact||'—'),cell(item.phone||'—'),td(enabledBadge(item.enabled)),
      actionCell(isWarehouseOps()&&button('Chỉnh sửa','supplier-edit',item.code))]),
    inlineSearch('suppliers',f.term,'Tìm mã, tên hoặc liên hệ'),'suppliers',12,
    isWarehouseOps()?button('Thêm nhà cung cấp','supplier-new','',true)+importToggleButton('suppliers'):'')+
    (isWarehouseOps()&&f.showImport?importWidget('importSuppliers'):'');
}
function supplierDialog(code) {
  const item=code?byId(state.data.suppliers,'code',code):null;
  if (code && !item) return;
  const fields=formField('code','Mã nhà cung cấp',item?.code??'',{required:true,readonly:!!item})+
    formField('name','Tên nhà cung cấp',item?.name??'',{required:true,wide:true})+
    formField('taxCode','Mã số thuế',item?.tax_code??'')+
    formField('contact','Người liên hệ',item?.contact??'')+formField('phone','Điện thoại',item?.phone??'',{type:'tel'})+
    formField('email','Email',item?.email??'',{type:'email'})+formField('address','Địa chỉ',item?.address??'',{type:'textarea',wide:true})+
    formField('enabled','Trạng thái',item?.enabled??1,{list:[['1','Hoạt động'],['0','Ngừng hoạt động']]});
  openDialog(item?'Chỉnh sửa nhà cung cấp':'Thêm nhà cung cấp',item?.code??'',`<div class="form-grid">${fields}</div>`,
    form=>save('/api/suppliers/save',{...formObject(form),enabled:formValue(form,'enabled')==='1',revision:item?.revision??'',create:!item},
      item?'Đã lưu nhà cung cấp.':'Đã thêm nhà cung cấp.'),'Lưu nhà cung cấp');
}
function renderWarehouseDirectory() {
  const f=screen('warehouseDirectory');
  const items=(state.data.warehouses??[]).filter(item=>textMatch(f.term,item.code,item.name,item.address));
  return tableSection('Danh mục kho',items.length+' kho',
    ['Mã kho','Tên kho','Địa chỉ','Mô tả','Trạng thái','Thao tác'],
    items.map(item=>[cell(item.code),cell(item.name),cell(item.address||'—'),cell(item.description||'—'),td(enabledBadge(item.enabled)),
      actionCell(isWarehouseOps()&&button('Chỉnh sửa','warehouse-edit',item.code))]),
    inlineSearch('warehouseDirectory',f.term,'Tìm mã, tên hoặc địa chỉ'),'warehouseDirectory',12,
    isWarehouseOps()?button('Thêm kho','warehouse-new','',true)+importToggleButton('warehouseDirectory'):'')+
    (isWarehouseOps()&&f.showImport?importWidget('importWarehouses'):'');
}
function warehouseDialog(code) {
  const item=code?byId(state.data.warehouses,'code',code):null;
  if (code && !item) return;
  const fields=formField('code','Mã kho',item?.code??'',{required:true,readonly:!!item})+
    formField('name','Tên kho',item?.name??'',{required:true,wide:true})+
    formField('branch','Chi nhánh liên kết',item?.branch??'BAC',{list:[['BAC','Miền Bắc'],['NAM','Miền Nam']],required:true})+
    formField('address','Địa chỉ',item?.address??'',{type:'textarea',wide:true})+
    formField('description','Mô tả',item?.description??'',{type:'textarea',wide:true})+
    formField('enabled','Trạng thái',item?.enabled??1,{list:[['1','Hoạt động'],['0','Ngừng hoạt động']]});
  openDialog(item?'Chỉnh sửa kho':'Thêm kho',item?.code??'',`<div class="form-grid">${fields}</div>`,
    form=>save('/api/warehouses/save',{...formObject(form),enabled:formValue(form,'enabled')==='1',revision:item?.revision??'',create:!item},
      item?'Đã lưu thông tin kho.':'Đã thêm kho.'),'Lưu thông tin kho');
}

function renderWarehouseReceipts() {
  const f=screen('warehouseReceipts');
  const items=(state.data.goodsReceipts??[]).filter(item=>textMatch(f.term,item.code,supplierName(item.supplier))&&
    (!f.status||item.status===f.status)&&(!f.start||item.received_date>=f.start)&&(!f.end||item.received_date<=f.end))
    .sort((a,b)=>b.received_date.localeCompare(a.received_date)||b.code.localeCompare(a.code));
  const toolbar=inlineSearch('warehouseReceipts',f.term,'Tìm mã phiếu hoặc nhà cung cấp')+
    inlineFilter('warehouseReceipts','status','Trạng thái',[['','Tất cả'],...Object.entries(uiDocStatuses)],f.status)+
    filterDate('warehouseReceipts','start','Từ ngày',f.start)+filterDate('warehouseReceipts','end','Đến ngày',f.end);
  return tableSection('Phiếu nhập kho',items.length+' phiếu',
    ['Mã phiếu','Kho','Nhà cung cấp','Ngày nhập','Trạng thái',['Số dòng',true],'Thao tác'],
    items.map(item=>[td(linkButton(item.code,'receipt-detail',item.code)+demoTag(item)),cell(warehouseName(item.warehouse)),cell(supplierName(item.supplier)),
      cell(dateLabel(item.received_date)),td(statusBadge(uiDocStatuses[item.status],docStatusTone(item))),numberCell(item.lines.length),
      actionCell(isWarehouseOps()&&item.status==='draft'&&button('Sửa','receipt-edit',item.code),
        isWarehouseOps()&&item.status==='draft'&&button('Xác nhận','receipt-confirm',item.code),
        isWarehouseOps()&&item.status==='draft'&&button('Hủy','receipt-cancel',item.code),
        button('Tải PDF','receipt-pdf',item.code))
    ]),toolbar,'warehouseReceipts',10,isWarehouseOps()?button('Lập phiếu nhập','receipt-new','',true)+importToggleButton('warehouseReceipts'):'')+
    (isWarehouseOps()&&f.showImport?importWidget('importReceipts'):'');
}
function receiptDetail(code) {
  const item=byId(state.data.goodsReceipts,'code',code);
  if (!item) return;
  openDialog('Phiếu nhập '+code,supplierName(item.supplier),
    detailFields([['Kho',warehouseName(item.warehouse)],['Nhà cung cấp',supplierName(item.supplier)],['Ngày nhập',dateLabel(item.received_date)],
      ['Người lập',item.creator],['Trạng thái',uiDocStatuses[item.status]],['Người xác nhận',item.confirmed_by||'—'],
      ['Thời điểm xác nhận',item.confirmed_at?fullTimestamp(item.confirmed_at):'—'],['Ghi chú',item.note||'—']])+
    gridTable(['SKU','Sản phẩm',['SL dự kiến',true],['SL thực nhận',true],['Đơn giá nhập',true]],
      item.lines.map(line=>[cell(line.sku),cell(productName(line.sku)),numberCell(line.qty_expected),numberCell(line.qty_received),
        line.unit_cost!=null?moneyCell(line.unit_cost):cell('—')]))+
    `<div class="row-actions">
    ${isWarehouseOps()&&item.status==='draft'?button('Sửa','receipt-edit',code,true):''}
    ${isWarehouseOps()&&item.status==='draft'?button('Xác nhận','receipt-confirm',code):''}
    ${isWarehouseOps()&&item.status==='draft'?button('Hủy','receipt-cancel',code):''}
    ${button('Tải PDF','receipt-pdf',code)}</div>`,null,undefined,true);
}
function receiptLine(item={}) {
  const options=[['','Chọn sản phẩm'],...state.data.products.filter(p=>(p.enabled&&p.groupEnabled)||p.code===item.sku).map(p=>[p.code,p.code+' · '+p.name])];
  return `<div class="line-row receipt-line">
    ${formField('sku','Sản phẩm',item.sku??'',{list:options,required:true})}
    ${formField('qtyExpected','SL dự kiến',item.qty_expected??1,{type:'number',min:1,max:100000,required:true})}
    ${formField('unitCost','Đơn giá nhập (VND)',item.unit_cost??'',{type:'number',min:0,max:100000000})}
    <button type="button" class="btn quiet quote-remove" data-business="receipt-line-remove" aria-label="Bỏ dòng sản phẩm">${icon('close')}</button>
  </div>`;
}
function updateReceiptTotal(form) {
  const rows=[...form.querySelectorAll('.receipt-line')];
  const total=rows.reduce((sum,row)=>{
    const qty=Number(row.querySelector('[name="qtyExpected"]').value)||0;
    const cost=Number(row.querySelector('[name="unitCost"]').value)||0;
    return sum+qty*cost;
  },0);
  const el=form.querySelector('#receipt-calculation');
  if (el) el.textContent=showMoney(total);
  for (const row of rows) row.querySelector('.quote-remove').disabled=rows.length<=1;
}
function updateIssueTotal(form) {
  const rows=[...form.querySelectorAll('.issue-line')];
  const totalQty=rows.reduce((sum,row)=>sum+(Number(row.querySelector('[name="qty"]').value)||0),0);
  const el=form.querySelector('#issue-total');
  if (el) el.textContent='Số dòng: '+rows.length+' · Tổng số lượng: '+nf.format(totalQty);
  for (const row of rows) row.querySelector('.quote-remove').disabled=rows.length<=1;
}
function receiptEditor(code) {
  const item=code?byId(state.data.goodsReceipts,'code',code):null;
  if (code && !item) return;
  const fields=formField('warehouse','Kho nhập',item?.warehouse??defaultWarehouse(),
      {list:enabledWarehouses(item?.warehouse).map(w=>[w.code,w.name]),required:true})+
    formField('supplier','Nhà cung cấp',item?.supplier??'',
      {list:[['','Chọn nhà cung cấp'],...state.data.suppliers.filter(s=>s.enabled||s.code===item?.supplier).map(s=>[s.code,s.name])],required:true})+
    formField('receivedDate','Ngày nhập',item?.received_date??nowDate(),{type:'date',required:true})+
    formField('note','Ghi chú',item?.note??'',{type:'textarea',wide:true});
  openDialog(item?'Chỉnh sửa phiếu nhập':'Lập phiếu nhập',item?.code??'',
    `<div class="form-grid">${fields}</div><div class="quote-lines" id="receipt-lines">${(item?.lines??[{}]).map(receiptLine).join('')}</div>
    <div class="quote-footer">${button('Thêm dòng sản phẩm','receipt-add')}<span>Ước tính giá trị nhập <strong id="receipt-calculation">${showMoney(0)}</strong></span></div>`,
    form=>{
      const data=formObject(form);
      const lines=[...form.querySelectorAll('.receipt-line')].map(row=>Object.fromEntries([...row.querySelectorAll('[name]')].map(field=>[field.name,field.value])));
      return save('/api/warehouse/receipts/save',{...data,lines,code:item?.code??'',revision:item?.revision??'',create:!item},
        item?'Đã lưu phiếu nhập.':'Đã lập phiếu nhập.');
    },'Lưu phiếu nhập',true);
}
function receiptConfirmDialog(code) {
  const item=byId(state.data.goodsReceipts,'code',code);
  if (!item) return;
  openDialog('Xác nhận nhập kho',code,
    `<p>Nhập số lượng thực nhận cho từng dòng. Tồn kho sẽ tăng đúng theo số lượng thực nhận khi xác nhận.</p>
    <div class="form-grid">${item.lines.map((line,index)=>`<input type="hidden" name="sku-${index}" value="${html(line.sku)}">`+
      formField('qty-'+index,line.sku+' · '+productName(line.sku)+' (dự kiến '+nf.format(line.qty_expected)+')',line.qty_expected,
        {type:'number',min:0,max:100000,required:true})).join('')}</div>`,
    form=>{
      const data=formObject(form);
      const lines=item.lines.map((line,index)=>({sku:data['sku-'+index],qty:data['qty-'+index]}));
      return save('/api/warehouse/receipts/confirm',{code,revision:item.revision,lines},'Đã xác nhận nhập kho.');
    },'Xác nhận nhập kho');
}
function receiptCancelDialog(code) {
  const item=byId(state.data.goodsReceipts,'code',code);
  if (!item) return;
  openDialog('Hủy phiếu nhập',code,
    `<p>Phiếu nhập ở trạng thái Nháp sẽ chuyển sang Đã hủy và không ảnh hưởng tồn kho.</p>
    <div class="form-grid">${formField('reason','Lý do hủy (tùy chọn)','',{type:'textarea',wide:true})}</div>`,
    form=>save('/api/warehouse/receipts/cancel',{code,revision:item.revision,reason:formValue(form,'reason')},'Đã hủy phiếu nhập.'),'Xác nhận hủy phiếu');
}
async function receiptPdf(code) {
  const item=byId(state.data.goodsReceipts,'code',code);
  if (!item) return;
  return exportReport('pdf',{
    title:'Phiếu nhập '+code,key:code,filename:'phieu-nhap-'+code,
    caption:supplierName(item.supplier)+' · '+warehouseName(item.warehouse)+' · Ngày nhập '+dateLabel(item.received_date)+' · '+uiDocStatuses[item.status],
    table:[['SKU','Sản phẩm','SL dự kiến','SL thực nhận','Đơn giá nhập (VND)'],
      ...item.lines.map(line=>[line.sku,productName(line.sku),line.qty_expected,line.qty_received,line.unit_cost??'—'])],
    footer:item.note?('Ghi chú: '+item.note):''
  });
}

function issuableOrders() {
  return state.data.salesOrders.filter(order=>order.revision&&['confirmed','processing','partially_delivered'].includes(order.status));
}
function orderIssuedBySku(orderCode) {
  const map=new Map();
  for (const issue of state.data.goodsIssues??[]) {
    if (issue.order_code!==orderCode||issue.status!=='confirmed'||issue.reversed_at) continue;
    for (const line of issue.lines) map.set(line.sku,(map.get(line.sku)??0)+line.qty);
  }
  return map;
}
function issueOrderReference(orderCode) {
  if (!orderCode) return '';
  const order=byId(state.data.salesOrders,'code',orderCode);
  if (!order) return '';
  const issued=orderIssuedBySku(orderCode);
  return `<section class="dialog-subsection"><h3>Số lượng theo đơn hàng ${html(orderCode)}</h3>
    ${gridTable(['SKU','Sản phẩm',['Số lượng đặt',true],['Đã xuất',true],['Còn phải xuất',true]],
      order.lines.map(line=>{
        const sent=issued.get(line.sku)??0;
        return [cell(line.sku),cell(line.name),numberCell(line.qty),numberCell(sent),numberCell(Math.max(0,line.qty-sent))];
      }))}</section>`;
}
function issueStatusLabel(item) { return item.reversed_at?'Đã đảo kho':uiDocStatuses[item.status]; }
function issueStatusTone(item) { return item.reversed_at||item.status==='canceled'?'muted':item.status==='draft'?'warn':''; }
function pickStageLabel(item) { return pickStages.find(([key])=>key===item.pick_status)?.[1]??''; }
function pickStageStepper(item) {
  const current=pickStages.findIndex(([key])=>key===item.pick_status);
  return `<div class="pick-stepper">${pickStages.map(([key,label],index)=>
    `<div class="pick-step ${index<current?'done':index===current?'current':'next'}">
      <span class="pick-dot">${index<current?icon('check'):index+1}</span><span class="pick-label">${html(label)}</span>
    </div>${index<pickStages.length-1?'<div class="pick-connector '+(index<current?'done':'')+'"></div>':''}`).join('')}</div>`;
}
function renderWarehouseIssues() {
  const f=screen('warehouseIssues');
  const items=(state.data.goodsIssues??[]).filter(item=>textMatch(f.term,item.code,item.order_code,warehouseName(item.warehouse))&&
    (!f.status||item.status===f.status)&&(!f.warehouse||item.warehouse===f.warehouse)&&
    (!f.start||item.issued_date>=f.start)&&(!f.end||item.issued_date<=f.end))
    .sort((a,b)=>b.issued_date.localeCompare(a.issued_date)||b.code.localeCompare(a.code));
  const toolbar=inlineSearch('warehouseIssues',f.term,'Tìm mã phiếu hoặc mã đơn hàng')+
    inlineFilter('warehouseIssues','status','Trạng thái',[['','Tất cả'],...Object.entries(uiDocStatuses)],f.status)+
    inlineFilter('warehouseIssues','warehouse','Kho',[['','Tất cả'],...enabledWarehouses().map(w=>[w.code,w.name])],f.warehouse)+
    filterDate('warehouseIssues','start','Từ ngày',f.start)+filterDate('warehouseIssues','end','Đến ngày',f.end);
  return tableSection('Phiếu xuất kho',items.length+' phiếu',
    ['Mã phiếu','Kho','Đơn hàng liên quan','Ngày xuất','Tiến độ lấy hàng','Trạng thái',['Số dòng',true],'Thao tác'],
    items.map(item=>[td(linkButton(item.code,'issue-detail',item.code)+demoTag(item)),cell(warehouseName(item.warehouse)),
      item.order_code?td(linkButton(item.order_code,'sales-order-detail',item.order_code)):cell('—'),cell(dateLabel(item.issued_date)),
      td(item.status==='draft'?statusBadge(pickStageLabel(item),item.pick_status==='pending'?'warn':''):'—'),
      td(statusBadge(issueStatusLabel(item),issueStatusTone(item))),numberCell(item.lines.length),
      actionCell(isWarehouseOps()&&item.status==='draft'&&button('Sửa','issue-edit',item.code),
        isWarehouseOps()&&item.status==='draft'&&item.pick_status==='pending'&&button('Bắt đầu lấy hàng','issue-start-picking',item.code),
        isWarehouseOps()&&item.status==='draft'&&item.pick_status==='picking'&&button('Xác nhận','issue-confirm',item.code),
        isWarehouseOps()&&item.status==='draft'&&button('Hủy','issue-cancel',item.code),
        isWarehouseOps()&&item.status==='confirmed'&&!item.reversed_at&&button('Đảo kho','issue-reverse',item.code),
        button('Tải PDF','issue-pdf',item.code))
    ]),toolbar,'warehouseIssues',10,isWarehouseOps()?button('Lập phiếu xuất','issue-new','',true)+importToggleButton('warehouseIssues'):'')+
    (isWarehouseOps()&&f.showImport?importWidget('importIssues'):'');
}
function issueDetail(code) {
  const item=byId(state.data.goodsIssues,'code',code);
  if (!item) return;
  openDialog('Phiếu xuất '+code,item.order_code?('Đơn hàng '+item.order_code):'Xuất kho không gắn đơn hàng',
    (item.status==='draft'?pickStageStepper(item):'')+
    detailFields([['Kho',warehouseName(item.warehouse)],['Đơn hàng liên quan',item.order_code||'—'],['Ngày xuất',dateLabel(item.issued_date)],
      ['Người lập',item.creator],['Nhân viên xuất kho',state.data.warehouseNames[item.picker]??item.picker??'—'],
      ['Trạng thái',issueStatusLabel(item)],['Người xác nhận',item.confirmed_by||'—'],
      ['Thời điểm xác nhận',item.confirmed_at?fullTimestamp(item.confirmed_at):'—'],['Người đảo kho',item.reversed_by||'—'],
      ['Thời điểm đảo kho',item.reversed_at?fullTimestamp(item.reversed_at):'—'],['Ghi chú',item.note||'—']])+
    gridTable(['SKU','Sản phẩm',['Số lượng',true],'Ghi chú'],item.lines.map(line=>[cell(line.sku),cell(productName(line.sku)),numberCell(line.qty),cell(line.note||'—')]))+
    `<div class="row-actions">
    ${isWarehouseOps()&&item.status==='draft'?button('Sửa','issue-edit',code,true):''}
    ${isWarehouseOps()&&item.status==='draft'&&item.pick_status==='pending'?button('Bắt đầu lấy hàng','issue-start-picking',code):''}
    ${isWarehouseOps()&&item.status==='draft'&&item.pick_status==='picking'?button('Xác nhận','issue-confirm',code):''}
    ${isWarehouseOps()&&item.status==='draft'?button('Hủy','issue-cancel',code):''}
    ${isWarehouseOps()&&item.status==='confirmed'&&!item.reversed_at?button('Đảo kho','issue-reverse',code):''}
    ${button('Tải PDF','issue-pdf',code)}</div>`,null,undefined,true);
}
function issueLine(item={}) {
  const options=[['','Chọn sản phẩm'],...state.data.products.filter(p=>(p.enabled&&p.groupEnabled)||p.code===item.sku).map(p=>[p.code,p.code+' · '+p.name])];
  return `<div class="line-row issue-line">
    ${formField('sku','Sản phẩm',item.sku??'',{list:options,required:true})}
    ${formField('qty','Số lượng thực xuất',item.qty??1,{type:'number',min:1,max:100000,required:true})}
    ${formField('lineNote','Ghi chú',item.note??'',{placeholder:'Tùy chọn'})}
    <button type="button" class="btn quiet quote-remove" data-business="issue-line-remove" aria-label="Bỏ dòng sản phẩm">${icon('close')}</button>
  </div>`;
}
function issuePickSuggestion(form) {
  const warehouse=formValue(form,'warehouse');
  const skus=[...form.querySelectorAll('.issue-line [name=sku]')].map(field=>field.value).filter(Boolean);
  const qtyBySku=new Map([...form.querySelectorAll('.issue-line')].map(row=>[row.querySelector('[name=sku]').value,Number(row.querySelector('[name=qty]').value)||0]));
  const rows=[...new Set(skus)].map(sku=>{
    const stock=state.data.stock.find(item=>item.warehouse===warehouse&&item.sku===sku);
    const actual=stock?.actualQty??0, held=stock?.held??0, available=stock?.available??Math.max(0,actual-held);
    return [cell(sku),cell(productName(sku)),numberCell(actual),numberCell(held),numberCell(available),numberCell(qtyBySku.get(sku)??0),
      numberCell(Math.max(0,Math.min(available,qtyBySku.get(sku)??0)))];
  });
  return rows.length?gridTable(['SKU','Sản phẩm',['Tồn thực tế',true],['Đang giữ',true],['Khả dụng',true],['Cần xuất',true],['Gợi ý lấy',true]],rows):
    '<p>Hãy chọn kho và thêm sản phẩm vào phiếu trước khi xem gợi ý.</p>';
}
function issueEditor(code) {
  const item=code?byId(state.data.goodsIssues,'code',code):null;
  if (code && !item) return;
  const orders=issuableOrders();
  const fields=formField('issueType','Loại xuất kho',item?(item.order_code?'sales':'other'):'sales',
      {list:[['sales','1. Xuất kho bán hàng'],['other','2. Xuất kho khác']],required:true})+
    formField('warehouse','Kho xuất',item?.warehouse??defaultWarehouse(),
      {list:enabledWarehouses(item?.warehouse).map(w=>[w.code,w.name]),required:true})+
    formField('orderCode','Đơn đặt hàng',item?.order_code??'',
      {list:[['','Không gắn đơn hàng'],...orders.map(o=>[o.code,o.code+' · '+customerName(o.customer)])]})+
    formField('issuedDate','Ngày xuất kho',item?.issued_date??nowDate(),{type:'date',required:true})+
    formField('picker','Nhân viên xuất kho',item?.picker??'',{list:[['','Chọn nhân viên'],...state.data.warehouseStaff.map(p=>[p.username,p.name])],required:true})+
    formField('note','Diễn giải',item?.note??'',{type:'textarea',wide:true});
  openDialog(item?'Chỉnh sửa phiếu xuất':'Lập phiếu xuất',item?.code??'',
    (item&&item.status==='draft'?pickStageStepper(item):'')+
    `<div class="form-grid">${fields}</div><div id="issue-order-reference">${issueOrderReference(item?.order_code??'')}</div>
    <div class="issue-quick-add"><label class="form-field"><span>Mã vạch / Mã SKU</span><input type="text" id="issue-barcode" placeholder="Quét hoặc nhập mã SKU rồi Enter"></label>
      <button type="button" class="btn" data-business="issue-barcode-add">Nhập (Enter)</button>
      <button type="button" class="btn quiet" data-business="issue-pick-suggestion">Gợi ý lấy hàng</button></div>
    <div class="quote-lines" id="issue-lines">${(item?.lines??[{}]).map(issueLine).join('')}</div>
    <div class="quote-footer"><span id="issue-total"></span>${button('Thêm dòng sản phẩm','issue-add')}<span>Kiểm tra số lượng còn phải xuất ở bảng phía trên trước khi nhập.</span></div>
    <div class="dialog-subsection" id="issue-pick-suggestion-panel" hidden><h3>Gợi ý lấy hàng</h3><div id="issue-pick-suggestion-body"></div></div>`,
    form=>{
      const data=formObject(form);
      delete data.issueType;
      const lines=[...form.querySelectorAll('.issue-line')].map(row=>({
        sku:row.querySelector('[name=sku]').value,qty:row.querySelector('[name=qty]').value,note:row.querySelector('[name=lineNote]').value
      }));
      return save('/api/warehouse/issues/save',{...data,lines,code:item?.code??'',revision:item?.revision??'',create:!item},
        item?'Đã lưu phiếu xuất.':'Đã lập phiếu xuất.');
    },'Lưu phiếu xuất',true);
  const workForm=document.getElementById('work-form');
  if (!item) workForm.dataset.newIssue='1';
  updateIssueTotal(workForm);
}
function issueConfirmDialog(code) {
  const item=byId(state.data.goodsIssues,'code',code);
  if (!item) return;
  openDialog('Xác nhận xuất kho',code,
    `<p>Hệ thống sẽ kiểm tra lại tồn khả dụng và số lượng còn phải xuất của đơn hàng trước khi xác nhận. Tồn kho sẽ giảm đúng theo các dòng của phiếu.</p>`,
    ()=>save('/api/warehouse/issues/confirm',{code,revision:item.revision},'Đã xác nhận xuất kho.'),'Xác nhận xuất kho');
}
function issueStartPickingDialog(code) {
  const item=byId(state.data.goodsIssues,'code',code);
  if (!item) return;
  openDialog('Bắt đầu lấy hàng',code,
    `<p>Phiếu sẽ chuyển sang trạng thái Đang lấy hàng. Nhân viên kho kiểm tra và nhập số lượng thực xuất trước khi xác nhận.</p>`,
    ()=>save('/api/warehouse/issues/start-picking',{code,revision:item.revision},'Đã chuyển sang Đang lấy hàng.'),'Bắt đầu lấy hàng');
}
function issueCancelDialog(code) {
  const item=byId(state.data.goodsIssues,'code',code);
  if (!item) return;
  const reversing=item.status==='confirmed';
  openDialog(reversing?'Đảo kho phiếu xuất':'Hủy phiếu xuất',code,
    `<p>${reversing?'Phiếu xuất đã xác nhận sẽ được đảo kho: tồn kho được hoàn lại và trạng thái đơn hàng liên quan sẽ được cập nhật lại. Lịch sử phiếu vẫn được lưu lại.':
      'Phiếu xuất ở trạng thái Nháp sẽ chuyển sang Đã hủy và không ảnh hưởng tồn kho.'}</p>
    <div class="form-grid">${formField('reason','Lý do (tùy chọn)','',{type:'textarea',wide:true})}</div>`,
    form=>save('/api/warehouse/issues/cancel',{code,revision:item.revision,reason:formValue(form,'reason')},
      reversing?'Đã đảo kho phiếu xuất.':'Đã hủy phiếu xuất.'),reversing?'Xác nhận đảo kho':'Xác nhận hủy phiếu');
}
async function issuePdf(code) {
  const item=byId(state.data.goodsIssues,'code',code);
  if (!item) return;
  return exportReport('pdf',{
    title:'Phiếu xuất '+code,key:code,filename:'phieu-xuat-'+code,
    caption:warehouseName(item.warehouse)+(item.order_code?' · Đơn hàng '+item.order_code:'')+' · Ngày xuất '+dateLabel(item.issued_date)+' · '+issueStatusLabel(item),
    table:[['SKU','Sản phẩm','Số lượng'],...item.lines.map(line=>[line.sku,productName(line.sku),line.qty])],
    footer:item.note?('Ghi chú: '+item.note):''
  });
}

function renderWarehouseStocktaking() {
  const f=screen('warehouseStocktaking');
  const items=(state.data.stocktakings??[]).filter(item=>textMatch(f.term,item.code,warehouseName(item.warehouse))&&
    (!f.status||item.status===f.status)&&(!f.start||item.taken_date>=f.start)&&(!f.end||item.taken_date<=f.end))
    .sort((a,b)=>b.taken_date.localeCompare(a.taken_date)||b.code.localeCompare(a.code));
  const toolbar=inlineSearch('warehouseStocktaking',f.term,'Tìm mã phiếu hoặc kho')+
    inlineFilter('warehouseStocktaking','status','Trạng thái',[['','Tất cả'],...Object.entries(uiDocStatuses)],f.status)+
    filterDate('warehouseStocktaking','start','Từ ngày',f.start)+filterDate('warehouseStocktaking','end','Đến ngày',f.end);
  return tableSection('Kiểm kê kho',items.length+' phiếu',
    ['Mã phiếu','Kho','Ngày kiểm kê','Trạng thái',['Số SKU',true],'Thao tác'],
    items.map(item=>[td(linkButton(item.code,'stocktaking-detail',item.code)),cell(warehouseName(item.warehouse)),cell(dateLabel(item.taken_date)),
      td(statusBadge(uiDocStatuses[item.status],docStatusTone(item))),numberCell(item.lines.length),
      actionCell(isWarehouseOps()&&item.status==='draft'&&button('Sửa','stocktaking-edit',item.code),
        isWarehouseOps()&&item.status==='draft'&&button('Xác nhận','stocktaking-confirm',item.code),
        isWarehouseOps()&&item.status==='draft'&&button('Hủy','stocktaking-cancel',item.code))
    ]),toolbar,'warehouseStocktaking',10,isWarehouseOps()?button('Lập phiếu kiểm kê','stocktaking-new','',true)+importToggleButton('warehouseStocktaking'):'')+
    (isWarehouseOps()&&f.showImport?importWidget('importStocktaking'):'');
}
function stocktakingDetail(code) {
  const item=byId(state.data.stocktakings,'code',code);
  if (!item) return;
  openDialog('Phiếu kiểm kê '+code,warehouseName(item.warehouse),
    detailFields([['Kho',warehouseName(item.warehouse)],['Ngày kiểm kê',dateLabel(item.taken_date)],['Người lập',item.creator],
      ['Trạng thái',uiDocStatuses[item.status]],['Người xác nhận',item.confirmed_by||'—'],
      ['Thời điểm xác nhận',item.confirmed_at?fullTimestamp(item.confirmed_at):'—'],['Ghi chú',item.note||'—']])+
    gridTable(['SKU','Sản phẩm',['Tồn hệ thống',true],['Tồn thực tế',true],['Chênh lệch',true],'Nguyên nhân'],
      item.lines.map(line=>{
        const diff=line.actual_qty-line.system_qty;
        return [cell(line.sku),cell(productName(line.sku)),numberCell(line.system_qty),numberCell(line.actual_qty),
          td((diff>0?'+':'')+nf.format(diff),'num'),cell(line.reason||'—')];
      }))+
    `<div class="row-actions">
    ${isWarehouseOps()&&item.status==='draft'?button('Sửa','stocktaking-edit',code,true):''}
    ${isWarehouseOps()&&item.status==='draft'?button('Xác nhận','stocktaking-confirm',code):''}
    ${isWarehouseOps()&&item.status==='draft'?button('Hủy','stocktaking-cancel',code):''}
    </div>`,null,undefined,true);
}
function stocktakingLine(item={}) {
  const options=[['','Chọn sản phẩm'],...state.data.products.filter(p=>(p.enabled&&p.groupEnabled)||p.code===item.sku).map(p=>[p.code,p.code+' · '+p.name])];
  return `<div class="line-row stocktaking-line">
    ${formField('sku','Sản phẩm',item.sku??'',{list:options,required:true})}
    ${formField('actualQty','Tồn thực tế đếm được',item.actual_qty??0,{type:'number',min:0,max:10000000,required:true})}
    ${formField('reason','Nguyên nhân chênh lệch (nếu có)',item.reason??'')}
    <button type="button" class="btn quiet quote-remove" data-business="stocktaking-line-remove" aria-label="Bỏ dòng sản phẩm">${icon('close')}</button>
  </div>`;
}
function stocktakingEditor(code) {
  const item=code?byId(state.data.stocktakings,'code',code):null;
  if (code && !item) return;
  const fields=formField('warehouse','Kho kiểm kê',item?.warehouse??defaultWarehouse(),
      {list:enabledWarehouses(item?.warehouse).map(w=>[w.code,w.name]),required:true})+
    formField('takenDate','Ngày kiểm kê',item?.taken_date??nowDate(),{type:'date',required:true})+
    formField('note','Ghi chú',item?.note??'',{type:'textarea',wide:true});
  openDialog(item?'Chỉnh sửa phiếu kiểm kê':'Lập phiếu kiểm kê',item?.code??'',
    `<div class="form-grid">${fields}</div><div class="quote-lines" id="stocktaking-lines">${(item?.lines??[{}]).map(stocktakingLine).join('')}</div>
    <div class="quote-footer">${button('Thêm dòng sản phẩm','stocktaking-add')}<span>Tồn hệ thống được ghi nhận tự động tại thời điểm lưu phiếu.</span></div>`,
    form=>{
      const data=formObject(form);
      const lines=[...form.querySelectorAll('.stocktaking-line')].map(row=>Object.fromEntries([...row.querySelectorAll('[name]')].map(field=>[field.name,field.value])));
      return save('/api/warehouse/stocktakings/save',{...data,lines,code:item?.code??'',revision:item?.revision??'',create:!item},
        item?'Đã lưu phiếu kiểm kê.':'Đã lập phiếu kiểm kê.');
    },'Lưu phiếu kiểm kê',true);
}
function stocktakingConfirmDialog(code) {
  const item=byId(state.data.stocktakings,'code',code);
  if (!item) return;
  openDialog('Xác nhận kiểm kê',code,
    `<p>Hệ thống sẽ tạo giao dịch điều chỉnh tồn kho cho các dòng có chênh lệch. Thao tác này không thể hoàn tác.</p>`,
    ()=>save('/api/warehouse/stocktakings/confirm',{code,revision:item.revision},'Đã xác nhận kiểm kê.'),'Xác nhận kiểm kê');
}
function stocktakingCancelDialog(code) {
  const item=byId(state.data.stocktakings,'code',code);
  if (!item) return;
  openDialog('Hủy phiếu kiểm kê',code,
    `<p>Phiếu kiểm kê ở trạng thái Nháp sẽ chuyển sang Đã hủy.</p>
    <div class="form-grid">${formField('reason','Lý do hủy (tùy chọn)','',{type:'textarea',wide:true})}</div>`,
    form=>save('/api/warehouse/stocktakings/cancel',{code,revision:item.revision,reason:formValue(form,'reason')},'Đã hủy phiếu kiểm kê.'),'Xác nhận hủy phiếu');
}

function renderWarehouseStock() {
  const f=screen('warehouseStock');
  if (!state.data.profile.canWarehouseFull) {
    const items=(state.data.stock??[]).filter(item=>textMatch(f.term,item.sku,item.name));
    return tableSection('Tồn kho khả dụng',items.length+' sản phẩm',
      ['SKU','Sản phẩm',['Tồn khả dụng',true],'Trạng thái'],
      items.map(item=>[cell(item.sku),cell(item.name),numberCell(item.available),td(statusBadge(uiStockStatuses[item.status],stockStatusTone(item.status)))]),
      inlineSearch('warehouseStock',f.term,'Tìm SKU hoặc tên sản phẩm'),'warehouseStock',14);
  }
  const items=(state.data.stock??[]).filter(item=>textMatch(f.term,item.sku,item.name)&&(!f.warehouse||item.warehouse===f.warehouse)&&
    (!f.category||item.category===f.category)&&(!f.status||item.status===f.status));
  const toolbar=inlineSearch('warehouseStock',f.term,'Tìm SKU hoặc tên sản phẩm')+
    inlineFilter('warehouseStock','warehouse','Kho',[['','Tất cả'],...state.data.warehouses.map(w=>[w.code,w.name])],f.warehouse)+
    inlineFilter('warehouseStock','category','Nhóm sản phẩm',[['','Tất cả'],...state.data.categories.map(c=>[c,c])],f.category)+
    inlineFilter('warehouseStock','status','Trạng thái',[['','Tất cả'],...Object.entries(uiStockStatuses)],f.status);
  return tableSection('Tồn kho theo sản phẩm',items.length+' dòng',
    ['Kho','SKU','Sản phẩm','Nhóm',['Tồn đầu kỳ',true],['Tổng nhập',true],['Tổng xuất',true],['Tồn thực tế',true],['Đang giữ',true],
      ['Tồn khả dụng',true],['Mức tối thiểu',true],'Trạng thái','Thao tác'],
    items.map(item=>[cell(item.warehouseName),td(linkButton(item.sku,'stock-detail',item.warehouse+'|'+item.sku)),cell(item.name),cell(item.category),
      numberCell(item.openingQty),numberCell(item.totalIn),numberCell(item.totalOut),numberCell(item.actualQty),numberCell(item.held),
      numberCell(item.available),numberCell(item.minQty),td(statusBadge(uiStockStatuses[item.status],stockStatusTone(item.status))),
      actionCell(isWarehouseOps()&&button('Mức tối thiểu','stock-min-level',item.warehouse+'|'+item.sku))
    ]),toolbar,'warehouseStock',14,isWarehouseOps()?button('Nhập tồn đầu kỳ','opening-balance-new','',true):'');
}
function stockDetail(key) {
  const [warehouse,sku]=key.split('|');
  const item=(state.data.stock??[]).find(row=>row.warehouse===warehouse&&row.sku===sku);
  if (!item||!item.category) return;
  const movements=(state.data.stockMovements??[]).filter(m=>m.warehouse===warehouse&&m.sku===sku).slice(0,50);
  openDialog(item.name,item.sku+' · '+item.warehouseName,
    detailFields([['Nhóm sản phẩm',item.category],['Đơn vị tính',item.unit],['Tồn đầu kỳ',nf.format(item.openingQty)],
      ['Tổng nhập',nf.format(item.totalIn)],['Tổng xuất',nf.format(item.totalOut)],['Tồn thực tế',nf.format(item.actualQty)],
      ['Đang giữ',nf.format(item.held)],['Tồn khả dụng',nf.format(item.available)],
      ['Mức tồn tối thiểu',item.minQty?nf.format(item.minQty):'Chưa thiết lập'],['Số ngày coi là tồn lâu',nf.format(item.staleDays)],
      ['Lần xuất gần nhất',item.lastOutAt?dateLabel(item.lastOutAt.slice(0,10)):'Chưa từng xuất'],
      ['Giá vốn bình quân',item.avgCost!=null?showMoney(item.avgCost):'Chưa đủ dữ liệu'],
      ['Giá trị tồn',item.value!=null?showMoney(item.value):'Chưa đủ dữ liệu'],['Trạng thái',uiStockStatuses[item.status]]])+
    `<section class="dialog-subsection"><h3>Lịch sử biến động gần đây</h3>
      ${movements.length?gridTable(['Thời gian','Loại','Chiều',['Số lượng',true],'Người thực hiện'],
        movements.map(m=>[cell(fullTimestamp(m.at)),cell(uiMovementReasons[m.reason]??m.reason),cell(m.direction==='in'?'Nhập':'Xuất'),numberCell(m.qty),cell(m.actor)])):
        emptyTable('Chưa có biến động.')}</section>`+
    (isWarehouseOps()?`<div class="row-actions">${button('Thiết lập mức tối thiểu','stock-min-level',key,true)}</div>`:''),
    null,undefined,true);
}
function stockMinLevelDialog(key) {
  const [warehouse,sku]=key.split('|');
  const item=(state.data.stock??[]).find(row=>row.warehouse===warehouse&&row.sku===sku);
  openDialog('Thiết lập mức tồn tối thiểu',sku+' · '+warehouseName(warehouse),
    `<div class="form-grid">
      ${formField('minQty','Mức tồn tối thiểu',item?.minQty??0,{type:'number',min:0,max:10000000,required:true})}
      ${formField('staleDays','Số ngày coi là tồn lâu',item?.staleDays??90,{type:'number',min:1,max:3650,required:true})}
    </div>`,
    form=>save('/api/warehouse/min-levels/save',{warehouse,sku,...formObject(form)},'Đã lưu mức tồn tối thiểu.'),'Lưu thiết lập');
}
function openingBalanceLine() {
  const options=[['','Chọn sản phẩm'],...state.data.products.filter(p=>p.enabled&&p.groupEnabled).map(p=>[p.code,p.code+' · '+p.name])];
  return `<div class="line-row opening-line">
    ${formField('sku','Sản phẩm','',{list:options,required:true})}
    ${formField('qty','Số lượng',1,{type:'number',min:1,max:10000000,required:true})}
    ${formField('unitCost','Giá vốn (VND, tùy chọn)','',{type:'number',min:0,max:100000000})}
    <button type="button" class="btn quiet quote-remove" data-business="opening-line-remove" aria-label="Bỏ dòng sản phẩm">${icon('close')}</button>
  </div>`;
}
function openingBalanceDialog() {
  openDialog('Nhập tồn đầu kỳ','Ghi nhận một lần cho mỗi sản phẩm trong một kho. Dùng Kiểm kê nếu cần điều chỉnh sau này.',
    `<div class="form-grid">
      ${formField('warehouse','Kho',defaultWarehouse(),{list:enabledWarehouses().map(w=>[w.code,w.name]),required:true})}
      ${formField('asOfDate','Ngày ghi nhận',nowDate(),{type:'date',required:true})}
    </div>
    <div class="quote-lines" id="opening-lines">${openingBalanceLine()}</div>
    <div class="quote-footer">${button('Thêm dòng sản phẩm','opening-add')}<span></span></div>`,
    form=>{
      const data=formObject(form);
      const lines=[...form.querySelectorAll('.opening-line')].map(row=>Object.fromEntries([...row.querySelectorAll('[name]')].map(field=>[field.name,field.value])));
      return save('/api/warehouse/opening-balance/save',{...data,lines},'Đã ghi nhận tồn đầu kỳ.');
    },'Ghi nhận tồn đầu kỳ',true);
}

const uiOpeningImportStatuses={valid:'Hợp lệ',invalid_sku:'SKU không hợp lệ',unknown_sku:'SKU không tồn tại',duplicate_sku:'Trùng SKU trong tệp',
  already_exists:'Đã có tồn đầu kỳ',invalid_qty:'Số lượng không hợp lệ',invalid_cost:'Đơn giá vốn không hợp lệ'};
const openingImportStatusTone=status=>status==='valid'?'':'warn';
function whUploadOptions() {
  const f=screen('warehouseImport');
  const warehouse=f.warehouse||defaultWarehouse();
  const asOfDate=f.asOfDate||nowDate();
  return {slot:'whUpload',
    buildPath:kind=>'/api/warehouse/opening-import/'+kind+'?warehouse='+encodeURIComponent(warehouse)+'&asOfDate='+encodeURIComponent(asOfDate),
    successMessage:result=>'Đã nhập '+result.valid+'/'+result.total+' dòng tồn đầu kỳ. Tồn kho đã cập nhật.'};
}
function whImportDetail(id) {
  const record=byId(state.data.warehouseImports,'id',id);
  if (!record) return;
  openDialog('Chi tiết lần import',record.filename,
    detailFields([['Kho',warehouseName(record.warehouse)],['Ngày chốt tồn đầu kỳ',dateLabel(record.as_of_date)],
      ['Thời gian lưu',fullTimestamp(record.created_at)],['Người nhập',record.operator],
      ['Tổng số dòng trong tệp',nf.format(record.total_rows)],['Số dòng hợp lệ đã nhập',nf.format(record.valid_rows)]]));
}
function renderWarehouseImport() {
  const upload=state.whUpload??(state.whUpload={});
  const summary=upload.summary;
  const history=state.data.warehouseImports??[];
  const f=screen('warehouseImport');
  if (!f.warehouse) f.warehouse=defaultWarehouse();
  if (!f.asOfDate) f.asOfDate=nowDate();
  const rows=summary?.rows??[];
  const visibleRows=f.onlyIssues?rows.filter(row=>row.status!=='valid'):rows;
  return `<div class="import-grid">
    <section class="panel import-main">
      <h2>Tồn kho ban đầu</h2><p>Mỗi dòng là một SKU đã có trong danh mục sản phẩm. SKU chưa có trong danh mục sẽ bị báo lỗi, không tự tạo sản phẩm mới.</p>
      <div class="form-grid">
        ${inlineFilter('warehouseImport','warehouse','Kho',enabledWarehouses(f.warehouse).map(w=>[w.code,w.name]),f.warehouse)}
        ${filterDate('warehouseImport','asOfDate','Ngày chốt tồn đầu kỳ',f.asOfDate)}
      </div>
      <label class="dropzone" id="wh-dropzone" for="wh-opening-file">${icon('upload')}<strong>${html(upload.file?.name??'Chọn hoặc kéo tệp Excel hoặc CSV vào đây')}</strong>
        <span>${upload.file?nf.format(upload.file.size)+' byte':'XLSX hoặc CSV UTF-8 · Tối đa 1 MB và 500 dòng'}</span>
        <input class="visually-hidden" type="file" id="wh-opening-file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ${upload.busy?'disabled':''}></label>
      <div class="import-actions">
        <button type="button" class="btn" data-business="wh-validate-file" ${!upload.file||upload.busy?'disabled':''}>${icon('check')} ${upload.busy==='validate'?'Đang kiểm tra…':'Kiểm tra tệp'}</button>
        <button type="button" class="btn primary" data-business="wh-commit-file" ${!summary||summary.needsFix||upload.busy||!upload.file||upload.error?'disabled':''}>${icon('upload')} ${upload.busy==='commit'?'Đang lưu…':'Xác nhận import'}</button>
        ${upload.file?'<button type="button" class="btn quiet" data-business="wh-clear-file" '+(upload.busy?'disabled':'')+'>Bỏ chọn</button>':''}
      </div>
      ${upload.message?`<p class="feedback" role="status">${html(upload.message)}</p>`:''}
      ${upload.error?`<div class="feedback error" role="alert"><strong>${html(upload.error.message)}</strong>
        ${upload.error.details?.length?'<ul>'+upload.error.details.map(message=>'<li>'+html(message)+'</li>').join('')+'</ul>':''}
        </div>`:
        summary?(summary.needsFix?`<div class="feedback error" role="alert">
          <strong>${nf.format(summary.total)} dòng dữ liệu · ${nf.format(summary.valid)} hợp lệ · ${nf.format(summary.needsFix)} dòng cần sửa.</strong>
          <p>Xem chi tiết từng dòng trong bảng xem trước bên dưới. Hãy sửa tệp nguồn rồi chọn lại tệp để kiểm tra lại.</p>
        </div>`:`<p class="feedback" role="status">${nf.format(summary.total)} dòng dữ liệu, tất cả đã hợp lệ. Bạn có thể xác nhận import.</p>`):''}
    </section>
    <aside class="panel import-notes">
      <h2>Định dạng chuẩn</h2>
      <ul>
        <li>Cột bắt buộc: <code>SKU</code>, <code>SoLuongTonBanDau</code>. Cột <code>TenSanPham</code>, <code>DonViTinh</code> chỉ để đối chiếu, không dùng để liên kết.</li>
        <li><code>DonGiaVon</code> và <code>GhiChu</code> tùy chọn.</li>
        <li>SKU phải có sẵn trong danh mục sản phẩm, đang hoạt động. Hệ thống không tự tạo sản phẩm mới từ tệp.</li>
        <li>Mỗi SKU chỉ nhập tồn đầu kỳ một lần cho mỗi kho. SKU đã có tồn đầu kỳ cần dùng Kiểm kê để điều chỉnh.</li>
        <li>Số lượng tồn ban đầu phải là số nguyên dương. Tối đa 500 dòng mỗi lần import.</li>
      </ul>
      <a class="btn" href="/templates/ton-kho-mau.csv" download>${icon('download')} Tải tệp CSV mẫu</a> <a class="btn" href="/templates/ton-kho-mau.xlsx" download>${icon('download')} Tải mẫu Excel</a>
    </aside>
  </div>
  ${summary?`<section class="panel table-panel"><div class="panel-head"><div><h2>Xem trước dữ liệu</h2><p>${nf.format(summary.total)} dòng trong tệp</p></div></div>
    <div class="pills"><span class="badge">${nf.format(summary.valid)}/${nf.format(summary.total)} dòng hợp lệ</span></div>
    <div class="table-tools">${inlineFilter('warehouseImport','onlyIssues','Hiển thị',[['','Tất cả dòng'],['1','Chỉ xem dòng lỗi']],f.onlyIssues)}</div>
    ${visibleRows.length?gridTable(
      ['Số dòng','SKU','Sản phẩm',['Số lượng',true],['Đơn giá vốn',true],'Kết quả kiểm tra'],
      visibleRows.map(row=>[
        numberCell(row.line),cell(row.sku),cell(row.name),row.qty!=null?numberCell(row.qty):cell('—'),row.unitCost!=null?moneyCell(row.unitCost):cell('—'),
        td(statusBadge(uiOpeningImportStatuses[row.status]??row.status,openingImportStatusTone(row.status))+(row.message?`<div class="import-row-message">${html(row.message)}</div>`:''))
      ])
    ):emptyTable('Không có dòng nào khớp bộ lọc.')}
    </section>`:''}
  <section class="panel table-panel"><div class="panel-head"><div><h2>Lịch sử import</h2><p>${history.length} lần import gần nhất</p></div>
    ${importToggleButton('warehouseImport')}</div>
    ${history.length?gridTable(['Tệp','Kho','Ngày chốt','Thời gian lưu','Người nhập',['Số dòng hợp lệ',true]],
      history.map(record=>[td(linkButton(record.filename,'wh-import-detail',record.id)),cell(warehouseName(record.warehouse)),cell(dateLabel(record.as_of_date)),
        cell(fullTimestamp(record.created_at)),cell(record.operator),td(nf.format(record.valid_rows)+'/'+nf.format(record.total_rows),'num')])):
      emptyTable('Chưa có lần import nào.')}
  </section>`+
  (f.showImport?importWidget('importOpeningBatch'):'');
}

const warehouseAlertColumns=['Kho','SKU','Sản phẩm',['Tồn thực tế',true],['Mức tối thiểu',true],'Thao tác'];
const warehouseStaleColumns=['Kho','SKU','Sản phẩm',['Tồn thực tế',true],'Lần xuất gần nhất','Thao tác'];
function alertRow(item,isStale) {
  return [cell(item.warehouseName),cell(item.sku),cell(item.name),numberCell(item.actualQty),
    isStale?cell(item.lastOutAt?dateLabel(item.lastOutAt.slice(0,10)):'Chưa từng xuất'):numberCell(item.minQty),
    actionCell(isWarehouseOps()&&button('Mức tối thiểu','stock-min-level',item.warehouse+'|'+item.sku),
      button('Xem chi tiết','stock-detail',item.warehouse+'|'+item.sku))];
}
function renderWarehouseAlerts() {
  const stock=state.data.stock??[];
  const out=stock.filter(s=>s.status==='out'), low=stock.filter(s=>s.status==='low'), stale=stock.filter(s=>s.status==='stale');
  return metricStrip([['Hết hàng',nf.format(out.length)],['Dưới mức tối thiểu',nf.format(low.length)],['Tồn lâu',nf.format(stale.length)]])+
    tableSection('Sản phẩm hết hàng',out.length+' sản phẩm',warehouseAlertColumns,out.map(item=>alertRow(item,false)),'','',8)+
    tableSection('Sản phẩm dưới mức tồn tối thiểu',low.length+' sản phẩm',warehouseAlertColumns,low.map(item=>alertRow(item,false)),'','',8)+
    tableSection('Sản phẩm tồn lâu, chưa phát sinh xuất kho',stale.length+' sản phẩm',warehouseStaleColumns,stale.map(item=>alertRow(item,true)),'','',8);
}

function warehouseDashboardFilters() {
  const f=screen('warehouseDashboard');
  if (!f.start) { f.start=nowDate().slice(0,8)+'01'; f.end=nowDate(); }
  return f;
}
function demoStatusCard() {
  if (!isWarehouseOps()) return '';
  const batch=state.data.warehouseDemoBatch;
  return `<section class="panel report-toolbar"><div>
      <strong>${batch?'Đang có dữ liệu demo kho':'Chưa có dữ liệu demo kho'}</strong>
      <p>${batch?'Tạo lúc '+fullTimestamp(batch.created_at)+' bởi '+html(batch.created_by)+'. Dữ liệu demo không gắn với đơn hàng bán thật và không ảnh hưởng dữ liệu thật.':
        'Tạo một bộ dữ liệu mô phỏng (nhà cung cấp, phiếu nhập, phiếu xuất) để trình diễn phân hệ kho khi chưa có dữ liệu thật. Xóa được bất cứ lúc nào.'}</p>
    </div>${batch?button('Xóa dữ liệu demo','demo-clear','',true):button('Tạo dữ liệu demo mới','demo-generate','',true)}</section>`;
}
function demoGenerateDialog() {
  openDialog('Tạo dữ liệu demo kho','Chỉ dùng SKU đã có trong danh mục sản phẩm',
    `<p>Hệ thống sẽ tạo một nhà cung cấp và một số phiếu nhập/xuất đánh dấu "Demo", không gắn với đơn hàng bán thật. Có thể xóa sạch bất cứ lúc nào mà không ảnh hưởng dữ liệu thật.</p>`,
    ()=>save('/api/warehouse/demo/generate',{},'Đã tạo dữ liệu demo kho.'),'Tạo dữ liệu demo');
}
function demoClearDialog() {
  openDialog('Xóa dữ liệu demo kho','Không thể hoàn tác',
    `<p>Toàn bộ nhà cung cấp, phiếu nhập, phiếu xuất và mức tồn tối thiểu thuộc đợt dữ liệu demo hiện tại sẽ bị xóa. Dữ liệu thật không bị ảnh hưởng.</p>`,
    ()=>save('/api/warehouse/demo/clear',{},'Đã xóa dữ liệu demo kho.'),'Xóa dữ liệu demo');
}
function renderWarehouseDashboard() {
  const f=warehouseDashboardFilters();
  const stock=state.data.stock??[];
  const totalSkus=new Set(stock.map(s=>s.sku)).size;
  const totalQty=stock.reduce((sum,s)=>sum+s.actualQty,0);
  const totalValue=stock.reduce((sum,s)=>sum+(s.value??0),0);
  const hasAnyValue=stock.some(s=>s.value!=null);
  const outCount=stock.filter(s=>s.status==='out').length;
  const lowCount=stock.filter(s=>s.status==='low').length;
  const staleCount=stock.filter(s=>s.status==='stale').length;
  const receipts=(state.data.goodsReceipts??[]).filter(r=>r.status==='confirmed'&&r.received_date>=f.start&&r.received_date<=f.end);
  const issues=(state.data.goodsIssues??[]).filter(item=>item.status==='confirmed'&&item.issued_date>=f.start&&item.issued_date<=f.end);
  const movements=(state.data.stockMovements??[]).filter(m=>m.at.slice(0,10)>=f.start&&m.at.slice(0,10)<=f.end&&m.reason!=='opening_balance');
  const byMonthIn=new Map(), byMonthOut=new Map();
  for (const m of movements) {
    const map=m.direction==='in'?byMonthIn:byMonthOut;
    const key=m.at.slice(0,7);
    map.set(key,(map.get(key)??0)+m.qty);
  }
  const months=[...new Set([...byMonthIn.keys(),...byMonthOut.keys()])].sort();
  const bySku=new Map();
  for (const s of stock) {
    const row=bySku.get(s.sku);
    if (row) { row.actualQty+=s.actualQty; row.totalOut+=s.totalOut; }
    else bySku.set(s.sku,{sku:s.sku,name:s.name,actualQty:s.actualQty,totalOut:s.totalOut});
  }
  const skuRows=[...bySku.values()];
  const stockRanked=[...skuRows].sort((a,b)=>b.actualQty-a.actualQty);
  const outRanked=skuRows.filter(s=>s.totalOut>0).sort((a,b)=>b.totalOut-a.totalOut);
  const stockLimit=stockRanked.length>=10?10:5;
  const outLimit=outRanked.length>=10?10:5;
  const topStock=stockRanked.slice(0,stockLimit);
  const topOut=outRanked.slice(0,outLimit);
  const toolbar=`<section class="panel report-toolbar"><div><strong>Khoảng thời gian xem số phiếu và biểu đồ nhập – xuất</strong></div>
    <div class="row-actions">${filterDate('warehouseDashboard','start','Từ ngày',f.start)}${filterDate('warehouseDashboard','end','Đến ngày',f.end)}</div></section>`;
  return demoStatusCard()+toolbar+`<div class="kpi-grid" aria-label="Các chỉ số kho">
    ${kpiCard('Tổng SKU đang quản lý','box',nf.format(totalSkus),'','Số SKU có hoạt động nhập, xuất hoặc tồn đầu kỳ',undefined,undefined,false,totalSkus)}
    ${kpiCard('Tổng tồn thực tế','box',nf.format(totalQty),'','Tổng số lượng tồn tại tất cả các kho',undefined,undefined,false,totalQty)}
    ${kpiCard('Tổng giá trị tồn kho','money',hasAnyValue?showMoney(totalValue):'—','',hasAnyValue?'Chỉ tính các SKU có dữ liệu giá vốn':'Chưa có dữ liệu giá vốn')}
    ${kpiCard('SKU sắp hết hàng','box',nf.format(outCount),'','Tồn thực tế bằng 0',undefined,undefined,false,outCount)}
    ${kpiCard('SKU dưới mức tối thiểu','box',nf.format(lowCount),'','Dưới mức tồn tối thiểu đã thiết lập',undefined,undefined,false,lowCount)}
    ${kpiCard('SKU tồn lâu','box',nf.format(staleCount),'','Không phát sinh xuất kho trong ngưỡng đã thiết lập',undefined,undefined,false,staleCount)}
    ${kpiCard('Phiếu nhập trong kỳ','box',nf.format(receipts.length),'','Phiếu đã xác nhận trong khoảng thời gian chọn',undefined,undefined,false,receipts.length)}
    ${kpiCard('Phiếu xuất trong kỳ','box',nf.format(issues.length),'','Phiếu đã xác nhận trong khoảng thời gian chọn',undefined,undefined,false,issues.length)}
  </div>`+
  barList('Nhập kho theo tháng','Số lượng nhập đã xác nhận',months.map(m=>({label:monthCaption(m),value:byMonthIn.get(m)??0})))+
  barList('Xuất kho theo tháng','Số lượng xuất đã xác nhận',months.map(m=>({label:monthCaption(m),value:byMonthOut.get(m)??0})))+
  donutChart(stock,{mode:'sum',groupBy:s=>s.category,valueFor:s=>s.actualQty,
    title:'Cơ cấu tồn kho theo nhóm sản phẩm',caption:'Theo số lượng tồn thực tế',
    emptyMessage:'Chưa có dữ liệu tồn kho.',centerLabel:'Tổng tồn kho',filterKey:'none',
    palette:warehouseGroupPalette,legendLabel:'Tồn thực tế và tỷ lệ theo nhóm sản phẩm',arcLabels:true,richTooltip:true})+
  barList(stockLimit===10?'Top 10 sản phẩm tồn cao':'Top 5 sản phẩm tồn cao','Theo tồn thực tế',topStock.map(s=>({label:s.sku+' · '+s.name,value:s.actualQty})),'wide')+
  barList(outLimit===10?'Top 10 sản phẩm xuất nhiều':'Top 5 sản phẩm xuất nhiều','Theo tổng số lượng đã xuất',topOut.map(s=>({label:s.sku+' · '+s.name,value:s.totalOut})),'wide');
}

const warehouseReportTypes=[
  ['nxt','Nhập – Xuất – Tồn theo SKU'],['group','Tồn kho theo nhóm sản phẩm'],['stale','Hàng tồn lâu'],
  ['topin','Sản phẩm nhập nhiều'],['topout','Sản phẩm xuất nhiều'],['movements','Lịch sử biến động kho']
];
function warehouseReportData() {
  const key=screen('warehouseReports').type??'nxt';
  const stock=state.data.stock??[];
  let table=[];
  if (key==='nxt') table=[['Kho','SKU','Sản phẩm','Tồn đầu kỳ','Tổng nhập','Tổng xuất','Tồn thực tế','Đang giữ','Tồn khả dụng'],
    ...stock.map(r=>[r.warehouseName,r.sku,r.name,r.openingQty,r.totalIn,r.totalOut,r.actualQty,r.held,r.available])];
  if (key==='group') {
    const byGroup=new Map();
    for (const r of stock) {
      const g=byGroup.get(r.category)??{qty:0,value:0,hasValue:false};
      g.qty+=r.actualQty;
      if (r.value!=null) { g.value+=r.value; g.hasValue=true; }
      byGroup.set(r.category,g);
    }
    table=[['Nhóm sản phẩm','Tổng tồn thực tế','Giá trị tồn (VND)'],...[...byGroup].map(([name,g])=>[name,g.qty,g.hasValue?g.value:'—'])];
  }
  if (key==='stale') table=[['Kho','SKU','Sản phẩm','Tồn thực tế','Lần xuất gần nhất','Ngưỡng tồn lâu (ngày)'],
    ...stock.filter(r=>r.status==='stale').map(r=>[r.warehouseName,r.sku,r.name,r.actualQty,r.lastOutAt?dateLabel(r.lastOutAt.slice(0,10)):'Chưa từng xuất',r.staleDays])];
  if (key==='topin') table=[['Kho','SKU','Sản phẩm','Tổng nhập'],...[...stock].sort((a,b)=>b.totalIn-a.totalIn).slice(0,10).map(r=>[r.warehouseName,r.sku,r.name,r.totalIn])];
  if (key==='topout') table=[['Kho','SKU','Sản phẩm','Tổng xuất'],...[...stock].sort((a,b)=>b.totalOut-a.totalOut).slice(0,10).map(r=>[r.warehouseName,r.sku,r.name,r.totalOut])];
  if (key==='movements') table=[['Thời gian','Kho','SKU','Loại','Chiều','Số lượng','Người thực hiện'],
    ...(state.data.stockMovements??[]).map(m=>[fullTimestamp(m.at),m.warehouse,m.sku,uiMovementReasons[m.reason]??m.reason,m.direction==='in'?'Nhập':'Xuất',m.qty,m.actor])];
  return {key,title:warehouseReportTypes.find(([code])=>code===key)[1],table,caption:'Dữ liệu kho hiện tại'};
}
function renderWarehouseReports() {
  const data=warehouseReportData();
  const f=screen('warehouseReports');
  const toolbar=`<section class="panel report-toolbar"><div><strong>Loại báo cáo</strong>
    <p class="panel-caption">Dữ liệu xuất theo loại báo cáo đã chọn.</p></div>
    <div class="row-actions">${inlineFilter('warehouseReports','type','Báo cáo',warehouseReportTypes,data.key)}
    ${inlineFilter('warehouseReports','format','Định dạng',[['xlsx','Excel (.xlsx)'],['pdf','PDF (.pdf)'],['csv','CSV (.csv)']],f.format??'xlsx')}
    ${button('Tải báo cáo','warehouse-report-export','',true)}</div></section>`;
  return toolbar+tableSection(data.title,data.caption,data.table[0],
    data.table.slice(1).map(row=>row.map(value=>typeof value==='number'?numberCell(value):cell(value))),'','warehouse-report-preview',14);
}

function financeOrders() {
  const f=screen('finance');
  const paid=new Map();
  for (const payment of state.data.payments) {
    const list=paid.get(payment.order_code)??[];
    list.push(payment);
    paid.set(payment.order_code,list);
  }
  return getOrders(state.data.rows.filter(validSale)).map(order=>{
    const payments=paid.get(order.code)??[];
    const amount=payments.reduce((sum,item)=>sum+item.amount,0);
    const balance=order.total-amount;
    return {...order,payments,paid:amount,balance,key:balance<=0?'paid':amount>0?'partial':'unpaid'};
  }).filter(order=>(!f.start||order.date>=f.start)&&(!f.end||order.date<=f.end)&&
    (!f.branch||f.branch===order.branch)&&(!f.customer||f.customer===order.customer)&&(!f.status||f.status===order.key)&&
    textMatch(f.term,order.code,customerName(order.customer),order.customer));
}
function renderFinance() {
  const f=screen('finance');
  const orders=financeOrders();
  const sum=field=>orders.reduce((acc,row)=>acc+row[field],0);
  const toolbar=inlineSearch('finance',f.term,'Tìm đơn hoặc khách hàng')+
    inlineFilter('finance','status','Thanh toán',[['','Tất cả'],...Object.entries(uiDebtStatuses)],f.status)+
    inlineFilter('finance','branch','Chi nhánh',[['','Tất cả'],...state.data.branches.map(b=>[b.code,b.name])],f.branch)+
    inlineFilter('finance','view','Hiển thị',[['','Theo đơn hàng'],['customers','Theo khách hàng']],f.view)+
    filterDate('finance','start','Từ ngày',f.start)+filterDate('finance','end','Đến ngày',f.end);
  const totals=metricStrip([['Giá trị phải thu',...compactMoney(sum('total'))],['Đã thanh toán',...compactMoney(sum('paid'))],['Công nợ còn lại',...compactMoney(sum('balance'))]]);
  if (f.view==='customers') {
    const map=new Map();
    for (const row of orders) {
      const item=map.get(row.customer)??{customer:row.customer,total:0,paid:0,balance:0,orders:0};
      for (const field of ['total','paid','balance']) item[field]+=row[field];
      item.orders++;
      map.set(row.customer,item);
    }
    return totals+tableSection('Công nợ theo khách hàng',map.size+' khách hàng',
      ['Mã khách hàng','Khách hàng',['Đơn',true],['Phải thu',true],['Đã thu',true],['Còn lại',true]],
      [...map.values()].sort((a,b)=>b.balance-a.balance).map(row=>[cell(row.customer),td(linkButton(customerName(row.customer),'finance-customer',row.customer)),
        numberCell(row.orders),moneyCell(row.total),moneyCell(row.paid),moneyCell(row.balance)]),toolbar,'finance');
  }
  return totals+tableSection('Đối soát theo đơn hàng',orders.length+' đơn hàng',
    ['Mã đơn','Khách hàng','Ngày bán','Chi nhánh',['Phải thu',true],['Đã thu',true],['Còn lại',true],'Thanh toán','Thao tác'],
    orders.map(row=>[td(linkButton(row.code,'finance-detail',row.code)),cell(customerName(row.customer)),cell(dateLabel(row.date)),cell(branchName(row.branch)),
      moneyCell(row.total),moneyCell(row.paid),moneyCell(row.balance),td(statusBadge(uiDebtStatuses[row.key],row.key==='paid'?'':'warn')),
      actionCell(isAccounting()&&row.balance>0&&button('Ghi nhận','finance-pay',row.code))]),toolbar,'finance');
}
function financeDialog(code,record=false) {
  const order=financeOrders().find(item=>item.code===code);
  if (!order) return;
  if (record) {
    const date=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'});
    openDialog('Ghi nhận thanh toán',code+' · Còn lại '+showMoney(order.balance),
      `<div class="form-grid">${formField('amount','Số tiền (VND)',order.balance,{type:'number',min:1,max:order.balance,required:true})}
      ${formField('date','Ngày thanh toán',date>=order.date?date:order.date,{type:'date',min:order.date,required:true})}
      ${formField('method','Phương thức','transfer',{list:Object.entries(uiPaymentMethods)})}
      ${formField('note','Ghi chú','',{type:'textarea',wide:true})}</div>`,
      form=>save('/api/payments/save',{...formObject(form),order:code},'Đã ghi nhận khoản thanh toán.'),'Lưu thanh toán');
    return;
  }
  openDialog('Thanh toán · '+code,customerName(order.customer),metricStrip([
    ['Phải thu',...compactMoney(order.total)],['Đã thu',...compactMoney(order.paid)],['Còn lại',...compactMoney(order.balance)]])+
    (order.payments.length?gridTable(['Ngày','Phương thức',['Số tiền',true],'Ghi chú'],order.payments.map(item=>[
      cell(dateLabel(item.date)),cell(uiPaymentMethods[item.method]),moneyCell(item.amount),cell(item.note||'—')])):emptyTable('Chưa có khoản thanh toán.'))+
    (isAccounting()&&order.balance>0?`<div class="row-actions dialog-footer">${button('Ghi nhận thanh toán','finance-pay',code,true)}</div>`:''),
    null,undefined,true);
}

function renderAccounts() {
  const f=screen('accounts');
  const list=state.data.accounts.filter(item=>textMatch(f.term,item.username,item.name,uiRoles[item.role])&&(!f.role||item.role===f.role)&&
    (!f.enabled||String(item.enabled)===f.enabled));
  const tools=inlineSearch('accounts',f.term,'Tìm tên hoặc tài khoản')+
    inlineFilter('accounts','role','Vai trò',[['','Tất cả'],...Object.entries(uiRoles)],f.role)+
    inlineFilter('accounts','enabled','Trạng thái',[['','Tất cả'],['1','Hoạt động'],['0','Bị khóa']],f.enabled);
  return tableSection('Tài khoản nội bộ',list.length+' tài khoản',
    ['Tên đăng nhập','Họ tên','Vai trò','Trạng thái','Quyền nhập dữ liệu','Phân tích','Mật khẩu','Thao tác'],
    list.map(item=>[cell(item.username),cell(item.name),td(statusBadge(uiRoles[item.role])),
      td(statusBadge(item.enabled?'Hoạt động':'Bị khóa',item.enabled?'':'muted')),
      cell(item.role==='accounting'||item.import_allowed?'Được cấp':'—'),cell(item.role==='manager'||item.role==='sales'&&item.analyze_allowed?'Được cấp':'—'),
      td(item.passwordRequest?statusBadge('Có yêu cầu đổi','warn'):item.passwordSet?statusBadge('Đã cấp'):statusBadge('Chưa cấp','muted')),actionCell(button('Chỉnh sửa','account-edit',item.username))]),
    tools,'accounts',10,button('Thêm tài khoản','account-new','',true))+
    `<section class="panel role-panel"><h2>Quyền nghiệp vụ theo vai trò</h2><p class="panel-caption">Trạng thái tài khoản được kiểm tra phía máy chủ.</p>
    ${gridTable(['Vai trò','Phạm vi dữ liệu','Chức năng được cấp'],[
      ['Quản trị viên','Quản trị kỹ thuật','Tài khoản, danh mục, bảng giá, quy tắc RFM, nhật ký và đối soát đơn hàng'],
      ['Trưởng phòng kinh doanh','Toàn bộ khách hàng','Phân công, báo giá, tra cứu công nợ, phân tích, chạy RFM và xuất báo cáo'],
      ['Nhân viên kinh doanh','Khách hàng được phân công','Hồ sơ, báo giá, lịch sử giao dịch, phân tích và xuất dữ liệu theo phạm vi. Quyền nhập có thể cấp riêng.'],
      ['Kế toán','Dữ liệu giao dịch','Nhập Excel/CSV, tra cứu đơn hàng và ghi nhận thanh toán'],
      ['Nhân viên kho','Toàn bộ kho','Danh mục kho, nhà cung cấp, phiếu nhập/xuất/kiểm kê, tồn kho, cảnh báo và nhập dữ liệu kho từ Excel']
    ].map(row=>row.map(cell)))}</section>`;
}
function accountEditor(key) {
  const a=byId(state.data.accounts,'username',key);
  const request=a?.passwordRequest;
  const fromRecovery=request?.source==='recovery';
  const issuePassword=!a?.passwordSet || !!request;
  const fields=formField('username','Tên đăng nhập',a?.username??'',{required:true,readonly:!!a})+
    formField('name','Họ tên',a?.name??'',{required:true})+
    formField('role','Vai trò',a?.role??'sales',{list:Object.entries(uiRoles)})+
    formField('enabled','Trạng thái',a?.enabled??1,{list:[['1','Hoạt động'],['0','Bị khóa']]})+
    formField('import_allowed','Quyền nhập cho nhân viên',a?.import_allowed??0,{list:[['0','Chưa cấp'],['1','Được cấp']]})+
    formField('analyze_allowed','Quyền phân tích cho nhân viên',a?.analyze_allowed??1,{list:[['1','Được cấp'],['0','Chưa cấp']]})+
    (issuePassword?formField('password',request?'Mật khẩu tạm':'Mật khẩu ban đầu','',{type:'password',required:!a?.passwordSet,placeholder:'Từ 10 đến 100 ký tự'}):'');
  openDialog(a?'Chỉnh sửa tài khoản':'Thêm tài khoản nội bộ','Tài khoản thuộc bản demo riêng tư của Đại Kinh Bắc.',
    (request?detailFields([['Yêu cầu đổi mật khẩu',fullTimestamp(request.requested_at)],['Ghi chú',request.note]])+
      '<p class="panel-caption password-note">Nếu cấp mật khẩu tạm, người dùng cần đặt mật khẩu mới ở lần đăng nhập tiếp theo.</p>':'')+
    `<div class="form-grid">${fields}${fromRecovery?`<label class="recovery-verification"><input type="checkbox" name="identityVerified"> Tôi đã xác minh danh tính người gửi yêu cầu từ màn hình đăng nhập.</label>`:''}</div>`,async form=>{
      const data=formObject(form);
      const message=request&&data.password?'Đã cấp mật khẩu tạm.':'Đã cập nhật tài khoản.';
      await save('/api/account/save',{...data,requestId:request?.id,identityVerified:data.identityVerified==='on',create:!a,enabled:data.enabled==='1',import_allowed:data.import_allowed==='1',analyze_allowed:data.analyze_allowed==='1'},message);
    },'Lưu tài khoản');
}
function renderConfig() {
  const config=state.data.config;
  const labels={percentiles:'Ngưỡng phân vị (%)',recency:'Ngưỡng R (ngày)',frequency:'Ngưỡng F (đơn)',monetary:'Ngưỡng M (VND)'};
  return `<section class="panel settings-panel"><h2>Quy tắc chấm điểm</h2><p class="panel-caption">Thiết lập áp dụng cho các lần chạy tiếp theo. Mỗi chỉ số được chấm từ 1 đến 5 điểm.</p>
    <form id="rfm-config"><div class="form-grid">
      ${formField('method','Phương pháp',config.method,{list:[['fixed','Ngưỡng cố định'],['quantile','Phân vị trên tập khách hàng']]})}
      <div></div>${formField('riskDays','Có nguy cơ sau (ngày)',config.riskDays,{type:'number',min:1,max:1000,required:true})}
      ${formField('lostDays','Đã rời bỏ sau (ngày)',config.lostDays,{type:'number',min:2,max:3650,required:true})}</div>
      ${Object.entries(labels).map(([key,label])=>`<fieldset class="threshold-set"><legend>${label}</legend>
        ${config[key].map((value,i)=>formField(key+i,'Mốc '+(i+1),value,{type:'number',min:0,required:true})).join('')}</fieldset>`).join('')}
      <p class="form-error" role="alert" hidden></p><button class="btn primary" type="submit">Lưu quy tắc</button></form>
    </section>`;
}
function renderAudit() {
  const f=screen('audit');
  const entries=state.data.audit.filter(item=>textMatch(f.term,item.actor,item.action,item.target,item.note));
  const logs=tableSection('Thay đổi gần đây',entries.length+' sự kiện',
    ['Thời gian','Tài khoản','Hoạt động','Đối tượng','Chi tiết'],
    entries.map(item=>[cell(fullTimestamp(item.at)),cell(item.actor),cell(item.action),cell(item.target),td(`<span class="truncate-cell" title="${html(item.note)}">${html(item.note||'—')}</span>`)]),
    inlineSearch('audit',f.term,'Tìm tài khoản hoặc hoạt động'),'audit');
  return logs+tableSection('Lịch sử nhập dữ liệu','Nhật ký xác nhận nhập',
    ['Thời gian','Tệp','Người nhập',['Số dòng',true],['Số đơn',true]],
    state.data.batches.map(item=>[cell(fullTimestamp(item.date)),cell(item.filename),cell(item.operator),numberCell(item.lines),numberCell(item.orders)]),'','audit-history');
}

function analysisRows() {
  const f=state.filters;
  return scopedRows(f.start,f.end).filter(validSale);
}
function aggregateBy(rows,key) {
  const map=new Map();
  for (const row of rows) {
    const target=key(row);
    const bucket=map.get(target)??{key:target,revenue:0,units:0,orders:new Set(),last:row.date};
    bucket.revenue+=valueOf(row);
    bucket.units+=row.qty;
    bucket.orders.add(row.order);
    if (row.date>bucket.last) bucket.last=row.date;
    map.set(target,bucket);
  }
  return [...map.values()].map(item=>({...item,count:item.orders.size})).sort((a,b)=>b.revenue-a.revenue||b.count-a.count);
}
// Công thức dùng chung cho mọi màn hình: khách mua lặp lại = khách có từ 2 mã đơn hàng hợp lệ trở lên trong kỳ.
// byCustomer phải đến từ aggregateBy(rows, row=>row.customer) trên cùng tập rows đã lọc hợp lệ + theo kỳ/bộ lọc
// đang xem, để số liệu khớp giữa Tổng quan khách hàng và Phân tích hành vi mua hàng B2B khi dùng cùng bộ lọc.
function repeatStatsFromCustomers(byCustomer) {
  const total=byCustomer.length;
  const repeat=byCustomer.filter(c=>c.count>=2).length;
  return {total,oneTime:total-repeat,repeat,rate:total?repeat/total*100:0};
}
function repeatPurchaseStats(rows) {
  return repeatStatsFromCustomers(aggregateBy(rows,row=>row.customer));
}
const repeatRateFormula='Tỷ lệ mua lặp lại (%) = (Số khách hàng có từ 2 đơn hàng hợp lệ trở lên trong kỳ ÷ Tổng số khách hàng có ít nhất 1 đơn hàng hợp lệ trong kỳ) × 100. Không tính đơn bị hủy hoặc không hợp lệ.';
function paintRanking(items,identify,field='revenue',click='',unit='đơn',colorBy) {
  const source=items.slice(0,6);
  const max=Math.max(1,...source.map(item=>item[field]));
  return source.length?`<div class="ranking">${source.map(item=>{
    const title=identify(item.key);
    const amount=field==='revenue'?showMoney(item[field]):nf.format(item[field])+' '+unit;
    const fillStyle=colorBy?`;--fill:${colorBy(item)}`:'';
    return `<div class="ranking-entry"><div><span>${click?linkButton(title,click,item.key):html(title)}</span><strong>${amount}</strong></div>
      <i aria-hidden="true" style="--length:${item[field]*100/max}%${fillStyle}"></i></div>`;
  }).join('')}</div>`:emptyTable();
}
function transactionsTable(rows) {
  const key='analytics';
  const f=screen(key);
  const orders=getOrders(rows);
  const needle=(f.term??'').trim().toLocaleLowerCase('vi');
  const filtered=orders.filter(order=>!needle||[order.code,order.customer,customerName(order.customer)].some(text=>text?.toLocaleLowerCase('vi').includes(needle)));
  return tableSection('Chi tiết giao dịch bán hàng',nf.format(filtered.length)+' đơn trong kết quả',
    ['Mã đơn','Ngày bán','Khách hàng','Chi nhánh',['Doanh thu',true]],
    filtered.map(order=>[
      td(`<button type="button" class="link-button" data-order="${html(order.code)}">${html(order.code)}</button>`),
      cell(dateLabel(order.date)),cell(customerName(order.customer)),cell(branchName(order.branch)),moneyCell(order.total)
    ]),
    inlineSearch(key,f.term??'','Tìm mã đơn hoặc khách hàng'),key,12);
}
function renderAnalytics() {
  const f=state.filters;
  const rows=analysisRows();
  const metrics=measure(rows);
  const months=monthTokensBetween(f.start,f.end);
  const startPartial=Number(f.start.slice(8,10))!==1;
  const endDay=Number(f.end.slice(8,10));
  const endMax=new Date(Date.UTC(Number(f.end.slice(0,4)),Number(f.end.slice(5,7)),0)).getUTCDate();
  const endPartial=endDay!==endMax;
  const avgMonthly=months.length?metrics.revenue/months.length:0;
  const monthlyCaption=nf.format(months.length)+' tháng'+(startPartial||endPartial?' (kỳ lọc có tháng chưa trọn vẹn)':'');

  const allDateRows=scopedRows('2000-01-01','2099-12-31').filter(validSale);
  const monthlyMap=monthlyRevenueMap(allDateRows);
  const completeMonths=months.filter(token=>{
    const y=Number(token.slice(0,4)),m=Number(token.slice(5,7));
    const lastDay=new Date(Date.UTC(y,m,0)).getUTCDate();
    return token+'-01'>=f.start && token+'-'+String(lastDay).padStart(2,'0')<=f.end;
  });
  const baseMonth=completeMonths.at(-1)??null;
  function growthInfo(offset) {
    if (!baseMonth) return {value:null,label:'Không có tháng trọn vẹn trong kỳ lọc.'};
    const compareToken=addMonths(baseMonth,offset);
    const base=monthlyMap.get(baseMonth)??0;
    const compare=monthlyMap.has(compareToken)?monthlyMap.get(compareToken):null;
    const label=monthCaption(baseMonth)+' so với '+monthCaption(compareToken);
    if (compare===null||compare===0) return {value:null,label};
    return {value:(base-compare)/compare*100,label};
  }
  const mom=growthInfo(-1);
  const yoy=growthInfo(-12);
  const byBranch=aggregateBy(rows,row=>row.branch);

  return filters()+`<div class="kpi-grid" aria-label="Các chỉ số doanh thu">
    ${kpiCard('Tổng doanh thu','money',...compactMoney(metrics.revenue),showMoney(metrics.revenue))}
    ${kpiCard('Doanh thu trung bình tháng','calendar',...compactMoney(avgMonthly),showMoney(avgMonthly),undefined,monthlyCaption)}
    ${growthKpiCard('Tăng trưởng MoM','repeat',mom)}
    ${growthKpiCard('Tăng trưởng YoY','repeat',yoy)}
    ${kpiCard('Giá trị trung bình đơn hàng','money',...compactMoney(metrics.aov),showMoney(metrics.aov))}
    ${kpiCard('Tổng số đơn hàng','orders',nf.format(metrics.orders),'','',undefined,undefined,false,metrics.orders)}
  </div>
  <div class="charts">${trendChart(rows,false,null,{groupKey:'revenueGroupBy',allowDay:true,zoomable:true})}${yearComparisonChart(monthlyMap,months,f)}</div>
  ${growthRateChart(monthlyMap,months)}
  <div class="pair-grid">
    <section class="panel"><div class="panel-head"><div><h2>Doanh thu theo nhân viên kinh doanh</h2><p>Theo người bán được ghi nhận ở giao dịch</p></div></div>
      <p class="empty">Chưa có dữ liệu nhân viên bán.</p></section>
    <section class="panel"><div class="panel-head"><div><h2>Doanh thu theo chi nhánh</h2><p>Sắp xếp từ cao xuống thấp</p></div></div>
      ${paintRanking(byBranch,branchName,'revenue')}</section>
  </div>
  ${transactionsTable(rows)}`;
}

function productScopedRows(from,through) {
  const f=state.filters,pf=state.productFilters;
  return state.data.rows.filter(row=>row.date>=from&&row.date<=through&&
    (!f.branch||row.branch===f.branch)&&
    (!pf.sku||row.sku===pf.sku)&&
    (!pf.product||(pf.product==='__unassigned__'?!state.products.get(row.sku)?.productCode:state.products.get(row.sku)?.productCode===pf.product))&&
    (!pf.group||state.products.get(row.sku)?.category===pf.group));
}
function productAggregate(rows) {
  const map=new Map();
  for (const row of rows) {
    const info=state.products.get(row.sku);
    const key=info?.productCode??('sku:'+row.sku);
    const bucket=map.get(key)??{key,name:info?.productName??info?.name??row.sku,unit:info?.unit??'',category:info?.category??'Khác',revenue:0,units:0,orders:new Set(),skus:new Set()};
    bucket.revenue+=valueOf(row);
    bucket.units+=row.qty;
    bucket.orders.add(row.order);
    bucket.skus.add(row.sku);
    map.set(key,bucket);
  }
  return [...map.values()].map(item=>({...item,count:item.orders.size,skuCount:item.skus.size}));
}
function skuAggregate(rows) {
  const map=new Map();
  for (const row of rows) {
    const info=state.products.get(row.sku);
    const bucket=map.get(row.sku)??{key:row.sku,name:info?.name??row.sku,unit:info?.unit??'',revenue:0,units:0,orders:new Set()};
    bucket.revenue+=valueOf(row);
    bucket.units+=row.qty;
    bucket.orders.add(row.order);
    map.set(row.sku,bucket);
  }
  return [...map.values()].map(item=>({...item,count:item.orders.size}));
}
function productBreadcrumb() {
  const pf=state.productFilters;
  const crumbs=[{label:'Tất cả nhóm'}];
  if (pf.group) crumbs.push({label:pf.group});
  if (pf.product) crumbs.push({label:pf.product==='__unassigned__'?'Chưa gán sản phẩm':(byId(state.data.productLines,'code',pf.product)?.name??pf.product)});
  if (pf.sku) crumbs.push({label:pf.sku});
  return `<nav class="breadcrumb-trail" aria-label="Đường dẫn phân tích sản phẩm">${crumbs.map((c,i)=>
    i===crumbs.length-1 ? `<span aria-current="page">${html(c.label)}</span>`
    : `<button type="button" class="link-button" data-business="product-crumb" data-key="${i}">${html(c.label)}</button><span aria-hidden="true"> › </span>`
  ).join('')}</nav>`;
}
function productFilterBar() {
  const f=state.filters,pf=state.productFilters;
  const period=[['year','Từ đầu năm'],['quarter','Quý hiện tại'],['month','Tháng hiện tại'],['all','Toàn bộ thời gian'],['custom','Chọn ngày']];
  const dateField=(id,label,value)=>`<label class="date-input" for="${id}">${label}<input type="date" id="${id}" value="${html(value)}" min="2000-01-01" max="2099-12-31"></label>`;
  const groupOptions=[['','Tất cả nhóm'],...state.data.groups.filter(g=>g.enabled).map(g=>[g.name,g.name])];
  const linesInGroup=state.data.productLines.filter(p=>p.enabled&&(!pf.group||p.groupName===pf.group));
  const productOptions=[['','Tất cả sản phẩm'],['__unassigned__','Chưa gán sản phẩm'],...linesInGroup.map(p=>[p.code,p.name+' · '+p.code])];
  const skusInScope=state.data.products.filter(sku=>
    (!pf.group||sku.category===pf.group)&&
    (!pf.product||(pf.product==='__unassigned__'?!sku.productCode:sku.productCode===pf.product)));
  const skuOptions=[['','Tất cả mã hàng'],...skusInScope.map(s=>[s.code,s.code+' · '+s.name])];
  const unitsInScope=[...new Set(productScopedRows(f.start,f.end).filter(validSale).map(row=>state.products.get(row.sku)?.unit).filter(Boolean))];
  const activeUnitOption=pf.unit||unitsInScope[0]||'';
  return `<section class="filter-bar" aria-label="Bộ lọc phân tích sản phẩm">
    <span class="filter-label">${icon('filter')} Bộ lọc</span>
    ${select('pfilter-range','Khoảng thời gian',period,f.range)}
    ${f.range==='custom'?dateField('pdate-start','Từ',f.start)+dateField('pdate-end','Đến',f.end):''}
    ${select('pfilter-branch','Chi nhánh',[['','Tất cả chi nhánh'],...state.data.branches.map(b=>[b.code,b.name])],f.branch)}
    ${select('pfilter-group','Nhóm sản phẩm',groupOptions,pf.group)}
    ${select('pfilter-product','Sản phẩm',productOptions,pf.product)}
    ${select('pfilter-sku','Mã hàng',skuOptions,pf.sku)}
    ${unitsInScope.length>1?select('pfilter-unit','Đơn vị tính',unitsInScope.map(u=>[u,u]),activeUnitOption):''}
    <button type="button" class="btn quiet reset" data-action="reset">${icon('reset')} Đặt lại</button>
  </section>`;
}
function skuDetailTable(rows,totalRevenue) {
  const key='productAnalytics';
  const f=screen(key);
  const list=skuAggregate(rows).sort((a,b)=>b.revenue-a.revenue);
  const needle=(f.term??'').trim().toLocaleLowerCase('vi');
  const filtered=list.filter(item=>!needle||[item.key,item.name].some(text=>text?.toLocaleLowerCase('vi').includes(needle)));
  return tableSection('Chi tiết mã hàng',nf.format(filtered.length)+' mã hàng trong kết quả',
    ['Mã hàng','Tên sản phẩm','Nhóm','Đơn vị',['Sản lượng',true],['Số đơn',true],['Doanh thu',true],['Tỷ trọng',true]],
    filtered.map(item=>{
      const info=state.products.get(item.key);
      return [
        td(`<button type="button" class="link-button" data-business="drill-sku" data-key="${html(item.key)}">${html(item.key)}</button>`),
        cell(info?.productName??'Chưa gán sản phẩm'),cell(info?.category??'Khác'),cell(info?.unit??'—'),
        numberCell(item.units),numberCell(item.count),moneyCell(item.revenue),
        td(percent(totalRevenue?item.revenue/totalRevenue*100:0),'num')
      ];
    }),inlineSearch(key,f.term??'','Tìm mã hàng hoặc tên sản phẩm'),key,12);
}
function renderProductAnalytics() {
  const f=state.filters,pf=state.productFilters;
  const rows=productScopedRows(f.start,f.end).filter(validSale);
  const units=[...new Set(rows.map(row=>state.products.get(row.sku)?.unit).filter(Boolean))];
  const multiUnit=units.length>1;
  const activeUnit=multiUnit?(pf.unit||units[0]):(units[0]??'');
  const unitRows=multiUnit?rows.filter(row=>state.products.get(row.sku)?.unit===activeUnit):rows;

  const skuCount=new Set(rows.map(row=>row.sku)).size;
  const totalUnits=unitRows.reduce((s,row)=>s+row.qty,0);
  const totalRevenue=rows.reduce((s,row)=>s+valueOf(row),0);
  const productsSold=productAggregate(rows);
  const productCount=productsSold.length;
  const topRevenueProduct=[...productsSold].sort((a,b)=>b.revenue-a.revenue)[0]??null;
  const unitsAggregate=multiUnit?productAggregate(unitRows):productsSold;
  const topUnitsProduct=[...unitsAggregate].sort((a,b)=>b.units-a.units)[0]??null;

  const byGroup=aggregateBy(rows,row=>state.products.get(row.sku)?.category??'Khác');
  const bySku=skuAggregate(rows);
  const byUnitsSku=multiUnit?skuAggregate(unitRows):bySku;

  return productFilterBar()+productBreadcrumb()+`<div class="kpi-grid" aria-label="Các chỉ số phân tích sản phẩm">
    ${kpiCard('Tổng số mã hàng đã bán','box',nf.format(skuCount),'','',undefined,undefined,false,skuCount)}
    ${kpiCard('Tổng sản lượng bán','repeat',nf.format(totalUnits),activeUnit,'')}
    ${kpiCard('Doanh thu từ sản phẩm','money',...compactMoney(totalRevenue),showMoney(totalRevenue))}
    ${kpiCard('Số sản phẩm phát sinh bán','grid',nf.format(productCount),'','',undefined,undefined,false,productCount)}
    ${rankKpiCard('Sản phẩm doanh thu cao nhất','money',topRevenueProduct,'revenue')}
    ${rankKpiCard('Sản phẩm sản lượng cao nhất','orders',topUnitsProduct,'units')}
  </div>
  <div class="charts">
    <section class="panel"><div class="panel-head"><div><h2>Doanh thu theo nhóm sản phẩm</h2><p>Bấm một nhóm để xem các sản phẩm</p></div></div>
      ${paintRanking(byGroup,key=>key,'revenue','drill-group')}</section>
    ${treemapChart(productsSold,{title:'Tỷ trọng doanh thu từng sản phẩm',caption:'Diện tích mỗi ô tỷ lệ với doanh thu · bấm để xem các mã hàng',click:'drill-product',colorBy:item=>item.category})}
  </div>
  <div class="ranking-grid">
    <section class="panel"><div class="panel-head"><div><h2>Top 10 mã hàng theo doanh thu</h2><p>Sắp xếp giảm dần</p></div></div>
      ${paintRanking([...bySku].sort((a,b)=>b.revenue-a.revenue).slice(0,10),key=>key,'revenue','drill-sku')}</section>
    <section class="panel"><div class="panel-head"><div><h2>Top 10 mã hàng theo sản lượng</h2><p>Sắp xếp giảm dần${multiUnit?' · Đơn vị '+html(activeUnit):''}</p></div></div>
      ${paintRanking([...byUnitsSku].sort((a,b)=>b.units-a.units).slice(0,10),key=>key,'units','drill-sku',activeUnit||'đơn vị')}</section>
  </div>
  <div class="charts">${trendChart(unitRows,false,null,{groupKey:'productGroupBy',allowDay:true,mode:'units',unitLabel:activeUnit,zoomable:true})}${paretoChart(bySku)}</div>
  ${skuDetailTable(rows,totalRevenue)}`;
}

function firstPurchaseMap() {
  const map = new Map();
  for (const row of state.data.rows) {
    if (!validSale(row)) continue;
    const prev = map.get(row.customer);
    if (!prev || row.date < prev) map.set(row.customer, row.date);
  }
  return map;
}
function purchaseFrequencyHistogram(rows) {
  const ordersByCustomer = new Map();
  for (const row of rows) {
    if (!ordersByCustomer.has(row.customer)) ordersByCustomer.set(row.customer, new Set());
    ordersByCustomer.get(row.customer).add(row.order);
  }
  const buckets = [1,2,3,4,5,6].map(n => ({ label: n < 6 ? String(n) : '6+', count: 0 }));
  for (const orders of ordersByCustomer.values()) buckets[Math.min(orders.size,6)-1].count++;
  return buckets;
}
const overviewSegmentCategoryMeta = [
  ['vip','Khách hàng VIP','users'],
  ['frequent','Khách hàng thường xuyên','repeat'],
  ['at_risk','Khách hàng có nguy cơ rời bỏ','shield'],
  ['low_activity','Khách hàng ít giao dịch','grid']
];
function segmentKpiCard(title,symbol,amount,caption,action,key='') {
  return `<button type="button" class="kpi kpi-clickable" data-business="${html(action)}" data-key="${html(key)}">
    <div class="kpi-top"><span class="kpi-icon">${icon(symbol)}</span>${html(title)}</div>
    <p class="kpi-amount">${html(amount)}</p>
    <div class="kpi-delta"><span>${html(caption)}</span></div>
  </button>`;
}
// Gộp các cụm K-Means (lần chạy đã lưu gần nhất) theo category gợi ý từ suggestClusterLabel — mỗi khách
// thuộc đúng 1 cụm nên không trùng lặp đếm giữa VIP/Thường xuyên/Nguy cơ rời bỏ/Ít giao dịch.
function overviewSegmentBuckets() {
  const data = state.overviewClusterRun;
  const buckets = new Map(overviewSegmentCategoryMeta.map(([id]) => [id, { count: 0, clusterIds: [] }]));
  if (data) {
    const config = state.data.config;
    for (const cluster of data.clusters) {
      const suggestion = suggestClusterLabel(cluster, config);
      const bucket = buckets.get(suggestion.category);
      if (bucket) { bucket.count += cluster.size; bucket.clusterIds.push(cluster.cluster); }
    }
  }
  return buckets;
}
function customerSegmentationPanel() {
  const clusterRuns = state.data.clusterRuns ?? [];
  if (!clusterRuns.length) {
    return `<section class="panel"><div class="panel-head"><div><h2>Phân khúc khách hàng</h2>
      <p>Chưa có kết quả phân khúc. Hãy chạy phân khúc ở trang Phân khúc khách hàng.</p></div></div></section>`;
  }
  const data = state.overviewClusterRun;
  if (!data) {
    return `<section class="panel"><div class="panel-head"><div><h2>Phân khúc khách hàng</h2>
      <p>${state.overviewClusterLoading?'Đang tải kết quả phân khúc…':'Chưa tải được kết quả phân khúc đã lưu.'}</p></div></div></section>`;
  }
  const {run} = data;
  const buckets = overviewSegmentBuckets();
  const cards = overviewSegmentCategoryMeta.map(([id,label,symbol]) => {
    const bucket = buckets.get(id);
    const caption = bucket.clusterIds.length > 1 ? 'Gộp từ '+bucket.clusterIds.length+' cụm · Bấm để xem danh sách' :
      bucket.clusterIds.length === 1 ? 'Bấm để xem danh sách' : 'Không có cụm phù hợp trong lần chạy này';
    return segmentKpiCard(label,symbol,nf.format(bucket.count),caption,'overview-segment-detail',id);
  }).join('');
  return `<section class="panel"><div class="panel-head"><div><h2>Phân khúc khách hàng (theo kết quả đã lưu)</h2>
      <p>Theo lần phân khúc lúc ${html(fullTimestamp(run.created))} · Kỳ phân tích ${dateLabel(run.start_date)} – ${dateLabel(run.end_date)} · Ngày đánh giá ${dateLabel(run.as_of)}
      ${run.excluded_count?' · '+nf.format(run.excluded_count)+' khách hàng chưa đủ giao dịch để phân khúc, không tính vào các số dưới đây.':''}</p></div></div>
    <div class="kpi-grid kpi-grid-compact">${cards}</div>
  </section>`;
}
function overviewSegmentDetail(category) {
  const data = state.overviewClusterRun;
  if (!data) return;
  const label = overviewSegmentCategoryMeta.find(([id])=>id===category)?.[1] ?? category;
  const clusterIds = overviewSegmentBuckets().get(category)?.clusterIds ?? [];
  const members = data.results.filter(r => clusterIds.includes(r.cluster));
  openDialog(label, nf.format(members.length)+' khách hàng · Theo kết quả phân khúc lúc '+fullTimestamp(data.run.created),
    members.length?gridTable(['Mã khách hàng','Tên khách hàng','Cụm','Ngành','Khu vực','Phụ trách'],
      members.map(item => [cell(item.code),td(linkButton(item.name,'customer-detail',item.code)),
        cell(clusterDisplayName(data.clusters.find(c=>c.cluster===item.cluster)??{cluster:item.cluster},state.data.config)),
        cell(item.sector),cell(branchName(item.branch)),cell(ownerLabel(state.customers.get(item.code)))])):
      emptyTable('Không có khách hàng nào thuộc nhóm này trong lần phân khúc hiện tại.'),
    null,undefined,true);
}
// Khách hàng mới = lần mua hợp lệ đầu tiên thật (toàn bộ lịch sử, không chỉ kỳ lọc — qua firstPurchaseMap())
// rơi vào đúng kỳ lọc hiện tại. Dùng lại đúng công thức này ở cả thẻ KPI và danh sách để số luôn khớp.
function overviewNewCustomers(byCustomer,firstPurchase,f) {
  return byCustomer
    .map(c => ({ ...c, firstPurchase: firstPurchase.get(c.key) }))
    .filter(c => c.firstPurchase && c.firstPurchase >= f.start && c.firstPurchase <= f.end);
}
function overviewNewCustomersDetail() {
  const f = state.filters;
  const validRows = scopedRows(f.start, f.end, false).filter(validSale);
  const byCustomer = aggregateBy(validRows, row => row.customer);
  const list = overviewNewCustomers(byCustomer, firstPurchaseMap(), f);
  openDialog('Khách hàng mới', nf.format(list.length)+' khách hàng · Lần mua đầu tiên trong '+dateLabel(f.start)+' – '+dateLabel(f.end),
    list.length?gridTable(['Mã khách hàng','Tên khách hàng','Lĩnh vực','Lần mua đầu tiên',['Doanh thu',true]],
      list.map(c => [cell(c.key),td(linkButton(customerName(c.key),'customer-detail',c.key)),cell(state.customers.get(c.key)?.sector),
        cell(dateLabel(c.firstPurchase)),moneyCell(c.revenue)])):
      emptyTable('Chưa có khách hàng mới trong kỳ lọc.'),
    null,undefined,true);
}
// Thẻ KPI riêng cho Tỷ lệ mua lại (không dùng kpiCard chung): cần hiển thị đồng thời số đếm (x/y khách),
// mức thay đổi so với kỳ trước (điểm phần trăm) và liên kết sang phân tích chi tiết ở trang Hành vi mua hàng B2B —
// nhiều hơn 1 dòng footer mà kpiCard hỗ trợ. Công thức và cách đếm giống hệt trang B2B (repeatPurchaseStats).
function repeatRateCard(current, previous, interval) {
  const hasData = current.total > 0;
  const delta = previous && previous.total ? current.rate - previous.rate : null;
  const tone = delta === null || delta === 0 ? 'flat' : delta < 0 ? 'down' : '';
  const signed = delta === null ? '—' : (delta > 0 ? '+' : delta < 0 ? '−' : '') + one.format(Math.abs(delta)) + ' đpt';
  const range = interval ? 'Kỳ trước: ' + dateLabel(interval[0]) + ' – ' + dateLabel(interval[1]) : '';
  return `<article class="kpi">
    <div class="kpi-top"><span class="kpi-icon">${icon('repeat')}</span>Tỷ lệ mua lại</div>
    <p class="kpi-amount" title="${html(repeatRateFormula)}">${hasData ? percent(current.rate) : '—'}</p>
    <div class="kpi-delta"><span>${hasData ? nf.format(current.repeat) + '/' + nf.format(current.total) + ' khách mua lặp lại' : 'Chưa có khách hàng giao dịch trong kỳ'}</span></div>
    ${hasData ? `<div class="kpi-delta" title="${html(range)}"><span class="delta ${tone}">${signed}</span><span>${delta === null ? 'Chưa đủ dữ liệu so sánh' : 'so với kỳ trước'}</span></div>` : ''}
    <a class="kpi-link" href="#behavior" data-nav="behavior">Xem phân tích chi tiết →</a>
  </article>`;
}
function renderCustomerAnalytics() {
  const f = state.filters;
  const rows = scopedRows(f.start, f.end, false);
  const validRows = rows.filter(validSale);
  const firstPurchase = firstPurchaseMap();
  const cohort = customerCohortBuckets(rows, f, state.customerGroupBy, firstPurchase);

  const bySector = new Map();
  for (const row of validRows) {
    const sector = state.customers.get(row.customer)?.sector || 'Chưa phân loại';
    const bucket = bySector.get(sector) ?? { customers: new Set(), revenue: 0 };
    bucket.customers.add(row.customer);
    bucket.revenue += valueOf(row);
    bySector.set(sector, bucket);
  }
  const sectorRevenueItems = [...bySector].map(([key, v]) => ({ key, revenue: v.revenue })).sort((a,b)=>b.revenue-a.revenue);

  const byCustomer = aggregateBy(validRows, row => row.customer);
  const top10 = [...byCustomer].sort((a,b)=>b.revenue-a.revenue).slice(0,10);
  const histogram = purchaseFrequencyHistogram(validRows);
  const newCustomers = overviewNewCustomers(byCustomer, firstPurchase, f);
  const repeatStats = repeatStatsFromCustomers(byCustomer);
  const repeatInterval = previousDates(f);
  const repeatPrevStats = repeatInterval ? repeatPurchaseStats(scopedRows(...repeatInterval, false).filter(validSale)) : null;
  const transactionKpis = `<div class="kpi-grid kpi-grid-compact" aria-label="Các chỉ số tổng quan khách hàng">
    ${kpiCard('Tổng số khách hàng giao dịch','users',nf.format(byCustomer.length),'khách','',undefined,undefined,false,byCustomer.length)}
    ${segmentKpiCard('Khách hàng mới','users',nf.format(newCustomers.length),
      newCustomers.length?'Lần mua đầu tiên trong kỳ · Bấm để xem danh sách':'Chưa có khách hàng mới trong kỳ','overview-new-detail')}
    ${repeatRateCard(repeatStats, repeatPrevStats, repeatInterval)}
  </div>`;

  const sectorFilterChip = f.sector ? `<p class="chart-hint">Đang lọc theo lĩnh vực: <strong>${html(f.sector)}</strong>
    <button type="button" data-category="${html(f.sector)}" data-filter-key="sector" aria-label="Bỏ lọc theo lĩnh vực">${icon('close')}</button></p>` : '';
  return filters() + transactionKpis + customerSegmentationPanel() + sectorFilterChip +
    `<div class="pair-grid">${newReturningChart(cohort,'customerGroupBy',{toggleable:true})}${trendChart(validRows,false,null,{groupKey:'customerGroupBy',allowDay:true,allowWeek:true,allowYear:false,mode:'customers',zoomable:true,suggestGrouping:true})}</div>` +
    `<div class="pair-grid">${donutChart(validRows,{mode:'customers',groupBy:row=>state.customers.get(row.customer)?.sector||'Chưa phân loại',
      title:'Khách hàng theo lĩnh vực hoạt động',caption:'Đếm theo mã khách hàng duy nhất, chỉ khách có đơn trong kỳ lọc',
      emptyMessage:'Chưa có khách hàng giao dịch trong kỳ.',centerLabel:'Khách hàng',filterKey:'sector',colorBy:sectorColor,legendLabel:'Lọc theo lĩnh vực',richTooltip:true})}
      <section class="panel"><div class="panel-head"><div><h2>Doanh thu theo lĩnh vực khách hàng</h2><p>Sắp xếp giảm dần</p></div></div>
      ${paintRanking(sectorRevenueItems,key=>key,'revenue','','đơn',item=>sectorColor(item.key))}</section></div>` +
    `<div class="pair-grid">
      <section class="panel"><div class="panel-head"><div><h2>Top 10 khách hàng theo doanh thu</h2><p>Bấm tên để xem hồ sơ</p></div></div>
      ${paintRanking(top10,customerName,'revenue','customer-detail')}</section>
      ${histogramChart(histogram,{title:'Phân bố tần suất mua hàng',caption:'Số đơn hợp lệ mỗi khách hàng trong kỳ',interactive:true})}
    </div>`;
}

const behaviorStatusLabels={insufficient:'Chưa đủ dữ liệu',overdue:'Đã đến hạn mua',near:'Sắp đến hạn',on_track:'Trong chu kỳ'};
const behaviorStatusTone={insufficient:'muted',overdue:'warn',near:'',on_track:''};
const behaviorGroupOf=sku=>state.products.get(sku)?.category;
// isLast: niceBuckets dồn mọi giá trị vượt mép cuối vào bucket cuối cùng (không bị cắt bỏ), nên bucket đó
// phải hiển thị khoảng mở ("trở lên") thay vì khoảng đóng, tránh gây hiểu nhầm là không có giá trị vượt mốc.
function behaviorBucketLabel(lo,hi,fmt,isLast=false,unit='') {
  const suffix = unit ? ' ' + unit : '';
  if (isLast) return fmt(lo) + suffix + ' trở lên';
  return (lo===0 ? '<' + fmt(hi) : fmt(lo) + '–' + fmt(hi)) + suffix;
}
function behaviorNearDays() { return Number(screen('behavior').nearDays??14); }
function behaviorCustomerRows(rows) {
  const f=state.filters;
  return purchaseBehaviorCustomerRows(rows,f.end,behaviorGroupOf,{minPurchaseDates:2,nearDays:behaviorNearDays()});
}
function productPairRanking(pairs) {
  if (!pairs.length) return emptyTable('Chưa có đơn hàng nào mua từ hai sản phẩm trở lên.');
  const max=Math.max(1,...pairs.map(p=>p.count));
  return `<div class="ranking">${pairs.map(p=>`<div class="ranking-entry"><div><span>${html(p.pair)}</span><strong>${nf.format(p.count)} đơn · Support ${percent(p.support*100)}</strong></div>
    <i aria-hidden="true" style="--length:${p.count*100/max}%"></i></div>`).join('')}</div>`;
}
function behaviorTableHeaders() {
  return ['Mã khách hàng','Khách hàng','Lĩnh vực',['Số đơn',true],['Tổng giá trị mua',true],['Giá trị TB/đơn',true],'Lần mua gần nhất',
    ['Chu kỳ mua TB',true],['Số ngày từ lần mua gần nhất',true],'Nhóm SP thường mua','Ngày mua tiếp theo (ước tính)','Trạng thái chu kỳ','Nhân viên phụ trách'];
}
function behaviorSortRows(customerRows) {
  const tf=screen('behavior');
  return customerRows.filter(c=>textMatch(tf.term,c.code,customerName(c.code))).sort((a,b)=>{
    if (tf.sort==='revenue') return b.revenue-a.revenue;
    if (tf.sort==='due') {
      const da=a.cycle==null?-Infinity:a.daysSince-a.cycle, db=b.cycle==null?-Infinity:b.daysSince-b.cycle;
      return db-da;
    }
    return b.orders-a.orders||b.revenue-a.revenue;
  });
}
function behaviorTableData() {
  const customerRows=behaviorSortRows(behaviorCustomerRows(analysisRows()));
  return [behaviorTableHeaders().map(h=>Array.isArray(h)?h[0]:h),
    ...customerRows.map(c=>[c.code,customerName(c.code),state.customers.get(c.code)?.sector??'',c.orders,c.revenue,Math.round(c.aov),
      c.last,c.cycle??'',c.daysSince,c.mainGroup??'',c.nextDue??'',behaviorStatusLabels[c.status],ownerLabel(state.customers.get(c.code))])];
}
// Ba tiêu chí B2B dùng cho biểu đồ "Tỷ lệ mua lặp lại theo đặc điểm B2B" (mục 4.4). Khách thiếu thuộc tính
// được gộp vào nhóm "Chưa xác định", không loại bỏ khỏi biểu đồ.
const behaviorRepeatDims={
  sector:{label:'Ngành nghề',axisLabel:'Ngành nghề kinh doanh',groupOf:code=>state.customers.get(code)?.sector||'Chưa xác định'},
  companySize:{label:'Quy mô',axisLabel:'Quy mô doanh nghiệp',groupOf:code=>{
    const size=state.customers.get(code)?.company_size;
    return size?(byId(state.data.companySizes,'code',size)?.name??size):'Chưa xác định';
  }},
  branch:{label:'Khu vực',axisLabel:'Khu vực địa lý',groupOf:code=>{
    const branch=state.customers.get(code)?.branch;
    return branch?branchName(branch):'Chưa xác định';
  }}
};
function repeatByGroup(byCustomer,groupOf) {
  const map=new Map();
  for (const c of byCustomer) {
    const g=groupOf(c.key)||'Chưa xác định';
    const bucket=map.get(g)??{name:g,total:0,repeat:0};
    bucket.total++;
    if (c.count>=2) bucket.repeat++;
    map.set(g,bucket);
  }
  return [...map.values()].map(b=>({...b,rate:b.total?b.repeat/b.total*100:0})).sort((a,b)=>b.total-a.total);
}
function behaviorRepeatGroupChart(byCustomer) {
  const dimKey=behaviorRepeatDims[state.behaviorRepeatDim]?state.behaviorRepeatDim:'sector';
  const dim=behaviorRepeatDims[dimKey];
  const groups=repeatByGroup(byCustomer,dim.groupOf);
  const max=Math.max(1,...groups.map(g=>g.rate));
  const bars=groups.map(g=>{
    const tip=g.name+' · '+nf.format(g.repeat)+'/'+nf.format(g.total)+' khách mua lặp lại · '+percent(g.rate);
    return `<button type="button" class="ranking-entry repeat-group-bar" data-business="behavior-repeat-group-detail" data-key="${html(dimKey+'::'+g.name)}" title="${html(tip)}">
      <div><span>${html(g.name)}</span><strong>${percent(g.rate)}</strong></div>
      <i aria-hidden="true" style="--length:${g.rate*100/max}%"></i>
      <small class="ranking-sub">${nf.format(g.repeat)}/${nf.format(g.total)} khách mua lặp lại</small>
    </button>`;
  }).join('');
  return `<section class="panel"><div class="panel-head"><div><h2>Tỷ lệ mua lặp lại theo đặc điểm B2B</h2>
      <p>Tính trên số khách hàng có giao dịch của từng nhóm · Bấm vào một nhóm để xem danh sách khách hàng</p></div>
      <div class="period-tabs" aria-label="Tiêu chí phân tích">${Object.entries(behaviorRepeatDims).map(([id,d])=>
        `<button type="button" data-group="${id}" data-group-key="behaviorRepeatDim" aria-pressed="${dimKey===id}">${html(d.label)}</button>`).join('')}</div>
    </div>
    ${groups.length?`<div class="ranking">${bars}</div>`:emptyTable('Chưa có khách hàng giao dịch trong kỳ.')}
    </section>`;
}
function behaviorRepeatDetailHeaders() {
  return ['Mã khách hàng','Tên doanh nghiệp','Ngành nghề','Quy mô DN','Khu vực',['Số lần mua',true],['Tổng giá trị mua',true],'Lần mua gần nhất','Nhóm hành vi','Thao tác'];
}
function behaviorRepeatGroupLabel(count) { return count>=2?'Mua từ 2 lần trở lên':'Mua một lần'; }
function behaviorCustomerDetailRow(c) {
  const info=state.customers.get(c.key);
  return [cell(c.key),td(linkButton(customerName(c.key),'customer-detail',c.key)),cell(info?.sector),
    cell(info?.company_size?byId(state.data.companySizes,'code',info.company_size)?.name??info.company_size:'Chưa cập nhật'),
    cell(info?.branch?branchName(info.branch):'Chưa xác định'),numberCell(c.count),moneyCell(c.revenue),cell(dateLabel(c.last)),
    td(statusBadge(behaviorRepeatGroupLabel(c.count),c.count>=2?'':'muted')),
    actionCell(button('Xem hồ sơ khách hàng','customer-detail',c.key),button('Xem lịch sử mua hàng','customer-orders',c.key,true))];
}
function behaviorRepeatDetail(groupKey) {
  const rows=analysisRows();
  const byCustomer=aggregateBy(rows,row=>row.customer);
  const label=groupKey==='repeat'?'Mua từ 2 lần trở lên':'Mua một lần';
  const members=byCustomer.filter(c=>(c.count>=2)===(groupKey==='repeat'));
  openDialog(label,nf.format(members.length)+' khách hàng · '+dateLabel(state.filters.start)+' – '+dateLabel(state.filters.end),
    members.length?gridTable(behaviorRepeatDetailHeaders(),members.map(behaviorCustomerDetailRow)):
      emptyTable('Không có khách hàng thuộc nhóm này trong kỳ lọc.'),
    null,undefined,true);
}
function behaviorRepeatGroupDetail(compositeKey) {
  const sep=compositeKey.indexOf('::');
  const dimKey=compositeKey.slice(0,sep), name=compositeKey.slice(sep+2);
  const dim=behaviorRepeatDims[dimKey];
  if (!dim) return;
  const rows=analysisRows();
  const byCustomer=aggregateBy(rows,row=>row.customer);
  const members=byCustomer.filter(c=>(dim.groupOf(c.key)||'Chưa xác định')===name);
  openDialog(dim.axisLabel+': '+name,nf.format(members.length)+' khách hàng · '+dateLabel(state.filters.start)+' – '+dateLabel(state.filters.end),
    members.length?gridTable(behaviorRepeatDetailHeaders(),members.map(behaviorCustomerDetailRow)):
      emptyTable('Không có khách hàng thuộc nhóm này trong kỳ lọc.'),
    null,undefined,true);
}
function renderBehavior() {
  const tf=screen('behavior');
  const f=state.filters;
  const rows=analysisRows();
  const orders=orderAggregates(rows,behaviorGroupOf);
  const customerRows=behaviorCustomerRows(rows);
  const customersTrading=customerRows.length;
  const avgFrequency=customersTrading?orders.length/customersTrading:0;
  const eligibleCycles=customerRows.filter(c=>c.cycle!=null).map(c=>c.cycle);
  const avgCycle=eligibleCycles.length?eligibleCycles.reduce((s,c)=>s+c,0)/eligibleCycles.length:null;
  const aov=orders.length?orders.reduce((s,o)=>s+o.revenue,0)/orders.length:0;
  const avgSkuPerOrder=orders.length?orders.reduce((s,o)=>s+o.skuCount,0)/orders.length:0;
  const dueList=customerRows.filter(c=>c.status==='near'||c.status==='overdue')
    .sort((a,b)=>(b.daysSince-b.cycle)-(a.daysSince-a.cycle));
  const multiGroupCount=customerRows.filter(c=>c.groupsCount>=2).length;
  const multiGroupRate=customersTrading?multiGroupCount*100/customersTrading:0;

  const cycleBuckets=niceBuckets(eligibleCycles,(lo,hi,isLast)=>behaviorBucketLabel(lo,hi,n=>nf.format(n),isLast,'ngày'));
  const orderValueBuckets=niceBuckets(orders.map(o=>o.revenue),(lo,hi,isLast)=>behaviorBucketLabel(lo,hi,n=>compactMoney(n).join(' '),isLast));
  const pairs=productPairCounts(orders,10);

  const weekdayLabels=['Th 2','Th 3','Th 4','Th 5','Th 6','Th 7','CN'];
  const monthLabels=Array.from({length:12},(_,i)=>'Th'+(i+1));
  const weekdayMonthGrid=weekdayLabels.map(()=>monthLabels.map(()=>0));
  for (const order of orders) {
    const d=new Date(order.date+'T00:00:00Z');
    weekdayMonthGrid[(d.getUTCDay()+6)%7][d.getUTCMonth()]++;
  }
  const groupLabels=state.data.categories;
  const sectorLabels=state.data.sectors;
  const groupSectorGrid=groupLabels.map(()=>sectorLabels.map(()=>0));
  for (const row of rows) {
    const g=behaviorGroupOf(row.sku), s=state.customers.get(row.customer)?.sector;
    const r=groupLabels.indexOf(g), c=sectorLabels.indexOf(s);
    if (r<0||c<0) continue;
    groupSectorGrid[r][c]+=valueOf(row);
  }

  const sorted=behaviorSortRows(customerRows);

  const byCustomer=aggregateBy(rows,row=>row.customer);
  const repeatStats=repeatStatsFromCustomers(byCustomer);
  const repeatInterval=previousDates(f);
  const repeatPrevStats=repeatInterval?repeatPurchaseStats(scopedRows(...repeatInterval).filter(validSale)):null;
  const repeatDelta=repeatStats.total&&repeatPrevStats&&repeatPrevStats.total?repeatStats.rate-repeatPrevStats.rate:null;
  const repeatRange=repeatInterval?'Kỳ trước: '+dateLabel(repeatInterval[0])+' – '+dateLabel(repeatInterval[1]):'';
  const repeatTrendBuckets=customerCohortBuckets(rows,f,state.behaviorRepeatGroupBy,firstPurchaseMap());
  const repeatGroupMap=new Map(byCustomer.map(c=>[c.key,c.count>=2?'repeat':'onetime']));
  const repeatZone=`<section class="panel"><div class="panel-head"><div><h2>Phân tích tỷ lệ mua lặp lại</h2>
      <p>Đếm theo mã khách hàng và mã đơn hàng hợp lệ trong kỳ lọc hiện tại, không gồm đơn bị hủy hoặc không hợp lệ.</p></div></div></section>`+
    `<div class="kpi-grid kpi-grid-compact" aria-label="Chỉ số tỷ lệ mua lặp lại">
      ${kpiCard('Khách hàng phát sinh giao dịch','users',nf.format(repeatStats.total),'khách')}
      ${kpiCard('Khách hàng chỉ mua một lần','users',nf.format(repeatStats.oneTime),'khách')}
      ${kpiCard('Khách hàng mua từ hai lần trở lên','repeat',nf.format(repeatStats.repeat),'khách')}
      ${kpiCard('Tỷ lệ mua lặp lại','repeat',repeatStats.total?percent(repeatStats.rate):'—','',repeatRateFormula,repeatDelta,repeatRange,true)}
    </div>`+
    `<div class="pair-grid">${repeatRateChart(repeatTrendBuckets,'behaviorRepeatGroupBy')}
      ${donutChart(rows,{mode:'customers',groupBy:row=>repeatGroupMap.get(row.customer),
        title:'Cơ cấu khách hàng theo số lần mua',caption:'Số khách hàng và tỷ trọng theo số lần mua hợp lệ trong kỳ',
        emptyMessage:'Chưa có khách hàng giao dịch trong kỳ.',centerLabel:'Khách hàng',
        colorBy:key=>key==='repeat'?'var(--brand)':'#9aa3ad',labelFor:key=>key==='repeat'?'Mua từ 2 lần trở lên':'Mua một lần',
        legendLabel:'Chọn nhóm để xem danh sách khách hàng',filterKey:'none',clickAction:'behavior-repeat-detail',richTooltip:true})}</div>`+
    behaviorRepeatGroupChart(byCustomer);

  return filters()+
    `<p class="treemap-readout">Chu kỳ và ngày mua tiếp theo là số liệu ước tính từ lịch sử mua hàng, không phải dự báo AI đã được kiểm chứng.</p>`+
    `<div class="kpi-grid" aria-label="Các chỉ số hành vi mua hàng B2B">
      ${kpiCard('Tần suất mua hàng trung bình','repeat',one.format(avgFrequency),'đơn/khách')}
      ${kpiCard('Chu kỳ mua hàng trung bình','calendar',avgCycle==null?'—':one.format(avgCycle),avgCycle==null?'':'ngày',undefined,undefined,avgCycle==null?'Chưa đủ dữ liệu':('Trong số '+nf.format(eligibleCycles.length)+' khách đủ điều kiện'))}
      ${kpiCard('Giá trị trung bình mỗi đơn','money',...compactMoney(aov),showMoney(aov))}
      ${kpiCard('Số mã hàng trung bình mỗi đơn','box',one.format(avgSkuPerOrder),'mã/đơn')}
      ${kpiCard('Khách sắp/đã đến hạn mua tiếp theo','orders',nf.format(dueList.length),'khách',undefined,undefined,'Ngưỡng '+behaviorNearDays()+' ngày')}
      ${kpiCard('Tỷ lệ khách mua từ 2+ nhóm sản phẩm','grid',percent(multiGroupRate),'')}
    </div>`+
    repeatZone+
    `<div class="pair-grid">${trendChart(rows,false,null,{groupKey:'behaviorTrendGroup',mode:'orders',allowWeek:true,allowDay:false,allowYear:false,title:'Xu hướng tần suất đặt hàng',zoomable:true})}
      ${histogramChart(cycleBuckets,{title:'Phân bố chu kỳ mua hàng',caption:'Số khách hàng theo số ngày giữa hai lần mua liên tiếp (chỉ khách đủ dữ liệu)',interactive:true})}</div>`+
    `<div class="pair-grid">${matrixHeatmapChart({title:'Thời điểm đặt hàng phổ biến',caption:'Số đơn hàng theo thứ trong tuần và tháng',
        rowLabels:weekdayLabels,colLabels:monthLabels,valueFor:(r,c)=>weekdayMonthGrid[r][c],
        tipFor:(r,c,v)=>weekdayLabels[r]+' · Tháng '+(c+1)+' · '+nf.format(v)+' đơn'})}
      ${matrixHeatmapChart({title:'Nhu cầu nhóm sản phẩm theo lĩnh vực',caption:'Doanh số theo nhóm sản phẩm và lĩnh vực hoạt động của khách hàng',
        rowLabels:groupLabels,colLabels:sectorLabels,valueFor:(r,c)=>groupSectorGrid[r][c],
        tipFor:(r,c,v)=>groupLabels[r]+' · '+sectorLabels[c]+' · '+showMoney(v)})}</div>`+
    `<div class="pair-grid">${histogramChart(orderValueBuckets,{title:'Phân bố giá trị đơn hàng',caption:'Số đơn hàng theo khoảng giá trị',interactive:true})}
      <section class="panel"><div class="panel-head"><div><h2>Top 10 cặp sản phẩm thường mua cùng nhau</h2><p>Số đơn có cả hai sản phẩm · Support = số đơn có cặp / tổng số đơn</p></div></div>
      ${productPairRanking(pairs)}</section></div>`+
    `<div class="pair-grid">${behaviorScatterChart(customerRows,
        {id:'orders',label:'Số đơn',value:c=>c.orders,format:nf.format},
        {id:'aov',label:'Giá trị TB/đơn',value:c=>c.aov,format:n=>compactMoney(n).join(' ')})}
      ${tableSection('Khách sắp hoặc đã đến hạn mua tiếp theo','Ngưỡng '+behaviorNearDays()+' ngày trước chu kỳ ước tính',
        ['Khách hàng','Chu kỳ TB (ngày)','Số ngày từ lần mua gần nhất','Ngày mua tiếp theo','Trạng thái'],
        dueList.map(c=>[td(linkButton(customerName(c.code),'customer-detail',c.code)),numberCell(c.cycle),numberCell(c.daysSince),
          cell(dateLabel(c.nextDue)),td(statusBadge(behaviorStatusLabels[c.status],behaviorStatusTone[c.status]))]))}</div>`+
    tableSection('Hành vi mua theo khách hàng','Bấm tên khách hàng để xem hồ sơ, RFM và cụm K-Means hiện có.',
      behaviorTableHeaders(),
      sorted.map(c=>[cell(c.code),td(linkButton(customerName(c.code),'customer-detail',c.code)),cell(state.customers.get(c.code)?.sector),
        numberCell(c.orders),moneyCell(c.revenue),moneyCell(c.aov),cell(dateLabel(c.last)),
        td(c.cycle==null?'—':nf.format(c.cycle)+' ngày','num'),numberCell(c.daysSince),cell(c.mainGroup||'—'),
        cell(c.nextDue?dateLabel(c.nextDue):'—'),td(statusBadge(behaviorStatusLabels[c.status],behaviorStatusTone[c.status])),
        cell(ownerLabel(state.customers.get(c.code)))]),
      inlineSearch('behavior',tf.term??'','Tìm mã hoặc tên khách hàng')+
      inlineFilter('behavior','sort','Sắp xếp theo',[['','Số đơn'],['revenue','Giá trị mua'],['due','Mức độ đến hạn']],tf.sort)+
      inlineFilter('behavior','nearDays','Ngưỡng sắp đến hạn',[['7','7 ngày'],['14','14 ngày'],['30','30 ngày']],behaviorNearDays()),
      'behavior',12,button('Xuất Excel','behavior-export'));
}

function rfmPeriodUi() {
  return {start:state.rfmStart,end:state.rfmEnd,asOf:state.rfmDate,branch:state.filters.branch,product:state.filters.product};
}
function rfmRows() {
  if (state.rfmRun) {
    const f=state.filters;
    return state.rfmRun.results.filter(row=>(!f.customer||f.customer===row.code)&&(!f.sector||state.customers.get(row.code)?.sector===f.sector));
  }
  const period=rfmPeriodUi();
  if (!isManager()||period.start>period.end||period.end>period.asOf) return [];
  return calculateRfm(scopedRows('2000-01-01',period.asOf),period,state.data.config);
}
function rfmCounts(rows) {
  const counts=new Map(segments.map(segment=>[segment.id,{count:0,total:0}]));
  for (const row of rows) {
    const item=counts.get(row.segment);
    item.count++;
    item.total+=row.m;
  }
  return counts;
}
function rfmTools() {
  const run=state.rfmRun?.run;
  const periodLabel=item=>dateLabel(item.start_date)+' – '+dateLabel(item.end_date)+' · '+dateLabel(item.as_of)+
    (item.branch?' · '+branchName(item.branch):'');
  return `<section class="panel run-panel">
    <div class="panel-head"><div><h2>Kỳ phân tích</h2><p>${state.rfmLoading?'Đang tải kết quả…':run?.id?'Đang hiển thị kết quả đã lưu.':'Đang hiển thị số liệu xem trước.'}</p></div>
      ${isManager()?button(state.rfmBusy?'Đang xử lý…':'Thực hiện phân khúc','run-rfm','',true):''}</div>
    <div class="table-tools">
      ${isManager()?filterDate('rfm','start','Từ ngày',state.rfmStart)+filterDate('rfm','end','Đến ngày',state.rfmEnd):
        '<span class="badge">'+dateLabel(state.rfmStart)+' – '+dateLabel(state.rfmEnd)+'</span>'}
      ${inlineFilter('rfm','run','Lịch sử',[['','Kỳ xem trước'],...state.data.periods.map(item=>[item.id,periodLabel(item)])],run?.id)}
    </div>
    ${state.rfmError?`<p class="form-error run-error" role="alert">${html(state.rfmError)}</p>`:''}
  </section>`;
}
function segmentStyle(segment) {
  return segment.id==='lost'?'muted':segment.id==='risk'?'warn':'';
}
const rfmSortOptions={
  '':(a,b)=>0,'name':(a,b)=>customerName(a.code).localeCompare(customerName(b.code),'vi'),
  'r':(a,b)=>b.r-a.r,'f':(a,b)=>b.f-a.f,'m':(a,b)=>b.m-a.m,
  'rScore':(a,b)=>b.rScore-a.rScore,'fScore':(a,b)=>b.fScore-a.fScore,'mScore':(a,b)=>b.mScore-a.mScore
};
function renderRfm() {
  const all=rfmRows();
  const counts=rfmCounts(all);
  const f=screen('rfm');
  const results=all.filter(item=>(!state.segment||state.segment===item.segment)&&textMatch(f.term,item.code,customerName(item.code)));
  const sortedResults=f.sort?[...results].sort(rfmSortOptions[f.sort]??rfmSortOptions['']):results;
  const current=segments.find(item=>item.id===state.segment);
  const summary=segments.map(item=>{
    const group=counts.get(item.id);
    return [td(statusBadge(item.label,segmentStyle(item))),numberCell(group.count),td(percent(all.length?100*group.count/all.length:0),'num'),moneyCell(group.total),cell(item.action)];
  });
  const segmentRevenueItems=segments.map(s=>({key:s.id,revenue:counts.get(s.id).total}));
  const periods=[...state.rfmPeriodsData.values()].map(data=>{
    const periodCounts=rfmCounts(data.results);
    return {
      id:data.run.id,label:dateLabel(data.run.start_date)+' – '+dateLabel(data.run.end_date)+' · '+dateLabel(data.run.as_of),
      short:dateLabel(data.run.as_of),counts:new Map(segments.map(s=>[s.id,periodCounts.get(s.id).count])),
      equivalentConfig:configEquivalent(state.rfmRun?.run?.settings??state.data.config,data.run.settings)
    };
  }).sort((a,b)=>a.id.localeCompare(b.id));
  return filters()+
    `<p class="rfm-total-line">${nf.format(all.length)} khách hàng đã phân tích RFM</p>
    <section class="panel rfm-segment-panel"><div class="panel-head"><div><h2>Khách hàng theo phân khúc</h2><p>Bấm vào một phân khúc để lọc bảng và biểu đồ</p></div></div>
      <div class="segment-grid" aria-label="Lọc khách hàng theo phân khúc">${segments.map(s=>`<button type="button" class="segment-card" data-segment="${s.id}"
        aria-pressed="${state.segment===s.id}"><span class="segment-label"><i class="swatch" style="background:${s.color}"></i>${s.label}</span>
        <strong>${nf.format(counts.get(s.id).count)}</strong></button>`).join('')}</div>
    </section>
    <div class="pair-grid">
      ${donutChart(all,{mode:'items',groupBy:item=>item.segment,title:'Số lượng khách hàng theo phân khúc',
        caption:'Đếm theo mã khách hàng duy nhất',emptyMessage:'Chưa có khách hàng được phân tích.',centerLabel:'Khách hàng',
        filterKey:'segment',colorBy:id=>byId(segments,'id',id).color,labelFor:id=>byId(segments,'id',id).label,legendLabel:'Lọc theo phân khúc',richTooltip:true})}
      <section class="panel"><div class="panel-head"><div><h2>Doanh thu theo phân khúc RFM</h2><p>Tổng giá trị M trong kỳ đánh giá · bấm để lọc</p></div></div>
      ${paintRanking(segmentRevenueItems,key=>byId(segments,'id',key).label,'revenue','rfm-segment-filter','đơn',item=>byId(segments,'id',item.key).color)}</section>
    </div>
    <div class="pair-grid">${rfmHeatmapChart(all)}${rfmScatterChart(all,item=>byId(segments,'id',item.segment).color)}</div>
    ${rfmPeriodTrendChart(periods)}
    <section class="panel rfm-distribution"><h2>Cơ cấu phân khúc</h2><p class="panel-caption">${all.length} khách hàng được phân tích</p>
      ${all.length?`<div class="segment-bar" aria-label="Tỷ trọng khách hàng theo phân khúc">${segments.filter(s=>counts.get(s.id).count).map(s=>
        `<button type="button" data-segment="${s.id}" title="${s.label} · ${percent(counts.get(s.id).count*100/all.length)}"
          aria-label="${s.label}" style="flex:${counts.get(s.id).count};background:${s.color}"></button>`).join('')}</div>`:''}
      <details class="distribution-detail"><summary>Xem tỷ trọng và giá trị mua</summary>
      ${gridTable(['Phân khúc',['Khách hàng',true],['Tỷ trọng',true],['Giá trị mua',true],'Hướng chăm sóc'],summary)}</details></section>`+
    tableSection(current?.label??'Kết quả phân khúc','R tính bằng ngày, F là số đơn trong kỳ và M là doanh số trong kỳ.',
      ['Mã khách hàng','Tên khách hàng',['R (ngày)',true],['F (đơn)',true],['M (VND)',true],['Điểm R',true],['Điểm F',true],['Điểm M',true],'Phân khúc','Nhân viên phụ trách'],
      sortedResults.map(item=>{
        const segment=byId(segments,'id',item.segment);
        return [cell(item.code),td(linkButton(customerName(item.code),'rfm-detail',item.code)),numberCell(item.r),numberCell(item.f),
          moneyCell(item.m),numberCell(item.rScore),numberCell(item.fScore),numberCell(item.mScore),
          td(`<i class="segment-dot" style="background:${segment.color}"></i>${statusBadge(segment.label,segmentStyle(segment))}`),
          cell(ownerLabel(state.customers.get(item.code)))];
      }),inlineSearch('rfm',f.term,'Tìm khách hàng RFM')+inlineFilter('rfm','sort','Sắp xếp theo',
        [['','Mặc định (M giảm dần)'],['name','Tên khách hàng'],['r','R (ngày)'],['f','F (đơn)'],['m','M (VND)'],['rScore','Điểm R'],['fScore','Điểm F'],['mScore','Điểm M']],f.sort),
      'rfm',12,`<div class="row-actions">
        ${current?'<button class="btn" type="button" data-segment="">Xem tất cả</button>':''}${button('Xuất Excel','rfm-export')}</div>`)+
    `<details class="panel method"><summary>Cách đọc kết quả RFM</summary>
      <p>R đo số ngày kể từ lần mua hợp lệ gần nhất tính đến ngày đánh giá. F đếm các đơn hợp lệ khác nhau và M cộng doanh số trong kỳ đã chọn.</p>
      <p>Phân khúc rời bỏ là cảnh báo dựa trên quy tắc. Phương pháp chấm điểm của kết quả đang xem là <strong>${(state.rfmRun?.run?.settings??state.data.config).method==='quantile'?'phân vị':'ngưỡng cố định'}</strong>.</p></details>`;
}
function rfmDetail(code) {
  const item=rfmRows().find(row=>row.code===code);
  if (!item) return;
  const segment=byId(segments,'id',item.segment);
  openDialog(customerName(code),code+' · '+segment.label,
    metricStrip([['Gần nhất (R)',nf.format(item.r),'ngày'],['Tần suất (F)',nf.format(item.f),'đơn'],['Giá trị (M)',...compactMoney(item.m)]])+
    detailFields([['Ngày mua gần nhất',dateLabel(item.last)],['Điểm R · F · M',item.rScore+' · '+item.fScore+' · '+item.mScore],['Hướng chăm sóc',segment.action]])+
    button('Xem lịch sử mua hàng','rfm-customer-orders',code,true));
}
function prepareRfmView() {
  if (!state.data?.profile?.canAnalyze || isManager() || state.rfmRun || state.rfmLoading) return;
  void loadRfm(state.data.periods[0]?.id??'');
}

const clusterAttrLabels={rfm:'RFM (Recency, Frequency, Monetary)',industry:'Ngành (lĩnh vực)',region:'Khu vực (chi nhánh Bắc/Nam)',companySize:'Quy mô doanh nghiệp',productGroup:'Nhóm sản phẩm nổi bật'};
// Gợi ý tên nghiệp vụ cho một cụm K-Means dựa trên hồ sơ (avgR/avgF/avgM) của ĐÚNG lần chạy hiện tại,
// áp lại công thức tính hạng của calculateRfm (shared/analytics.js) lên giá trị trung bình của cụm —
// không ánh xạ cố định theo mã cụm, nên đổi K hay chạy lại không làm lệch tên nếu hồ sơ cụm tương tự.
function clusterRfmTier(cluster,config) {
  if (cluster.avgR==null||cluster.avgF==null||cluster.avgM==null) return null;
  return {
    rTier:5-config.recency.filter(t=>cluster.avgR>t).length,
    fTier:1+config.frequency.filter(t=>cluster.avgF>=t).length,
    mTier:1+config.monetary.filter(t=>cluster.avgM>=t).length
  };
}
function suggestClusterLabel(cluster,config) {
  const fallback='Cụm '+cluster.cluster;
  const tier=clusterRfmTier(cluster,config);
  if (!tier) return {category:'neutral',name:fallback,reason:'Không có đủ dữ liệu R/F/M trong cụm này để gợi ý tên nghiệp vụ.'};
  const {rTier,fTier,mTier}=tier;
  if (rTier<=2&&mTier>=3) return {category:'at_risk',name:'Khách hàng có nguy cơ rời bỏ',reason:'Từng mua có giá trị nhưng lần mua gần nhất đã lâu so với các cụm khác trong kỳ.'};
  if (rTier>=4&&fTier>=4&&mTier>=4) return {category:'vip',name:'Khách hàng VIP',reason:'Mua gần đây, mua thường xuyên và tổng giá trị mua cao so với các cụm khác trong kỳ.'};
  if (fTier>=3&&rTier>=3) return {category:'frequent',name:'Khách hàng thường xuyên',reason:'Mua lặp lại đều và lần mua gần nhất còn gần so với các cụm khác trong kỳ.'};
  if (fTier<=2&&mTier<=2) return {category:'low_activity',name:'Khách hàng ít giao dịch',reason:'Tần suất và tổng giá trị mua đều thấp so với các cụm khác trong kỳ.'};
  return {category:'neutral',name:fallback,reason:'Đặc điểm cụm chưa rõ rệt để gán nhãn nghiệp vụ — xem chỉ số chi tiết bên dưới.'};
}
function clusterDisplayName(cluster,config) {
  return cluster.name||suggestClusterLabel(cluster,config).name;
}
function clusterInputsCaption(run) {
  const labels=Object.keys(clusterAttrLabels).filter(key=>run.attributes?.[key]).map(key=>clusterAttrLabels[key]);
  return labels.length?'Đầu vào phân cụm: '+labels.join(', ')+'.':'';
}
function clusterPeriodUi() {
  return {start:state.clusterStart,end:state.clusterEnd,asOf:state.clusterAsOf,branch:state.clusterBranch};
}
async function runClusterScan() {
  if (state.clusterBusy) return;
  const period=clusterPeriodUi();
  if (!period.start||!period.end||!period.asOf||period.start>period.end||period.end>period.asOf) {
    state.clusterError='Chọn ngày bắt đầu, ngày kết thúc và ngày đánh giá theo đúng thứ tự.';
    renderMain();
    return;
  }
  state.clusterError='';
  state.clusterBusy=true;
  renderMain();
  try {
    state.clusterScan=await post('/api/clusters/scan',{...period,...state.clusterAttrs});
  } catch (issue) {
    state.clusterError=issue.message;
    state.clusterScan=null;
  } finally {
    state.clusterBusy=false;
    renderMain();
  }
}
async function runClusterSave() {
  if (state.clusterBusy||!isManager()) return;
  const period=clusterPeriodUi();
  state.clusterError='';
  state.clusterBusy=true;
  const profile=state.data.profile.id;
  renderMain();
  try {
    const next=await post('/api/clusters/run',{...period,...state.clusterAttrs,k:state.clusterK});
    if (state.data.profile.id!==profile) return;
    installData(next.workspace,false);
    state.clusterRun={run:next.run,clusters:next.clusters,results:next.results};
    state.clusterCompareResult=null;
    state.overviewClusterRun=null;
    notify('Đã lưu kết quả phân cụm K-Means.');
  } catch (issue) {
    state.clusterError=issue.message;
  } finally {
    state.clusterBusy=false;
    renderMain();
  }
}
async function loadClusterRun(id) {
  if (state.clusterBusy) return;
  state.clusterError='';
  if (!id) { state.clusterRun=null; renderMain(); return; }
  state.clusterLoading=true;
  renderMain();
  try {
    const result=await api('/api/clusters/run?id='+encodeURIComponent(id));
    state.clusterRun=result;
    state.clusterStart=result.run.start_date;
    state.clusterEnd=result.run.end_date;
    state.clusterAsOf=result.run.as_of;
    state.clusterBranch=result.run.branch??'';
    state.clusterAttrs={...result.run.attributes};
    state.clusterK=result.run.k;
  } catch (issue) {
    state.clusterError=issue.message;
  } finally {
    state.clusterLoading=false;
    renderMain();
  }
}
async function saveClusterLabelText(runId,clusterIndex,name,description) {
  await post('/api/clusters/label',{run_id:runId,cluster:clusterIndex,name,description});
  await loadClusterRun(runId);
  notify('Đã lưu tên cụm.');
}
async function requestClusterCompare(idA,idB) {
  if (!idA||!idB) return;
  try {
    state.clusterCompareResult=await api('/api/clusters/compare?a='+encodeURIComponent(idA)+'&b='+encodeURIComponent(idB));
  } catch (issue) {
    notify(issue.message);
  }
  renderMain();
}
function clusterTools() {
  const run=state.clusterRun?.run;
  const periodLabel=item=>dateLabel(item.start_date)+' – '+dateLabel(item.end_date)+' · '+dateLabel(item.as_of)+' · K='+item.k+
    ' · '+(clusterDemoModeLabels[JSON.parse(item.attributes||'{}').demoMode]??clusterDemoModeLabels.real);
  const toggle=key=>`<label class="mini-select"><input type="checkbox" data-screen="cluster" data-select="attr-${key}" ${state.clusterAttrs[key]?'checked':''}> ${html(clusterAttrLabels[key])}</label>`;
  return `<section class="panel run-panel">
    <div class="panel-head"><div><h2>Cấu hình phân cụm</h2><p>${state.clusterLoading?'Đang tải kết quả…':run?.id?'Đang hiển thị kết quả đã lưu.':'Chưa chạy phân cụm cho lựa chọn hiện tại.'}</p></div>
      <div class="row-actions">
        ${button(state.clusterBusy?'Đang xử lý…':'Thử nhiều K (Elbow/Silhouette)','run-cluster-scan')}
        ${isManager()?button(state.clusterBusy?'Đang xử lý…':'Thực hiện phân cụm','run-cluster','',true):''}
      </div></div>
    <div class="table-tools">
      ${filterDate('cluster','start','Từ ngày',state.clusterStart)}
      ${filterDate('cluster','end','Đến ngày',state.clusterEnd)}
      ${filterDate('cluster','asOf','Ngày đánh giá',state.clusterAsOf)}
      ${inlineFilter('cluster','branch','Chi nhánh',[['','Tất cả'],...state.data.branches.map(b=>[b.code,b.name])],state.clusterBranch)}
      <label class="mini-select"><span>Số cụm (K)</span><input type="number" min="1" max="20" value="${state.clusterK}" data-screen="cluster" data-select="k"></label>
      ${inlineFilter('cluster','run','Lịch sử',[['','Chưa chọn'],...state.data.clusterRuns.map(item=>[item.id,periodLabel(item)])],run?.id)}
    </div>
    <div class="table-tools">${Object.keys(clusterAttrLabels).map(toggle).join('')}
      ${inlineFilter('cluster','demoMode','Nguồn dữ liệu',[['real','Chỉ dữ liệu thực tế'],['demo','Chỉ dữ liệu demo'],['all','Kết hợp thực tế và demo']],state.clusterAttrs.demoMode)}
    </div>
    ${state.clusterError?`<p class="form-error run-error" role="alert">${html(state.clusterError)}</p>`:''}
  </section>`;
}
function clusterDemoStatusCard() {
  if (!isManager()) return '';
  const batch=state.data.clusterDemoBatch;
  return `<section class="panel report-toolbar"><div>
      <strong>${batch?'Đang có dữ liệu demo khách hàng cho K-Means':'Chưa có dữ liệu demo khách hàng cho K-Means'}</strong>
      <p>${batch?'Tạo lúc '+fullTimestamp(batch.created_at)+' bởi '+html(batch.created_by)+' · '+nf.format(batch.customer_count)+' khách hàng, '+nf.format(batch.order_count)+' đơn hàng. Toàn bộ dữ liệu này là mô phỏng (mã khách bắt đầu bằng KHDEMO-), không ảnh hưởng dữ liệu thật và bị loại khỏi phân cụm trừ khi chủ động chọn "Bao gồm dữ liệu demo" ở trên.':
        'Tạo khoảng 120 khách hàng demo đa dạng ngành/quy mô/khu vực kèm lịch sử mua hàng hợp lý, phục vụ thử K-Means khi dữ liệu khách hàng thật chưa đủ. Có thể xóa sạch bất cứ lúc nào mà không ảnh hưởng dữ liệu thật.'}</p>
    </div>${batch?button('Xóa dữ liệu demo','cluster-demo-clear','',true):button('Tạo dữ liệu demo khách hàng','cluster-demo-generate','',true)}</section>`;
}
function clusterDemoGenerateDialog() {
  openDialog('Tạo dữ liệu demo khách hàng','Chỉ dùng cho thử nghiệm K-Means',
    `<p>Hệ thống sẽ tạo khoảng 120 khách hàng demo (mã KHDEMO-xxxx) chia thành nhiều nhóm đặc điểm khác nhau về ngành, quy mô, khu vực, kèm lịch sử đơn hàng hợp lý dùng các SKU đang có. Dữ liệu được đánh dấu demo rõ ràng, không gắn với doanh thu thật và có thể xóa sạch bất cứ lúc nào.</p>`,
    ()=>save('/api/clusters/demo/generate',{},'Đã tạo dữ liệu demo khách hàng.'),'Tạo dữ liệu demo');
}
function clusterDemoClearDialog() {
  openDialog('Xóa dữ liệu demo khách hàng','Không thể hoàn tác',
    `<p>Toàn bộ khách hàng, đơn hàng demo (mã KHDEMO-/CLDEMO-) thuộc đợt dữ liệu demo hiện tại sẽ bị xóa. Dữ liệu khách hàng và đơn hàng thật không bị ảnh hưởng.</p>`,
    ()=>save('/api/clusters/demo/clear',{},'Đã xóa dữ liệu demo khách hàng.'),'Xóa dữ liệu demo');
}
function clusterScanPanel() {
  const scan=state.clusterScan;
  if (!scan) return '';
  const rows=scan.scan.map(item=>[cell(item.k),numberCell(Math.round(item.inertia)),cell(item.silhouette==null?'Không tính được':one.format(item.silhouette))]);
  return `<section class="panel"><div class="panel-head"><div><h2>Chọn số cụm (K) bằng Elbow và Silhouette</h2>
    <p>${nf.format(scan.includedCount)} khách hàng đủ dữ liệu${scan.excludedCount?', '+nf.format(scan.excludedCount)+' khách hàng bị loại do thiếu giao dịch hợp lệ trong kỳ':''}.
    Inertia giảm chậm dần (điểm gấp khúc) và Silhouette cao là gợi ý cho K phù hợp — không có K mặc định.</p></div></div>
    ${gridTable(['K',['Inertia',true],['Silhouette',true]],rows)}</section>`;
}
const clusterDemoModeLabels={real:'Chỉ dữ liệu thực tế',demo:'Chỉ dữ liệu demo',all:'Kết hợp thực tế và demo'};
function clusterDemoModeLabel(run) {
  const mode=run.attributes?.demoMode??'real';
  const counts=run.preprocessing?.sourceCounts;
  return clusterDemoModeLabels[mode]+(mode==='all'&&counts?' ('+nf.format(counts.real)+' thực tế, '+nf.format(counts.demo)+' demo)':'');
}
function clusterMetricsPanel() {
  const run=state.clusterRun?.run;
  if (!run) return '';
  return metricStrip([
    ['Nguồn dữ liệu',clusterDemoModeLabel(run)],
    ['Khách hàng phân tích',nf.format(run.included_count)],
    ['Khách hàng bị loại',nf.format(run.excluded_count)],
    ['Số cụm (K)',nf.format(run.k)],
    ['Inertia',one.format(run.inertia)],
    ['Silhouette',run.silhouette==null?'Không tính được':one.format(run.silhouette)],
    ['Số vòng lặp',nf.format(run.iterations)+(run.converged?' (đã hội tụ)':' (chạm giới hạn)')]
  ]);
}
function clusterAxisOptions() {
  return [['r','Recency (ngày)',v=>v.r??0,v=>nf.format(v)+' ngày'],['f','Frequency (đơn)',v=>v.f,v=>nf.format(v)+' đơn'],
    ['m','Monetary (VND)',v=>v.m,v=>showMoney(v)],['distance','Khoảng cách tới trọng tâm',v=>v.distance,v=>one.format(v)]];
}
function clusterResultsPanel() {
  const data=state.clusterRun;
  if (!data) return '<p class="empty">Chưa có kết quả phân cụm. Hãy chọn kỳ, thuộc tính và bấm "Thực hiện phân cụm".</p>';
  const {run,clusters,results}=data;
  const config=state.data.config;
  const inputsCaption=clusterInputsCaption(run);
  const totalRevenue=clusters.reduce((sum,c)=>sum+c.revenue,0);
  const revenueItems=clusters.map(c=>({key:String(c.cluster),name:clusterDisplayName(c,config),revenue:c.revenue}));
  const axisOptions=clusterAxisOptions();
  const axisMap=new Map(axisOptions.map(([id,label,value,format])=>[id,{id,label,value,format}]));
  const f=screen('clusterResults');
  const axisX=axisMap.get(f.axisX)??axisMap.get('r');
  const axisY=axisMap.get(f.axisY)??axisMap.get('m');
  const industryRows=state.data.sectors.map(sector=>[cell(sector),...clusters.map(c=>numberCell(results.filter(r=>r.cluster===c.cluster&&r.sector===sector).length))]);
  const regionRows=state.data.branches.map(b=>[cell(b.name),...clusters.map(c=>numberCell(results.filter(r=>r.cluster===c.cluster&&r.branch===b.code).length))]);
  return `<div class="pair-grid">
      ${donutChart(clusters,{mode:'sum',valueFor:c=>c.size,groupBy:c=>String(c.cluster),title:'Số lượng khách hàng theo cụm',
        caption:'Kích thước mỗi cụm K-Means',emptyMessage:'Chưa có cụm.',centerLabel:'Khách hàng',
        filterKey:'none',colorBy:key=>clusterColor(+key),labelFor:key=>clusterDisplayName(clusters.find(c=>String(c.cluster)===key)??{cluster:key},config),legendLabel:'Các cụm',richTooltip:true})}
      <section class="panel"><div class="panel-head"><div><h2>Doanh thu theo cụm</h2><p>Tổng giá trị M (doanh số hợp lệ trong kỳ) mỗi cụm</p></div></div>
      ${paintRanking(revenueItems,key=>revenueItems.find(item=>item.key===key)?.name??('Cụm '+key),'revenue','','khách',item=>clusterColor(+item.key))}</section>
    </div>
    <div class="pair-grid">
      ${clusterScatterChart(results,axisX,axisY,run.k)}
      <section class="panel"><div class="panel-head"><div><h2>Chọn trục biểu đồ phân cụm</h2></div></div>
        ${inlineFilter('clusterResults','axisX','Trục ngang',axisOptions.map(([id,label])=>[id,label]),f.axisX??'r')}
        ${inlineFilter('clusterResults','axisY','Trục đứng',axisOptions.map(([id,label])=>[id,label]),f.axisY??'m')}
        <p class="panel-caption">Biểu đồ dùng đúng dữ liệu R/F/M và khoảng cách tới trọng tâm đã tính — không dùng PCA trong bản này vì hai trục thật đã đủ để quan sát sự phân tách giữa các cụm với RFM và khoảng cách thật.</p>
      </section>
    </div>
    <section class="panel"><h2>Phân bố ngành theo cụm</h2>${gridTable(['Ngành',...clusters.map(c=>clusterDisplayName(c,config))],industryRows)}</section>
    <section class="panel"><h2>Phân bố khu vực theo cụm</h2>${gridTable(['Khu vực',...clusters.map(c=>clusterDisplayName(c,config))],regionRows)}</section>
    <section class="panel cluster-profiles"><div class="panel-head"><div><h2>Hồ sơ từng cụm</h2>
      <p>Tổng doanh thu đang xem: ${showMoney(totalRevenue)}${inputsCaption?' · '+html(inputsCaption):''}</p></div></div>
      <div class="cluster-card-grid">${clusters.map(c=>{
        const suggestion=suggestClusterLabel(c,config);
        const hasManualName=!!c.name;
        return `<article class="panel cluster-card">
        <div class="cluster-card-head"><i class="swatch" style="background:${clusterColor(c.cluster)}"></i>
          <strong>${html(hasManualName?c.name:suggestion.name)}</strong>${statusBadge(nf.format(c.size)+' khách hàng')}</div>
        ${!hasManualName?`<p class="panel-caption">Tên gợi ý theo hồ sơ cụm — ${html(suggestion.reason)}</p>`:''}
        <p>${html(c.description||'')}</p>
        <p class="cluster-explanation">${html(c.explanation)}</p>
        <div class="row-actions">${button('Xem danh sách khách hàng','cluster-detail',String(c.cluster))}${isManager()?button('Đặt tên cụm','cluster-rename',String(c.cluster)):''}</div>
      </article>`;
      }).join('')}</div>
    </section>
    <section class="panel"><div class="panel-head"><div><h2>So sánh với một lần phân cụm khác</h2><p>Xem khách hàng đổi cụm giữa hai lần chạy</p></div></div>
      ${inlineFilter('clusterCompare','with','So sánh với',[['','Chọn lần phân cụm'],...state.data.clusterRuns.filter(item=>item.id!==run.id).map(item=>[item.id,dateLabel(item.created)+' · K='+item.k])],screen('clusterCompare').with)}
      ${button('So sánh','cluster-compare')}
      ${state.clusterCompareResult?`<p class="panel-caption">${nf.format(state.clusterCompareResult.movedCount)} khách hàng đổi cụm.</p>
        ${state.clusterCompareResult.moved.length?gridTable(['Mã khách hàng','Tên khách hàng','Cụm cũ','Cụm mới'],
          state.clusterCompareResult.moved.map(item=>[cell(item.code),cell(item.name),cell('Cụm '+item.from),cell('Cụm '+item.to)])):'<p class="empty">Không có khách hàng nào đổi cụm.</p>'}`:''}
    </section>
    <div class="row-actions">${button('Xuất Excel','cluster-export')}</div>`;
}
function clusterCrossReferencePanel() {
  if (!state.clusterRun || !state.customerRfmLookup) return '';
  const {clusters,results}=state.clusterRun;
  const rows=segments.map(segment=>[cell(segment.label),...clusters.map(c=>{
    const codes=new Set(results.filter(r=>r.cluster===c.cluster).map(r=>r.code));
    const count=state.customerRfmLookup.results.filter(item=>item.segment===segment.id&&codes.has(item.code)).length;
    return numberCell(count);
  })]);
  return `<section class="panel"><div class="panel-head"><div><h2>Đối chiếu Phân khúc RFM với Cụm K-Means</h2>
    <p>Số khách hàng theo từng phân khúc RFM trong mỗi cụm — giúp thấy khách cùng phân khúc RFM nhưng khác cụm do khác biệt ngành/khu vực/quy mô/nhóm sản phẩm.</p></div></div>
    ${gridTable(['Phân khúc RFM',...clusters.map(c=>clusterDisplayName(c,state.data.config))],rows)}</section>`;
}
function renderClusters() {
  return clusterDemoStatusCard()+clusterTools()+clusterScanPanel()+clusterMetricsPanel()+clusterResultsPanel()+clusterCrossReferencePanel()+
    `<details class="panel method"><summary>Cách đọc kết quả phân cụm K-Means</summary>
      <p>K-Means là thuật toán gom nhóm khách hàng có đặc điểm gần nhau (RFM và/hoặc thuộc tính B2B đã chọn) thành K cụm, dựa trên khoảng cách thật giữa các khách hàng sau khi đã chuẩn hóa dữ liệu — không phải quy tắc cố định như RFM.</p>
      <p>Mỗi lần chạy là một phiên độc lập, lưu đầy đủ tham số (K, thuộc tính, cách chuẩn hóa, seed) để có thể xem lại hoặc so sánh. Đổi tên cụm chỉ thay đổi tên hiển thị, không thay đổi kết quả thuật toán.</p></details>`;
}
function clusterDetail(clusterIndexText) {
  const data=state.clusterRun;
  if (!data) return;
  const clusterIndex=+clusterIndexText;
  const summary=data.clusters.find(c=>c.cluster===clusterIndex);
  const members=data.results.filter(r=>r.cluster===clusterIndex);
  openDialog(clusterDisplayName(summary,state.data.config),nf.format(summary.size)+' khách hàng · '+percent(summary.revenueShare*100)+' doanh thu',
    metricStrip([['Khách hàng',nf.format(summary.size)],['Doanh thu',...compactMoney(summary.revenue)],
      ['Recency TB',summary.avgR==null?'—':nf.format(Math.round(summary.avgR))+' ngày'],['Frequency TB',summary.avgF==null?'—':one.format(summary.avgF)+' đơn'],
      ['Monetary TB',summary.avgM==null?'—':showMoney(Math.round(summary.avgM))]])+
    `<p class="cluster-explanation">${html(summary.explanation)}</p>`+
    gridTable(['Mã khách hàng','Tên khách hàng','Ngành','Khu vực','Quy mô','R','F','M','Phụ trách'],
      members.map(item=>[cell(item.code),td(linkButton(item.name,'customer-detail',item.code)),cell(item.sector),cell(branchName(item.branch)),
        cell(item.company_size?byId(state.data.companySizes,'code',item.company_size)?.name??item.company_size:'Chưa cập nhật'),
        numberCell(item.r??0),numberCell(item.f),moneyCell(item.m),cell(ownerLabel(state.customers.get(item.code)))])),
    null,undefined,true);
}
function clusterRenameDialog(clusterIndexText) {
  const data=state.clusterRun;
  if (!data) return;
  const clusterIndex=+clusterIndexText;
  const summary=data.clusters.find(c=>c.cluster===clusterIndex);
  openDialog('Đặt tên cụm '+clusterIndex,summary.explanation,
    formField('name','Tên cụm',clusterDisplayName(summary,state.data.config),{required:true,wide:true,placeholder:'Ví dụ: Khách hàng tiềm năng cao'})+
    formField('description','Mô tả / diễn giải',summary.description||'',{type:'textarea',wide:true}),
    form=>saveClusterLabelText(data.run.id,clusterIndex,formValue(form,'name'),formValue(form,'description')),'Lưu tên cụm');
}
function clusterTableData() {
  const data=state.clusterRun;
  if (!data) return [];
  return [['Mã khách hàng','Tên khách hàng','Cụm','Tên cụm','Ngành','Khu vực','Quy mô','R (ngày)','F (đơn)','M (VND)','Phụ trách'],
    ...data.results.map(item=>{
      const summary=data.clusters.find(c=>c.cluster===item.cluster);
      return [item.code,item.name,item.cluster,summary?.name||'',item.sector,branchName(item.branch),
        item.company_size?byId(state.data.companySizes,'code',item.company_size)?.name??item.company_size:'Chưa cập nhật',
        item.r??'',item.f,item.m,ownerLabel(state.customers.get(item.code))];
    })];
}
function riskLevelTone(id) {
  return id==='high'?'':id==='medium'?'warn':'muted';
}
function churnRiskSortRank(level) {
  return {high:0,medium:1,low:2,insufficient:3}[level]??4;
}
function churnRiskRows() {
  const f=screen('churnRisk');
  const owner=isManager()?f.owner:'';
  const scoped=state.data.rows.filter(row=>(!f.branch||row.branch===f.branch)&&(!owner||state.customers.get(row.customer)?.owner===owner));
  return calculateChurnRisk(scoped,state.data.date);
}
function riskAdvice(item) {
  if (item.riskLevel==='insufficient') return {action:'Liên hệ tìm hiểu nhu cầu mua hàng.',
    reason:'Chưa có đủ lịch sử mua để xác định chu kỳ (chỉ '+item.purchaseDates+' ngày mua khác nhau, cần tối thiểu 3).'};
  if (item.riskLevel==='high') return {action:'Hỏi kế hoạch nhập hàng kỳ tới.',
    reason:'Thời gian chưa mua đã gấp '+one.format(item.ratio)+' lần chu kỳ thông thường.'};
  if (item.riskLevel==='medium') return {action:'Gửi lời nhắc sản phẩm hoặc ưu đãi tái mua.',
    reason:'Thời gian chưa mua đã gần bằng chu kỳ thông thường (gấp '+one.format(item.ratio)+' lần).'};
  return {action:'Duy trì liên hệ định kỳ.',reason:'Khách hàng vẫn mua trong chu kỳ bình thường (gấp '+one.format(item.ratio)+' lần).'};
}
function riskLevelTabs(level) {
  return `<div class="risk-level-tabs" role="group" aria-label="Lọc theo mức rủi ro">
    <button type="button" data-business="risk-level-filter" data-key="" aria-pressed="${!level}">Tất cả</button>
    ${riskLevels.map(r=>`<button type="button" data-business="risk-level-filter" data-key="${r.id}" aria-pressed="${level===r.id}">${html(r.label)}</button>`).join('')}
  </div>`;
}
function riskPriorityCard(item) {
  const level=byId(riskLevels,'id',item.riskLevel);
  const advice=riskAdvice(item);
  const ratioLine=item.riskLevel==='insufficient'
    ? 'Chỉ '+nf.format(item.purchaseDates)+' lần mua khác ngày, chưa đủ để tính chu kỳ.'
    : 'Gấp '+one.format(item.ratio)+' lần chu kỳ';
  return `<button type="button" class="risk-card" data-business="risk-detail" data-key="${html(item.code)}">
    <div class="risk-card-head"><strong>${html(customerName(item.code))}</strong>${statusBadge(level.label,riskLevelTone(level.id))}</div>
    <dl class="risk-card-stats">
      <div><dt>Chưa mua</dt><dd>${nf.format(item.daysSince)} ngày</dd></div>
      <div><dt>Chu kỳ</dt><dd>${item.cycle?nf.format(item.cycle)+' ngày':'—'}</dd></div>
    </dl>
    <p class="risk-card-ratio">${html(ratioLine)}</p>
    <p class="risk-card-advice">${html(advice.action)}</p>
  </button>`;
}
function churnRiskFilterBar() {
  const f=screen('churnRisk');
  const asOf=state.data.date;
  return `<section class="filter-bar" aria-label="Bộ lọc">
    <span class="filter-label">${icon('filter')} Bộ lọc</span>
    <span class="badge">${icon('calendar')} Ngày đánh giá ${dateLabel(asOf)}</span>
    <span class="badge">Cảnh báo theo quy tắc</span>
    ${inlineFilter('churnRisk','branch','Chi nhánh',[['','Tất cả chi nhánh'],...state.data.branches.map(b=>[b.code,b.name])],f.branch)}
    ${isManager()?inlineFilter('churnRisk','owner','Phụ trách',[['','Tất cả'],...state.data.salespeople.map(p=>[p.username,p.name])],f.owner):''}
    ${inlineSearch('churnRisk',f.term,'Tìm mã hoặc tên khách hàng')}
  </section>`;
}
function renderChurnRisk() {
  const asOf=state.data.date;
  const all=churnRiskRows();
  const f=screen('churnRisk');
  const highRisk=all.filter(r=>r.riskLevel==='high');
  const kpiRevenue=highRisk.reduce((s,r)=>s+r.recentRevenue,0);
  const [amt,unit]=compactMoney(kpiRevenue);
  const leveled=all.filter(r=>r.riskLevel!=='insufficient');
  const insufficientCount=all.length-leveled.length;
  const results=all.filter(r=>(!f.level||f.level===r.riskLevel)&&textMatch(f.term,r.code,customerName(r.code)));
  const sorted=[...results].sort((a,b)=>churnRiskSortRank(a.riskLevel)-churnRiskSortRank(b.riskLevel)||b.recentRevenue-a.recentRevenue);
  const eligible=all.filter(r=>r.signalEligible);
  const orderDeclineCount=eligible.filter(r=>r.orderDecline).length;
  const valueDeclineCount=eligible.filter(r=>r.valueDecline).length;
  const caption=nf.format(results.length)+' khách hàng phù hợp bộ lọc';
  const priorityPanel=f.showAll?
    tableSection('Khách hàng cần ưu tiên chăm sóc',caption,
      ['Mã khách hàng','Tên khách hàng','Mức rủi ro',['Số ngày chưa mua',true],['Chu kỳ mua điển hình',true],'Phụ trách'],
      sorted.map(item=>{
        const level=byId(riskLevels,'id',item.riskLevel);
        return [cell(item.code),td(linkButton(customerName(item.code),'risk-detail',item.code)),
          td(`<i class="segment-dot" style="background:${level.color}"></i>${statusBadge(level.label,riskLevelTone(level.id))}`),
          numberCell(item.daysSince),td(item.cycle?nf.format(item.cycle)+' ngày':'Chưa đủ dữ liệu'),
          cell(ownerLabel(state.customers.get(item.code)))];
      }),'','churnRisk',12,riskLevelTabs(f.level)+button('Thu gọn danh sách','risk-toggle-all')):
    `<section class="panel risk-priority"><div class="panel-head"><div><h2>Khách hàng cần ưu tiên chăm sóc</h2><p>${html(caption)}</p></div>
      ${riskLevelTabs(f.level)}</div>
      <div class="risk-cards">${sorted.length?sorted.slice(0,6).map(riskPriorityCard).join(''):emptyTable()}</div>
      ${sorted.length>6?`<div class="risk-priority-foot">${button('Xem tất cả ('+nf.format(sorted.length)+')','risk-toggle-all')}</div>`:''}
    </section>`;
  return churnRiskFilterBar()+
    metricStrip([
      ['Khách hàng rủi ro cao',nf.format(highRisk.length)],
      ['Doanh thu lịch sử rủi ro cao (12 tháng đến '+dateLabel(asOf)+')',amt,unit]
    ])+
    `<div class="charts">
      ${priorityPanel}
      ${donutChart(leveled,{mode:'items',groupBy:r=>r.riskLevel,title:'Phân bố mức rủi ro',
        caption:(insufficientCount?nf.format(insufficientCount)+' khách chưa đủ dữ liệu, không tính vào '+nf.format(leveled.length)+' khách làm mẫu · ':'')+'Theo phạm vi đã lọc ở trên, không đổi theo bộ lọc danh sách',
        emptyMessage:'Chưa có khách hàng để phân tích.',centerLabel:'Khách hàng',
        colorBy:id=>byId(riskLevels,'id',id).color,labelFor:id=>byId(riskLevels,'id',id).label,
        legendLabel:'Lọc theo mức rủi ro',clickAction:'risk-level-filter',isActive:id=>f.level===id,richTooltip:true})}
    </div>
    <section class="panel"><div class="panel-head"><div><h2>Tín hiệu cần theo dõi</h2>
      <p>Số đơn hoặc giá trị mua giảm trong 180 ngày gần nhất so với 180 ngày trước đó · chỉ mang tính tham khảo, không dùng để xếp mức</p></div></div>
      ${eligible.length?paintRanking([{key:'orderDecline',count:orderDeclineCount},{key:'valueDecline',count:valueDeclineCount}],
        key=>key==='orderDecline'?'Số đơn giảm':'Giá trị mua giảm','count','','khách'):emptyTable('Chưa đủ 360 ngày dữ liệu để so sánh tín hiệu.')}
    </section>
    <details class="panel method"><summary>Cách đọc kết quả và lộ trình nâng cấp</summary>
      <p>Chu kỳ mua điển hình là trung vị khoảng cách giữa các ngày mua hợp lệ khác nhau. Số ngày chưa mua tính từ lần mua hợp lệ gần nhất đến ngày đánh giá. Khách có dưới 3 ngày mua khác nhau được đánh dấu "Chưa đủ dữ liệu".</p>
      <p>Mức rủi ro xếp theo tỷ lệ số ngày chưa mua / chu kỳ: dưới 1,3 lần là Thấp, từ 1,3 đến dưới 2 lần là Trung bình, từ 2 lần trở lên là Cao.</p>
      <p>Doanh thu lịch sử của nhóm rủi ro cao là tổng giá trị giao dịch hợp lệ trong 12 tháng kết thúc vào ngày đánh giá, chỉ tính khách đang ở mức rủi ro cao.</p>
      <p><strong>Lộ trình nâng cấp bằng Machine Learning (khi có đủ dữ liệu lịch sử):</strong> nhãn dự báo là khách không phát sinh đơn hợp lệ trong 90 ngày sau mốc đánh giá; chỉ gán nhãn cho các mốc có đủ 90 ngày theo dõi sau đó. Bắt đầu với Logistic Regression, chia tập huấn luyện/xác thực/kiểm thử theo thời gian với khoảng cách đủ để cửa sổ gán nhãn không chồng giai đoạn đánh giá kế tiếp, so sánh với quy tắc hiện tại bằng PR-AUC và độ chính xác danh sách ưu tiên trước khi chọn hiển thị mặc định, và chỉ hiển thị xác suất sau khi đã kiểm tra hiệu chỉnh. Khi dùng mô hình, trang sẽ hiển thị phiên bản, ngày đánh giá, khoảng dự báo, biểu đồ đặc trưng quan trọng và giải thích tăng/giảm điểm cho từng khách. Mục này chưa triển khai trên bản demo.</p>
    </details>`;
}
function riskDetail(code) {
  const item=churnRiskRows().find(row=>row.code===code);
  if (!item) return;
  const level=byId(riskLevels,'id',item.riskLevel);
  const recent=item.orders.slice(-5).reverse();
  const advice=riskAdvice(item);
  const signalNote=!item.signalEligible?'Chưa đủ 360 ngày dữ liệu để so sánh tín hiệu suy giảm.':
    (item.orderDecline||item.valueDecline)?'Tín hiệu tham khảo: '+[item.orderDecline?'số đơn giảm':'',item.valueDecline?'giá trị mua giảm':''].filter(Boolean).join(', ')+
      ' trong 180 ngày gần nhất so với 180 ngày trước đó. Không dùng để xếp mức.':
    'Không có tín hiệu suy giảm trong 180 ngày gần nhất.';
  openDialog(customerName(code),code+' · '+level.label,
    metricStrip([['Số ngày chưa mua',nf.format(item.daysSince),'ngày'],['Chu kỳ mua điển hình',item.cycle?nf.format(item.cycle):'—','ngày']])+
    (item.cycle?paintRanking([{key:'since',days:item.daysSince},{key:'cycle',days:item.cycle}],
      key=>key==='since'?'Số ngày chưa mua':'Chu kỳ mua điển hình','days','','ngày'):'')+
    `<section class="dialog-subsection"><h3>Lịch sử mua gần đây</h3>
      ${recent.length?gridTable(['Ngày mua',['Giá trị',true]],recent.map(o=>[cell(dateLabel(o.date)),moneyCell(o.total)])):emptyTable('Chưa có giao dịch hợp lệ.')}</section>`+
    `<section class="dialog-subsection"><h3>Căn cứ đánh giá</h3>
      ${detailFields([['Mua gần nhất',dateLabel(item.last)],['Số ngày chưa mua',nf.format(item.daysSince)+' ngày'],
        ['Chu kỳ mua điển hình',item.cycle?nf.format(item.cycle)+' ngày (trung vị trên '+item.purchaseDates+' ngày mua khác nhau)':'Chưa đủ dữ liệu (chỉ '+item.purchaseDates+' ngày mua khác nhau, cần tối thiểu 3)'],
        ['Tỷ lệ chậm chu kỳ',item.ratio?one.format(item.ratio)+' lần':'—'],
        ['Mức rủi ro',level.label+' (ngưỡng: dưới 1,3 lần Thấp · 1,3 đến dưới 2 lần Trung bình · từ 2 lần Cao)']])}</section>`+
    `<section class="dialog-subsection"><h3>Đề xuất chăm sóc</h3><p>${html(advice.action)}</p><p class="panel-caption">${html(advice.reason)}</p>
      <p class="panel-caption">${html(signalNote)}</p></section>`+
    `<div class="row-actions">${button('Xem hồ sơ khách hàng','customer-detail',code)}${button('Xem lịch sử mua hàng','customer-orders',code,true)}</div>`,
    null,undefined,true);
}
function configEquivalent(a,b) {
  if (!a||!b||a.method!==b.method||a.riskDays!==b.riskDays||a.lostDays!==b.lostDays) return false;
  const same=key=>JSON.stringify(a[key])===JSON.stringify(b[key]);
  return same('percentiles')&&same('recency')&&same('frequency')&&same('monetary');
}
async function ensureRfmPeriodsData() {
  if (!state.data?.profile?.canAnalyze || state.rfmPeriodsLoading) return;
  const currentSpan=state.rfmStart&&state.rfmEnd?(day(state.rfmEnd)-day(state.rfmStart)):null;
  const candidates=[...state.data.periods].sort((a,b)=>{
    if (currentSpan===null) return 0;
    const spanOf=p=>Math.abs(day(p.end_date)-day(p.start_date));
    return Math.abs(spanOf(a)-currentSpan)-Math.abs(spanOf(b)-currentSpan);
  }).slice(0,8);
  const missing=candidates.filter(p=>!state.rfmPeriodsData.has(p.id));
  if (!missing.length) return;
  state.rfmPeriodsLoading=true;
  try {
    const fetched=await Promise.all(missing.map(p=>api('/api/rfm/run?id='+encodeURIComponent(p.id)).catch(()=>null)));
    missing.forEach((p,i)=>{ if (fetched[i]) state.rfmPeriodsData.set(p.id,fetched[i]); });
  } finally {
    state.rfmPeriodsLoading=false;
    if (state.page==='rfm') renderMain();
  }
}
async function ensureCustomerRfmLookup() {
  if (!state.data?.profile?.canAnalyze || state.customerRfmLookup || state.customerRfmLoading) return;
  state.customerRfmLoading = true;
  try {
    state.customerRfmLookup = await api('/api/rfm/preview');
  } catch {
    state.customerRfmLookup = null;
  } finally {
    state.customerRfmLoading = false;
    if (state.page === 'customerAnalytics' || state.page === 'behavior') renderMain();
  }
}
// Tải lần chạy K-Means đã lưu gần nhất (độc lập với state.clusterRun của trang Phân khúc khách hàng) để
// trang Tổng quan khách hàng hiển thị số lượng VIP/Thường xuyên/Nguy cơ rời bỏ/Ít giao dịch theo "kết quả
// phân khúc đã lưu gần nhất", không tự chạy lại K-Means.
async function ensureOverviewClusterRun() {
  if (!state.data?.profile?.canAnalyze || state.overviewClusterRun || state.overviewClusterLoading) return;
  const latestId = state.data.clusterRuns?.[0]?.id;
  if (!latestId) return;
  state.overviewClusterLoading = true;
  try {
    state.overviewClusterRun = await api('/api/clusters/run?id=' + encodeURIComponent(latestId));
  } catch {
    state.overviewClusterRun = null;
  } finally {
    state.overviewClusterLoading = false;
    if (state.page === 'customerAnalytics') renderMain();
  }
}
async function loadRfm(id) {
  if (state.rfmBusy) return;
  state.rfmError='';
  if (!id&&isManager()) {
    state.rfmRun=null;
    renderMain();
    return;
  }
  const profile=state.data.profile.id;
  try {
    state.rfmLoading=true;
    const result=await api(id?'/api/rfm/run?id='+encodeURIComponent(id):'/api/rfm/preview');
    if (state.data.profile.id!==profile) return;
    state.rfmRun=result;
    state.rfmStart=result.run.start_date;
    state.rfmEnd=result.run.end_date;
    state.rfmDate=result.run.as_of;
    state.filters.branch=result.run.branch;
    state.filters.product=result.run.product;
    state.segment='';
    screen('rfm').page=1;
  } catch (issue) {
    state.rfmError=issue.message;
  } finally {
    state.rfmLoading=false;
  }
  if (state.page==='rfm') void ensureRfmPeriodsData();
  if (state.page==='rfm'||state.page==='reports') renderMain();
}
async function runRfm() {
  if (state.rfmBusy||!isManager()) return;
  state.rfmBusy=true;
  state.rfmError='';
  const profile=state.data.profile.id;
  renderMain();
  try {
    const next=await post('/api/rfm/run',rfmPeriodUi());
    if (state.data.profile.id!==profile) return;
    installData(next.workspace,false);
    state.rfmRun={run:next.run,results:next.results};
    state.segment='';
    screen('rfm').page=1;
    notify('Đã lưu kết quả RFM cho kỳ phân tích.');
    void ensureRfmPeriodsData();
  } catch (issue) {
    state.rfmError=issue.message;
  } finally {
    state.rfmBusy=false;
    renderMain();
  }
}

const reportTypes=[['sales','Doanh số theo kỳ'],['orders','Đơn hàng'],['customers','Khách hàng'],['rfm','Kết quả RFM']];
function rfmTableData(rows) {
  return [['Mã khách hàng','Tên khách hàng','Mua gần nhất','R (ngày)','F (đơn)','M (VND)','Điểm R','Điểm F','Điểm M','Mã RFM','Phân khúc','Nhân viên phụ trách'],
    ...rows.map(item=>[item.code,customerName(item.code),dateLabel(item.last),item.r,item.f,item.m,item.rScore,item.fScore,item.mScore,item.score,byId(segments,'id',item.segment).label,ownerLabel(state.customers.get(item.code))])];
}
function reportData() {
  const key=screen('reports').type??'sales';
  const f=state.filters;
  const rows=analysisRows();
  let table=[];
  if (key==='rfm') table=rfmTableData(rfmRows());
  if (key==='orders') {
    table=[['Mã đơn','Ngày bán','Khách hàng','Chi nhánh','Trạng thái','Sản lượng','Doanh số (VND)'],
      ...getOrders(rows).map(order=>[order.code,dateLabel(order.date),customerName(order.customer),branchName(order.branch),uiOrderStatuses[order.status],order.units,order.total])];
  }
  if (key==='customers') {
    table=[['Mã khách hàng','Tên khách hàng','Lĩnh vực','Phụ trách','Số đơn','Giá trị mua (VND)','Lần mua cuối'],
      ...aggregateBy(rows,row=>row.customer).map(item=>[item.key,customerName(item.key),state.customers.get(item.key)?.sector,ownerLabel(state.customers.get(item.key)),item.count,item.revenue,dateLabel(item.last)])];
  }
  if (key==='sales') {
    const aggregate=series(rows,f,state.groupBy)??[];
    const orders=series(rows,f,state.groupBy,true)??[];
    table=[['Kỳ báo cáo','Doanh số (VND)','Số đơn'],
      ...aggregate.map((item,index)=>[item.name,item.value,orders[index].value])];
  }
  const dateFrom=key==='rfm'?state.rfmStart:f.start;
  const dateTo=key==='rfm'?state.rfmEnd:f.end;
  return {key,title:reportTypes.find(([code])=>code===key)[1],table,
    caption:dateLabel(dateFrom)+' – '+dateLabel(dateTo)+' · '+(f.branch?branchName(f.branch):'Toàn bộ chi nhánh được cấp')};
}
function renderReports() {
  const data=reportData();
  const f=screen('reports');
  const toolbar=`<section class="panel report-toolbar"><div><strong>Loại báo cáo</strong>
    <p class="panel-caption">Dữ liệu xuất theo bộ lọc hiện tại.</p></div>
    <div class="row-actions">${inlineFilter('reports','type','Báo cáo',reportTypes,data.key)}
    ${data.key==='sales'?inlineFilter('reports','period','Nhóm theo',[['month','Tháng'],['quarter','Quý'],['year','Năm']],state.groupBy):''}
    ${inlineFilter('reports','format','Định dạng',[['xlsx','Excel (.xlsx)'],['pdf','PDF (.pdf)'],['csv','CSV (.csv)']],f.format??'xlsx')}
    ${button('Tải báo cáo','report-export','',true)}</div></section>`;
  return toolbar+filters()+(data.key==='rfm'?rfmTools():'')+
    tableSection(data.title,data.caption,data.table[0],data.table.slice(1).map(row=>row.map(value=>typeof value==='number'?numberCell(value):cell(value))),'','report-preview',14);
}
function saveDownload(blob,name) {
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function csvBlob(table) {
  return new Blob(['\ufeff'+table.map(row=>row.map(value=>{
    let text=String(value??'');
    if (typeof value==='string'&&/^[\s]*[=+\-@]/.test(text)) text="'"+text;
    return '"'+text.replaceAll('"','""')+'"';
  }).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
}

function pdfFromJpegs(pages,width,height) {
  const blocks=[];
  const offsets=[0];
  let size=0;
  const write=value=>{
    const part=typeof value==='string'?utf8.encode(value):value;
    size+=part.length;
    blocks.push(part);
  };
  const object=(id,data)=>{
    offsets[id]=size;
    write(id+' 0 obj\n');
    for (const part of data) write(part);
    write('\nendobj\n');
  };
  write('%PDF-1.4\n');
  object(1,['<< /Type /Catalog /Pages 2 0 R >>']);
  object(2,['<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>']);
  for (const [index,image] of pages.entries()) {
    const id=3+index*3;
    const drawing='q\n842 0 0 595 0 0 cm\n/Sheet Do\nQ\n';
    object(id,['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Sheet '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>']);
    object(id+1,['<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+image.length+' >>\nstream\n',image,'\nendstream']);
    object(id+2,['<< /Length '+drawing.length+' >>\nstream\n',drawing,'endstream']);
  }
  const trailer=size;
  write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join(''));
  write('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+trailer+'\n%%EOF\n');
  return new Blob(blocks,{type:'application/pdf'});
}

async function makePdf(title,caption,table,footer='') {
  const headers=table[0];
  const rows=table.slice(1);
  const perPage=22, width=1684, height=1190, margin=70;
  const pages=[];
  const lengths=headers.map((header,index)=>Math.max(String(header).length+3,Math.min(36,Math.max(5,...rows.slice(0,250).map(row=>String(row[index]??'').length)))));
  const total=lengths.reduce((sum,value)=>sum+value,0);
  const columns=lengths.map(length=>length*(width-2*margin)/total);
  const count=Math.max(1,Math.ceil(rows.length/perPage));
  for (let page=0;page<count;page++) {
    const canvas=document.createElement('canvas');
    canvas.width=width;
    canvas.height=height;
    const ctx=canvas.getContext('2d',{alpha:false});
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,width,height);
    function label(value,x,y,size,color='#4c2530',weight='500',maxWidth=1000) {
      const text=String(value??'').replace(/[\r\n]+/g,' ');
      ctx.fillStyle=color;
      ctx.font=weight+' '+size+'px "Segoe UI", Arial, sans-serif';
      if (ctx.measureText(text).width<=maxWidth) {
        ctx.fillText(text,x,y);
        return;
      }
      let short=text;
      while (short&&ctx.measureText(short+'…').width>maxWidth) short=short.slice(0,-1);
      ctx.fillText(short+'…',x,y);
    }
    ctx.fillStyle='#5b0017';
    ctx.fillRect(0,0,width,13);
    label('DKB',margin,63,32,'#800020','800');
    label(companyName,margin+88,63,22,'#4c2530','700',width-2*margin-88);
    label(title,margin,116,46,'#3e1f28','700',width-2*margin);
    label(caption,margin,151,23,'#69585e','500',width-2*margin);
    ctx.fillStyle='#f6e6eb';
    ctx.fillRect(margin,180,width-2*margin,42);
    let x=margin;
    headers.forEach((name,index)=>{
      label(name,x+9,208,19,'#471e2c','700',columns[index]-18);
      x+=columns[index];
    });
    rows.slice(page*perPage,(page+1)*perPage).forEach((row,r)=>{
      const y=222+38*r;
      if (r%2===0) {
        ctx.fillStyle='#fbf5f7';
        ctx.fillRect(margin,y,width-2*margin,38);
      }
      let column=margin;
      row.forEach((raw,index)=>{
        label(typeof raw==='number'?nf.format(raw):raw,column+9,y+26,20,'#48353c','500',columns[index]-18);
        column+=columns[index];
      });
    });
    label(footer||'Phạm vi dữ liệu: '+state.data.profile.scope,margin,1118,22,'#800020','700',width-2*margin-108);
    label('Trang '+(page+1)+' / '+count,width-margin-130,1151,19,'#69585e','700');
    label('Website demo Đại Kinh Bắc',margin,1151,18,'#69585e');
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.91));
    pages.push(new Uint8Array(await blob.arrayBuffer()));
  }
  return pdfFromJpegs(pages,width,height);
}
async function exportReport(format,data) {
  if (data.table.length<2) {
    notify('Không có dữ liệu để xuất báo cáo.');
    return;
  }
  if (format==='pdf') {
    const progress='Đang tạo tệp PDF…';
    notify(progress);
    const blob=await makePdf(data.title,data.caption,data.table,data.footer);
    const suffix=data.filename??'bao-cao-'+data.key;
    saveDownload(blob,suffix+'.pdf');
  } else {
    saveDownload(format==='xlsx'?makeWorkbook(data.table):csvBlob(data.table),'bao-cao-'+data.key+'.'+format);
  }
  notify('Đã tạo tệp báo cáo.');
}
async function quotePdf(code) {
  const item=byId(state.data.quotes,'code',code);
  if (!item) return;
  return exportReport('pdf',{
    title:'Báo giá '+code,key:code,filename:'bao-gia-'+code,
    caption:customerName(item.customer)+' · Lập '+dateLabel(item.created)+' · Hiệu lực đến '+dateLabel(item.expires)+' · '+quoteStatusLabel(item),
    table:[['SKU','Sản phẩm','Số lượng','Đơn giá (VND)','Chiết khấu','Thuế','Thành tiền (VND)'],
      ...item.lines.map(line=>[line.sku,line.name,line.qty,line.price,percent(line.discount),percent(line.tax??0),line.total])],
    footer:'Tổng giá trị '+showMoney(item.total)+
      (item.payment_terms?' · TT thanh toán: '+item.payment_terms:'')+
      (item.delivery_terms?' · ĐK giao hàng: '+item.delivery_terms:'')+(item.note?' · '+item.note:'')
  });
}
function visitCustomerOrders(code,fromRfm=false) {
  if (!state.customers.has(code)) return;
  const f=state.filters;
  f.customer=code;
  if (state.page==='customers'||fromRfm) {
    f.range='custom';
    f.end=fromRfm?state.rfmDate:today();
    f.start=state.data.rows.filter(row=>row.customer===code&&row.date<=f.end).reduce((start,row)=>row.date<start?row.date:start,f.end);
    f.product='';
    f.status='';
  }
  state.orderPage=1;
  state.search='';
  if (dialog.open) dialog.close();
  replacePage('orders');
}

const aiSuggestions=[
  'Doanh thu theo chi nhánh trong quý này là bao nhiêu?','Top 5 khách hàng theo doanh số',
  'SKU nào đang dưới mức tồn kho tối thiểu?','Nhóm sản phẩm nào bán chạy nhất tháng này?',
  'Khách hàng nào có nguy cơ rời bỏ cao nhất?','Tồn kho hiện tại ở Kho Miền Bắc là bao nhiêu?'
];
function aiChartEligible(columns,rows) {
  if (!columns||!rows||rows.length<2||rows.length>12||columns.length!==2) return null;
  const [a,b]=columns;
  const sample=rows[0];
  const aNum=typeof sample[a]==='number', bNum=typeof sample[b]==='number';
  if (aNum===bNum) return null;
  return aNum?{labelKey:b,valueKey:a}:{labelKey:a,valueKey:b};
}
function aiBarChart(rows,labelKey,valueKey) {
  const x0=57,x1=601,y0=178,y1=15;
  const max=Math.max(1,...rows.map(r=>Math.abs(Number(r[valueKey]))||0));
  const groupWidth=(x1-x0)/rows.length;
  const barWidth=Math.min(60,groupWidth*0.55);
  const scale=v=>(y0-y1)*Math.abs(v)/max;
  return `<svg class="trend ai-chart" viewBox="0 0 620 205" role="group" aria-label="Biểu đồ kết quả truy vấn">
    <path d="M${x0} ${y0}H${x1}" stroke="var(--line)"/>
    ${rows.map(r=>{
      const h=scale(Number(r[valueKey])||0);
      const label=String(r[labelKey]??'—');
      const shortLabel=label.length>12?label.slice(0,11)+'…':label;
      const valueLabel=typeof r[valueKey]==='number'?nf.format(r[valueKey]):String(r[valueKey]??'—');
      const gx=x0+groupWidth*(rows.indexOf(r))+groupWidth/2;
      return `<g><title>${html(label)}: ${html(valueLabel)}</title>
        <rect x="${(gx-barWidth/2).toFixed(1)}" y="${(y0-h).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${h.toFixed(1)}" fill="var(--brand)" rx="3"/>
        <text x="${gx.toFixed(1)}" y="${(y0-h-6).toFixed(1)}" text-anchor="middle" font-weight="700">${html(valueLabel)}</text>
        <text x="${gx.toFixed(1)}" y="198" text-anchor="middle">${html(shortLabel)}</text>
      </g>`;
    }).join('')}
  </svg>`;
}
function aiChartForRows(columns,rows) {
  const spec=aiChartEligible(columns,rows);
  return spec?`<div class="trend-wrap ai-chart-wrap">${aiBarChart(rows,spec.labelKey,spec.valueKey)}</div>`:'';
}
function aiResultTable(columns,rows) {
  if (!columns?.length||!rows?.length) return '';
  const shown=rows.slice(0,50);
  const headers=columns.map(key=>[key,typeof rows[0][key]==='number']);
  const body=shown.map(row=>columns.map(key=>typeof row[key]==='number'?numberCell(row[key]):cell(row[key])));
  return `<div class="ai-result">${gridTable(headers,body)}${rows.length>50?`<p class="ai-note">Hiển thị 50/${nf.format(rows.length)} dòng đầu.</p>`:''}</div>`;
}
function aiMessageHtml(m,index) {
  if (m.role==='user') return `<div class="ai-message user">${html(m.text)}</div>`;
  return `<div class="ai-message assistant${m.error?' ai-error':''}">
    <p>${html(m.text)}</p>
    ${aiResultTable(m.columns,m.rows)}
    ${aiChartForRows(m.columns,m.rows)}
    ${m.sql?`<button type="button" class="link-button ai-sql-toggle" data-business="ai-toggle-sql" data-key="${index}">${m.showSql?'Ẩn câu truy vấn SQL':'Xem câu truy vấn SQL'}</button>
      ${m.showSql?`<pre class="ai-sql">${html(m.sql)}</pre>`:''}`:''}
  </div>`;
}
function scrollAiThread() {
  const thread=document.getElementById('ai-thread');
  if (thread) thread.scrollTop=thread.scrollHeight;
}
async function askAiQuestion(text) {
  const input=document.getElementById('ai-input');
  const question=(text??input?.value??'').trim();
  if (!question||state.aiBusy) return;
  state.aiMessages.push({role:'user',text:question});
  state.aiBusy=true;
  if (input) input.value='';
  renderMain();
  scrollAiThread();
  try {
    const result=await post('/api/ai/ask',{question});
    state.aiMessages.push({role:'assistant',text:result.answer,sql:result.sql,columns:result.columns,rows:result.rows,showSql:false});
  } catch (error) {
    state.aiMessages.push({role:'assistant',text:error.message,error:true});
  } finally {
    state.aiBusy=false;
    renderMain();
    scrollAiThread();
    document.getElementById('ai-input')?.focus({preventScroll:true});
  }
}
async function loadAiHistory() {
  if (state.aiHistory!==null||state.aiHistoryLoading) return;
  state.aiHistoryLoading=true;
  renderMain();
  try {
    state.aiHistory=await api('/api/ai/history');
  } catch (error) {
    state.aiHistory=[];
    notify(error.message);
  } finally {
    state.aiHistoryLoading=false;
    renderMain();
  }
}
function aiHistorySection() {
  if (state.aiHistory===null) {
    return `<section class="panel"><div class="panel-head"><div><h2>Lịch sử truy vấn</h2><p>Nhật ký các câu hỏi đã gửi tới trợ lý AI, phục vụ kiểm tra minh bạch.</p></div>
      <button type="button" class="btn" data-business="ai-load-history" ${state.aiHistoryLoading?'disabled':''}>${state.aiHistoryLoading?'Đang tải...':'Xem lịch sử truy vấn'}</button></div></section>`;
  }
  const f=screen('aiHistory');
  const entries=state.aiHistory.filter(item=>textMatch(f.term,item.actor,item.question,item.sql));
  return tableSection('Lịch sử truy vấn','Tối đa 50 lượt gần nhất'+(isManager()?' (toàn hệ thống)':' (của bạn)'),
    ['Thời gian','Tài khoản','Câu hỏi','Kết quả',['Thời gian xử lý (ms)',true]],
    entries.map(item=>[cell(fullTimestamp(item.created)),cell(item.actor),
      td(`<span class="truncate-cell" title="${html(item.question)}">${html(item.question)}</span>`),
      item.success?statusBadge(nf.format(item.row_count??0)+' dòng'):statusBadge(item.error||'Không trả lời được','warn'),
      numberCell(item.duration_ms)
    ]),inlineSearch('aiHistory',f.term,'Tìm câu hỏi hoặc tài khoản'),'aiHistory');
}
function renderAiAssistant() {
  const messages=state.aiMessages;
  return `<section class="panel ai-panel">
    <div class="panel-head"><div><h2>Hỏi đáp dữ liệu kinh doanh</h2><p>Trợ lý tự truy vấn dữ liệu thật trong hệ thống và trả lời bằng tiếng Việt. Bấm "Xem câu truy vấn SQL" để kiểm tra minh bạch.</p></div></div>
    <div class="ai-chips">${aiSuggestions.map(q=>`<button type="button" class="ai-chip" data-business="ai-chip" data-key="${html(q)}" ${state.aiBusy?'disabled':''}>${html(q)}</button>`).join('')}</div>
    <div class="ai-thread" id="ai-thread" role="log" aria-live="polite">
      ${messages.length?messages.map((m,i)=>aiMessageHtml(m,i)).join(''):'<p class="empty">Hãy đặt câu hỏi hoặc bấm một gợi ý phía trên để bắt đầu.</p>'}
      ${state.aiBusy?'<div class="ai-message assistant ai-pending"><span class="ai-dot"></span><span class="ai-dot"></span><span class="ai-dot"></span></div>':''}
    </div>
    <form id="ai-chat-form" class="ai-input-row">
      <input id="ai-input" type="text" aria-label="Câu hỏi" autocomplete="off" maxlength="400" placeholder="Nhập câu hỏi về dữ liệu kinh doanh..." ${state.aiBusy?'disabled':''}>
      <button class="btn primary" type="submit" ${state.aiBusy?'disabled':''}>${icon('right')} Gửi</button>
    </form>
  </section>` + aiHistorySection();
}

const businessViews={
  overview:renderOverview,orders:renderOrders,rfm:renderRfm,clusters:renderClusters,import:renderImport,
  customers:()=>renderCustomers(),assignment:()=>renderCustomers(true),
  products:()=>renderProducts(),groups:()=>renderProducts('groups'),prices:()=>renderProducts('prices'),productLines:()=>renderProducts('lines'),
  quotes:renderQuotes,requests:renderRequests,salesOrders:renderSalesOrders,finance:renderFinance,accounts:renderAccounts,config:renderConfig,audit:renderAudit,
  warehouseDirectory:renderWarehouseDirectory,
  warehouseDashboard:renderWarehouseDashboard,warehouseReceipts:renderWarehouseReceipts,warehouseIssues:renderWarehouseIssues,
  warehouseStock:renderWarehouseStock,warehouseImport:renderWarehouseImport,warehouseStocktaking:renderWarehouseStocktaking,warehouseAlerts:renderWarehouseAlerts,
  warehouseReports:renderWarehouseReports,suppliers:renderSuppliers,
  analytics:renderAnalytics,behavior:renderBehavior,reports:renderReports,productAnalytics:renderProductAnalytics,
  customerAnalytics:renderCustomerAnalytics,churnRisk:renderChurnRisk,aiAssistant:renderAiAssistant
};

document.addEventListener('click',event=>{
  const choice=event.target.closest('[data-business],[data-page-name]');
  if (!choice||!state.data) return;
  const {business,key,pageName,pageValue}=choice.dataset;
  if (pageName) {
    screen(pageName).page=+pageValue;
    renderMain();
    main.querySelector('[data-page-name="'+pageName+'"]:not(:disabled)')?.focus({preventScroll:true});
    return;
  }
  const actions={
    logout:()=>void logout(), 'password-request':passwordRequestDialog,
    'password-recover':passwordRecoveryDialog,
    'ai-chip':()=>void askAiQuestion(key),
    'ai-toggle-sql':()=>{const m=state.aiMessages[Number(key)];if (m) m.showSql=!m.showSql;renderMain();},
    'ai-load-history':()=>void loadAiHistory(),
    'customer-new':()=>customerDialog('','edit'),'customer-edit':()=>customerDialog(key,'edit'),
    'customer-detail':()=>customerDialog(key,'detail'),assign:()=>customerDialog(key,'assign'),
    'customer-orders':()=>visitCustomerOrders(key),'rfm-customer-orders':()=>visitCustomerOrders(key,true),
    'product-detail':()=>productDialog(key,'product-detail'),'product-edit':()=>productDialog(key,'product-edit'),
    'group-detail':()=>productDialog(key,'group-detail'),'group-edit':()=>productDialog(key,'group-edit'),
    'line-detail':()=>productDialog(key,'line-detail'),'line-edit':()=>productDialog(key,'line-edit'),'line-new':()=>productDialog('','line-new'),
    'product-new':()=>productDialog('','product-new'),'group-new':()=>productDialog('','group-new'),
    'price-edit':()=>productDialog(key,'price-edit'),
    'drill-group':()=>{state.productFilters.group=key;state.productFilters.product='';state.productFilters.sku='';screen('productAnalytics').page=1;renderMain();},
    'drill-product':()=>{
      if (key.startsWith('sku:')) state.productFilters.sku=key.slice(4);
      else { state.productFilters.product=key; state.productFilters.sku=''; }
      screen('productAnalytics').page=1;
      renderMain();
    },
    'drill-sku':()=>{state.productFilters.sku=key;screen('productAnalytics').page=1;renderMain();},
    'product-crumb':()=>{
      const pf=state.productFilters;
      const level=Number(key);
      if (level===0) { pf.group='';pf.product='';pf.sku=''; }
      else if (level===1) { pf.product='';pf.sku=''; }
      else if (level===2) pf.sku='';
      screen('productAnalytics').page=1;
      renderMain();
    },
    'quote-detail':()=>quoteDetail(key),'quote-edit':()=>quoteEditor(key),'quote-new':()=>quoteEditor(''),
    'quote-convert':()=>quoteConvertDialog(key),'quote-view-order':()=>viewConvertedOrder(key),
    'request-detail':()=>requestDetail(key),'request-edit':()=>requestEditor(key),'request-new':()=>requestEditor(''),
    'sales-order-detail':()=>salesOrderDetail(key),'sales-order-edit':()=>salesOrderEditor(key),'sales-order-new':()=>salesOrderEditor(''),
    'sales-order-status':()=>salesOrderStatusDialog(key),'sales-order-cancel':()=>salesOrderCancelDialog(key),
    'sales-order-pdf':()=>salesOrderPdf(key).catch(error=>notify(error.message)),
    'sales-order-add':()=>{
      const list=document.getElementById('sales-order-lines');
      if (list.children.length>=40) return;
      list.insertAdjacentHTML('beforeend',salesOrderLine());
      list.lastElementChild.querySelector('select').focus();
      updateSalesOrderTotal(list.closest('form'));
    },
    'sales-order-line-remove':()=>{
      const form=choice.closest('form');
      if (form.querySelectorAll('.order-line').length<2) return;
      choice.closest('.order-line').remove();
      updateSalesOrderTotal(form);
    },
    'supplier-edit':()=>supplierDialog(key),'supplier-new':()=>supplierDialog(''),
    'warehouse-edit':()=>warehouseDialog(key),'warehouse-new':()=>warehouseDialog(''),

    'receipt-detail':()=>receiptDetail(key),'receipt-edit':()=>receiptEditor(key),'receipt-new':()=>receiptEditor(''),
    'receipt-confirm':()=>receiptConfirmDialog(key),'receipt-cancel':()=>receiptCancelDialog(key),
    'receipt-pdf':()=>receiptPdf(key).catch(error=>notify(error.message)),
    'receipt-add':()=>{
      const list=document.getElementById('receipt-lines');
      if (list.children.length>=40) return;
      list.insertAdjacentHTML('beforeend',receiptLine());
      list.lastElementChild.querySelector('select').focus();
      updateReceiptTotal(list.closest('form'));
    },
    'receipt-line-remove':()=>{
      const form=choice.closest('form');
      if (form.querySelectorAll('.receipt-line').length<2) return;
      choice.closest('.receipt-line').remove();
      updateReceiptTotal(form);
    },

    'issue-detail':()=>issueDetail(key),'issue-edit':()=>issueEditor(key),'issue-new':()=>issueEditor(''),
    'issue-confirm':()=>issueConfirmDialog(key),'issue-cancel':()=>issueCancelDialog(key),'issue-reverse':()=>issueCancelDialog(key),
    'issue-start-picking':()=>issueStartPickingDialog(key),
    'issue-pdf':()=>issuePdf(key).catch(error=>notify(error.message)),
    'issue-add':()=>{
      const list=document.getElementById('issue-lines');
      if (list.children.length>=40) return;
      list.insertAdjacentHTML('beforeend',issueLine());
      list.lastElementChild.querySelector('select').focus();
      updateIssueTotal(choice.closest('form'));
    },
    'issue-line-remove':()=>{
      const form=choice.closest('form');
      if (form.querySelectorAll('.issue-line').length<2) return;
      choice.closest('.issue-line').remove();
      updateIssueTotal(form);
    },
    'issue-barcode-add':()=>addIssueBarcodeLine(choice.closest('form')),
    'issue-pick-suggestion':()=>{
      const panel=document.getElementById('issue-pick-suggestion-panel');
      const body=document.getElementById('issue-pick-suggestion-body');
      const hidden=panel.hasAttribute('hidden');
      if (hidden) { body.innerHTML=issuePickSuggestion(choice.closest('form')); panel.removeAttribute('hidden'); }
      else panel.setAttribute('hidden','');
    },

    'stocktaking-detail':()=>stocktakingDetail(key),'stocktaking-edit':()=>stocktakingEditor(key),'stocktaking-new':()=>stocktakingEditor(''),
    'stocktaking-confirm':()=>stocktakingConfirmDialog(key),'stocktaking-cancel':()=>stocktakingCancelDialog(key),
    'stocktaking-add':()=>{
      const list=document.getElementById('stocktaking-lines');
      if (list.children.length>=100) return;
      list.insertAdjacentHTML('beforeend',stocktakingLine());
      list.lastElementChild.querySelector('select').focus();
    },
    'stocktaking-line-remove':()=>{
      const form=choice.closest('form');
      if (form.querySelectorAll('.stocktaking-line').length<2) return;
      choice.closest('.stocktaking-line').remove();
    },

    'stock-detail':()=>stockDetail(key),'stock-min-level':()=>stockMinLevelDialog(key),
    'opening-balance-new':()=>openingBalanceDialog(),
    'opening-add':()=>{
      const list=document.getElementById('opening-lines');
      if (list.children.length>=200) return;
      list.insertAdjacentHTML('beforeend',openingBalanceLine());
      list.lastElementChild.querySelector('select').focus();
    },
    'opening-line-remove':()=>{
      const form=choice.closest('form');
      if (form.querySelectorAll('.opening-line').length<2) return;
      choice.closest('.opening-line').remove();
    },
    'warehouse-report-export':()=>void exportReport(screen('warehouseReports').format??'xlsx',warehouseReportData()).catch(error=>notify(error.message)),
    'demo-generate':()=>demoGenerateDialog(),'demo-clear':()=>demoClearDialog(),
    'wh-import-detail':()=>whImportDetail(key),
    'wh-validate-file':()=>void processFile('validate',whUploadOptions()),
    'wh-commit-file':()=>void processFile('commit',whUploadOptions()),
    'wh-clear-file':()=>{state.whUpload={};renderMain();},
    'import-toggle':()=>{const target=screen(key);target.showImport=!target.showImport;renderMain();},
    'import-validate':()=>void processFile('validate',importOptions(key)),
    'import-commit':()=>void processFile('commit',importOptions(key)),
    'import-clear':()=>{state[key]={};renderMain();},

    'quote-pdf':()=>quotePdf(key).catch(error=>notify(error.message)),
    'quote-add':()=>{
      const list=document.getElementById('quote-lines');
      if (list.children.length>=40) return;
      list.insertAdjacentHTML('beforeend',quoteLine());
      list.lastElementChild.querySelector('select').focus();
      updateQuoteTotal(list.closest('form'));
    },
    'quote-remove':()=>{
      const form=choice.closest('form');
      if (form.querySelectorAll('.quote-line').length<2) return;
      choice.closest('.quote-line').remove();
      updateQuoteTotal(form);
    },
    'finance-detail':()=>financeDialog(key),'finance-pay':()=>financeDialog(key,true),
    'order-delivery-save':()=>void saveOrderTracking('delivery',key),'order-revenue-save':()=>void saveOrderTracking('revenue',key),
    'finance-customer':()=>{
      const finance=screen('finance');
      finance.term=key;
      finance.view='';
      finance.page=1;
      renderMain();
    },
    'account-edit':()=>accountEditor(key),'account-new':()=>accountEditor(''),
    'rfm-detail':()=>rfmDetail(key),'run-rfm':()=>void runRfm(),
    'rfm-segment-filter':()=>{state.segment=state.segment===key?'':key;screen('rfm').page=1;renderMain();},
    'risk-detail':()=>riskDetail(key),
    'risk-level-filter':()=>{const r=screen('churnRisk');r.level=r.level===key?'':key;r.page=1;renderMain();},
    'risk-toggle-all':()=>{const r=screen('churnRisk');r.showAll=!r.showAll;r.page=1;renderMain();},
    'rfm-export':()=>{
      const f=screen('rfm');
      const rows=rfmRows().filter(item=>(!state.segment||state.segment===item.segment)&&textMatch(f.term,item.code,customerName(item.code)));
      void exportReport('xlsx',{key:'rfm',table:rfmTableData(rows)}).catch(error=>notify(error.message));
    },
    'run-cluster-scan':()=>void runClusterScan(),'run-cluster':()=>void runClusterSave(),
    'cluster-demo-generate':()=>clusterDemoGenerateDialog(),'cluster-demo-clear':()=>clusterDemoClearDialog(),
    'cluster-detail':()=>clusterDetail(key),'cluster-rename':()=>clusterRenameDialog(key),
    'overview-segment-detail':()=>overviewSegmentDetail(key),'overview-new-detail':()=>overviewNewCustomersDetail(),
    'cluster-compare':()=>void requestClusterCompare(state.clusterRun?.run?.id,screen('clusterCompare').with),
    'cluster-export':()=>void exportReport('xlsx',{key:'clusters',table:clusterTableData()}).catch(error=>notify(error.message)),
    'behavior-export':()=>void exportReport('xlsx',{key:'behavior-customers',table:behaviorTableData()}).catch(error=>notify(error.message)),
    'behavior-repeat-detail':()=>behaviorRepeatDetail(key),'behavior-repeat-group-detail':()=>behaviorRepeatGroupDetail(key),
    'report-export':()=>void exportReport(screen('reports').format??'xlsx',reportData()).catch(error=>notify(error.message))
  };
  actions[business]?.();
});

main.addEventListener('input',event=>{
  const key=event.target.dataset.search;
  if (!key) return;
  const value=event.target.value;
  const cursor=event.target.selectionStart;
  const filters=screen(key);
  filters.term=value;
  filters.page=1;
  renderMain();
  const control=main.querySelector('[data-search="'+key+'"]');
  control.focus({preventScroll:true});
  control.setSelectionRange(cursor,cursor);
});
main.addEventListener('change',event=>{
  const {screen:key,select:selector}=event.target.dataset;
  if (!key||!selector) return;
  const value=event.target.value;
  if (key==='rfm') {
    if (selector==='run') {
      void loadRfm(value);
      return;
    }
    if (selector==='sort') {
      screen('rfm').sort=value;
      screen('rfm').page=1;
    } else {
      const invalid=selector==='start'?value>state.rfmEnd:value<state.rfmStart||value>state.rfmDate;
      if (!value||invalid) state.rfmError='Chọn ngày bắt đầu, ngày kết thúc và ngày đánh giá theo đúng thứ tự.';
      else {
        state.rfmError='';
        state.rfmRun=null;
        if (selector==='start') state.rfmStart=value;
        else state.rfmEnd=value;
      }
    }
  } else if (key==='cluster') {
    if (selector==='run') {
      void loadClusterRun(value);
      return;
    }
    if (selector.startsWith('attr-')) {
      state.clusterAttrs[selector.slice(5)]=event.target.checked;
      state.clusterRun=null;
      state.clusterScan=null;
    } else if (selector==='k') {
      state.clusterK=Math.max(1,Math.min(20,Math.round(Number(value))||1));
      state.clusterRun=null;
    } else if (selector==='branch') {
      state.clusterBranch=value;
      state.clusterRun=null;
      state.clusterScan=null;
    } else if (selector==='demoMode') {
      state.clusterAttrs.demoMode=value;
      state.clusterRun=null;
      state.clusterScan=null;
    } else {
      const invalid=selector==='start'?value>state.clusterEnd:selector==='end'?(value<state.clusterStart||value>state.clusterAsOf):value<state.clusterEnd;
      if (!value||invalid) state.clusterError='Chọn ngày bắt đầu, ngày kết thúc và ngày đánh giá theo đúng thứ tự.';
      else {
        state.clusterError='';
        state.clusterRun=null;
        state.clusterScan=null;
        if (selector==='start') state.clusterStart=value;
        else if (selector==='end') state.clusterEnd=value;
        else state.clusterAsOf=value;
      }
    }
  } else if (key==='reports'&&selector==='period') {
    state.groupBy=value;
    screen('report-preview').page=1;
  } else {
    screen(key)[selector]=value;
    screen(key).page=1;
    if (key==='reports') {
      screen('report-preview').page=1;
      if (selector==='type'&&value==='rfm') prepareRfmView();
    }
  }
  renderMain();
  main.querySelector('[data-screen="'+key+'"][data-select="'+selector+'"]')?.focus({preventScroll:true});
});
main.addEventListener('submit',async event=>{
  if (event.target.id==='auth-form') {
    event.preventDefault();
    const form=event.target;
    const send=form.querySelector('[type=submit]');
    const feedback=form.querySelector('.form-error');
    send.disabled=true;
    feedback.hidden=true;
    try {
      const next=await post('/api/'+form.dataset.mode,formObject(form));
      applyAuthView(next);
      if (next.profile) notify('Đã đăng nhập với tài khoản '+next.profile.name+'.');
    } catch(issue) {
      feedback.textContent=issue.message;
      feedback.hidden=false;
    } finally {
      send.disabled=false;
    }
    return;
  }
  if (event.target.id!=='rfm-config') return;
  event.preventDefault();
  const form=event.target;
  const source=formObject(form);
  const data={method:source.method,riskDays:source.riskDays,lostDays:source.lostDays,revision:state.data.config.revision};
  for (const key of ['recency','frequency','monetary','percentiles']) data[key]=[0,1,2,3].map(index=>source[key+index]);
  const submit=form.querySelector('[type=submit]');
  submit.disabled=true;
  try {
    await save('/api/rfm/config',data,'Đã lưu cấu hình chấm điểm RFM.');
  } catch (issue) {
    const error=form.querySelector('.form-error');
    error.textContent=issue.message;
    error.hidden=false;
    submit.disabled=false;
  }
});
const lineHandlers={
  'quote-line':{priceAutofill:true,update:updateQuoteTotal},'order-line':{priceAutofill:true,update:updateSalesOrderTotal},
  'receipt-line':{priceAutofill:false,update:updateReceiptTotal},'issue-line':{priceAutofill:false,update:updateIssueTotal},
  'stocktaking-line':{priceAutofill:false,update:null},'opening-line':{priceAutofill:false,update:null}
};
function lineKindOf(row) {
  return Object.keys(lineHandlers).find(kind=>row.classList.contains(kind)) ?? 'quote-line';
}
function issueOrderLines(orderCode) {
  const order=byId(state.data.salesOrders,'code',orderCode);
  if (!order) return [{}];
  const issued=orderIssuedBySku(orderCode);
  const lines=order.lines.filter(line=>line.qty-(issued.get(line.sku)??0)>0).map(line=>({sku:line.sku,qty:'',note:''}));
  return lines.length?lines:[{}];
}
function addIssueBarcodeLine(form) {
  const input=form.querySelector('#issue-barcode');
  const sku=input.value.trim().toUpperCase();
  if (!sku) return;
  const product=state.data.products.find(p=>p.code===sku&&p.enabled&&p.groupEnabled);
  if (!product) { notify('Mã SKU không tồn tại hoặc sản phẩm đang ngừng kinh doanh.'); return; }
  const rows=[...form.querySelectorAll('.issue-line')];
  const existing=rows.find(row=>row.querySelector('[name="sku"]').value===sku);
  if (existing) {
    const qtyField=existing.querySelector('[name="qty"]');
    qtyField.value=(Number(qtyField.value)||0)+1;
  } else {
    const empty=rows.find(row=>!row.querySelector('[name="sku"]').value);
    const list=document.getElementById('issue-lines');
    const target=empty??(()=>{ list.insertAdjacentHTML('beforeend',issueLine()); return list.lastElementChild; })();
    target.querySelector('[name="sku"]').value=sku;
    target.querySelector('[name="qty"]').value=1;
  }
  updateIssueTotal(form);
  input.value='';
  input.focus();
}
dialog.addEventListener('change',event=>{
  if (event.target.name==='orderCode') {
    const reference=dialog.querySelector('#issue-order-reference');
    if (reference) reference.innerHTML=issueOrderReference(event.target.value);
    const form=event.target.closest('form');
    const list=form?.querySelector('#issue-lines');
    if (list && event.target.value && form.dataset.newIssue==='1') {
      list.innerHTML=issueOrderLines(event.target.value).map(issueLine).join('');
      updateIssueTotal(form);
    }
  }
  if (event.target.name==='issueType') {
    const form=event.target.closest('form');
    const orderField=form.querySelector('[name="orderCode"]');
    orderField.disabled=event.target.value==='other';
    if (orderField.disabled && orderField.value) { orderField.value=''; orderField.dispatchEvent(new Event('change',{bubbles:true})); }
  }
  const row=event.target.closest('.quote-line,.line-row');
  if (!row) return;
  const handler=lineHandlers[lineKindOf(row)];
  if (event.target.name==='sku' && handler.priceAutofill) row.querySelector('[name="price"]').value=state.products.get(event.target.value)?.price??'';
  handler.update?.(row.closest('form'));
});
dialog.addEventListener('input',event=>{
  const row=event.target.closest('.quote-line,.line-row');
  if (!row||event.target.tagName!=='INPUT') return;
  lineHandlers[lineKindOf(row)].update?.(row.closest('form'));
});
dialog.addEventListener('keydown',event=>{
  if (event.target.id==='issue-barcode' && event.key==='Enter') {
    event.preventDefault();
    addIssueBarcodeLine(event.target.closest('form'));
  }
});
