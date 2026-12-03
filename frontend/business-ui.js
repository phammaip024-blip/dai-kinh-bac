const uiRoles={admin:'Quản trị viên',manager:'Trưởng phòng kinh doanh',sales:'Nhân viên kinh doanh',accounting:'Kế toán'};
const uiOrderStatuses={draft:'Nháp',pending:'Chờ xác nhận',confirmed:'Đã xác nhận',processing:'Đang xử lý',
  partially_delivered:'Giao một phần',completed:'Hoàn thành',canceled:'Đã hủy'};
const uiQuoteStatuses={draft:'Bản nháp',pending_approval:'Chờ phê duyệt',sent:'Đã gửi',accepted:'Khách hàng chấp nhận',rejected:'Khách hàng từ chối',converted:'Đã chuyển thành đơn hàng'};
const uiRequestStatuses={moi:'Mới',dang_xu_ly:'Đang xử lý',da_bao_gia:'Đã báo giá',hoan_tat:'Hoàn tất',huy:'Đã hủy'};
const uiPaymentMethods={transfer:'Chuyển khoản',cash:'Tiền mặt',other:'Khác'};
const uiDebtStatuses={unpaid:'Chưa thanh toán',partial:'Thanh toán một phần',paid:'Đã thanh toán'};
const uiSections=[
  ['analysis','Phân tích kinh doanh','grid',['overview','analytics','behavior','productAnalytics','customerAnalytics','churnRisk']],
  ['customers','Quản lý khách hàng','users',['customers','assignment']],
  ['products','Sản phẩm và bảng giá','box',['products','productLines','groups','prices']],
  ['sales','Bán hàng và dữ liệu','orders',['requests','quotes','salesOrders','orders','import','finance']],
  ['insights','Phân khúc và báo cáo','repeat',['rfm','reports']],
  ['admin','Quản trị hệ thống','shield',['accounts','config','audit']]
];
const byId=(arr,key,value)=>arr.find(item=>item[key]===value);
const branchName=code=>({BAC:'Miền Bắc',NAM:'Miền Nam'})[code]??'—';
const isAdmin=()=>state.data?.profile?.role==='admin';
const isManager=()=>state.data?.profile?.role==='manager';
const isAccounting=()=>state.data?.profile?.role==='accounting';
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
  return profile.role==='admin'?'accounts':profile.role==='accounting'?'import':profile.canAnalyze?'overview':'customers';
}
function pageAllowed(page,profile) {
  if (!profile) return false;
  if (['overview','analytics','behavior','productAnalytics','customerAnalytics','churnRisk','rfm','reports'].includes(page)) return profile.canAnalyze;
  if (page==='customers') return profile.canCustomers;
  if (page==='assignment') return profile.role==='manager';
  if (['products','productLines','groups','prices'].includes(page)) return profile.canProducts;
  if (page==='quotes') return profile.canQuotes;
  if (page==='requests') return profile.canRequests;
  if (page==='salesOrders') return profile.canOrders;
  if (page==='finance') return profile.canFinance;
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

function loginLanding() {
  const setup=state.data.needsSetup;
  const replace=state.data.mustChange;
  const title=replace?'Đặt mật khẩu mới':setup?'Thiết lập tài khoản quản trị':'Đăng nhập';
  const caption=replace?'Mật khẩu tạm chỉ dùng để đặt mật khẩu mới cho tài khoản '+state.data.name+'.':
    setup?'Đặt mật khẩu cho tài khoản admin. Sau khi đăng nhập, bạn có thể cấp tài khoản cho các vai trò còn lại.':
    'Sử dụng tài khoản nội bộ được quản trị viên cấp.';
  const fields=setup||replace ? `
    ${setup?'<label class="form-field"><span>Tên đăng nhập</span><input value="admin" readonly autocomplete="username"></label>':''}
    <label class="form-field"><span>Mật khẩu mới</span><input name="password" type="password" autocomplete="new-password" required minlength="10" maxlength="100" aria-describedby="password-help"></label>
    <p id="password-help" class="panel-caption">Dùng từ 10 đến 100 ký tự.</p>
    <label class="form-field"><span>Xác nhận mật khẩu mới</span><input name="confirmation" type="password" autocomplete="new-password" required minlength="10" maxlength="100"></label>` :
    `<label class="form-field"><span>Tên đăng nhập</span><input name="username" autocomplete="username" spellcheck="false" required maxlength="32"></label>
     <label class="form-field"><span>Mật khẩu</span><input name="password" type="password" autocomplete="current-password" required maxlength="100"></label>`;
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
      ]),toolbar,page,12,assign?'':button('Thêm khách hàng','customer-new','',true));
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
    const fields=[['Mã khách hàng',item.code],['Lĩnh vực',item.sector||'Chưa phân loại'],['Chi nhánh',branchName(item.branch)],
      ['Phụ trách',ownerLabel(item)],['Người liên hệ',item.contact],['Điện thoại',item.phone],['Email',item.email],['Địa chỉ',item.address]];
    openDialog(item.name,code,detailFields(fields)+metricStrip([['Đơn hàng hợp lệ',nf.format(counts.orders)],['Doanh số',...compactMoney(counts.revenue)]])+
      `<section class="dialog-subsection"><h3>Sản phẩm đã mua${dateRange?' · '+dateRange:''}</h3>
        ${productRows.length?gridTable(['SKU',['Sản lượng',true],['Doanh số',true]],productRows.map(p=>[cell(p.key),numberCell(p.units),moneyCell(p.revenue)])):emptyTable('Chưa có giao dịch.')}</section>`+
      `<section class="dialog-subsection"><h3>Phân khúc RFM</h3>
        ${rfmItem?detailFields([['Phân khúc',rfmSegment.label],['Điểm R · F · M',rfmItem.rScore+' · '+rfmItem.fScore+' · '+rfmItem.mScore],
          ['Khoảng thời gian',dateLabel(state.customerRfmLookup.run.start_date)+' – '+dateLabel(state.customerRfmLookup.run.end_date)],
          ['Ngày đánh giá',dateLabel(state.customerRfmLookup.run.as_of)]]):'<p class="empty">Chưa có kết quả phân khúc.</p>'}</section>`+
      `<div class="row-actions">${button('Xem lịch sử mua hàng','customer-orders',code,true)}${button('Chỉnh sửa','customer-edit',code)}</div>`,
      null,undefined,true);
    return;
  }
  const owners=[['','Chưa phân công'],...state.data.salespeople.map(person=>[person.username,person.name])];
  const fields=assigning?formField('owner','Nhân viên phụ trách',customer.owner??'',{list:owners,wide:true}):
    formField('code','Mã khách hàng',customer.code,{required:true,readonly:!!item})+formField('name','Tên khách hàng',customer.name,{required:true})+
    formField('sector','Lĩnh vực',customer.sector,{list:state.data.sectors.map(s=>[s,s]),required:true})+
    formField('branch','Chi nhánh',customer.branch,{list:state.data.branches.map(b=>[b.code,b.name]),required:true})+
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
function orderAdvanceOptions(status) { return (orderTransitions[status]??[]).filter(s=>s!=='canceled'&&s!==status); }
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
      ['Kế toán','Dữ liệu giao dịch','Nhập Excel/CSV, tra cứu đơn hàng và ghi nhận thanh toán']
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
    ${kpiCard('Tổng số đơn hàng','orders',nf.format(metrics.orders),'','')}
  </div>
  <div class="charts">${trendChart(rows,false,null,{groupKey:'revenueGroupBy',allowDay:true})}${yearComparisonChart(monthlyMap,months,f)}</div>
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
    ${kpiCard('Tổng số mã hàng đã bán','box',nf.format(skuCount),'','')}
    ${kpiCard('Tổng sản lượng bán','repeat',nf.format(totalUnits),activeUnit,'')}
    ${kpiCard('Doanh thu từ sản phẩm','money',...compactMoney(totalRevenue),showMoney(totalRevenue))}
    ${kpiCard('Số sản phẩm phát sinh bán','grid',nf.format(productCount),'','')}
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
  <div class="charts">${trendChart(unitRows,false,null,{groupKey:'productGroupBy',allowDay:true,mode:'units',unitLabel:activeUnit})}${paretoChart(bySku)}</div>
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

  return filters() +
    `<div class="pair-grid">${newReturningChart(cohort,'customerGroupBy')}${trendChart(validRows,false,null,{groupKey:'customerGroupBy',allowDay:false,allowYear:false,mode:'customers'})}</div>` +
    `<div class="pair-grid">${donutChart(validRows,{mode:'customers',groupBy:row=>state.customers.get(row.customer)?.sector||'Chưa phân loại',
      title:'Khách hàng theo lĩnh vực hoạt động',caption:'Đếm theo mã khách hàng duy nhất, chỉ khách có đơn trong kỳ lọc',
      emptyMessage:'Chưa có khách hàng giao dịch trong kỳ.',centerLabel:'Khách hàng',filterKey:'sector',colorBy:sectorColor,legendLabel:'Lọc theo lĩnh vực'})}
      <section class="panel"><div class="panel-head"><div><h2>Doanh thu theo lĩnh vực khách hàng</h2><p>Sắp xếp giảm dần</p></div></div>
      ${paintRanking(sectorRevenueItems,key=>key,'revenue','','đơn',item=>sectorColor(item.key))}</section></div>` +
    `<div class="pair-grid">
      <section class="panel"><div class="panel-head"><div><h2>Top 10 khách hàng theo doanh thu</h2><p>Bấm tên để xem hồ sơ</p></div></div>
      ${paintRanking(top10,customerName,'revenue','customer-detail')}</section>
      ${histogramChart(histogram,{title:'Phân bố tần suất mua hàng',caption:'Số đơn hợp lệ mỗi khách hàng trong kỳ'})}
    </div>` +
    repeatRateChart(cohort);
}

