ALTER TABLE orders ADD COLUMN branch TEXT NOT NULL DEFAULT 'BAC';
--> statement-breakpoint
ALTER TABLE orders ADD COLUMN status TEXT NOT NULL DEFAULT 'completed';
--> statement-breakpoint
ALTER TABLE batches ADD COLUMN operator TEXT NOT NULL DEFAULT 'demo';
--> statement-breakpoint
CREATE TABLE dkb_accounts (
  username TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('admin','manager','sales','accounting')),
  enabled INTEGER NOT NULL CHECK(enabled IN (0,1)), import_allowed INTEGER NOT NULL CHECK(import_allowed IN (0,1)),
  analyze_allowed INTEGER NOT NULL DEFAULT 1 CHECK(analyze_allowed IN (0,1)),
  password_hash TEXT NOT NULL, salt TEXT NOT NULL, failed INTEGER NOT NULL DEFAULT 0, retry_at INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE dkb_sessions (
  id TEXT PRIMARY KEY, visitor TEXT NOT NULL, username TEXT NOT NULL, expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE customer_directory (
  code TEXT PRIMARY KEY, name TEXT NOT NULL, owner TEXT, sector TEXT NOT NULL, contact TEXT NOT NULL,
  phone TEXT NOT NULL, email TEXT NOT NULL, address TEXT NOT NULL, branch TEXT NOT NULL,
  revision TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX directory_by_owner ON customer_directory(owner);
--> statement-breakpoint
CREATE TABLE product_groups (
  code TEXT PRIMARY KEY, name TEXT NOT NULL COLLATE NOCASE UNIQUE, notes TEXT NOT NULL,
  enabled INTEGER NOT NULL CHECK(enabled IN (0,1)), revision TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE product_directory (
  code TEXT PRIMARY KEY, name TEXT NOT NULL, group_code TEXT NOT NULL, unit TEXT NOT NULL, specs TEXT NOT NULL,
  enabled INTEGER NOT NULL CHECK(enabled IN (0,1)), price INTEGER CHECK(price >= 0), revision TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE dkb_audit (
  id TEXT PRIMARY KEY, at TEXT NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL, note TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX audit_time ON dkb_audit(at DESC);
--> statement-breakpoint
CREATE TABLE price_changes (
  id TEXT PRIMARY KEY, sku TEXT NOT NULL, from_price INTEGER, to_price INTEGER NOT NULL, at TEXT NOT NULL, actor TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX price_by_sku ON price_changes(sku, at DESC);
--> statement-breakpoint
CREATE TABLE quotes (
  code TEXT PRIMARY KEY, customer TEXT NOT NULL, created TEXT NOT NULL, expires TEXT NOT NULL,
  creator TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('draft','sent','accepted','rejected')),
  lines TEXT NOT NULL, note TEXT NOT NULL, total INTEGER NOT NULL CHECK(total >= 0), revision TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX quotes_customer ON quotes(customer, created DESC);
--> statement-breakpoint
CREATE TABLE payments (
  id TEXT PRIMARY KEY, order_code TEXT NOT NULL, date TEXT NOT NULL, amount INTEGER NOT NULL CHECK(amount > 0),
  method TEXT NOT NULL, note TEXT NOT NULL, actor TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX payments_order ON payments(order_code);
--> statement-breakpoint
CREATE TABLE analytics_settings (
  id TEXT PRIMARY KEY, value TEXT NOT NULL, revision TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE rfm_runs (
  id TEXT PRIMARY KEY, start_date TEXT NOT NULL, end_date TEXT NOT NULL, as_of TEXT NOT NULL,
  branch TEXT NOT NULL, product TEXT NOT NULL, settings TEXT NOT NULL, actor TEXT NOT NULL, created TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX rfm_run_time ON rfm_runs(created DESC);
--> statement-breakpoint
CREATE TABLE rfm_results (
  run_id TEXT NOT NULL REFERENCES rfm_runs(id), customer TEXT NOT NULL, last_date TEXT NOT NULL,
  r INTEGER NOT NULL, f INTEGER NOT NULL, m INTEGER NOT NULL, r_score INTEGER NOT NULL, f_score INTEGER NOT NULL,
  m_score INTEGER NOT NULL, segment TEXT NOT NULL, PRIMARY KEY(run_id, customer)
);
