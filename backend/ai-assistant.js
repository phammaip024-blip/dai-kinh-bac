import { Worker } from 'node:worker_threads';

const aiModel = 'claude-opus-5-5';
const aiAnthropicVersion = '2023-06-01';
const aiRateLimitWindowMs = 60000;
const aiRateLimitMax = 10;
const aiQueryTimeoutMs = 5000;
const aiHttpTimeoutMs = 30000;
const aiRateLimitMap = new Map();

const aiSchemaDescription = `Bảng dữ liệu được phép truy vấn (SQLite). Chỉ dùng đúng tên bảng/cột dưới đây, không suy đoán thêm cột khác.

customer_directory(code TEXT PK, name, owner, sector, contact, phone, email, address, branch, company_size) — hồ sơ đầy đủ khách hàng B2B.
  sector (ngành nghề) thuộc: 'Sản xuất','Thương mại','Chế tạo máy','Dịch vụ kỹ thuật','Khác'.
  company_size thuộc: 'micro','small','medium','large'. branch thuộc: 'BAC' (Miền Bắc), 'NAM' (Miền Nam).
customers(code TEXT PK, name, owner) — bảng khách hàng tối giản dùng cho liên kết đơn hàng cũ; ưu tiên lấy thông tin mô tả khách hàng từ customer_directory theo code, chỉ dùng customers khi customer_directory không có dòng tương ứng.
product_directory(code TEXT PK, name, group_code, unit, specs, enabled, price) — danh mục sản phẩm (SKU) đầy đủ.
product_groups(code TEXT PK, name, enabled) — nhóm sản phẩm.
product_lines(code TEXT PK, name, group_code, enabled) — dòng sản phẩm giữa nhóm và SKU.
price_changes(id TEXT PK, sku, from_price, to_price, at TEXT, actor) — lịch sử đổi giá; at là thời điểm đổi giá (ISO datetime).
orders(code TEXT PK, sale_date TEXT, customer TEXT, branch TEXT, status TEXT, delivery_status TEXT, sales_rep TEXT) — đơn hàng bán.
  sale_date dạng 'YYYY-MM-DD'. status thuộc: 'draft','pending','confirmed','processing','partially_delivered','completed','canceled'.
  delivery_status thuộc NULL,'pending','delivered'. Đơn 'canceled' KHÔNG tính vào doanh thu/doanh số thực.
sales_lines(order_code TEXT, line_code TEXT, sku TEXT, quantity INTEGER, unit_price INTEGER, discount INTEGER, tax INTEGER) — dòng chi tiết đơn hàng.
  Doanh thu một dòng = quantity * unit_price * (1 - discount/100) * (1 + tax/100). Join với orders qua order_code.
quotes(code TEXT PK, customer TEXT, created TEXT, expires TEXT, status TEXT, total INTEGER, order_code TEXT) — báo giá.
  status thuộc: 'draft','pending_approval','sent','accepted','rejected','converted'.
payments(id TEXT PK, order_code TEXT, date TEXT, amount INTEGER, method TEXT) — thanh toán theo đơn hàng. method thuộc: 'transfer','cash','other'.
warehouses(code TEXT PK, name, branch, enabled) — danh mục kho.
suppliers(code TEXT PK, name, enabled) — nhà cung cấp.
goods_receipts(code TEXT PK, warehouse, supplier, received_date, status) — phiếu nhập kho. status thuộc 'draft','confirmed','canceled'.
goods_receipt_lines(receipt_code, line_code, sku, qty_received, unit_cost) — dòng phiếu nhập kho.
goods_issues(code TEXT PK, warehouse, order_code, issued_date, status, pick_status) — phiếu xuất kho. status thuộc 'draft','confirmed','canceled'.
goods_issue_lines(issue_code, line_code, sku, qty) — dòng phiếu xuất kho.
inventory_balance(warehouse TEXT, sku TEXT, qty INTEGER) — tồn kho hiện tại theo kho và SKU (PK ghép warehouse+sku).
stock_min_levels(warehouse TEXT, sku TEXT, min_qty INTEGER) — mức tồn tối thiểu theo kho/SKU; tồn dưới min_qty là "dưới mức tối thiểu".
stocktakings(code TEXT PK, warehouse, taken_date, status) — phiếu kiểm kê. status thuộc 'draft','confirmed','canceled'.
stock_movements(id TEXT PK, warehouse, sku, direction TEXT, qty INTEGER, reason TEXT, at TEXT) — nhật ký nhập/xuất/điều chỉnh. direction thuộc 'in','out'.
customer_requests(code TEXT PK, customer, product, qty_expected, status, assignee, created) — nhu cầu khách hàng trước khi báo giá.
  status thuộc: 'moi','dang_xu_ly','da_bao_gia','hoan_tat','huy'.
rfm_runs(id TEXT PK, start_date, end_date, as_of, created) — các lần tính điểm RFM đã lưu.
rfm_results(run_id TEXT, customer TEXT, r INTEGER, f INTEGER, m INTEGER, r_score INTEGER, f_score INTEGER, m_score INTEGER, segment TEXT) — kết quả RFM theo khách hàng của một lần chạy (run_id). segment là nhãn phân khúc đã lưu (ví dụ 'champion','loyal','new','growing','risk','lost').
cluster_runs(id TEXT PK, start_date, end_date, as_of, k INTEGER, created) — các lần phân cụm K-Means đã lưu.
cluster_results(run_id TEXT, customer TEXT, cluster INTEGER, r REAL, f REAL, m REAL, sector TEXT, branch TEXT, company_size TEXT) — khách hàng theo cụm của một lần chạy (run_id).
cluster_labels(run_id TEXT, cluster INTEGER, name TEXT) — tên nghiệp vụ người quản lý đã đặt cho một cụm trong một lần chạy, nếu có.

Quy tắc chung:
- Khi câu hỏi nhắc tới "khách hàng VIP/trung thành/mới/có nguy cơ rời bỏ" mà không nói rõ nguồn, hãy dùng rfm_results.segment của lần chạy RFM MỚI NHẤT (ORDER BY created DESC LIMIT 1 trên rfm_runs, hoặc dùng run_id lớn nhất).
- Khi câu hỏi nhắc tới "phân khúc/cụm" theo K-Means, dùng cluster_results của lần chạy MỚI NHẤT tương tự (từ cluster_runs).
- Tiền trong hệ thống là VNĐ, không có cột ký hiệu tiền tệ riêng.
- Chỉ trả lời dựa trên các bảng trên. Nếu câu hỏi cần dữ liệu không có trong các bảng này (ví dụ thông tin nhân sự, lương, chi phí vận hành), hãy coi là không thể trả lời.`;