function renderBehavior() {
  const rows=analysisRows();
  const metrics=measure(rows);
  const ranked=aggregateBy(rows,row=>row.customer);
  const repeat=ranked.filter(item=>item.count>=2).length;
  const f=screen('behavior');
  const sorted=[...ranked].sort((a,b)=>f.sort==='revenue'?b.revenue-a.revenue:b.count-a.count||b.revenue-a.revenue);
  return filters()+metricStrip([['Khách hàng có giao dịch',nf.format(metrics.customers)],['Khách mua từ hai đơn',nf.format(repeat)],
    ['Tỷ lệ mua lặp lại',percent(metrics.repeat)],['Giá trị trung bình mỗi đơn',...compactMoney(metrics.aov)]])+
    `<div class="insight-grid"><section class="panel"><div class="panel-head"><div><h2>Tần suất mua hàng</h2><p>Khách hàng có nhiều đơn nhất trong kỳ.</p></div></div>
      ${paintRanking([...ranked].sort((a,b)=>b.count-a.count),customerName,'count','customer-orders')}</section>
      <section class="panel"><div class="panel-head"><div><h2>Cơ cấu mua lặp lại</h2><p>Trong số khách hàng đã mua trong kỳ.</p></div></div>
      ${paintRanking([{key:'repeat',count:repeat},{key:'once',count:metrics.customers-repeat}],key=>key==='repeat'?'Từ hai đơn':'Một đơn','count')}
      </section></div>`+
    tableSection('Hành vi mua theo khách hàng','Chọn khách hàng để xem lịch sử giao dịch.',
      ['Mã khách hàng','Khách hàng','Lĩnh vực',['Số đơn',true],['Giá trị mua',true],'Lần mua gần nhất','Mua lặp lại'],
      sorted.map(item=>[cell(item.key),td(linkButton(customerName(item.key),'customer-orders',item.key)),cell(state.customers.get(item.key)?.sector),
        numberCell(item.count),moneyCell(item.revenue),cell(dateLabel(item.last)),td(statusBadge(item.count>=2?'Có':'Một đơn',item.count>=2?'':'muted'))]),
      inlineFilter('behavior','sort','Xếp hạng',[['','Số lượt mua'],['revenue','Giá trị mua']],f.sort),'behavior');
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
        filterKey:'segment',colorBy:id=>byId(segments,'id',id).color,labelFor:id=>byId(segments,'id',id).label,legendLabel:'Lọc theo phân khúc'})}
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
        legendLabel:'Lọc theo mức rủi ro',clickAction:'risk-level-filter',isActive:id=>f.level===id})}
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

