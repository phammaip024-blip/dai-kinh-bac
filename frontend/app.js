const icons = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/><circle cx="9" cy="7" r="4"/>',
  orders: '<path d="M6 3h12a2 2 0 0 1 2 2v16l-4-2-4 2-4-2-4 2V5a2 2 0 0 1 2-2Z"/><path d="M8 8h8M8 12h8M8 16h3"/>',
  upload: '<path d="M3 16v4a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-4M12 16V3m-5 5 5-5 5 5"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  shield: '<path d="M12 22s7-3 7-9V6l-7-3-7 3v7c0 6 7 9 7 9Z"/><path d="m9 12 2 2 4-4"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5h3m2 0h3"/>',
  filter: '<path d="M4 7h16M7 12h10m-7 5h4"/><circle cx="8" cy="7" r="2" fill="white"/><circle cx="15" cy="12" r="2" fill="white"/>',
  reset: '<path d="M3 12a9 9 0 1 1 2.5 6.3M3 5v7h7"/>',
  money: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M7 12h.01M17 12h.01"/>',
  repeat: '<path d="m17 2 4 4-4 4m4-4H7a4 4 0 0 0-4 4m4 12-4-4 4-4m-4 4h14a4 4 0 0 0 4-4"/>',
  download: '<path d="M3 16v4a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-4M12 3v13m-5-5 5 5 5-5"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  box: '<path d="M12 3 3 8v8l9 5 9-5V8l-9-5Zm0 9 9-4m-9 4L3 8m9 4v9"/>',
  eye: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.3 21.3 0 0 1 5.06-5.94M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 7 11 7a21.3 21.3 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24M1 1l22 22"/>'
};