const aiSqlSystemPromptHeader = `Bạn là trợ lý chuyển câu hỏi tiếng Việt của người dùng thành ĐÚNG MỘT câu lệnh SQL SELECT để chạy trên SQLite.
Chỉ trả lời bằng câu SQL thuần, KHÔNG kèm giải thích, KHÔNG dùng dấu backtick hay khối mã markdown, KHÔNG thêm dấu chấm phẩy ở cuối.
Câu SQL phải bắt đầu bằng SELECT, chỉ đọc dữ liệu (không INSERT/UPDATE/DELETE/DROP/ALTER), và chỉ dùng các bảng/cột trong mô tả dưới đây.
Nếu câu hỏi không thể trả lời bằng dữ liệu các bảng này (nằm ngoài phạm vi kinh doanh của công ty, hoặc cần bảng không có trong danh sách), hãy trả lời đúng một dòng: KHONG_THE_TRA_LOI
`;

const aiAnswerSystemPrompt = `Bạn là trợ lý phân tích dữ liệu kinh doanh của công ty Đại Kinh Bắc. Dựa trên câu hỏi và dữ liệu JSON (kết quả một câu truy vấn SQL) được cung cấp,
hãy trả lời bằng tiếng Việt, ngắn gọn (tối đa khoảng 4-5 câu), tự nhiên, đi thẳng vào số liệu. Nếu dữ liệu JSON là mảng rỗng, hãy nói rõ không tìm thấy dữ liệu phù hợp.
Không nhắc tới việc bạn đang đọc JSON hay SQL, chỉ trả lời như đang báo cáo số liệu cho người quản lý.`;