const businessViews={
  overview:renderOverview,orders:renderOrders,rfm:renderRfm,import:renderImport,
  customers:()=>renderCustomers(),assignment:()=>renderCustomers(true),
  products:()=>renderProducts(),groups:()=>renderProducts('groups'),prices:()=>renderProducts('prices'),productLines:()=>renderProducts('lines'),
  quotes:renderQuotes,requests:renderRequests,salesOrders:renderSalesOrders,finance:renderFinance,accounts:renderAccounts,config:renderConfig,audit:renderAudit,
  analytics:renderAnalytics,behavior:renderBehavior,reports:renderReports,productAnalytics:renderProductAnalytics,
  customerAnalytics:renderCustomerAnalytics,churnRisk:renderChurnRisk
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
dialog.addEventListener('change',event=>{
  const row=event.target.closest('.quote-line');
  if (!row) return;
  if (event.target.name==='sku') row.querySelector('[name="price"]').value=state.products.get(event.target.value)?.price??'';
  if (row.classList.contains('order-line')) updateSalesOrderTotal(row.closest('form'));
  else updateQuoteTotal(row.closest('form'));
});
dialog.addEventListener('input',event=>{
  const row=event.target.closest('.quote-line');
  if (!row||event.target.tagName!=='INPUT') return;
  if (row.classList.contains('order-line')) updateSalesOrderTotal(row.closest('form'));
  else updateQuoteTotal(row.closest('form'));
});