const icon = name => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>';
const html = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
const companyName = 'Công ty TNHH TM & XNK Đại Kinh Bắc';
const brandIdentity = () => `<span class="brand-mark" aria-hidden="true">DKB</span><span class="brand-title">${html(companyName)}</span>`;
const nf = new Intl.NumberFormat('vi-VN');
const one = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const two = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
const showMoney = n => nf.format(Math.round(n)) + ' ₫';
const dateLabel = iso => iso?.slice(0, 10).split('-').reverse().join('/') ?? '';
const fullTimestamp = time => new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' }).format(new Date(time));
const dayMs = 86400000;
const day = value => Date.parse(value + 'T00:00:00Z');
const isoDate = timestamp => new Date(timestamp).toISOString().slice(0,10);
const shiftDays = (value, delta) => isoDate(day(value) + delta * dayMs);
const addMonths = (key, offset) => {
  const [y, m] = key.split('-').map(Number);
  return isoDate(Date.UTC(y, m - 1 + offset, 1)).slice(0, 7);
};
const valueOf = row => row.qty * row.price;
const percent = n => one.format(n) + '%';
const srgbToLinear = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const relLuminance = hex => {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return 0;
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(c => srgbToLinear(c / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const textOnFill = hex => relLuminance(hex) > 0.179 ? '#0b0b0b' : '#ffffff';
const main = document.querySelector('#content');
const dialog = document.querySelector('#dialog');
const sidebar = document.querySelector('#sidebar');
const topbar = document.querySelector('#topbar');
const navigation = {
  customers: {title:'Hồ sơ khách hàng',heading:'Hồ sơ khách hàng',caption:'Tra cứu và cập nhật thông tin đối tác trong phạm vi phụ trách.',icon:'users'},
  assignment: {title:'Phân công phụ trách',heading:'Phân công khách hàng',caption:'Giao khách hàng cho nhân viên kinh doanh và cập nhật người phụ trách.',icon:'shield'},
  products: {title:'Danh mục sản phẩm',heading:'Danh mục sản phẩm',caption:'Quản lý SKU, thông số kỹ thuật và trạng thái sản phẩm.',icon:'box'},
  productLines: {title:'Sản phẩm',heading:'Sản phẩm',caption:'Quản lý cấp sản phẩm giữa nhóm hàng và mã hàng (SKU).',icon:'box'},
  groups: {title:'Nhóm sản phẩm',heading:'Nhóm sản phẩm',caption:'Tổ chức thiết bị theo nhóm và tra cứu danh mục.',icon:'grid'},
  prices: {title:'Bảng giá',heading:'Bảng giá sản phẩm',caption:'Tra cứu đơn giá hiện hành và lịch sử thay đổi.',icon:'money'},
  requests: {title:'Nhu cầu khách hàng',heading:'Quản lý nhu cầu khách hàng',caption:'Tiếp nhận yêu cầu mua hàng và theo dõi tiến trình xử lý trước khi lập báo giá.',icon:'orders'},
  quotes: {title:'Báo giá',heading:'Quản lý báo giá',caption:'Lập, cập nhật và xuất báo giá cho khách hàng.',icon:'orders'},
  salesOrders: {title:'Đơn hàng bán',heading:'Quản lý đơn hàng bán',caption:'Tạo, chỉnh sửa, theo dõi trạng thái và hủy đơn hàng bán.',icon:'orders'},
  warehouseDirectory: {title:'Danh mục kho',heading:'Danh mục kho',caption:'Quản lý mã kho, tên kho, địa chỉ và trạng thái hoạt động.',icon:'box'},
  warehouseDashboard: {title:'Tổng quan kho',heading:'Tổng quan kho',caption:'Chỉ số tồn kho, nhập xuất theo tháng và các sản phẩm cần chú ý.',icon:'box'},
  warehouseReceipts: {title:'Phiếu nhập kho',heading:'Quản lý phiếu nhập kho',caption:'Lập, xác nhận và theo dõi lịch sử phiếu nhập kho.',icon:'box'},
  warehouseIssues: {title:'Phiếu xuất kho',heading:'Quản lý phiếu xuất kho',caption:'Xuất kho theo đơn hàng bán, xác nhận và đảo kho khi cần.',icon:'box'},
  warehouseStock: {title:'Tồn kho',heading:'Tồn kho theo sản phẩm',caption:'Theo dõi tồn thực tế, đang giữ và tồn khả dụng theo từng SKU.',icon:'box'},
  warehouseStocktaking: {title:'Kiểm kê kho',heading:'Kiểm kê kho',caption:'Đối chiếu tồn hệ thống với thực tế và ghi nhận điều chỉnh có lưu vết.',icon:'box'},
  warehouseAlerts: {title:'Cảnh báo tồn kho',heading:'Cảnh báo tồn kho',caption:'Sản phẩm sắp hết, dưới mức tối thiểu hoặc tồn lâu không phát sinh xuất kho.',icon:'box'},
  warehouseReports: {title:'Báo cáo kho',heading:'Báo cáo kho',caption:'Báo cáo nhập – xuất – tồn theo SKU, nhóm sản phẩm và kho.',icon:'box'},
  suppliers: {title:'Nhà cung cấp',heading:'Quản lý nhà cung cấp',caption:'Danh mục nhà cung cấp phục vụ lập phiếu nhập kho.',icon:'box'},
  finance: {title:'Thanh toán và công nợ',heading:'Thanh toán và công nợ',caption:'Đối chiếu giá trị phải thu, khoản đã thanh toán và số dư theo đơn hàng.',icon:'money'},
  analytics: {title:'Phân tích doanh thu',heading:'Phân tích doanh thu',caption:'Theo dõi doanh thu, tốc độ tăng trưởng MoM/YoY, so sánh cùng kỳ và đóng góp theo nhân viên kinh doanh.',icon:'grid'},
  productAnalytics: {title:'Phân tích sản phẩm',heading:'Phân tích sản phẩm',caption:'Theo dõi doanh thu và sản lượng theo nhóm, sản phẩm và mã hàng.',icon:'box'},
  customerAnalytics: {title:'Tổng quan khách hàng',heading:'Tổng quan khách hàng',caption:'Theo dõi khách hàng mới, khách quay lại, lĩnh vực hoạt động và mức độ mua lặp lại.',icon:'users'},
  churnRisk: {title:'Phân tích khách hàng thông minh',heading:'Phân tích khách hàng thông minh',caption:'Nhận diện khách hàng có nguy cơ rời bỏ và đề xuất chăm sóc theo chu kỳ mua hàng.',icon:'shield'},
  behavior: {title:'Hành vi mua hàng B2B',heading:'PHÂN TÍCH HÀNH VI MUA HÀNG B2B',caption:'Phân tích thói quen, chu kỳ, nhu cầu và đặc điểm mua hàng của khách hàng doanh nghiệp B2B.',icon:'repeat'},
  reports: {title:'Xem và xuất báo cáo',heading:'Xem và xuất báo cáo',caption:'Xem trước và tải dữ liệu theo bộ lọc và phạm vi được cấp.',icon:'download'},
  accounts: {title:'Tài khoản và quyền',heading:'Tài khoản và phân quyền',caption:'Quản lý vai trò, trạng thái và quyền nhập dữ liệu theo tài khoản.',icon:'shield'},
  config: {title:'Cấu hình chấm điểm RFM',heading:'Cấu hình chấm điểm RFM',caption:'Thiết lập ngưỡng chấm điểm và quy tắc theo dõi khách hàng rời bỏ.',icon:'grid'},
  audit: {title:'Nhật ký hoạt động',heading:'Nhật ký hoạt động',caption:'Theo dõi các thay đổi chức năng và lịch sử nhập dữ liệu.',icon:'orders'},
  overview: { title: 'Tổng quan', heading: 'Tổng quan kinh doanh', caption: 'Theo dõi doanh thu, đơn hàng và hành vi mua hàng.', icon: 'grid' },
  orders: { title: 'Giao dịch bán hàng', heading: 'Giao dịch bán hàng', caption: 'Tra cứu đơn hàng và các dòng sản phẩm theo phạm vi được cấp.', icon: 'orders' },
  rfm: { title: 'Phân khúc RFM', heading: 'Phân khúc khách hàng RFM', caption: 'Nhận diện khách hàng trung thành, mới và có nguy cơ rời bỏ.', icon: 'users' },
  clusters: { title: 'Phân khúc khách hàng', heading: 'Phân khúc khách hàng', caption: 'Phân cụm khách hàng thật dựa trên RFM và thuộc tính B2B (ngành, khu vực, quy mô, nhóm sản phẩm).', icon: 'repeat' },
  import: { title: 'Nhập dữ liệu', heading: 'Nhập dữ liệu bán hàng', caption: 'Kiểm tra và lưu tệp bán hàng đã chuẩn hóa vào hệ thống demo.', icon: 'upload' },
  warehouseImport: { title: 'Nhập tồn đầu kỳ từ Excel', heading: 'Nhập tồn đầu kỳ từ Excel', caption: 'Tải file mẫu, kiểm tra và xác nhận import tồn kho ban đầu theo SKU.', icon: 'upload' }
};
// Bảng màu categorical dùng chung toàn site, đã qua kiểm tra colorblind-safety (skill dataviz
// validate_palette.js) — giữ #800020 làm màu chủ đạo theo yêu cầu nhận diện thương hiệu (chấp nhận
// FAIL riêng ở lightness của màu neo này), chỉ nhích chroma/lightness của 2 màu phụ yếu nhất
// (#6e537f→#6b3fa0, #6679a0→#2f5f99) để các cặp màu còn lại phân biệt được với người mù màu.
const palette = ['var(--brand)', '#b1445c', '#6b3fa0', '#be792e', '#2f5f99'];
function groupColor(name) {
  const index = state.data.groups.findIndex(g => g.name === name);
  return palette[(index < 0 ? 0 : index) % palette.length];
}
function clusterColor(index) { return palette[index % palette.length]; }
function sectorColor(name) {
  const index = state.data.sectors.indexOf(name);
  return palette[(index < 0 ? state.data.sectors.length : index) % palette.length];
}
const segments = [
  { id: 'champion', label: 'Khách hàng VIP', color: '#13846a', action: 'Ưu tiên chăm sóc' },
  { id: 'loyal', label: 'Khách hàng thường xuyên', color: '#46a78e', action: 'Duy trì quan hệ' },
  { id: 'new', label: 'Khách hàng mới', color: '#5486bb', action: 'Theo dõi đơn tiếp theo' },
  { id: 'growing', label: 'Khách hàng tiềm năng', color: '#9b78b8', action: 'Nuôi dưỡng' },
  { id: 'risk', label: 'Khách hàng có nguy cơ rời bỏ', color: '#d08128', action: 'Chủ động liên hệ' },
  { id: 'lost', label: 'Không còn hoạt động', color: '#b75f62', action: 'Xem lại khả năng tái kích hoạt' }
];
const riskLevels = [
  { id: 'high', label: 'Cao', color: '#b75f62' },
  { id: 'medium', label: 'Trung bình', color: '#d08128' },
  { id: 'low', label: 'Thấp', color: '#46a78e' },
  { id: 'insufficient', label: 'Chưa đủ dữ liệu', color: '#9aa3ad' }
];

const state = { sectionOpen:new Set(), screens:{}, page: 'overview', data: null, filters: null, rfmDate: '', groupBy: 'month', revenueGroupBy: 'month', productGroupBy: 'month', productFilters: { group: '', product: '', sku: '', unit: '' }, customerGroupBy: 'month', behaviorRepeatGroupBy: 'month', behaviorRepeatDim: 'sector', customerRfmLookup: null, customerRfmLoading: false, overviewClusterRun: null, overviewClusterLoading: false, rfmPeriodsData: new Map(), rfmPeriodsLoading: false, segment: '', orderPage: 1, rfmPage: 1, search: '', menu: false, upload: {}, whUpload: {} };

async function api(path, options) {
  const response = await fetch(path, { credentials: 'same-origin', ...options });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload) {
    const error = new Error(payload?.error ?? 'Không kết nối được với máy chủ.');
    error.details = payload?.details;
    throw error;
  }
  return payload;
}

function notify(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => { toast.textContent = ''; }, message.length > 90 ? 9000 : 4800);
}

function hashPage() {
  const page = location.hash.slice(1);
  return Object.hasOwn(navigation, page) ? page : 'overview';
}

function syncPage() {
  const page = hashPage();
  const profile = state.data?.profile;
  state.page = profile && !pageAllowed(page,profile) ? defaultPage(profile) : page;
  if (state.page !== page) history.replaceState(null,'','#'+state.page);
  state.menu = false;
}

function replacePage(page) {
  state.page = pageAllowed(page,state.data.profile) ? page : defaultPage(state.data.profile);
  state.menu = false;
  history.pushState(null,'','#'+state.page);
  render();
  if (state.page==='rfm') { prepareRfmView(); void ensureRfmPeriodsData(); }
  if (state.page==='customerAnalytics' || state.page==='clusters' || state.page==='behavior') void ensureCustomerRfmLookup();
  if (state.page==='customerAnalytics') void ensureOverviewClusterRun();
  main.focus({preventScroll:true});
  window.scrollTo(0,0);
}

function defaultFilters(date) {
  return { range: 'year', start: date.slice(0, 4) + '-01-01', end: date, product: '', customer: '', branch:'', sector:'', status:'', companySize:'' };
}

function installData(data, reset) {
  const previousDate = state.data?.date;
  state.data = data;
  state.customers = new Map(data.customers.map(row => [row.code, row]));
  state.products = new Map(data.products.map(row => [row.code, row]));
  if (reset || !state.filters) {
    state.filters = defaultFilters(data.date);
    state.rfmDate = data.date;
    state.rfmEnd = data.date;
    state.rfmStart = shiftDays(data.date,-364);
    state.rfmRun = null;
    state.rfmError = '';
    state.screens = {};
    state.rfmLoading = false;
    state.search = '';
    state.segment = '';
    state.orderPage = 1;
    state.rfmPage = 1;
    state.filterError = '';
    state.clusterStart = shiftDays(data.date,-364);
    state.clusterEnd = data.date;
    state.clusterAsOf = data.date;
    state.clusterBranch = '';
    state.clusterAttrs = { rfm:true, industry:false, region:false, companySize:false, productGroup:false, demoMode:'real' };
    state.clusterK = 4;
    state.clusterRun = null;
    state.clusterScan = null;
    state.clusterError = '';
    state.clusterLoading = false;
    state.clusterBusy = false;
    state.clusterCompareResult = null;
    state.behaviorTrendGroup = 'month';
    state.caHidden = new Set();
  } else {
    followLatestDate(previousDate, data.date);
  }
}

// Khi có đơn mới làm ngày dữ liệu mới nhất tăng lên, bộ lọc đang bám theo
// ngày mới nhất sẽ được mở rộng để đơn vừa lưu hiện ngay trên Tổng quan.
function followLatestDate(previousDate, latestDate) {
  const f = state.filters;
  if (f.range === 'year') {
    const next = defaultFilters(latestDate);
    f.start = next.start;
    f.end = next.end;
    return;
  }
  if (!previousDate || !latestDate || latestDate <= previousDate || f.end !== previousDate) return;
  if (f.range === 'custom') f.end = latestDate;
  else applyRange(f.range);
}

function renderShell() {
  const profile = state.data?.profile;
  document.body.classList.toggle('auth-page',!profile);
  sidebar.classList.toggle('open', state.menu);
  sidebar.innerHTML = `
    <a href="#overview" data-nav="overview" class="brand">
      ${brandIdentity()}
    </a>
    ${renderNavigation(profile)}
    <div class="side-end"><div class="side-scope">
      <div class="scope-title">${icon('shield')} Phạm vi dữ liệu</div>
      <p>${html(profile?.scope ?? 'Đang kiểm tra quyền truy cập')}</p>
    </div></div>`;
  topbar.innerHTML = `
    <div class="breadcrumb">
      <button class="btn mobile-toggle" type="button" data-action="menu" aria-expanded="${state.menu}" aria-controls="sidebar" aria-label="Menu điều hướng">${icon('menu')}</button>
      <span class="breadcrumb-brand">${html(companyName)}</span>${icon('right')}<strong>${navigation[state.page].title}</strong>
    </div>
    <div class="top-controls">
      ${profile ? `<details class="profile"><summary aria-label="Tài khoản ${html(profile.name)}">
        <span class="avatar">${html(profile.initials)}</span><span class="profile-copy"><strong>${html(profile.name)}</strong><span>${profile.label}</span></span>${icon('down')}
      </summary><div class="profile-menu"><p>${html(profile.id)} · ${profile.label}</p>
        <button type="button" data-business="password-request">${icon('lock')} Yêu cầu đổi mật khẩu</button>
        <button type="button" data-business="logout">${icon('right')} Đăng xuất</button>
      </div></details>` : ''}
    </div>`;
}

function select(id, label, items, value) {
  return `<span class="select-wrap"><select id="${id}" aria-label="${label}">
    ${items.map(([key, label]) => `<option value="${html(key)}" ${key === value ? 'selected' : ''}>${html(label)}</option>`).join('')}
  </select>${icon('down')}</span>`;
}

function filters() {
  const f = state.filters;
  const isRfm = state.page === 'rfm' || (state.page === 'reports' && screen('reports').type === 'rfm');
  const isRfmPage = state.page === 'rfm';
  const products = [
    ['', 'Tất cả sản phẩm'],
    ...state.data.categories.filter(c => state.data.products.some(p => p.category === c)).map(c => ['group:' + c, 'Nhóm · ' + c]),
    ...state.data.products.map(p => [p.code, p.code + ' · ' + p.name])
  ];
  const customers = [['', 'Tất cả khách hàng'], ...state.data.customers.map(c => [c.code, c.name + ' · ' + c.code])];
  const period = [['year', 'Từ đầu năm'], ['quarter', 'Quý hiện tại'], ['month', 'Tháng hiện tại'], ['all', 'Toàn bộ thời gian'], ['custom', 'Chọn ngày']];
  const dateField = (id, label, value) => `<label class="date-input" for="${id}">${label}<input type="date" id="${id}" value="${html(value)}" min="2000-01-01" ${id === 'rfm-date' ? 'max="' + html(state.data.date) + '"' : 'max="2099-12-31"'}></label>`;
  const rfmRun = state.rfmRun?.run;
  const periodLabel = item => dateLabel(item.start_date) + ' – ' + dateLabel(item.end_date) + ' · ' + dateLabel(item.as_of) +
    (item.branch ? ' · ' + branchName(item.branch) : '');
  return `<section class="filter-bar" aria-label="Bộ lọc">
    <span class="filter-label">${icon('filter')} Bộ lọc</span>
    ${isRfm ? (isManager()?dateField('rfm-date', 'Ngày đánh giá', state.rfmDate):'<span class="badge">Ngày đánh giá '+dateLabel(state.rfmDate)+'</span>') : select('filter-range', 'Khoảng thời gian', period, f.range)}
    ${!isRfm && f.range === 'custom' ? dateField('date-start', 'Từ', f.start) + dateField('date-end', 'Đến', f.end) : ''}
    ${isRfmPage ? (isManager()?filterDate('rfm','start','Từ ngày',state.rfmStart)+filterDate('rfm','end','Đến ngày',state.rfmEnd):'<span class="badge">'+dateLabel(state.rfmStart)+' – '+dateLabel(state.rfmEnd)+'</span>') : ''}
    ${isRfmPage ? inlineFilter('rfm','run','Lịch sử',[['','Kỳ xem trước'],...state.data.periods.map(item=>[item.id,periodLabel(item)])],rfmRun?.id) : ''}
    ${(isRfm&&!isManager())||state.page==='customerAnalytics'?'':select('filter-product', 'Sản phẩm', products, f.product)}
    ${select('filter-customer', 'Khách hàng', customers, f.customer)}
    ${isRfm&&!isManager()?'':select('filter-branch','Chi nhánh',[['','Tất cả chi nhánh'],...state.data.branches.map(item => [item.code,item.name])],f.branch)}
    ${['analytics','behavior','reports','customerAnalytics'].includes(state.page) ? select('filter-sector','Lĩnh vực',[['','Tất cả lĩnh vực'],...state.data.sectors.map(item => [item,item])],f.sector) : ''}
    ${state.page==='behavior' ? select('filter-company-size','Quy mô doanh nghiệp',[['','Tất cả quy mô'],['__unset__','Chưa cập nhật'],...state.data.companySizes.map(item => [item.code,item.name])],f.companySize) : ''}
    ${state.page==='orders' ? select('filter-status','Trạng thái đơn',[['','Tất cả trạng thái'],...Object.entries(uiOrderStatuses)],f.status) : ''}
    ${isRfmPage ? `<span class="rfm-status">${state.rfmLoading?'Đang tải kết quả…':rfmRun?.id?'Đang hiển thị kết quả đã lưu.':'Đang hiển thị số liệu xem trước.'}</span>` : ''}
    ${isRfmPage && isManager() ? button(state.rfmBusy?'Đang xử lý…':'Thực hiện phân khúc','run-rfm','',true) : ''}
    <button type="button" class="btn quiet reset" data-action="reset">${icon('reset')} Đặt lại</button>
    ${state.filterError ? `<p class="filter-error" role="alert">${html(state.filterError)}</p>` : ''}
    ${isRfmPage && state.rfmError ? `<p class="form-error run-error" role="alert">${html(state.rfmError)}</p>` : ''}
  </section>`;
}

function scopedRows(from, through, filterProduct = true) {
  const f = state.filters;
  return state.data.rows.filter(row => row.date >= from && row.date <= through &&
    (!f.customer || row.customer === f.customer) &&
    (!f.branch || row.branch === f.branch) &&
    (!['analytics','behavior','reports','customerAnalytics'].includes(state.page) || !f.sector || (state.customers.get(row.customer)?.sector || 'Chưa phân loại') === f.sector) &&
    (state.page !== 'behavior' || !f.companySize || (f.companySize==='__unset__' ? !state.customers.get(row.customer)?.company_size : state.customers.get(row.customer)?.company_size === f.companySize)) &&
    (state.page !== 'orders' || !f.status || row.status === f.status) &&
    (!filterProduct || !f.product || (f.product.startsWith('group:') ? state.products.get(row.sku)?.category === f.product.slice(6) : row.sku === f.product)));
}

function measure(rows) {
  const byCustomer = new Map();
  const orders = new Set();
  const skus = new Set();
  let revenue = 0;
  let units = 0;
  for (const row of rows) {
    revenue += valueOf(row);
    units += row.qty;
    orders.add(row.order);
    skus.add(row.sku);
    if (!byCustomer.has(row.customer)) byCustomer.set(row.customer, new Set());
    byCustomer.get(row.customer).add(row.order);
  }
  const count = byCustomer.size;
  const repeat = [...byCustomer.values()].filter(orders => orders.size > 1).length;
  return { revenue, units, orders: orders.size, customers: count, skus: skus.size, repeat: count ? repeat * 100 / count : 0, aov: orders.size ? revenue / orders.size : 0 };
}

function compactMoney(n) {
  if (n >= 1e9) return [two.format(n / 1e9), 'tỷ ₫'];
  if (n >= 1e6) return [two.format(n / 1e6), 'triệu ₫'];
  return [nf.format(Math.round(n)), '₫'];
}

function priorYearDate(key) {
  const [year, month, d] = key.split('-').map(Number);
  const max = new Date(Date.UTC(year - 1, month, 0)).getUTCDate();
  return isoDate(Date.UTC(year - 1, month - 1, Math.min(d, max)));
}
function previousDates(f) {
  if (f.range === 'all') return null;
  if (f.range === 'year') return [priorYearDate(f.start), priorYearDate(f.end)];
  const length = (day(f.end) - day(f.start)) / dayMs + 1;
  return [shiftDays(f.start, -length), shiftDays(f.start, -1)];
}

function kpiCard(title, symbol, amount, unit, tooltip, delta, interval, pts = false, countUpRaw = null) {
  const signed = delta === null ? '—' : (delta > 0 ? '+' : delta < 0 ? '−' : '') + one.format(Math.abs(delta)) + (pts ? ' đpt' : '%');
  const tone = delta === null || delta === 0 ? 'flat' : delta < 0 ? 'down' : '';
  const footer = delta === undefined
    ? (interval ? `<div class="kpi-delta"><span>${html(interval)}</span></div>` : '')
    : `<div class="kpi-delta" title="${html(interval)}"><span class="delta ${tone}">${signed}</span><span>${delta === null ? 'Chưa đủ dữ liệu so sánh' : 'so với kỳ trước'}</span></div>`;
  return `<article class="kpi">
    <div class="kpi-top"><span class="kpi-icon">${icon(symbol)}</span>${title}</div>
    <p class="kpi-amount" title="${html(tooltip)}" ${countUpRaw != null ? `data-countup="${countUpRaw}"` : ''}>${amount}${unit ? '<small>' + unit + '</small>' : ''}</p>
    ${footer}
  </article>`;
}
function growthKpiCard(title, symbol, info) {
  const value = info.value;
  const text = value === null ? '—' : (value > 0 ? '+' : value < 0 ? '−' : '') + one.format(Math.abs(value)) + '%';
  const color = value === null ? '' : ` style="color:${value < 0 ? '#a4483d' : 'var(--positive)'}"`;
  return `<article class="kpi">
    <div class="kpi-top"><span class="kpi-icon">${icon(symbol)}</span>${title}</div>
    <p class="kpi-amount"${color} title="${html(info.label)}">${text}</p>
    <div class="kpi-delta"><span>${html(info.label)}</span></div>
  </article>`;
}

function rankKpiCard(title, symbol, item, field) {
  if (!item) return `<article class="kpi"><div class="kpi-top"><span class="kpi-icon">${icon(symbol)}</span>${title}</div><p class="kpi-amount rank-amount">—</p><div class="kpi-delta"><span>Chưa có dữ liệu</span></div></article>`;
  const valueText = field === 'revenue' ? showMoney(item.revenue) : nf.format(item.units) + (item.unit ? ' ' + item.unit : '');
  return `<article class="kpi">
    <div class="kpi-top"><span class="kpi-icon">${icon(symbol)}</span>${title}</div>
    <p class="kpi-amount rank-amount" title="${html(item.name)}">${html(item.name)}</p>
    <div class="kpi-delta"><span>${html(valueText)}</span></div>
  </article>`;
}

function monthTokensBetween(start, end) {
  const tokens = [];
  for (let key = start.slice(0, 7); key <= end.slice(0, 7); key = addMonths(key, 1)) tokens.push(key);
  return tokens;
}
function monthlyRevenueMap(rows) {
  const map = new Map();
  for (const row of rows) {
    if (!validSale(row)) continue;
    const key = row.date.slice(0, 7);
    map.set(key, (map.get(key) ?? 0) + valueOf(row));
  }
  return map;
}
function monthCaption(token) {
  return 'Tháng ' + Number(token.slice(5, 7)) + '/' + token.slice(0, 4);
}

function series(rows,range,grouping,mode=false) {
  const valueMode = mode === true ? 'orders' : mode === false ? 'revenue' : mode;
  const usesSet = valueMode === 'orders' || valueMode === 'customers';
  const bucketValue = row => valueMode === 'units' ? row.qty : valueOf(row);
  const bucketKey = row => valueMode === 'customers' ? row.customer : row.order;
  if (grouping === 'day') {
    const totalDays = (day(range.end) - day(range.start)) / dayMs + 1;
    if (totalDays > 120) return null;
    const buckets = new Map();
    for (let key = range.start; key <= range.end; key = shiftDays(key, 1)) buckets.set(key, usesSet ? new Set() : 0);
    for (const row of rows) {
      if (!buckets.has(row.date)) continue;
      if (usesSet) buckets.get(row.date).add(bucketKey(row));
      else buckets.set(row.date, (buckets.get(row.date) ?? 0) + bucketValue(row));
    }
    return [...buckets].map(([key, value]) => ({
      key, value: usesSet ? value.size : value, from: key, to: key,
      name: 'Ngày ' + dateLabel(key), short: key.slice(8, 10) + '/' + key.slice(5, 7)
    }));
  }
  if (grouping === 'week') {
    const totalDays = (day(range.end) - day(range.start)) / dayMs + 1;
    const totalWeeks = Math.ceil(totalDays / 7);
    if (totalWeeks > 60) return null;
    const buckets = new Map();
    for (let i = 0; i < totalWeeks; i++) buckets.set(shiftDays(range.start, i * 7), usesSet ? new Set() : 0);
    const weekKey = date => shiftDays(range.start, Math.floor((day(date) - day(range.start)) / dayMs / 7) * 7);
    for (const row of rows) {
      const key = weekKey(row.date);
      if (!buckets.has(key)) continue;
      if (usesSet) buckets.get(key).add(bucketKey(row));
      else buckets.set(key, (buckets.get(key) ?? 0) + bucketValue(row));
    }
    return [...buckets].map(([key, value], i) => ({
      key, value: usesSet ? value.size : value, from: key, to: shiftDays(key, 6),
      name: 'Tuần ' + (i + 1) + ' · ' + dateLabel(key) + ' – ' + dateLabel(shiftDays(key, 6)),
      short: 'T' + (i + 1)
    }));
  }
  const buckets=new Map();
  const step={month:1,quarter:3,year:12}[grouping];
  const token=date => date.slice(0,4)+'-'+String(Math.floor((Number(date.slice(5,7))-1)/step)*step+1).padStart(2,'0');
  const finish=token(range.end);
  const start=token(range.start);
  if (addMonths(start,step*60)<finish) return null;
  for (let key=start;key<=finish;key=addMonths(key,step)) buckets.set(key,usesSet?new Set():0);
  for (const row of rows) {
    const key=token(row.date);
    if (usesSet) buckets.get(key)?.add(bucketKey(row));
    else buckets.set(key,(buckets.get(key)??0)+bucketValue(row));
  }
  return [...buckets].map(([key,value]) => ({
    key,value:usesSet?value.size:value,from:key+'-01',to:shiftDays(addMonths(key,step)+'-01',-1),
    name:grouping==='year'?'Năm '+key.slice(0,4):grouping==='quarter'?'Q'+Math.ceil(Number(key.slice(5))/3)+'/'+key.slice(0,4):'Tháng '+Number(key.slice(5))+'/'+key.slice(0,4),
    short:grouping==='year'?key.slice(0,4):grouping==='quarter'?'Q'+Math.ceil(Number(key.slice(5))/3)+'/'+key.slice(2,4):'T'+Number(key.slice(5))
  }));
}

function trendChart(rows,countOrders=false,comparisonData=null,options={}) {
  const { groupKey = 'groupBy', allowDay = false, allowWeek = false, allowYear = true, mode, unitLabel, title: titleOverride, zoomable = false, suggestGrouping = false } = options;
  const valueMode = mode ?? countOrders;
  const isOrders = valueMode === true || valueMode === 'orders';
  const isUnits = valueMode === 'units';
  const isCustomers = valueMode === 'customers';
  const group = state[groupKey];
  const data = series(rows,state.filters,group,valueMode);
  const comparison = comparisonData && data && comparisonData.length === data.length ? comparisonData : null;
  const detailValue = isUnits ? n => nf.format(n)+' '+(unitLabel||'đơn vị') : isOrders ? n => nf.format(n)+' đơn' : isCustomers ? n => nf.format(n)+' khách' : showMoney;
  let graph = '<p class="empty">Chọn khoảng thời gian ngắn hơn để vẽ biểu đồ.</p>';
  if (data) {
    const x0 = 57, x1 = 601, y0 = 178, y1 = 15;
    const maxValue = Math.max(1, ...data.map(item => item.value), ...(comparison ? comparison.map(item => item.value) : []));
    const magnitude = Math.pow(10, Math.floor(Math.log10(maxValue / 4)));
    const step = [1, 2, 2.5, 5, 6, 7.5, 10].map(n => n * magnitude).find(n => n * 4 >= maxValue);
    const gap = (isOrders || isUnits || isCustomers) ? Math.max(1,Math.ceil(step)) : step;
    const y = v => (y0 - (y0 - y1) * v / (gap * 4)).toFixed(1);
    const x = i => (data.length > 1 ? x0 + (x1 - x0) * i / (data.length - 1) : (x0 + x1) / 2).toFixed(1);
    const points = data.map((item, i) => [x(i), y(item.value)]);
    const trend = points.map(([x, y], i) => i === 0 ? 'M' + x + ' ' + y : 'L' + x + ' ' + y).join(' ');
    const area = trend + ' L' + points.at(-1)[0] + ' ' + y0 + ' L' + points[0][0] + ' ' + y0 + ' Z';
    const comparisonLine = comparison ? comparison.map((item, i) => [x(i), y(item.value)]).map(([cx, cy], i) => i === 0 ? 'M' + cx + ' ' + cy : 'L' + cx + ' ' + cy).join(' ') : '';
    const tick = n => (isOrders || isUnits || isCustomers) ? nf.format(n) : n === 0 ? '0' : n >= 1e9 ? one.format(n / 1e9) + ' tỷ' : n >= 1e6 ? one.format(n / 1e6) + ' tr' : nf.format(n);
    const frequency = Math.ceil(data.length / 12);
    graph = `<svg class="trend${zoomable ? ' trend-zoomable' : ''}" viewBox="0 0 620 205" role="group" aria-label="Biểu đồ doanh thu theo thời gian"${zoomable && points.length > 1 ? ' data-zoomable="1"' : ''}>
      <defs><linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--brand-chart-fill)" stop-opacity=".37"/><stop offset="1" stop-color="var(--brand-tint)" stop-opacity=".22"/></linearGradient></defs>
      ${[4,3,2,1,0].map(i => `<path d="M${x0} ${y(i * gap)}H${x1}" stroke="var(--line)" stroke-dasharray="${i ? '4 4' : '0'}"/><text x="48" y="${+y(i * gap) + 4}" text-anchor="end">${tick(i * gap)}</text>`).join('')}
      ${points.length > 1 ? `<path d="${area}" class="trend-area" fill="url(#trend-fill)"/>${comparisonLine ? `<path d="${comparisonLine}" fill="none" stroke="var(--muted)" stroke-width="2" stroke-dasharray="6 5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>` : ''}<path d="${trend}" class="trend-line" fill="none" stroke="var(--brand)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>` : ''}
      ${data.map((item, i) => `<g class="point-group" tabindex="0" role="button" data-point="${i}" data-from="${item.from}" data-to="${item.to}" data-tip="${html(item.name + ' · ' + detailValue(item.value))}" aria-label="${html(item.name + ', ' + detailValue(item.value) + ', xem giao dịch')}">
        <title>${html(item.name + ' · ' + detailValue(item.value))}</title>
        <circle cx="${x(i)}" cy="${y(item.value)}" r="6" fill="white" stroke="var(--brand)" stroke-width="2" class="point-ring ${data.length === 1 ? '' : 'point-visible'}"/>
        <circle cx="${x(i)}" cy="${y(item.value)}" r="13" fill="transparent"/>
      </g>${i % frequency === 0 ? `<text x="${x(i)}" y="198" text-anchor="middle">${item.short}</text>` : ''}`).join('')}
    </svg>`;
  }
  const title = titleOverride ?? (isUnits ? 'Xu hướng tiêu thụ sản phẩm' : isOrders ? 'Xu hướng đơn hàng' : isCustomers ? 'Xu hướng số lượng khách hàng' : 'Xu hướng doanh thu');
  const keyLabel = isUnits ? ('Sản lượng' + (unitLabel ? ' (' + unitLabel + ')' : '')) : isOrders ? 'Số đơn hàng' : isCustomers ? 'Khách hàng giao dịch' : 'Doanh thu (VND)';
  const suggestFiner = suggestGrouping && (allowDay || allowWeek) && data && data.length === 1 && !(allowDay && group === 'day') && !(allowWeek && group === 'week');
  return `<section class="panel" aria-labelledby="trend-title"><div class="panel-head">
    <div><h2 id="trend-title">${html(title)}</h2><p>${dateLabel(state.filters.start)} – ${dateLabel(state.filters.end)}</p></div>
    <div class="period-tabs" aria-label="Nhóm theo thời gian">${allowDay ? `<button type="button" data-group="day" data-group-key="${groupKey}" aria-pressed="${group === 'day'}">Ngày</button>` : ''}${allowWeek ? `<button type="button" data-group="week" data-group-key="${groupKey}" aria-pressed="${group === 'week'}">Tuần</button>` : ''}<button type="button" data-group="month" data-group-key="${groupKey}" aria-pressed="${group === 'month'}">Tháng</button><button type="button" data-group="quarter" data-group-key="${groupKey}" aria-pressed="${group === 'quarter'}">Quý</button>${allowYear ? `<button type="button" data-group="year" data-group-key="${groupKey}" aria-pressed="${group === 'year'}">Năm</button>` : ''}</div>
  </div>${suggestFiner ? `<p class="chart-hint">Kỳ lọc chỉ có 1 điểm dữ liệu ở mức nhóm hiện tại — hãy thử nhóm theo ${allowDay ? 'Ngày' : 'Tuần'} để xem rõ hơn.</p>` : ''}<div class="trend-wrap">${graph}</div><div class="chart-key"><span><i class="swatch" style="background:var(--brand)"></i>${html(keyLabel)}</span>${comparison ? '<span><i class="swatch" style="background:var(--muted)"></i>Kỳ trước</span>' : ''}<span id="trend-readout">${zoomable ? 'Chọn điểm để xem giao dịch · kéo chuột để chọn khoảng và thu phóng' : 'Chọn điểm để xem giao dịch'}</span></div></section>`;
}

function donutChart(rows, options = {}) {
  const {
    mode = 'revenue', groupBy = row => state.products.get(row.sku)?.category ?? 'Khác',
    title = 'Cơ cấu doanh thu', caption = 'Theo nhóm sản phẩm', emptyMessage = 'Chưa có doanh thu trong kỳ.',
    centerLabel = 'Doanh số', filterKey = 'product', colorBy, legendLabel = 'Lọc theo nhóm sản phẩm', labelFor = name => name,
    clickAction, isActive, valueFor, unitWord: unitWordOverride, palette: colors = palette, richTooltip = false
  } = options;
  const sum = new Map();
  if (mode === 'orders' || mode === 'customers') {
    const seen = new Map();
    for (const row of rows) {
      const key = groupBy(row);
      if (!seen.has(key)) seen.set(key, new Set());
      seen.get(key).add(mode === 'orders' ? row.order : row.customer);
    }
    for (const [key, set] of seen) sum.set(key, set.size);
  } else if (mode === 'items') {
    for (const row of rows) {
      const key = groupBy(row);
      sum.set(key, (sum.get(key) ?? 0) + 1);
    }
  } else if (mode === 'sum') {
    for (const row of rows) {
      const key = groupBy(row);
      sum.set(key, (sum.get(key) ?? 0) + valueFor(row));
    }
  } else {
    for (const row of rows) {
      const key = groupBy(row);
      sum.set(key, (sum.get(key) ?? 0) + valueOf(row));
    }
  }
  const list = [...sum].filter(([,n]) => n > 0).sort((a,b) => b[1] - a[1]);
  const total = list.reduce((acc, [,n]) => acc + n, 0);
  const unitWord = unitWordOverride ?? (mode === 'orders' ? 'đơn' : mode === 'items' ? 'khách' : mode === 'sum' ? '' : 'khách');
  const formatCompact = mode === 'revenue' ? compactMoney : n => [nf.format(n), unitWord];
  const formatFull = mode === 'revenue' ? showMoney : n => (nf.format(n) + ' ' + unitWord).trim();
  const [n, unit] = formatCompact(total);
  const circumference = 2 * Math.PI * 46;
  const { arcLabels = false, arcLabelMinShare = 0.06 } = options;
  let offset = 0;
  const colorFor = (name, index) => colorBy ? colorBy(name) : colors[index % colors.length];
  const arcs = list.map(([name, value], index) => {
    const len = circumference * value / total;
    const length = list.length === 1 ? len : Math.max(0, len - 2.3);
    const color = colorFor(name, index);
    const share = value / total;
    const tip = labelFor(name) + ' · ' + formatFull(value) + ' · tỷ trọng ' + percent(share * 100);
    const circle = richTooltip
      ? `<circle cx="60" cy="60" r="46" fill="none" stroke="${color}" stroke-width="15" stroke-dasharray="${length} ${circumference}" stroke-dashoffset="${-offset}" tabindex="0" role="img" data-tip="${html(tip)}" aria-label="${html(tip)}" class="donut-arc"><title>${html(tip)}</title></circle>`
      : `<circle cx="60" cy="60" r="46" fill="none" stroke="${color}" stroke-width="15" stroke-dasharray="${length} ${circumference}" stroke-dashoffset="${-offset}"><title>${html(labelFor(name))} · ${formatFull(value)}</title></circle>`;
    let label = '';
    if (arcLabels && share >= arcLabelMinShare) {
      const theta = (offset + len / 2) / circumference * 2 * Math.PI;
      const lx = (60 + 46 * Math.cos(theta)).toFixed(2);
      const ly = (60 + 46 * Math.sin(theta)).toFixed(2);
      label = `<text x="${lx}" y="${ly}" transform="rotate(90 ${lx} ${ly})" text-anchor="middle" dominant-baseline="central" font-size="10" font-weight="700" fill="${textOnFill(color)}" pointer-events="none">${Math.round(share * 100)}%</text>`;
    }
    offset += len;
    return circle + label;
  }).join('');
  const activeValue = filterKey === 'product' ? (name => 'group:' + name) : (name => name);
  const legendAttrs = name => clickAction
    ? `data-business="${html(clickAction)}" data-key="${html(name)}" aria-pressed="${isActive ? isActive(name) : false}"`
    : filterKey === 'segment'
    ? `data-segment="${html(name)}" aria-pressed="${state.segment === name}"`
    : filterKey === 'none'
    ? 'aria-pressed="false"'
    : `data-category="${html(name)}" data-filter-key="${filterKey}" aria-pressed="${state.filters[filterKey] === activeValue(name)}"`;
  return `<section class="panel"><div class="panel-head"><div><h2>${html(title)}</h2><p>${html(caption)}</p></div></div>
    <div class="donut-zone"><div class="donut">
      <svg viewBox="0 0 120 120" ${richTooltip ? `role="group" aria-label="${html(title)}"` : 'aria-hidden="true"'}><circle cx="60" cy="60" r="46" fill="none" stroke="var(--line)" stroke-width="15"/><g class="donut-arcs">${arcs}</g></svg>
      <div class="donut-center"><strong>${n}${unit ? ' ' + unit : ''}</strong><span>${html(centerLabel)}</span></div>
    </div>
    ${list.length ? `<div class="legend" aria-label="${html(legendLabel)}">${list.map(([name,value], i) => `<button type="button" ${legendAttrs(name)}>
      <i class="swatch" style="background:${colorFor(name, i)}"></i><span>${html(labelFor(name))}</span><strong>${formatCompact(value).filter(Boolean).join(' ')}</strong><span class="share">${percent(value / total * 100)}</span>
    </button>`).join('')}</div>` : `<p class="empty">${html(emptyMessage)}</p>`}
    </div></section>`;
}

function growthRateChart(monthlyMap, months) {
  const point = (token, offset) => {
    if (!monthlyMap.has(token)) return null;
    const compareToken = addMonths(token, offset);
    const compare = monthlyMap.get(compareToken);
    if (!monthlyMap.has(compareToken) || !compare) return null;
    return (monthlyMap.get(token) - compare) / compare * 100;
  };
  const momSeries = months.map(token => point(token, -1));
  const yoySeries = months.map(token => point(token, -12));
  const values = [...momSeries, ...yoySeries].filter(v => v !== null);
  let graph = '<p class="empty">Không đủ dữ liệu để tính tốc độ tăng trưởng.</p>';
  if (months.length && values.length) {
    const x0 = 57, x1 = 601, yTop = 15, yBottom = 178, yMid = (yTop + yBottom) / 2;
    const maxAbs = Math.max(10, ...values.map(Math.abs));
    const magnitude = Math.pow(10, Math.floor(Math.log10(maxAbs)));
    const axisMax = [1, 2, 2.5, 5, 10].map(n => n * magnitude).find(n => n >= maxAbs) ?? maxAbs;
    const scale = (yMid - yTop) / axisMax;
    const y = v => (yMid - v * scale).toFixed(1);
    const x = i => (months.length > 1 ? x0 + (x1 - x0) * i / (months.length - 1) : (x0 + x1) / 2).toFixed(1);
    const linePath = (values_, color) => {
      let d = '', started = false;
      values_.forEach((v, i) => {
        if (v === null) { started = false; return; }
        d += (started ? 'L' : 'M') + x(i) + ' ' + y(v) + ' ';
        started = true;
      });
      return d.trim() ? `<path d="${d.trim()}" class="trend-line" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>` : '';
    };
    const dots = (values_, color) => values_.map((v, i) => v === null ? '' : `<g>
        <title>${html(monthCaption(months[i]) + ' · ' + (v > 0 ? '+' : '') + one.format(v) + '%')}</title>
        <circle cx="${x(i)}" cy="${y(v)}" r="4.5" fill="${color}" stroke="white" stroke-width="1.5"/></g>`).join('');
    const ticks = [1, 0.5, 0, -0.5, -1].map(f => ({ v: f * axisMax, y: y(f * axisMax) }));
    const frequency = Math.ceil(months.length / 12);
    graph = `<svg class="trend growth-chart" viewBox="0 0 620 205" role="group" aria-label="Biểu đồ tốc độ tăng trưởng doanh thu">
      ${ticks.map(t => `<path d="M${x0} ${t.y}H${x1}" stroke="${t.v === 0 ? 'var(--ink)' : 'var(--line)'}" stroke-width="${t.v === 0 ? 1.4 : 1}" stroke-dasharray="${t.v === 0 ? '0' : '4 4'}"/><text x="48" y="${+t.y + 4}" text-anchor="end">${one.format(t.v)}%</text>`).join('')}
      ${linePath(momSeries, 'var(--brand)')}${linePath(yoySeries, '#6b3fa0')}
      ${dots(momSeries, 'var(--brand)')}${dots(yoySeries, '#6b3fa0')}
      ${months.map((token, i) => i % frequency === 0 ? `<text x="${x(i)}" y="198" text-anchor="middle">${monthCaption(token).replace('Tháng ', 'T')}</text>` : '').join('')}
    </svg>`;
  }
  return `<section class="panel" aria-labelledby="growth-title"><div class="panel-head">
    <div><h2 id="growth-title">Tốc độ tăng trưởng</h2><p>So sánh theo tháng · mốc 0% là không đổi so với kỳ gốc</p></div></div>
    <div class="trend-wrap">${graph}</div>
    <div class="chart-key"><span><i class="swatch" style="background:var(--brand)"></i>MoM</span><span><i class="swatch" style="background:#6b3fa0"></i>YoY</span></div>
    </section>`;
}

function yearComparisonChart(monthlyMap, months, f) {
  const caption = 'Kỳ này ' + dateLabel(f.start) + ' – ' + dateLabel(f.end) + ' · Cùng kỳ năm trước ' + dateLabel(priorYearDate(f.start)) + ' – ' + dateLabel(priorYearDate(f.end));
  let graph = '<p class="empty">Chọn khoảng thời gian ngắn hơn để vẽ biểu đồ.</p>';
  if (months.length && months.length <= 12) {
    const bars = months.map(token => ({ token, current: monthlyMap.get(token) ?? 0, prior: monthlyMap.get(addMonths(token, -12)) ?? 0 }));
    const max = Math.max(1, ...bars.flatMap(b => [b.current, b.prior]));
    const width = 300, height = 190, top = 12, bottom = 162, left = 8;
    const groupWidth = (width - left * 2) / bars.length;
    const barWidth = Math.min(16, groupWidth / 2.6);
    graph = `<svg class="trend" viewBox="0 0 ${width} ${height}" role="group" aria-label="So sánh doanh thu cùng kỳ năm trước">
      <path d="M${left} ${bottom}H${width - left}" stroke="var(--line)"/>
      ${bars.map((b, i) => {
        const gx = left + groupWidth * i + groupWidth / 2;
        const hCur = (bottom - top) * b.current / max, hPri = (bottom - top) * b.prior / max;
        return `<g>
          <rect x="${(gx - barWidth - 2).toFixed(1)}" y="${(bottom - hPri).toFixed(1)}" width="${barWidth}" height="${hPri.toFixed(1)}" fill="var(--muted)" rx="2"><title>${html(monthCaption(addMonths(b.token, -12)))} · ${showMoney(b.prior)}</title></rect>
          <rect x="${(gx + 2).toFixed(1)}" y="${(bottom - hCur).toFixed(1)}" width="${barWidth}" height="${hCur.toFixed(1)}" fill="var(--brand)" rx="2"><title>${html(monthCaption(b.token))} · ${showMoney(b.current)}</title></rect>
          <text x="${gx.toFixed(1)}" y="178" text-anchor="middle">${monthCaption(b.token).replace('Tháng ', 'T')}</text>
        </g>`;
      }).join('')}
    </svg>`;
  }
  return `<section class="panel"><div class="panel-head"><div><h2>So sánh doanh thu cùng kỳ</h2><p>${html(caption)}</p></div></div>
    <div class="trend-wrap">${graph}</div>
    <div class="chart-key"><span><i class="swatch" style="background:var(--brand)"></i>Kỳ này</span><span><i class="swatch" style="background:var(--muted)"></i>Cùng kỳ năm trước</span></div>
    </section>`;
}

function customerCohortBuckets(rows, range, grouping, firstPurchase) {
  const step = grouping === 'quarter' ? 3 : 1;
  const token = date => date.slice(0,4)+'-'+String(Math.floor((Number(date.slice(5,7))-1)/step)*step+1).padStart(2,'0');
  const finish = token(range.end);
  const start = token(range.start);
  if (addMonths(start, step*60) < finish) return null;
  const buckets = new Map();
  for (let key = start; key <= finish; key = addMonths(key, step)) {
    buckets.set(key, { from: key + '-01', to: shiftDays(addMonths(key, step) + '-01', -1), customers: new Map() });
  }
  for (const row of rows) {
    if (!validSale(row)) continue;
    const bucket = buckets.get(token(row.date));
    if (!bucket) continue;
    if (!bucket.customers.has(row.customer)) bucket.customers.set(row.customer, new Set());
    bucket.customers.get(row.customer).add(row.order);
  }
  return [...buckets].map(([key, bucket]) => {
    let newCount = 0, returningCount = 0, repeatCount = 0;
    for (const [customer, orders] of bucket.customers) {
      if ((firstPurchase.get(customer) ?? bucket.from) >= bucket.from) newCount++; else returningCount++;
      if (orders.size >= 2) repeatCount++;
    }
    const total = bucket.customers.size;
    return {
      key, from: bucket.from, to: bucket.to,
      name: grouping === 'quarter' ? 'Q' + Math.ceil(Number(key.slice(5))/3) + '/' + key.slice(0,4) : monthCaption(key),
      short: grouping === 'quarter' ? 'Q' + Math.ceil(Number(key.slice(5))/3) + '/' + key.slice(2,4) : 'T' + Number(key.slice(5)),
      newCount, returningCount, total, repeatCount, repeatRate: total ? repeatCount / total * 100 : null
    };
  });
}

function newReturningChart(buckets, groupKey, options = {}) {
  const { toggleable = false } = options;
  const group = state[groupKey];
  const hidden = toggleable ? state.caHidden : new Set();
  const hideNew = hidden.has('cohort:new'), hideReturn = hidden.has('cohort:returning');
  let graph = '<p class="empty">Chọn khoảng thời gian ngắn hơn để vẽ biểu đồ.</p>';
  if (buckets && buckets.length) {
    const x0 = 57, x1 = 601, y0 = 178, y1 = 15;
    const max = Math.max(1, ...buckets.map(b => (hideNew ? 0 : b.newCount) + (hideReturn ? 0 : b.returningCount)));
    const magnitude = Math.pow(10, Math.floor(Math.log10(max / 4)));
    const step = [1, 2, 2.5, 5, 6, 7.5, 10].map(n => n * magnitude).find(n => n * 4 >= max);
    const gap = Math.max(1, Math.ceil(step));
    const scale = v => (y0 - y1) * v / (gap * 4);
    const groupWidth = (x1 - x0) / buckets.length;
    const barWidth = Math.min(34, groupWidth * 0.6);
    const frequency = Math.ceil(buckets.length / 12);
    graph = `<svg class="trend" viewBox="0 0 620 205" role="group" aria-label="Biểu đồ khách hàng mới và khách hàng quay lại">
      ${[4,3,2,1,0].map(i => `<path d="M${x0} ${(y0 - scale(i * gap)).toFixed(1)}H${x1}" stroke="var(--line)" stroke-dasharray="${i ? '4 4' : '0'}"/><text x="48" y="${(y0 - scale(i * gap) + 4).toFixed(1)}" text-anchor="end">${nf.format(i * gap)}</text>`).join('')}
      ${buckets.map((b, i) => {
        const gx = x0 + groupWidth * i + groupWidth / 2;
        const newCount = hideNew ? 0 : b.newCount, returnCount = hideReturn ? 0 : b.returningCount;
        const hNew = scale(newCount), hReturn = scale(returnCount);
        const tip = b.name + ' · Khách mới ' + nf.format(b.newCount) + ' · Khách quay lại ' + nf.format(b.returningCount);
        const drillAttrs = toggleable ? `data-point="${i}" data-from="${b.from}" data-to="${b.to}"` : '';
        return `<g data-cohort-bar ${drillAttrs} tabindex="0" role="${toggleable ? 'button' : 'img'}" data-tip="${html(tip)}" aria-label="${html(tip)}" style="--i:${i}">
          <title>${html(tip)}</title>
          ${hideNew ? '' : `<rect x="${(gx - barWidth/2).toFixed(1)}" y="${(y0 - hReturn - hNew).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${hNew.toFixed(1)}" fill="var(--brand)" rx="2"/>`}
          ${hideReturn ? '' : `<rect x="${(gx - barWidth/2).toFixed(1)}" y="${(y0 - hReturn).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${hReturn.toFixed(1)}" fill="#2f5f99" rx="2"/>`}
        </g>${i % frequency === 0 ? `<text x="${gx.toFixed(1)}" y="198" text-anchor="middle">${html(b.short)}</text>` : ''}`;
      }).join('')}
    </svg>`;
  }
  const legendItem = (key, color, label, hiddenFlag) => toggleable
    ? `<button type="button" data-ca-toggle="cohort:${key}" aria-pressed="${hiddenFlag}" class="${hiddenFlag ? 'series-off' : ''}"><i class="swatch" style="background:${color}"></i>${html(label)}</button>`
    : `<span><i class="swatch" style="background:${color}"></i>${html(label)}</span>`;
  return `<section class="panel" aria-labelledby="cohort-title"><div class="panel-head">
    <div><h2 id="cohort-title">Khách hàng mới và khách hàng quay lại</h2><p>${dateLabel(state.filters.start)} – ${dateLabel(state.filters.end)}</p></div>
    <div class="period-tabs" aria-label="Nhóm theo thời gian"><button type="button" data-group="month" data-group-key="${groupKey}" aria-pressed="${group === 'month'}">Tháng</button><button type="button" data-group="quarter" data-group-key="${groupKey}" aria-pressed="${group === 'quarter'}">Quý</button></div>
  </div><div class="trend-wrap">${graph}</div>
  <div class="chart-key">${legendItem('new', 'var(--brand)', 'Khách mới', hideNew)}${legendItem('returning', '#2f5f99', 'Khách quay lại', hideReturn)}<span id="cohort-readout">Rê chuột hoặc dùng bàn phím để xem chi tiết${toggleable ? ' · Bấm cột để xem theo giai đoạn' : ''}</span></div>
  </section>`;
}

function repeatRateChart(buckets, groupKey = 'behaviorRepeatGroupBy') {
  let graph = '<p class="empty">Chọn khoảng thời gian ngắn hơn để vẽ biểu đồ.</p>';
  if (buckets && buckets.length) {
    const x0 = 57, x1 = 601, y0 = 178, y1 = 15;
    const y = v => (y0 - (y0 - y1) * v / 100).toFixed(1);
    const x = i => (buckets.length > 1 ? x0 + (x1 - x0) * i / (buckets.length - 1) : (x0 + x1) / 2).toFixed(1);
    let path = '', started = false;
    buckets.forEach((b, i) => {
      if (b.repeatRate === null) { started = false; return; }
      path += (started ? 'L' : 'M') + x(i) + ' ' + y(b.repeatRate) + ' ';
      started = true;
    });
    const ticks = [0, 25, 50, 75, 100];
    const frequency = Math.ceil(buckets.length / 12);
    graph = `<svg class="trend" viewBox="0 0 620 205" role="group" aria-label="Biểu đồ tỷ lệ khách hàng mua lặp lại theo thời gian">
      ${ticks.map(t => `<path d="M${x0} ${y(t)}H${x1}" stroke="var(--line)" stroke-dasharray="${t ? '4 4' : '0'}"/><text x="48" y="${+y(t) + 4}" text-anchor="end">${t}%</text>`).join('')}
      ${path.trim() ? `<path d="${path.trim()}" class="trend-line" fill="none" stroke="var(--brand)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>` : ''}
      ${buckets.map((b, i) => {
        if (b.repeatRate === null) return '';
        const tip = b.name + ' · ' + one.format(b.repeatRate) + '% · ' + nf.format(b.repeatCount) + '/' + nf.format(b.total) + ' khách mua lặp lại';
        return `<g data-repeat-point data-point="${i}" data-from="${b.from}" data-to="${b.to}" tabindex="0" role="button" data-tip="${html(tip)}" aria-label="${html(tip + ', xem giao dịch')}">
          <title>${html(tip)}</title>
          <circle cx="${x(i)}" cy="${y(b.repeatRate)}" r="5" fill="white" stroke="var(--brand)" stroke-width="2"/>
          <circle cx="${x(i)}" cy="${y(b.repeatRate)}" r="13" fill="transparent"/>
        </g>${i % frequency === 0 ? `<text x="${x(i)}" y="198" text-anchor="middle">${html(b.short)}</text>` : ''}`;
      }).join('')}
    </svg>`;
  }
  const group = state[groupKey];
  return `<section class="panel" aria-labelledby="repeat-title"><div class="panel-head">
    <div><h2 id="repeat-title">Xu hướng tỷ lệ mua lặp lại theo thời gian</h2><p>${dateLabel(state.filters.start)} – ${dateLabel(state.filters.end)}</p></div>
    <div class="period-tabs" aria-label="Nhóm theo thời gian"><button type="button" data-group="month" data-group-key="${groupKey}" aria-pressed="${group === 'month'}">Tháng</button><button type="button" data-group="quarter" data-group-key="${groupKey}" aria-pressed="${group === 'quarter'}">Quý</button></div>
    </div>
    <div class="trend-wrap">${graph}</div>
    <div class="chart-key"><span><i class="swatch" style="background:var(--brand)"></i>Tỷ lệ mua lặp lại</span><span id="repeat-readout">Rê chuột hoặc dùng bàn phím để xem chi tiết · bấm điểm để xem theo giai đoạn</span></div>
    </section>`;
}

function histogramChart(bars, options = {}) {
  const { title = '', caption = '', interactive = false } = options;
  let graph = '<p class="empty">Chưa có dữ liệu trong kỳ.</p>';
  const total = bars.reduce((s, b) => s + b.count, 0);
  if (total > 0) {
    const x0 = 57, x1 = 601, y0 = 178, y1 = 15;
    const max = Math.max(1, ...bars.map(b => b.count));
    const groupWidth = (x1 - x0) / bars.length;
    const barWidth = Math.min(60, groupWidth * 0.55);
    const scale = v => (y0 - y1) * v / max;
    graph = `<svg class="trend" viewBox="0 0 620 205" role="group" aria-label="${html(title)}">
      <path d="M${x0} ${y0}H${x1}" stroke="var(--line)"/>
      ${bars.map((b, i) => {
        const gx = x0 + groupWidth * i + groupWidth / 2;
        const h = scale(b.count);
        const tip = b.label + ' đơn · ' + nf.format(b.count) + ' khách hàng';
        return `<g tabindex="0" role="img" aria-label="${html(tip)}" style="--i:${i}" ${interactive ? `data-tip="${html(tip)}"` : ''}>
          <title>${html(tip)}</title>
          <rect x="${(gx - barWidth/2).toFixed(1)}" y="${(y0 - h).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${h.toFixed(1)}" fill="var(--brand)" rx="3"/>
          <text x="${gx.toFixed(1)}" y="${(y0 - h - 6).toFixed(1)}" text-anchor="middle" font-weight="700">${nf.format(b.count)}</text>
          <text x="${gx.toFixed(1)}" y="198" text-anchor="middle">${html(b.label)}</text>
        </g>`;
      }).join('')}
    </svg>`;
  }
  return `<section class="panel"><div class="panel-head"><div><h2>${html(title)}</h2><p>${html(caption)}</p></div></div>
    <div class="trend-wrap">${graph}</div></section>`;
}

function rfmHeatmapChart(items) {
  const grid = Array.from({ length: 5 }, () => Array(5).fill(0));
  for (const item of items) {
    const r = Math.min(5, Math.max(1, item.rScore)), f = Math.min(5, Math.max(1, item.fScore));
    grid[f - 1][r - 1]++;
  }
  const max = Math.max(1, ...grid.flat());
  const size = 40, left = 44, top = 14, gap = 2;
  const cells = [];
  for (let f = 0; f < 5; f++) {
    for (let r = 0; r < 5; r++) {
      const count = grid[f][r];
      const x = left + r * (size + gap);
      const y = top + (4 - f) * (size + gap);
      const opacity = count ? 0.12 + 0.88 * count / max : 0;
      const tip = 'R=' + (r + 1) + ', F=' + (f + 1) + ' · ' + nf.format(count) + ' khách hàng';
      cells.push(`<g data-heatmap-cell tabindex="0" role="img" data-tip="${html(tip)}" aria-label="${html(tip)}">
        <title>${html(tip)}</title>
        <rect x="${x}" y="${y}" width="${size}" height="${size}" rx="4" fill="var(--brand)" fill-opacity="${opacity.toFixed(2)}" stroke="var(--line)"/>
        ${count ? `<text x="${x + size/2}" y="${y + size/2 + 4}" text-anchor="middle" font-weight="700" fill="${opacity>.45?'#fff':'var(--ink)'}">${nf.format(count)}</text>` : ''}
      </g>`);
    }
  }
  const axisLabels = [1,2,3,4,5];
  const xLabels = axisLabels.map(r => `<text x="${left + (r-1)*(size+gap) + size/2}" y="${top + 5*(size+gap) + 14}" text-anchor="middle">${r}</text>`).join('');
  const yLabels = axisLabels.map(f => `<text x="${left - 12}" y="${top + (5-f)*(size+gap) + size/2 + 4}" text-anchor="end">${f}</text>`).join('');
  const width = left + 5*(size+gap) + 10, height = top + 5*(size+gap) + 36;
  const graph = `<svg class="trend heatmap" viewBox="0 0 ${width} ${height}" role="group" aria-label="Ma trận điểm Recency và Frequency">
    ${cells.join('')}${xLabels}${yLabels}
    <text x="${left + 5*(size+gap)/2}" y="${height - 4}" text-anchor="middle" font-weight="700">Điểm R</text>
    <text x="14" y="${top + 5*(size+gap)/2}" text-anchor="middle" font-weight="700" transform="rotate(-90 14 ${top + 5*(size+gap)/2})">Điểm F</text>
  </svg>`;
  return `<section class="panel"><div class="panel-head"><div><h2>Ma trận điểm Recency và Frequency</h2><p>Số khách hàng theo từng cặp điểm R, F</p></div></div>
    <div class="trend-wrap heatmap-wrap">${items.length ? graph : '<p class="empty">Chưa có dữ liệu trong kỳ.</p>'}</div>
    <p class="treemap-readout" id="heatmap-readout">Rê chuột hoặc dùng bàn phím để xem số khách hàng mỗi ô</p>
    </section>`;
}

function rfmScatterChart(items, colorBy) {
  let graph = '<p class="empty">Chưa có dữ liệu trong kỳ.</p>';
  if (items.length) {
    const x0 = 57, x1 = 601, y0 = 178, y1 = 15;
    const maxF = Math.max(1, ...items.map(i => i.f));
    const maxM = Math.max(1, ...items.map(i => i.m));
    const x = v => x0 + (x1 - x0) * v / maxF;
    const y = v => y0 - (y0 - y1) * v / maxM;
    const tickX = [0, .25, .5, .75, 1].map(p => Math.round(maxF * p));
    const tickY = [0, .25, .5, .75, 1].map(p => maxM * p);
    graph = `<svg class="trend scatter" viewBox="0 0 620 205" role="group" aria-label="Biểu đồ tần suất và giá trị mua">
      ${tickY.map(t => `<path d="M${x0} ${y(t).toFixed(1)}H${x1}" stroke="var(--line)" stroke-dasharray="${t?'4 4':'0'}"/><text x="48" y="${(y(t)+4).toFixed(1)}" text-anchor="end">${t===0?'0':t>=1e9?one.format(t/1e9)+' tỷ':t>=1e6?one.format(t/1e6)+' tr':nf.format(t)}</text>`).join('')}
      ${tickX.map(t => `<text x="${x(t).toFixed(1)}" y="198" text-anchor="middle">${nf.format(t)}</text>`).join('')}
      <text x="${(x0+x1)/2}" y="14" text-anchor="middle" font-weight="700">Giá trị mua (M) theo số đơn (F)</text>
      ${items.map(item => {
        const tip = customerName(item.code) + ' · ' + nf.format(item.f) + ' đơn · ' + showMoney(item.m);
        return `<g tabindex="0" role="img" data-tip="${html(tip)}" aria-label="${html(tip)}">
          <title>${html(tip)}</title>
          <circle cx="${x(item.f).toFixed(1)}" cy="${y(item.m).toFixed(1)}" r="5" fill="${colorBy(item)}" fill-opacity=".8" stroke="white" stroke-width="1"/>
        </g>`;
      }).join('')}
    </svg>`;
  }
  return `<section class="panel"><div class="panel-head"><div><h2>Tần suất và giá trị mua</h2><p>Mỗi điểm là một khách hàng, tô màu theo phân khúc</p></div></div>
    <div class="trend-wrap">${graph}</div>
    <p class="treemap-readout" id="scatter-readout">Rê chuột hoặc dùng bàn phím để xem tên khách hàng, số đơn và giá trị mua</p>
    </section>`;
}

function clusterScatterChart(items, axisX, axisY, clusterCount) {
  let graph = '<p class="empty">Chưa có dữ liệu.</p>';
  if (items.length) {
    const x0 = 57, x1 = 601, y0 = 178, y1 = 15;
    const xs = items.map(axisX.value), ys = items.map(axisY.value);
    const maxX = Math.max(1, ...xs), minX = Math.min(0, ...xs);
    const maxY = Math.max(1, ...ys), minY = Math.min(0, ...ys);
    const spanX = (maxX - minX) || 1, spanY = (maxY - minY) || 1;
    const x = v => x0 + (x1 - x0) * (v - minX) / spanX;
    const y = v => y0 - (y0 - y1) * (v - minY) / spanY;
    const tickX = [0,.25,.5,.75,1].map(p => minX + spanX*p);
    const tickY = [0,.25,.5,.75,1].map(p => minY + spanY*p);
    graph = `<svg class="trend scatter" viewBox="0 0 620 205" role="group" aria-label="Biểu đồ phân cụm khách hàng">
      ${tickY.map(t => `<path d="M${x0} ${y(t).toFixed(1)}H${x1}" stroke="var(--line)" stroke-dasharray="${t?'4 4':'0'}"/><text x="48" y="${(y(t)+4).toFixed(1)}" text-anchor="end">${axisY.format(t)}</text>`).join('')}
      ${tickX.map(t => `<text x="${x(t).toFixed(1)}" y="198" text-anchor="middle">${axisX.format(t)}</text>`).join('')}
      <text x="${(x0+x1)/2}" y="14" text-anchor="middle" font-weight="700">${html(axisY.label)} theo ${html(axisX.label)}</text>
      ${items.map(item => {
        const tip = customerName(item.code) + ' · Cụm ' + item.cluster + ' · ' + axisX.label + ' ' + axisX.format(axisX.value(item)) + ' · ' + axisY.label + ' ' + axisY.format(axisY.value(item));
        return `<g tabindex="0" role="img" data-tip="${html(tip)}" aria-label="${html(tip)}">
          <title>${html(tip)}</title>
          <circle cx="${x(axisX.value(item)).toFixed(1)}" cy="${y(axisY.value(item)).toFixed(1)}" r="5" fill="${clusterColor(item.cluster)}" fill-opacity=".8" stroke="white" stroke-width="1"/>
        </g>`;
      }).join('')}
    </svg>`;
  }
  const legend = `<div class="legend">${Array.from({length:clusterCount},(_,i)=>`<span class="swatch" style="--c:${clusterColor(i)}"></span> Cụm ${i}`).join(' &nbsp; ')}</div>`;
  return `<section class="panel"><div class="panel-head"><div><h2>Biểu đồ phân cụm khách hàng</h2><p>Mỗi điểm là một khách hàng, tô màu theo cụm K-Means (số cụm là nhãn phụ để phân biệt khi màu khó nhận ra)</p></div></div>
    <div class="trend-wrap">${graph}</div>
    ${legend}
    <p class="treemap-readout">Rê chuột hoặc dùng bàn phím để xem tên khách hàng, cụm và giá trị trục</p>
    </section>`;
}

function behaviorScatterChart(items, axisX, axisY) {
  let graph = '<p class="empty">Chưa có dữ liệu.</p>';
  if (items.length) {
    const x0 = 57, x1 = 601, y0 = 178, y1 = 15;
    const xs = items.map(axisX.value), ys = items.map(axisY.value);
    const maxX = Math.max(1, ...xs), minX = Math.min(0, ...xs);
    const maxY = Math.max(1, ...ys), minY = Math.min(0, ...ys);
    const spanX = (maxX - minX) || 1, spanY = (maxY - minY) || 1;
    const x = v => x0 + (x1 - x0) * (v - minX) / spanX;
    const y = v => y0 - (y0 - y1) * (v - minY) / spanY;
    const tickX = [0,.25,.5,.75,1].map(p => minX + spanX*p);
    const tickY = [0,.25,.5,.75,1].map(p => minY + spanY*p);
    graph = `<svg class="trend scatter" viewBox="0 0 620 205" role="group" aria-label="Biểu đồ tần suất mua hàng theo giá trị trung bình mỗi đơn">
      ${tickY.map(t => `<path d="M${x0} ${y(t).toFixed(1)}H${x1}" stroke="var(--line)" stroke-dasharray="${t?'4 4':'0'}"/><text x="48" y="${(y(t)+4).toFixed(1)}" text-anchor="end">${axisY.format(t)}</text>`).join('')}
      ${tickX.map(t => `<text x="${x(t).toFixed(1)}" y="198" text-anchor="middle">${axisX.format(t)}</text>`).join('')}
      <text x="${(x0+x1)/2}" y="14" text-anchor="middle" font-weight="700">${html(axisY.label)} theo ${html(axisX.label)}</text>
      ${items.map(item => {
        const tip = customerName(item.code) + ' · ' + axisX.label + ' ' + axisX.format(axisX.value(item)) + ' · ' + axisY.label + ' ' + axisY.format(axisY.value(item));
        return `<g tabindex="0" role="button" data-business="customer-detail" data-key="${html(item.code)}" data-tip="${html(tip)}" aria-label="${html(tip + ', xem hồ sơ khách hàng')}">
          <title>${html(tip)}</title>
          <circle cx="${x(axisX.value(item)).toFixed(1)}" cy="${y(axisY.value(item)).toFixed(1)}" r="5" fill="var(--brand)" fill-opacity=".75" stroke="white" stroke-width="1"/>
        </g>`;
      }).join('')}
    </svg>`;
  }
  return `<section class="panel"><div class="panel-head"><div><h2>Tần suất mua hàng và giá trị trung bình mỗi đơn</h2><p>Mỗi điểm là một khách hàng · bấm để xem hồ sơ</p></div></div>
    <div class="trend-wrap">${graph}</div>
    <p class="treemap-readout">Rê chuột hoặc dùng bàn phím để xem tên khách hàng, bấm điểm để mở hồ sơ</p>
    </section>`;
}

function matrixHeatmapChart(options) {
  const { title, caption, rowLabels, colLabels, valueFor, tipFor, emptyMessage = 'Chưa có dữ liệu trong kỳ.' } = options;
  const grid = rowLabels.map((row,r) => colLabels.map((col,c) => valueFor(r,c)));
  const max = Math.max(1, ...grid.flat());
  const hasData = grid.flat().some(v => v > 0);
  // Fixed 620x224 viewBox matches the convention every other .trend chart uses (trendChart/histogramChart/etc all
  // use ~620-wide viewBoxes), so the shared CSS width:100% scaling keeps text/label size consistent across charts
  // instead of blowing up small custom viewBoxes to fill the same panel width.
  const width = 620, height = 224, left = 132, top = 12, right = 12, bottomLabel = 30, gap = 3;
  const cols = colLabels.length, rows = rowLabels.length;
  const gridW = width - left - right, gridH = height - top - bottomLabel;
  const cellW = (gridW - gap * (cols - 1)) / cols;
  const cellH = (gridH - gap * (rows - 1)) / rows;
  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const value = grid[r][c];
      const x = left + c * (cellW + gap);
      const y = top + r * (cellH + gap);
      const opacity = value ? 0.12 + 0.88 * value / max : 0;
      const tip = tipFor ? tipFor(r,c,value) : (rowLabels[r] + ' · ' + colLabels[c] + ' · ' + nf.format(value));
      cells.push(`<g data-heatmap-cell tabindex="0" role="img" data-tip="${html(tip)}" aria-label="${html(tip)}">
        <title>${html(tip)}</title>
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cellW.toFixed(1)}" height="${cellH.toFixed(1)}" rx="4" fill="var(--brand)" fill-opacity="${opacity.toFixed(2)}" stroke="var(--line)"/>
      </g>`);
    }
  }
  const colLabelsText = colLabels.map((label,c) => `<text x="${(left + c*(cellW+gap) + cellW/2).toFixed(1)}" y="${top + gridH + 18}" text-anchor="middle" font-size="10">${html(label)}</text>`).join('');
  const rowLabelsText = rowLabels.map((label,r) => `<text x="${left - 10}" y="${(top + r*(cellH+gap) + cellH/2 + 3.5).toFixed(1)}" text-anchor="end" font-size="10">${html(label)}</text>`).join('');
  const graph = `<svg class="trend heatmap" viewBox="0 0 ${width} ${height}" role="group" aria-label="${html(title)}">
    ${cells.join('')}${colLabelsText}${rowLabelsText}
  </svg>`;
  return `<section class="panel"><div class="panel-head"><div><h2>${html(title)}</h2><p>${html(caption)}</p></div></div>
    <div class="trend-wrap heatmap-wrap">${hasData ? graph : `<p class="empty">${html(emptyMessage)}</p>`}</div>
    <p class="treemap-readout">Rê chuột hoặc dùng bàn phím để xem giá trị từng ô</p>
    </section>`;
}

function niceBuckets(values, labelFor, count = 6) {
  const positives = values.filter(v => v > 0);
  if (!positives.length) return [];
  const max = Math.max(...positives);
  const magnitude = Math.pow(10, Math.floor(Math.log10(Math.max(1, max) / count)));
  const step = [1,2,2.5,5,10].map(n => n * magnitude).find(n => n * count >= max) ?? magnitude * count;
  const edges = Array.from({ length: count }, (_, i) => step * (i + 1));
  const buckets = edges.map((edge,i) => ({ label: labelFor(i ? edges[i-1] : 0, edge, i === count-1), count: 0 }));
  for (const value of values) {
    const index = Math.min(count - 1, Math.floor(value / step));
    buckets[Math.max(0,index)].count++;
  }
  return buckets;
}

function rfmPeriodTrendChart(periods) {
  let graph = '<p class="empty">Chưa đủ dữ liệu để so sánh.</p>';
  if (periods.length >= 2) {
    const x0 = 57, x1 = 601, y0 = 178, y1 = 15;
    const max = Math.max(1, ...periods.map(p => segments.reduce((s,seg) => s + (p.counts.get(seg.id)??0), 0)));
    const groupWidth = (x1 - x0) / periods.length;
    const barWidth = Math.min(46, groupWidth * 0.6);
    const scale = v => (y0 - y1) * v / max;
    graph = `<svg class="trend" viewBox="0 0 620 205" role="group" aria-label="Biểu đồ biến động phân khúc qua các kỳ">
      <path d="M${x0} ${y0}H${x1}" stroke="var(--line)"/>
      ${periods.map((p, i) => {
        const gx = x0 + groupWidth * i + groupWidth / 2;
        let stackY = y0;
        const rects = segments.map(seg => {
          const count = p.counts.get(seg.id) ?? 0;
          if (!count) return '';
          const h = scale(count);
          stackY -= h;
          return `<rect x="${(gx-barWidth/2).toFixed(1)}" y="${stackY.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${h.toFixed(1)}" fill="${seg.color}"><title>${html(p.label)} · ${html(seg.label)} · ${nf.format(count)}</title></rect>`;
        }).join('');
        const total = segments.reduce((s,seg) => s + (p.counts.get(seg.id)??0), 0);
        const tip = p.label + (p.equivalentConfig ? '' : ' (cấu hình khác)') + ' · ' + nf.format(total) + ' khách hàng';
        return `<g data-period-bar tabindex="0" role="img" data-tip="${html(tip)}" aria-label="${html(tip)}">${rects}</g>
          <text x="${gx.toFixed(1)}" y="198" text-anchor="middle">${html(p.short)}${p.equivalentConfig?'':'*'}</text>`;
      }).join('')}
    </svg>`;
  }
  const hasFootnote = periods.some(p => !p.equivalentConfig);
  return `<section class="panel" aria-labelledby="period-trend-title"><div class="panel-head"><div><h2 id="period-trend-title">Biến động phân khúc qua các kỳ</h2><p>So sánh giữa các kỳ đánh giá đã lưu</p></div></div>
    <div class="trend-wrap">${graph}</div>
    <div class="chart-key" aria-label="Chú giải phân khúc">${segments.map(s=>`<span><i class="swatch" style="background:${s.color}"></i>${html(s.label)}</span>`).join('')}<span id="period-readout">Rê chuột hoặc dùng bàn phím để xem chi tiết</span></div>
    ${hasFootnote ? '<p class="treemap-readout">* Kỳ dùng phạm vi dữ liệu hoặc cấu hình chấm điểm khác với kỳ đang xem.</p>' : ''}
    </section>`;
}

function truncateLabel(text, width, charWidth = 6.2) {
  const value = String(text ?? '');
  const max = Math.max(3, Math.floor((width - 14) / charWidth));
  return value.length > max ? value.slice(0, max - 1) + '…' : value;
}

function squarify(items, x, y, w, h) {
  const total = items.reduce((s, i) => s + i.value, 0);
  if (!total) return [];
  const scale = (w * h) / total;
  const scaled = items.map(i => ({ ...i, area: i.value * scale }));
  const results = [];
  const worst = (row, length) => {
    const sum = row.reduce((s, i) => s + i.area, 0);
    const max = Math.max(...row.map(i => i.area));
    const min = Math.min(...row.map(i => i.area));
    return Math.max((length * length * max) / (sum * sum), (sum * sum) / (length * length * min));
  };
  const layoutRow = (row, rect) => {
    const sum = row.reduce((s, i) => s + i.area, 0);
    const vertical = rect.w >= rect.h;
    const length = vertical ? rect.h : rect.w;
    const thickness = length ? sum / length : 0;
    let offset = 0;
    for (const item of row) {
      const size = sum ? item.area / sum * length : 0;
      if (vertical) results.push({ ...item, x: rect.x, y: rect.y + offset, w: thickness, h: size });
      else results.push({ ...item, x: rect.x + offset, y: rect.y, w: size, h: thickness });
      offset += size;
    }
    return vertical ? { x: rect.x + thickness, y: rect.y, w: rect.w - thickness, h: rect.h }
                     : { x: rect.x, y: rect.y + thickness, w: rect.w, h: rect.h - thickness };
  };
  let rect = { x, y, w, h };
  let row = [];
  let i = 0;
  while (i < scaled.length) {
    const item = scaled[i];
    const length = Math.min(rect.w, rect.h);
    const testRow = [...row, item];
    if (row.length === 0 || worst(row, length) >= worst(testRow, length)) { row.push(item); i++; }
    else { rect = layoutRow(row, rect); row = []; }
  }
  if (row.length) layoutRow(row, rect);
  return results;
}

function treemapChart(items, options = {}) {
  const { title = 'Tỷ trọng doanh thu', caption = '', emptyMessage = 'Chưa có doanh thu trong kỳ.', click, colorBy } = options;
  const list = items.filter(i => i.revenue > 0).sort((a, b) => b.revenue - a.revenue);
  const total = list.reduce((s, i) => s + i.revenue, 0);
  let body = `<p class="empty">${html(emptyMessage)}</p>`;
  if (list.length && total > 0) {
    const W = 620, H = 300;
    const rects = squarify(list.map(i => ({ ...i, value: i.revenue })), 0, 0, W, H);
    body = `<svg class="treemap" viewBox="0 0 ${W} ${H}" role="group" aria-label="${html(title)}">
      ${rects.map((r, idx) => {
        const share = r.revenue / total * 100;
        const big = r.w > 70 && r.h > 34;
        const color = colorBy ? groupColor(colorBy(r)) : palette[idx % palette.length];
        const tip = r.name + ' · ' + showMoney(r.revenue) + ' · ' + one.format(share) + '%';
        return `<g tabindex="0" role="button" data-treemap-cell data-tip="${html(tip)}" ${click ? `data-business="${click}" data-key="${html(r.key)}"` : ''} aria-label="${html(r.name + ', ' + showMoney(r.revenue) + ', ' + one.format(share) + '%')}">
          <title>${html(tip)}</title>
          <rect x="${r.x.toFixed(1)}" y="${r.y.toFixed(1)}" width="${Math.max(0, r.w - 1.5).toFixed(1)}" height="${Math.max(0, r.h - 1.5).toFixed(1)}" fill="${color}" rx="3"/>
          ${big ? `<text x="${(r.x + 6).toFixed(1)}" y="${(r.y + 18).toFixed(1)}" fill="white" font-size="12" font-weight="700">${html(truncateLabel(r.name, r.w))}</text>
            <text x="${(r.x + 6).toFixed(1)}" y="${(r.y + 33).toFixed(1)}" fill="white" font-size="11" opacity=".9">${showMoney(r.revenue)}</text>` : ''}
        </g>`;
      }).join('')}
    </svg>`;
  }
  return `<section class="panel"><div class="panel-head"><div><h2>${html(title)}</h2><p>${html(caption)}</p></div></div>
    <div class="treemap-wrap">${body}</div>
    <p class="treemap-readout" id="treemap-readout">Rê chuột hoặc dùng bàn phím để xem đầy đủ tên và doanh thu</p>
    </section>`;
}

function paretoChart(items, options = {}) {
  const { title = 'Mức độ đóng góp doanh thu', maxBars = 18 } = options;
  const sorted = items.filter(i => i.revenue > 0).sort((a, b) => b.revenue - a.revenue);
  const total = sorted.reduce((s, i) => s + i.revenue, 0);
  const caption = sorted.length
    ? 'Lũy kế trên toàn bộ ' + nf.format(sorted.length) + ' mã hàng trong kỳ lọc' + (sorted.length > maxBars ? ' · hiển thị ' + maxBars + ' mã đầu' : '')
    : '';
  let graph = '<p class="empty">Chưa có doanh thu trong kỳ.</p>';
  if (sorted.length && total > 0) {
    let running = 0;
    const withCumulative = sorted.map(item => { running += item.revenue; return { ...item, cumulative: running / total * 100 }; });
    const visible = withCumulative.slice(0, maxBars);
    const x0 = 57, x1 = 601, y0 = 178, y1 = 15;
    const maxValue = Math.max(1, ...visible.map(i => i.revenue));
    const barWidth = (x1 - x0) / visible.length;
    const x = i => x0 + barWidth * (i + 0.5);
    const yBar = v => y0 - (y0 - y1) * v / maxValue;
    const yPct = p => y0 - (y0 - y1) * p / 100;
    const barsSvg = visible.map((item, i) => {
      const barHeight = y0 - yBar(item.revenue);
      return `<rect x="${(x(i) - barWidth * 0.36).toFixed(1)}" y="${yBar(item.revenue).toFixed(1)}" width="${(barWidth * 0.72).toFixed(1)}" height="${barHeight.toFixed(1)}" fill="var(--brand-chart-fill)" rx="2"><title>${html(item.name)} · ${showMoney(item.revenue)}</title></rect>`;
    }).join('');
    const linePoints = visible.map((item, i) => [x(i), yPct(item.cumulative)]);
    const line = linePoints.map(([px, py], i) => (i === 0 ? 'M' : 'L') + px.toFixed(1) + ' ' + py.toFixed(1)).join(' ');
    const marker80 = yPct(80);
    const labelFrequency = Math.ceil(visible.length / 12);
    graph = `<svg class="trend pareto-chart" viewBox="0 0 620 205" role="group" aria-label="${html(title)}">
      <path d="M${x0} ${marker80.toFixed(1)}H${x1}" stroke="#a4483d" stroke-width="1.4" stroke-dasharray="5 4"/>
      <text x="${(x1 + 4).toFixed(1)}" y="${(marker80 + 4).toFixed(1)}" font-size="10" fill="#a4483d">80%</text>
      ${barsSvg}
      <path d="${line}" class="trend-line" fill="none" stroke="var(--brand)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
      ${linePoints.map(([px, py], i) => `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3" fill="var(--brand)"><title>${html(visible[i].name)} · Lũy kế ${one.format(visible[i].cumulative)}%</title></circle>`).join('')}
      ${visible.map((item, i) => i % labelFrequency === 0 ? `<text x="${x(i).toFixed(1)}" y="198" text-anchor="middle" font-size="10">${html(truncateLabel(item.name, barWidth + 10, 5))}</text>` : '').join('')}
    </svg>`;
  }
  return `<section class="panel"><div class="panel-head"><div><h2>${html(title)}</h2><p>${html(caption)}</p></div></div>
    <div class="trend-wrap">${graph}</div>
    <div class="chart-key"><span><i class="swatch" style="background:var(--brand-chart-fill)"></i>Doanh thu</span><span><i class="swatch" style="background:var(--brand)"></i>Lũy kế %</span></div>
    </section>`;
}

function getOrders(rows) {
  const result = new Map();
  for (const row of rows) {
    if (!result.has(row.order)) result.set(row.order, {
      code: row.order, date: row.date, customer: row.customer, branch:row.branch, status:row.status,
      deliveryStatus: row.deliveryStatus ?? null,
      revenueRecorded: row.revenueRecorded === 1 ? 'recorded' : row.revenueRecorded === 0 ? 'unrecorded' : null,
      lines: [], total: 0, units: 0
    });
    const summary = result.get(row.order);
    summary.lines.push(row);
    summary.total += valueOf(row);
    summary.units += row.qty;
  }
  return [...result.values()].sort((a, b) => b.date.localeCompare(a.date) || b.code.localeCompare(a.code));
}

function pageFooter(kind, page, size, count) {
  const pages = Math.max(1, Math.ceil(count / size));
  return `<div class="table-foot"><span>${count ? (page - 1) * size + 1 : 0}–${Math.min(count, page * size)} trên ${nf.format(count)}</span>
    <div class="paging" aria-label="Phân trang">
      <button class="btn" type="button" data-paging="${kind}:${page - 1}" ${page <= 1 ? 'disabled' : ''}>Trước</button>
      <button class="btn" type="button" data-paging="${kind}:${page + 1}" ${page >= pages ? 'disabled' : ''}>Sau</button>
    </div></div>`;
}

function ordersTable(orders, compact = false) {
  const size = compact ? 5 : 12;
  const page = compact ? 1 : Math.min(state.orderPage, Math.max(1, Math.ceil(orders.length / size)));
  const visible = orders.slice((page - 1) * size, page * size);
  return `<section class="panel table-panel">
    <div class="panel-head"><div><h2>${compact ? 'Đơn hàng gần đây' : 'Danh sách đơn hàng'}</h2>
    <p>${compact ? 'Các đơn mới nhất trong kỳ đang chọn' : nf.format(orders.length) + ' đơn trong kết quả'}</p></div>
    ${compact ? '<a class="btn" data-nav="orders" href="#orders">Xem giao dịch</a>' :
    `<label class="search-input">${icon('search')}<input id="order-search" type="search" placeholder="Tìm mã đơn, khách hàng" aria-label="Tìm mã đơn hoặc khách hàng" value="${html(state.search)}"></label>`}</div>
    ${visible.length ? `<div class="table-scroll"><table><thead><tr><th scope="col">Mã đơn hàng</th><th scope="col">Khách hàng</th><th scope="col">Ngày bán</th>${compact?'':'<th scope="col">Chi nhánh</th><th scope="col">Trạng thái</th>'}<th scope="col" class="num">Sản lượng</th><th scope="col" class="num">Doanh số</th></tr></thead>
      <tbody>${visible.map(order => `<tr>
        <td><button type="button" class="link-button" data-order="${html(order.code)}">${html(order.code)}</button></td>
        <td>${html(state.customers.get(order.customer)?.name ?? order.customer)}</td><td>${dateLabel(order.date)}</td>${compact?'':'<td>'+html(branchName(order.branch))+'</td><td>'+statusBadge(uiOrderStatuses[order.status])+'</td>'}<td class="num">${nf.format(order.units)}</td><td class="num"><strong>${showMoney(order.total)}</strong></td>
      </tr>`).join('')}</tbody></table></div>` : '<div class="empty">Không có đơn hàng khớp bộ lọc.</div>'}
    ${compact ? '' : pageFooter('orders', page, size, orders.length)}
  </section>`;
}

function statusCounts(orders, field, doneValue, otherValue) {
  if (!orders.length) return null;
  let done = 0, other = 0, undetermined = 0;
  for (const order of orders) {
    const value = order[field];
    if (value === doneValue) done++;
    else if (value === otherValue) other++;
    else undetermined++;
  }
  return { done, other, undetermined };
}

function paymentCounts(trackingOrders, fullTotalByCode) {
  if (!trackingOrders.length) return null;
  const paidMap = new Map();
  for (const payment of state.data.payments) paidMap.set(payment.order_code, (paidMap.get(payment.order_code) ?? 0) + payment.amount);
  let done = 0, other = 0;
  for (const order of trackingOrders) {
    const total = fullTotalByCode.get(order.code) ?? order.total;
    const paid = paidMap.get(order.code) ?? 0;
    if (total > 0 && paid >= total) done++; else other++;
  }
  return { done, other, undetermined: 0 };
}

function statusDonut(title, caption, counts, doneLabel, otherLabel) {
  if (!counts) {
    return `<section class="panel status-card"><div class="panel-head"><div><h2>${html(title)}</h2><p>${html(caption)}</p></div></div>
      <p class="empty">Chưa có dữ liệu.</p></section>`;
  }
  const determined = counts.done + counts.other;
  const pct = determined ? Math.round(counts.done * 1000 / determined) / 10 : null;
  const circumference = 2 * Math.PI * 46;
  const doneLen = determined ? circumference * counts.done / determined : 0;
  const ring = determined
    ? `<circle cx="60" cy="60" r="46" fill="none" stroke="var(--line)" stroke-width="15"/>
       <circle cx="60" cy="60" r="46" fill="none" stroke="var(--positive)" stroke-width="15" stroke-dasharray="${doneLen} ${circumference}" stroke-dashoffset="0"><title>${html(doneLabel)} · ${nf.format(counts.done)} đơn</title></circle>
       <circle cx="60" cy="60" r="46" fill="none" stroke="var(--warning)" stroke-width="15" stroke-dasharray="${circumference - doneLen} ${circumference}" stroke-dashoffset="${-doneLen}"><title>${html(otherLabel)} · ${nf.format(counts.other)} đơn</title></circle>`
    : `<circle cx="60" cy="60" r="46" fill="none" stroke="var(--line)" stroke-width="15"/>`;
  return `<section class="panel status-card"><div class="panel-head"><div><h2>${html(title)}</h2><p>${html(caption)}</p></div></div>
    <div class="donut-zone"><div class="donut">
      <svg viewBox="0 0 120 120" aria-hidden="true">${ring}</svg>
      <div class="donut-center"><strong>${pct === null ? '—' : one.format(pct) + '%'}</strong><span>${html(doneLabel)}</span></div>
    </div>
    <div class="legend status-legend">
      <span><i class="swatch" style="background:var(--positive)"></i>${html(doneLabel)}<strong>${nf.format(counts.done)} đơn</strong></span>
      <span><i class="swatch" style="background:var(--warning)"></i>${html(otherLabel)}<strong>${nf.format(counts.other)} đơn</strong></span>
    </div>
    ${counts.undetermined ? `<p class="tracking-note">${nf.format(counts.undetermined)} đơn chưa xác định trạng thái.</p>` : ''}
    </div></section>`;
}

function overviewStatusGrid(trackingOrders, fullTotalByCode) {
  const profile = state.data.profile;
  const cards = [
    statusDonut('Tình trạng giao hàng', 'Trên các đơn chưa hủy trong kỳ', statusCounts(trackingOrders, 'deliveryStatus', 'delivered', 'pending'), 'Hoàn thành', 'Chưa hoàn thành'),
    profile.canFinance ? statusDonut('Tình trạng thanh toán', 'Trên tổng giá trị đơn, không phân biệt theo sản phẩm lọc', paymentCounts(trackingOrders, fullTotalByCode), 'Đã thanh toán', 'Chưa thanh toán') : ''
  ].filter(Boolean);
  return `<div class="status-grid">${cards.join('')}</div>`;
}

function overviewRankings(rows) {
  const bySku = new Map();
  for (const row of rows) {
    const bucket = bySku.get(row.sku) ?? { key: row.sku, customers: new Set() };
    bucket.customers.add(row.customer);
    bySku.set(row.sku, bucket);
  }
  const productRanking = [...bySku.values()]
    .map(item => ({ key: item.key, customers: item.customers.size }))
    .sort((a, b) => b.customers - a.customers || a.key.localeCompare(b.key))
    .slice(0, 5);
  const customerRanking = aggregateBy(rows, row => row.customer).slice(0, 5);
  const branchRanking = aggregateBy(rows, row => row.branch).slice(0, 5);
  return `<div class="ranking-grid">
    <section class="panel"><div class="panel-head"><div><h2>Top 5 sản phẩm theo số khách hàng mua</h2><p>Số khách hàng khác nhau đã mua trong kỳ</p></div></div>
      ${paintRanking(productRanking, key => state.products.get(key)?.name ?? key, 'customers', '', 'khách hàng')}</section>
    <section class="panel"><div class="panel-head"><div><h2>Top 5 khách hàng theo doanh thu</h2><p>Xếp hạng theo doanh thu trong kỳ</p></div></div>
      ${paintRanking(customerRanking, customerName, 'revenue', 'customer-orders')}</section>
    <section class="panel"><div class="panel-head"><div><h2>Doanh thu theo chi nhánh</h2><p>So sánh đóng góp giữa các chi nhánh</p></div></div>
      ${paintRanking(branchRanking, branchName, 'revenue')}</section>
  </div>`;
}

function overdueDebtTotal() {
  const paidMap = new Map();
  for (const payment of state.data.payments) paidMap.set(payment.order_code, (paidMap.get(payment.order_code) ?? 0) + payment.amount);
  const cutoff = shiftDays(today(), -30);
  let total = 0;
  for (const order of getOrders(state.data.rows.filter(validSale))) {
    const balance = order.total - (paidMap.get(order.code) ?? 0);
    if (balance > 0 && order.date <= cutoff) total += balance;
  }
  return total;
}
function overdueDebtCard() {
  const [amount, unit] = compactMoney(overdueDebtTotal());
  return `<article class="kpi">
    <div class="kpi-top"><span class="kpi-icon">${icon('money')}</span>Công nợ quá hạn</div>
    <p class="kpi-amount" title="Tổng số dư chưa thu của các đơn hợp lệ đã quá 30 ngày kể từ ngày bán.">${amount}<small>${unit}</small></p>
    <a class="kpi-link" href="#finance" data-nav="finance">Xem công nợ →</a>
  </article>`;
}
function pendingQuoteCard(f) {
  const count = state.data.quotes.filter(q => q.status === 'sent' && q.created >= f.start && q.created <= f.end).length;
  return kpiCard('Báo giá đang chờ phản hồi', 'orders', nf.format(count), '', 'Số báo giá đã gửi (status "sent"), có ngày tạo trong kỳ lọc, chưa được khách phản hồi.');
}
function quoteConversionCard(f) {
  const inRange = state.data.quotes.filter(q => ['sent','accepted','rejected','converted'].includes(q.status) && q.created >= f.start && q.created <= f.end);
  const converted = inRange.filter(q => q.status === 'converted').length;
  const rate = inRange.length ? converted * 100 / inRange.length : null;
  return kpiCard('Tỷ lệ chuyển đổi báo giá', 'repeat', rate === null ? '—' : percent(rate), '', 'Số báo giá đã chuyển thành đơn hàng / tổng số báo giá đã gửi, được chấp nhận, bị từ chối hoặc đã chuyển đổi, có ngày tạo trong kỳ lọc.');
}
function highRiskCustomerCard() {
  const count = churnRiskRows().filter(r => r.riskLevel === 'high').length;
  return `<article class="kpi">
    <div class="kpi-top"><span class="kpi-icon">${icon('shield')}</span>Khách hàng rủi ro cao</div>
    <p class="kpi-amount" title="Số khách hàng được xếp mức rủi ro rời bỏ cao theo quy tắc chu kỳ mua hàng (xem trang Phân tích khách hàng thông minh).">${nf.format(count)}</p>
    <a class="kpi-link" href="#churnRisk" data-nav="churnRisk">Xem phân tích →</a>
  </article>`;
}
function renderOverview() {
  const f = state.filters;
  const rows = scopedRows(f.start,f.end).filter(validSale);
  const current = measure(rows);
  const interval = previousDates(f);
  const previousRows = interval ? scopedRows(...interval).filter(validSale) : null;
  const previous = previousRows ? measure(previousRows) : null;
  const comparisonSeries = previousRows ? series(previousRows, { start: interval[0], end: interval[1] }, state.groupBy, false) : null;
  const range = interval ? 'Kỳ trước: ' + dateLabel(interval[0]) + ' – ' + dateLabel(interval[1]) : '';
  const delta = key => previous && previous[key] ? 100 * (current[key] - previous[key]) / previous[key] : null;
  const [revenue, revenueUnit] = compactMoney(current.revenue);
  const profile = state.data.profile;
  return filters() + `<div class="kpi-grid" aria-label="Các chỉ số kinh doanh">
    ${kpiCard('Tổng doanh thu', 'money', revenue, revenueUnit, showMoney(current.revenue), delta('revenue'), range)}
    ${kpiCard('Tổng đơn hàng', 'orders', nf.format(current.orders), '', '', delta('orders'), range)}
    ${kpiCard('Khách hàng giao dịch', 'users', nf.format(current.customers), '', '', delta('customers'), range)}
    ${profile.canFinance ? overdueDebtCard() : pendingQuoteCard(f)}
    ${quoteConversionCard(f)}
    ${highRiskCustomerCard()}
  </div>
  <div class="charts">${trendChart(rows, false, comparisonSeries)}${donutChart(rows, {
    mode: 'orders', title: 'Nhóm sản phẩm theo số đơn', caption: 'Số đơn có sản phẩm thuộc nhóm trong kỳ',
    emptyMessage: 'Chưa có đơn hàng trong kỳ.', centerLabel: 'Số đơn'
  })}</div>
  ${overviewRankings(rows)}
  ${overviewStatusGrid(
    getOrders(scopedRows(f.start, f.end).filter(row => row.status !== 'canceled')),
    new Map(getOrders(scopedRows(f.start, f.end, false).filter(row => row.status !== 'canceled')).map(o => [o.code, o.total]))
  )}`;
}

function renderOrders() {
  const f = state.filters;
  const rows = scopedRows(f.start, f.end);
  const needle = state.search.trim().toLocaleLowerCase('vi');
  const result = getOrders(rows).filter(order => !needle || [order.code, order.customer, state.customers.get(order.customer)?.name].some(text => text?.toLocaleLowerCase('vi').includes(needle)));
  const applicable=rows.filter(validSale);
  const current=measure(applicable);
  const interval=previousDates(f);
  const prior=interval?measure(scopedRows(...interval).filter(validSale)):null;
  return filters()+metricStrip([
    ['Đơn khớp bộ lọc',nf.format(result.length)],['Doanh số hợp lệ trong kỳ',...compactMoney(current.revenue)],
    ['So với kỳ trước',prior?.revenue?percent(100*(current.revenue-prior.revenue)/prior.revenue):'—']
  ])+ordersTable(result);
}

const importStatusLabel = status => status === 'valid' ? 'Hợp lệ' : status === 'duplicate' ? 'Trùng' : 'Cần sửa';
const importStatusTone = status => status === 'valid' ? '' : status === 'duplicate' ? 'muted' : 'warn';
function renderImport() {
  const upload = state.upload;
  const summary = upload.summary;
  const history = state.data.batches;
  const f = screen('import');
  const rows = summary?.rows ?? [];
  const visibleRows = f.onlyIssues ? rows.filter(row => row.status !== 'valid') : rows;
  return `<div class="import-grid">
    <section class="panel import-main">
      <h2>Tệp bán hàng</h2><p>Mỗi dòng là một sản phẩm trong đơn hàng. Có thể xuất CSV UTF-8 trực tiếp từ Excel.</p>
      <label class="dropzone" id="dropzone" for="sales-file">${icon('upload')}<strong>${html(upload.file?.name ?? 'Chọn hoặc kéo tệp Excel hoặc CSV vào đây')}</strong>
        <span>${upload.file ? nf.format(upload.file.size) + ' byte' : 'XLSX hoặc CSV UTF-8 · Tối đa 1 MB và 1.000 dòng'}</span>
        <input class="visually-hidden" type="file" id="sales-file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ${upload.busy ? 'disabled' : ''}></label>
      <div class="import-actions">
        <button type="button" class="btn" data-action="validate-file" ${!upload.file || upload.busy ? 'disabled' : ''}>${icon('check')} ${upload.busy === 'validate' ? 'Đang kiểm tra…' : 'Kiểm tra tệp'}</button>
        <button type="button" class="btn primary" data-action="commit-file" ${!summary || summary.needsFix || upload.busy || !upload.file || upload.error ? 'disabled' : ''}>${icon('upload')} ${upload.busy === 'commit' ? 'Đang lưu…' : 'Xác nhận nhập'}</button>
        ${upload.file ? '<button type="button" class="btn quiet" data-action="clear-file" ' + (upload.busy ? 'disabled' : '') + '>Bỏ chọn</button>' : ''}
      </div>
      ${upload.message ? `<p class="feedback" role="status">${html(upload.message)}</p>` : ''}
      ${upload.error ? `<div class="feedback error" role="alert"><strong>${html(upload.error.message)}</strong>
        ${upload.error.details?.length ? '<ul>' + upload.error.details.map(message => '<li>' + html(message) + '</li>').join('') + '</ul>' : ''}
        </div>` :
        summary ? (summary.needsFix ? `<div class="feedback error" role="alert">
          <strong>${nf.format(summary.total)} dòng dữ liệu · ${nf.format(summary.valid)} hợp lệ · ${nf.format(summary.needsFix)} dòng cần sửa${summary.duplicates ? ' (trong đó ' + nf.format(summary.duplicates) + ' dòng trùng)' : ''}.</strong>
          <p>Xem chi tiết từng dòng trong bảng xem trước bên dưới. Hãy sửa tệp nguồn rồi chọn lại tệp để kiểm tra lại.</p>
        </div>` : `<p class="feedback" role="status">${nf.format(summary.total)} dòng dữ liệu, tất cả đã hợp lệ. Bạn có thể xác nhận nhập.</p>`) : ''}
    </section>
    <aside class="panel import-notes">
      <h2>Định dạng chuẩn</h2>
      <ul>
        <li>Cột bắt buộc: <code>MaDonHang, NgayBan, MaKhachHang, MaSanPham, SoLuong, DonGia</code>.</li>
        <li>Ngày dạng <code>YYYY-MM-DD</code>. Số lượng và đơn giá VND viết bằng số nguyên.</li>
        <li>Khách hàng mới cần <code>TenKhachHang</code> và <code>NhanVienPhuTrach</code>  (tên đăng nhập nhân viên được giao).</li>
        <li>Sản phẩm mới cần <code>TenSanPham</code> và <code>NhomSanPham</code>. Nhóm hợp lệ gồm ${html(state.data.groups.filter(group=>group.enabled).map(group=>group.name).join(', '))}.</li>
        <li><code>MaChiNhanh</code> có thể là <code>BAC</code> hoặc <code>NAM</code>. <code>TrangThai</code> nhận <code>pending</code>, <code>confirmed</code>, <code>completed</code> hoặc <code>canceled</code>. Khi để trống, đơn mặc định hoàn thành.</li>
        <li>Dùng <code>MaDong</code> để phân biệt các dòng có cùng mã sản phẩm trong một đơn.</li>
        <li>Có thể thêm cột <code>ThanhTien</code> để đối chiếu với số lượng × đơn giá; hệ thống báo chênh lệch nếu không khớp.</li>
      </ul>
      <a class="btn" href="/templates/ban-hang-mau.csv" download>${icon('download')} Tải tệp CSV mẫu</a> <a class="btn" href="/templates/ban-hang-mau.xlsx" download>${icon('download')} Tải mẫu Excel</a>
    </aside>
  </div>
  ${summary ? `<section class="panel table-panel"><div class="panel-head"><div><h2>Xem trước dữ liệu</h2><p>${nf.format(summary.total)} dòng trong tệp</p></div></div>
    <div class="pills"><span class="badge">${nf.format(summary.valid)}/${nf.format(summary.total)} dòng hợp lệ</span><span class="badge">${nf.format(summary.orderCount)} đơn hàng</span><span class="badge">${showMoney(summary.revenue)}</span></div>
    <div class="table-tools">${inlineFilter('import', 'onlyIssues', 'Hiển thị', [['', 'Tất cả dòng'], ['1', 'Chỉ xem dòng lỗi']], f.onlyIssues)}</div>
    ${visibleRows.length ? gridTable(
      ['Số dòng', 'Mã đơn', 'Mã dòng', 'Ngày bán', 'Mã khách hàng', 'SKU', 'Số lượng', 'Đơn giá', 'Kết quả kiểm tra'],
      visibleRows.map(row => [
        numberCell(row.line), cell(row.order), cell(row.lineCode), cell(dateLabel(row.date)),
        cell(row.customer), cell(row.sku), cell(row.qty), cell(row.price),
        td(statusBadge(importStatusLabel(row.status), importStatusTone(row.status)) + (row.message ? `<div class="import-row-message">${html(row.message)}</div>` : ''))
      ])
    ) : emptyTable('Không có dòng nào khớp bộ lọc.')}
    </section>` : ''}
  <section class="panel table-panel"><div class="panel-head"><div><h2>Lịch sử nhập dữ liệu</h2><p>40 lần nhập gần nhất</p></div></div>
    ${history.length ? `<div class="table-scroll"><table><thead><tr><th>Tệp</th><th>Thời gian lưu</th><th>Người nhập</th><th class="num">Số dòng</th><th class="num">Số đơn</th></tr></thead>
      <tbody>${history.map(record => `<tr><td><strong>${html(record.filename)}</strong></td><td>${fullTimestamp(record.date)}</td><td>${html(record.operator)}</td><td class="num">${nf.format(record.lines)}</td><td class="num">${nf.format(record.orders)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Chưa có tệp nào được nhập.</div>'}
  </section>`;
}

function renderMain() {
  if (!state.data) return;
  main.classList.toggle('page-productAnalytics', state.page === 'productAnalytics');
  main.classList.toggle('page-customerAnalytics', state.page === 'customerAnalytics');
  main.classList.toggle('page-rfm', state.page === 'rfm');
  main.classList.toggle('page-warehouseDashboard', state.page === 'warehouseDashboard');
  main.classList.toggle('page-behavior', state.page === 'behavior');
  if (state.data.locked || state.data.mustChange) { main.innerHTML=loginLanding(); return; }
  const page = navigation[state.page];
  const view = businessViews;
  main.innerHTML = `<div class="page-heading"><div><h1 class="dashboard-title">${page.heading}</h1><p>${page.caption}</p></div>
    <span class="date-stamp">${icon('calendar')} Dữ liệu đến ${dateLabel(state.data.date)}</span></div>` + view[state.page]();
  main.querySelectorAll('[data-zoomable]').forEach(wireZoomBrush);
  main.querySelectorAll('.kpi-amount[data-countup]').forEach(el => animateCountUp(el, Number(el.dataset.countup), n => nf.format(Math.round(n))));
}

function render() {
  renderShell();
  renderMain();
}

function pickFile(file, slot = 'upload') {
  if (!file) return;
  state[slot] = {};
  if (!/\.(csv|xlsx)$/i.test(file.name) || file.size > 1024 * 1024) {
    state[slot].error = new Error('Hãy chọn tệp .csv hoặc .xlsx có kích thước tối đa 1 MB.');
  } else {
    state[slot].file = file;
  }
  renderMain();
}

async function processFile(kind, options = {}) {
  const slot = options.slot ?? 'upload';
  const buildPath = options.buildPath ?? (kind => '/api/import/' + kind);
  const successMessage = options.successMessage ?? (result => 'Đã nhập ' + result.valid + ' dòng từ ' + result.orderCount + ' đơn hàng. Dashboard đã cập nhật.');
  const upload = state[slot];
  if (!upload.file || upload.busy || (kind === 'commit' && (!upload.summary || upload.summary.needsFix))) return;
  upload.error = null;
  upload.busy = kind;
  renderMain();
  try {
    const result = await api(buildPath(kind), {
      method: 'POST',
      headers: { 'Content-Type':upload.file.type || 'application/octet-stream', 'X-DKB-Request': '1', 'X-DKB-Filename': encodeURIComponent(upload.file.name) },
      body: upload.file
    });
    if (kind === 'validate') {
      upload.summary = result;
    } else {
      installData(result.workspace, false);
      state[slot] = { message: successMessage(result) };
      notify(state[slot].message);
    }
  } catch (error) {
    upload.error = error;
    upload.summary = null;
  } finally {
    upload.busy = null;
    renderMain();
  }
}

const uiDeliveryStatuses = { delivered:'Hoàn thành', pending:'Chưa hoàn thành' };
const uiRevenueStatuses = { recorded:'Đã ghi', unrecorded:'Chưa ghi' };
function trackingField(kind, label, value, options, code) {
  return `<div class="tracking-field"><label>${html(label)}<select data-tracking="${kind}">
      <option value="" ${!value ? 'selected' : ''}>Chưa xác định</option>
      ${Object.entries(options).map(([v,l]) => `<option value="${v}" ${v===value?'selected':''}>${html(l)}</option>`).join('')}
    </select></label>
    <button type="button" class="btn" data-business="order-${kind}-save" data-key="${html(code)}">${icon('check')} Lưu</button></div>`;
}
async function saveOrderTracking(kind, code) {
  const select = dialog.querySelector('[data-tracking="' + kind + '"]');
  const value = select.value;
  if (!value) { notify('Hãy chọn tình trạng trước khi lưu.'); return; }
  try {
    if (kind === 'delivery') await save('/api/orders/delivery', { order: code, deliveryStatus: value }, 'Đã cập nhật tình trạng giao hàng.');
    else await save('/api/orders/revenue', { order: code, revenueRecorded: value === 'recorded' }, 'Đã cập nhật tình trạng ghi doanh số.');
    dialog.close();
  } catch (error) {
    notify(error.message);
  }
}
function showOrder(code, trigger) {
  const order = getOrders(state.data.rows.filter(row => row.order === code))[0];
  if (!order) return;
  const customer = state.customers.get(order.customer);
  const profile = state.data.profile;
  const cancelled = order.status === 'canceled';
  const canEditDelivery = !cancelled && profile.canQuotes && state.customers.has(order.customer);
  const canEditRevenue = !cancelled && profile.role === 'accounting';
  dialog.innerHTML = `<div class="dialog-header"><div><h2 id="order-title">${html(code)}</h2><p>${html(customer?.name)} · ${dateLabel(order.date)}</p></div>
    <button type="button" class="btn quiet" data-action="close-dialog" aria-label="Đóng chi tiết đơn hàng">${icon('close')}</button></div>
    <div class="table-scroll"><table><thead><tr><th>Sản phẩm</th><th class="num">Số lượng</th><th class="num">Đơn giá</th><th class="num">Thành tiền</th></tr></thead>
    <tbody>${order.lines.map(row => `<tr><td><strong>${html(state.products.get(row.sku)?.name ?? row.sku)}</strong><br><small>${html(row.sku)}</small></td><td class="num">${nf.format(row.qty)}</td><td class="num">${showMoney(row.price)}</td><td class="num">${showMoney(valueOf(row))}</td></tr>`).join('')}</tbody></table></div>
    <p class="dialog-total">${html(branchName(order.branch))} · ${html(uiOrderStatuses[order.status])} · Phụ trách ${html(state.data.ownerNames[customer?.owner] ?? 'Chưa phân công')}</p><p class="dialog-total">Tổng giá trị đơn ${showMoney(order.total)}</p>
    ${!cancelled ? `<p class="dialog-total">Giao hàng: ${html(uiDeliveryStatuses[order.deliveryStatus] ?? 'Chưa xác định')} · Ghi doanh số: ${html(uiRevenueStatuses[order.revenueRecorded] ?? 'Chưa xác định')}</p>` : ''}
    ${canEditDelivery || canEditRevenue ? `<div class="order-tracking">
      ${canEditDelivery ? trackingField('delivery', 'Tình trạng giao hàng', order.deliveryStatus, uiDeliveryStatuses, code) : ''}
      ${canEditRevenue ? trackingField('revenue', 'Tình trạng ghi doanh số', order.revenueRecorded, uiRevenueStatuses, code) : ''}
    </div>` : ''}`;
  dialog.setAttribute('aria-labelledby', 'order-title');
  dialog.addEventListener('close', () => trigger?.focus(), { once: true });
  dialog.showModal();
}

function rerenderFilter(focusId) {
  state.orderPage = 1;
  state.rfmPage = 1;
  screen(state.page).page=1;
  if (state.page==='reports') screen('report-preview').page=1;
  renderMain();
  if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
}

function applyRange(range) {
  const date = state.data.date;
  const f = state.filters;
  f.range = range;
  if (range === 'custom') return;
  f.end = date;
  if (range === 'year') f.start = date.slice(0,4) + '-01-01';
  if (range === 'month') f.start = date.slice(0,7) + '-01';
  if (range === 'quarter') f.start = addMonths(date.slice(0,7), -(Number(date.slice(5,7)) - 1) % 3) + '-01';
  if (range === 'all') f.start = state.data.rows.reduce((start, row) => row.date < start ? row.date : start, date);
}

function pointAction(point) {
  const f = state.filters;
  f.start = f.start > point.dataset.from ? f.start : point.dataset.from;
  f.end = f.end < point.dataset.to ? f.end : point.dataset.to;
  f.range = 'custom';
  state.orderPage = 1;
  state.search = '';
  replacePage('orders');
}

document.addEventListener('click', event => {
  const node = event.target.closest('[data-nav],[data-action],[data-group],[data-category],[data-segment],[data-paging],[data-point],[data-order],[data-customer-orders],[data-ca-toggle],[data-pw-toggle]');
  if (!node) return;
  const d = node.dataset;
  if (d.pwToggle !== undefined) {
    const input = node.closest('.password-field')?.querySelector('input');
    if (!input) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    node.setAttribute('aria-pressed', String(show));
    node.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
    node.innerHTML = icon(show ? 'eyeOff' : 'eye');
    input.focus();
    return;
  }
  if (!state.data) return;
  if (d.caToggle !== undefined) {
    if (state.caHidden.has(d.caToggle)) state.caHidden.delete(d.caToggle); else state.caHidden.add(d.caToggle);
    renderMain();
    main.querySelector('[data-ca-toggle="' + d.caToggle + '"]')?.focus({ preventScroll: true });
  } else if (d.nav) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    replacePage(d.nav);

  } else if (d.group) {
    state[d.groupKey ?? 'groupBy'] = d.group;
    renderMain();
    main.querySelector('[data-group="' + d.group + '"]')?.focus({ preventScroll: true });
  } else if (d.category) {
    if (d.filterKey === 'sector') {
      state.filters.sector = state.filters.sector === d.category ? '' : d.category;
      rerenderFilter('filter-sector');
    } else {
      const value = 'group:' + d.category;
      state.filters.product = state.filters.product === value ? '' : value;
      rerenderFilter('filter-product');
    }
  } else if (d.segment !== undefined) {
    state.segment = state.segment === d.segment ? '' : d.segment;
    screen('rfm').page = 1;
    renderMain();
    main.querySelector('.segment-card[data-segment="' + (state.segment || d.segment) + '"]')?.focus({ preventScroll: true });
  } else if (d.paging) {
    const [type, page] = d.paging.split(':');
    state[type === 'rfm' ? 'rfmPage' : 'orderPage'] = Number(page);
    renderMain();
    (main.querySelector('.paging button:not(:disabled)') ?? main).focus({ preventScroll: true });
  } else if (d.point) {
    pointAction(node);
  } else if (d.order) {
    showOrder(d.order, node);
  } else if (d.customerOrders) {
    const f = state.filters;
    state.search = '';
    state.orderPage = 1;
    f.customer = d.customerOrders;
    f.range = 'custom';
    f.end = state.rfmDate;
    f.start = state.data.rows.filter(row => row.customer === f.customer && row.date <= f.end)
      .reduce((start, row) => row.date < start ? row.date : start, f.end);
    replacePage('orders');
  } else {
    switch (d.action) {
      case 'reset':
        state.rfmRun=null;
        state.rfmError='';
        state.rfmStart=shiftDays(state.data.date,-364);
        state.rfmEnd=state.data.date;
        state.filters = defaultFilters(state.data.date);
        state.rfmDate = state.data.date;
        state.search = '';
        state.segment = '';
        state.filterError = '';
        state.productFilters = { group: '', product: '', sku: '', unit: '' };
        if (state.page==='rfm'||(state.page==='reports'&&screen('reports').type==='rfm')) prepareRfmView();
        rerenderFilter(state.page === 'rfm' ? 'rfm-date' : 'filter-range');
        break;
      case 'menu':
        state.menu = !state.menu;
        renderShell();
        (state.menu ? sidebar.querySelector('.nav-link[aria-current="page"]') : topbar.querySelector('.mobile-toggle'))?.focus();
        break;
      case 'close-dialog': dialog.close(); break;
      case 'validate-file': void processFile('validate'); break;
      case 'commit-file': void processFile('commit'); break;
      case 'clear-file': state.upload = {}; renderMain(); break;
    }
  }
});

document.addEventListener('click', event => {
  if (!event.target.closest('.profile')) document.querySelector('.profile')?.removeAttribute('open');
});

main.addEventListener('change', event => {
  const { id, value, files } = event.target;
  const uploadSlot = event.target.dataset.slot;
  if (uploadSlot) {
    pickFile(files[0], uploadSlot);
    return;
  }
  if (id === 'sales-file') {
    pickFile(files[0]);
    return;
  }
  const productIds = ['pfilter-range','pdate-start','pdate-end','pfilter-branch','pfilter-group','pfilter-product','pfilter-sku','pfilter-unit'];
  if (productIds.includes(id)) {
    const f = state.filters, pf = state.productFilters;
    if (id === 'pfilter-range') applyRange(value);
    if (id === 'pdate-start' || id === 'pdate-end') {
      const key = id === 'pdate-start' ? 'start' : 'end';
      const acceptable = value >= '2000-01-01' && value <= '2099-12-31' && Number.isFinite(day(value));
      if (acceptable && (key === 'start' ? value <= f.end : value >= f.start)) f[key] = value;
    }
    if (id === 'pfilter-branch') f.branch = value;
    if (id === 'pfilter-group') {
      pf.group = value;
      const validProduct = !pf.product || pf.product === '__unassigned__' ||
        state.data.productLines.some(p => p.code === pf.product && (!value || p.groupName === value));
      if (!validProduct) { pf.product = ''; pf.sku = ''; }
    }
    if (id === 'pfilter-product') {
      pf.product = value;
      const skuInfo = pf.sku ? state.products.get(pf.sku) : null;
      const validSku = !pf.sku || (skuInfo && (!value || (value === '__unassigned__' ? !skuInfo.productCode : skuInfo.productCode === value)));
      if (!validSku) pf.sku = '';
    }
    if (id === 'pfilter-sku') pf.sku = value;
    if (id === 'pfilter-unit') pf.unit = value;
    screen('productAnalytics').page = 1;
    renderMain();
    return;
  }
  const f = state.filters;
  const ids = ['filter-range','filter-product','filter-customer','filter-branch','filter-sector','filter-company-size','filter-status','rfm-date','date-start','date-end'];
  if (!f || !ids.includes(id)) return;
  state.filterError = '';
  if (id === 'filter-range') applyRange(value);
  if (id === 'filter-product') f.product = value;
  if (id === 'filter-customer') f.customer = value;
  if (id === 'filter-branch') f.branch=value;
  if (id === 'filter-sector') f.sector=value;
  if (id === 'filter-company-size') f.companySize=value;
  if (id === 'filter-status') f.status=value;
  if (id === 'rfm-date') {
    if (value >= '2000-01-01' && value <= state.data.date && Number.isFinite(day(value))) {
      state.rfmDate=value;
      if (state.rfmEnd>value) {
        state.rfmEnd=value;
        if (state.rfmStart>value) state.rfmStart=shiftDays(value,-364);
      }
      state.rfmRun=null;
    }
    else state.filterError = 'Hãy chọn ngày đánh giá từ 01/01/2000 đến ' + dateLabel(state.data.date) + '.';
  }
  if (id === 'date-start' || id === 'date-end') {
    const key = id === 'date-start' ? 'start' : 'end';
    const acceptable = value >= '2000-01-01' && value <= '2099-12-31' && Number.isFinite(day(value));
    if (acceptable && (key === 'start' ? value <= f.end : value >= f.start)) f[key] = value;
    else state.filterError = 'Ngày bắt đầu cần nhỏ hơn hoặc bằng ngày kết thúc. Hãy chọn ngày từ 2000 đến 2099.';
  }
  if (['filter-branch','filter-product'].includes(id)) state.rfmRun=null;
  rerenderFilter(id);
});

main.addEventListener('input', event => {
  if (event.target.id !== 'order-search') return;
  const { value, selectionStart, selectionEnd } = event.target;
  state.search = value;
  state.orderPage = 1;
  renderMain();
  const input = document.getElementById('order-search');
  input.focus({ preventScroll: true });
  input.setSelectionRange(selectionStart, selectionEnd);
});

main.addEventListener('dragover', event => {
  const drop = event.target.closest('#dropzone,#wh-dropzone,[data-slot]');
  const slot = drop?.dataset.slot ?? (drop?.id === 'wh-dropzone' ? 'whUpload' : 'upload');
  if (!drop || state[slot].busy) return;
  event.preventDefault();
  drop.classList.add('dragging');
});
main.addEventListener('dragleave', event => {
  const drop = event.target.closest('#dropzone,#wh-dropzone,[data-slot]');
  if (drop && !drop.contains(event.relatedTarget)) drop.classList.remove('dragging');
});
main.addEventListener('drop', event => {
  const drop = event.target.closest('#dropzone,#wh-dropzone,[data-slot]');
  if (!drop) return;
  event.preventDefault();
  const slot = drop.dataset.slot ?? (drop.id === 'wh-dropzone' ? 'whUpload' : 'upload');
  if (!state[slot].busy) pickFile(event.dataTransfer.files[0], slot);
});

const chartReadouts = [
  { selector: '[data-point]', targetId: 'trend-readout', fallback: 'Chọn điểm để xem giao dịch' },
  { selector: '[data-treemap-cell]', targetId: 'treemap-readout', fallback: 'Rê chuột hoặc dùng bàn phím để xem đầy đủ tên và doanh thu' },
  { selector: '[data-cohort-bar]', targetId: 'cohort-readout', fallback: 'Rê chuột hoặc dùng bàn phím để xem chi tiết' },
  { selector: '[data-repeat-point]', targetId: 'repeat-readout', fallback: 'Rê chuột hoặc dùng bàn phím để xem chi tiết' },
  { selector: '[data-heatmap-cell]', targetId: 'heatmap-readout', fallback: 'Rê chuột hoặc dùng bàn phím để xem số khách hàng mỗi ô' },
  { selector: '.scatter g[data-tip]', targetId: 'scatter-readout', fallback: 'Rê chuột hoặc dùng bàn phím để xem tên khách hàng, số đơn và giá trị mua' },
  { selector: '[data-period-bar]', targetId: 'period-readout', fallback: 'Rê chuột hoặc dùng bàn phím để xem chi tiết' }
];
function readPoint(event, active) {
  for (const { selector, targetId, fallback } of chartReadouts) {
    const node = event.target.closest(selector);
    const label = document.getElementById(targetId);
    if (label) label.textContent = (active && node) ? (node.dataset.tip ?? fallback) : fallback;
  }
}
main.addEventListener('pointerover', event => readPoint(event, true));
main.addEventListener('pointerout', event => readPoint(event, false));
main.addEventListener('focusin', event => readPoint(event, true));
main.addEventListener('focusout', event => readPoint(event, false));
main.addEventListener('keydown', event => {
  const point = event.target.closest('[data-point]');
  if (point && ['Enter', ' '].includes(event.key)) {
    event.preventDefault();
    pointAction(point);
  }
});

function prefersReducedMotion() { return matchMedia('(prefers-reduced-motion: reduce)').matches; }
function animateCountUp(el, target, format = (n => String(n)), duration = 500) {
  if (!el) return;
  if (prefersReducedMotion() || !Number.isFinite(target)) { el.textContent = format(target); return; }
  const start = performance.now();
  const step = now => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = format(target * eased);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

document.body.insertAdjacentHTML('beforeend', '<div id="chart-tip" class="chart-tip" role="status" hidden></div>');
const chartTip = document.getElementById('chart-tip');
function showChartTip(event, node) {
  const tip = node.dataset.tip;
  if (!tip) { hideChartTip(); return; }
  chartTip.replaceChildren();
  tip.split(' · ').forEach((part, i) => {
    const row = document.createElement('div');
    row.className = i === 0 ? 'chart-tip-name' : 'chart-tip-value';
    row.textContent = part;
    chartTip.appendChild(row);
  });
  const rect = node.getBoundingClientRect();
  const x = typeof event.clientX === 'number' && event.clientX ? event.clientX : rect.left + rect.width / 2;
  const y = typeof event.clientY === 'number' && event.clientY ? event.clientY : rect.top;
  chartTip.hidden = false;
  const tipRect = chartTip.getBoundingClientRect();
  chartTip.style.left = Math.min(x + 14, window.innerWidth - tipRect.width - 10) + 'px';
  chartTip.style.top = Math.max(y - 12, 8) + 'px';
}
function hideChartTip() { chartTip.hidden = true; }
main.addEventListener('pointermove', event => {
  const node = event.target.closest('[data-tip]');
  if (node) showChartTip(event, node); else hideChartTip();
});
main.addEventListener('pointerleave', () => hideChartTip());
main.addEventListener('focusin', event => {
  const node = event.target.closest('[data-tip]');
  if (node) showChartTip(event, node);
});
main.addEventListener('focusout', event => {
  if (event.target.closest('[data-tip]')) hideChartTip();
});

function wireZoomBrush(svg) {
  if (!svg || svg.dataset.zoomWired) return;
  svg.dataset.zoomWired = '1';
  const viewBoxWidth = svg.viewBox.baseVal?.width || 620;
  let startX = null, brushRect = null;
  const nearestPoint = clientX => {
    const rect = svg.getBoundingClientRect();
    const svgX = (clientX - rect.left) / rect.width * viewBoxWidth;
    let nearest = null, nearestDist = Infinity;
    svg.querySelectorAll('.point-group[data-point]').forEach(g => {
      const cx = Number(g.querySelector('circle')?.getAttribute('cx'));
      const dist = Math.abs(cx - svgX);
      if (dist < nearestDist) { nearestDist = dist; nearest = g; }
    });
    return nearest;
  };
  svg.addEventListener('pointerdown', event => {
    if (event.target.closest('.point-group') || event.button !== 0) return;
    startX = event.clientX;
    svg.setPointerCapture(event.pointerId);
    brushRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    brushRect.setAttribute('class', 'zoom-brush');
    brushRect.setAttribute('y', '15');
    brushRect.setAttribute('height', '163');
    svg.appendChild(brushRect);
  });
  svg.addEventListener('pointermove', event => {
    if (startX === null) return;
    const rect = svg.getBoundingClientRect();
    const x0 = (Math.min(startX, event.clientX) - rect.left) / rect.width * viewBoxWidth;
    const x1 = (Math.max(startX, event.clientX) - rect.left) / rect.width * viewBoxWidth;
    brushRect.setAttribute('x', x0);
    brushRect.setAttribute('width', Math.max(1, x1 - x0));
  });
  const endBrush = event => {
    if (startX === null) return;
    const a = nearestPoint(startX), b = nearestPoint(event.clientX);
    const dragged = Math.abs(event.clientX - startX) > 6;
    startX = null;
    brushRect?.remove();
    brushRect = null;
    if (dragged && a && b && a !== b) {
      const f = state.filters;
      const from = [a.dataset.from, b.dataset.from].sort()[0];
      const to = [a.dataset.to, b.dataset.to].sort().at(-1);
      f.start = from; f.end = to; f.range = 'custom';
      state.orderPage = 1;
      renderMain();
    }
  };
  svg.addEventListener('pointerup', endBrush);
  svg.addEventListener('pointercancel', () => { startX = null; brushRect?.remove(); brushRect = null; });
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if (state.menu) {
      state.menu = false;
      renderShell();
      topbar.querySelector('.mobile-toggle')?.focus();
    } else if (document.querySelector('.profile[open]')) {
      document.querySelector('.profile').removeAttribute('open');
      document.querySelector('.profile summary').focus();
    }
  }
});
window.addEventListener('hashchange', () => {
  syncPage();
  render();
});

async function initialize() {
  syncPage();
  renderShell();
  try {
    const data=await api('/api/workspace');
    if (data.locked || data.mustChange) {state.data=data;render();return;}
    installData(data,true);
    syncPage();
    render();
    if (state.page==='rfm') { prepareRfmView(); void ensureRfmPeriodsData(); }
    if (state.page==='customerAnalytics' || state.page==='clusters' || state.page==='behavior') void ensureCustomerRfmLookup();
    if (state.page==='customerAnalytics') void ensureOverviewClusterRun();
  } catch (error) {
    main.innerHTML = `<div class="initial" role="alert">${html(error.message)} <button class="btn" type="button" id="try-again">Thử lại</button></div>`;
    document.querySelector('#try-again').addEventListener('click', () => {
      main.innerHTML = '<div class="initial"><span class="spinner"></span> Đang tải dữ liệu kinh doanh…</div>';
      void initialize();
    }, { once: true });
  }
}

void initialize();