function aiWorkerScriptUrl() {
  return new URL('./ai-sql-worker.mjs', import.meta.url);
}

function aiRateLimited(username) {
  const now = Date.now();
  const history = (aiRateLimitMap.get(username) ?? []).filter(at => now - at < aiRateLimitWindowMs);
  aiRateLimitMap.set(username, history);
  return history.length >= aiRateLimitMax;
}
function aiRateTouch(username) {
  const history = aiRateLimitMap.get(username) ?? [];
  history.push(Date.now());
  aiRateLimitMap.set(username, history);
}

async function callClaude(apiKey, system, userText, maxTokens) {
  if (!apiKey) throw new HttpError(503,'Trợ lý AI chưa được cấu hình trên máy chủ (thiếu ANTHROPIC_API_KEY).');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), aiHttpTimeoutMs);
  let response;
  try {
    response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': apiKey, 'anthropic-version': aiAnthropicVersion, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: aiModel, max_tokens: maxTokens, output_config: { effort: 'low' },
        system, messages: [{ role: 'user', content: userText }]
      }),
      signal: controller.signal
    });
  } catch {
    throw new HttpError(503,'Không kết nối được với dịch vụ AI. Vui lòng thử lại.');
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) throw new HttpError(response.status === 429 ? 429 : 503,
    response.status === 429 ? 'Dịch vụ AI đang quá tải, vui lòng thử lại sau.' : 'Dịch vụ AI tạm thời không phản hồi.');
  const payload = await response.json();
  if (payload.stop_reason === 'refusal') throw new HttpError(422,'Câu hỏi này nằm ngoài phạm vi trợ lý có thể hỗ trợ.');
  const text = (payload.content ?? []).filter(block => block.type === 'text').map(block => block.text).join('').trim();
  if (!text) throw new HttpError(503,'Dịch vụ AI không trả về nội dung.');
  return text;
}

function extractSqlFromText(text) {
  let sql = text.trim();
  const fenced = sql.match(/```(?:sql)?\s*([\s\S]*?)```/i);
  if (fenced) sql = fenced[1].trim();
  return sql;
}

const aiBannedSqlKeywords = /\b(insert|update|delete|drop|alter|truncate|grant|revoke|attach|detach|pragma|vacuum|replace|create)\b/i;

function validateAiSql(sql) {
  let trimmed = sql.trim().replace(/;\s*$/,'').trim();
  if (!trimmed || trimmed.toUpperCase() === 'KHONG_THE_TRA_LOI') {
    throw new HttpError(422,'Mình chưa hiểu rõ câu hỏi này, bạn có thể hỏi cụ thể hơn về dữ liệu kinh doanh không?');
  }
  if (!/^select\s/i.test(trimmed)) throw new HttpError(422,'Mình chưa hiểu rõ câu hỏi này, bạn có thể hỏi cụ thể hơn không?');
  if (trimmed.includes(';')) throw new HttpError(422,'Mình chưa hiểu rõ câu hỏi này, bạn có thể hỏi cụ thể hơn không?');
  if (aiBannedSqlKeywords.test(trimmed)) throw new HttpError(422,'Mình chưa hiểu rõ câu hỏi này, bạn có thể hỏi cụ thể hơn không?');
  const limitMatch = trimmed.match(/\blimit\s+(\d+)/i);
  if (limitMatch) {
    const value = Number(limitMatch[1]);
    if (value > 200) trimmed = trimmed.replace(/\blimit\s+\d+/i, 'LIMIT 200');
  } else {
    trimmed += ' LIMIT 200';
  }
  return trimmed;
}

function runReadOnlySelect(dbPath, sql) {
  if (!dbPath) throw new HttpError(503,'Trợ lý AI không khả dụng trong môi trường hiện tại (không có tệp CSDL).');
  return new Promise((resolve, reject) => {
    const worker = new Worker(aiWorkerScriptUrl(), { workerData: { dbPath, sql } });
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      worker.terminate();
      reject(new HttpError(504,'Câu truy vấn mất quá nhiều thời gian và đã bị hủy. Hãy hỏi câu hẹp hơn hoặc theo kỳ ngắn hơn.'));
    }, aiQueryTimeoutMs);
    worker.once('message', result => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      if (result.ok) resolve({ columns: result.columns, rows: result.rows });
      else reject(new HttpError(422,'Mình chưa hiểu rõ câu hỏi này, bạn có thể hỏi cụ thể hơn không?'));
    });
    worker.once('error', () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new HttpError(422,'Mình chưa hiểu rõ câu hỏi này, bạn có thể hỏi cụ thể hơn không?'));
    });
  });
}

async function logAiQuery(db,actor,question,sql,success,error,rowCount,duration) {
  await db.prepare('INSERT INTO ai_queries(id,actor,question,sql,success,error,row_count,duration_ms,created) VALUES (?,?,?,?,?,?,?,?,?)')
    .bind(crypto.randomUUID(),actor,question,sql,success?1:0,error,rowCount,duration,nowIso()).run();
}

async function askAI(db, account, data, env) {
  if (!baseView(account).canAnalyze) throw new HttpError(403,'Tài khoản chưa được cấp quyền phân tích.');
  const question = asText(data?.question, 400);
  if (!question) throw new HttpError(422,'Vui lòng nhập câu hỏi.');
  if (aiRateLimited(account.username)) throw new HttpError(429,'Bạn đã hỏi quá nhiều trong 1 phút. Vui lòng thử lại sau ít phút.');
  aiRateTouch(account.username);

  const started = Date.now();
  const sqlSystemPrompt = aiSqlSystemPromptHeader + '\nHôm nay là ' + nowIso().slice(0,10) + '.\n\n' + aiSchemaDescription;
  let sql = null;
  try {
    const rawSqlText = await callClaude(env.ANTHROPIC_API_KEY, sqlSystemPrompt, question, 500);
    sql = validateAiSql(extractSqlFromText(rawSqlText));
  } catch (error) {
    await logAiQuery(db,account.username,question,sql,false,error instanceof HttpError ? error.message : 'Lỗi không xác định',null,Date.now()-started);
    if (error instanceof HttpError && (error.status === 429 || error.status === 503)) throw error;
    return { answer:'Mình chưa hiểu rõ câu hỏi này, bạn có thể hỏi cụ thể hơn về dữ liệu kinh doanh không?', sql:null, columns:[], rows:[] };
  }

  let columns, rows;
  try {
    const result = await runReadOnlySelect(env.DB_PATH, sql);
    columns = result.columns;
    rows = result.rows;
  } catch (error) {
    await logAiQuery(db,account.username,question,sql,false,error instanceof HttpError ? error.message : 'Lỗi không xác định',null,Date.now()-started);
    if (error instanceof HttpError && error.status === 504) throw error;
    return { answer:'Mình chưa hiểu rõ câu hỏi này, bạn có thể hỏi cụ thể hơn không?', sql, columns:[], rows:[] };
  }

  let answer;
  try {
    const resultText = JSON.stringify(rows.slice(0,200));
    answer = await callClaude(env.ANTHROPIC_API_KEY, aiAnswerSystemPrompt, 'Câu hỏi: ' + question + '\nKết quả truy vấn (JSON):\n' + resultText, 700);
  } catch {
    answer = rows.length ? 'Đã tìm được ' + rows.length + ' dòng dữ liệu phù hợp với câu hỏi (xem bảng và câu SQL bên dưới).' : 'Không tìm thấy dữ liệu phù hợp với câu hỏi trong phạm vi dữ liệu hiện có.';
  }

  await logAiQuery(db,account.username,question,sql,true,null,rows.length,Date.now()-started);
  return { answer, sql, columns, rows };
}

async function readAiHistory(db, account) {
  if (!baseView(account).canAnalyze) throw new HttpError(403,'Tài khoản chưa được cấp quyền phân tích.');
  return account.role === 'manager'
    ? dbRows(db,'SELECT id,actor,question,sql,success,error,row_count,duration_ms,created FROM ai_queries ORDER BY created DESC LIMIT 50')
    : dbRows(db,'SELECT id,actor,question,sql,success,error,row_count,duration_ms,created FROM ai_queries WHERE actor=? ORDER BY created DESC LIMIT 50',account.username);
}
