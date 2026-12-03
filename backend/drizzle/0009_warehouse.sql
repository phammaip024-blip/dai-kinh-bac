ALTER TABLE dkb_accounts RENAME TO dkb_accounts_before_warehouse;
--> statement-breakpoint
CREATE TABLE dkb_accounts (
  username TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('admin','manager','sales','accounting','warehouse')),
  enabled INTEGER NOT NULL CHECK(enabled IN (0,1)), import_allowed INTEGER NOT NULL CHECK(import_allowed IN (0,1)),
  analyze_allowed INTEGER NOT NULL DEFAULT 1 CHECK(analyze_allowed IN (0,1)),
  password_hash TEXT NOT NULL, salt TEXT NOT NULL, failed INTEGER NOT NULL DEFAULT 0, retry_at INTEGER NOT NULL DEFAULT 0,
  auth_version TEXT NOT NULL DEFAULT '', must_change_password INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
INSERT INTO dkb_accounts (username,name,role,enabled,import_allowed,analyze_allowed,password_hash,salt,failed,retry_at,auth_version,must_change_password)
  SELECT username,name,role,enabled,import_allowed,analyze_allowed,password_hash,salt,failed,retry_at,auth_version,must_change_password FROM dkb_accounts_before_warehouse;
--> statement-breakpoint
DROP TABLE dkb_accounts_before_warehouse;
--> statement-breakpoint
ALTER TABLE password_requests RENAME TO password_requests_before_warehouse;
--> statement-breakpoint
CREATE TABLE password_requests (
  id TEXT PRIMARY KEY, username TEXT NOT NULL REFERENCES dkb_accounts(username), requested_at TEXT NOT NULL,
  note TEXT NOT NULL, completed_at TEXT, completed_by TEXT REFERENCES dkb_accounts(username), source TEXT NOT NULL DEFAULT 'account'
);
--> statement-breakpoint
INSERT INTO password_requests (id,username,requested_at,note,completed_at,completed_by,source)
  SELECT id,username,requested_at,note,completed_at,completed_by,source FROM password_requests_before_warehouse;
--> statement-breakpoint
DROP TABLE password_requests_before_warehouse;
--> statement-breakpoint
CREATE UNIQUE INDEX one_open_password_request ON password_requests(username) WHERE completed_at IS NULL;
--> statement-breakpoint
CREATE TABLE warehouses (
  code TEXT PRIMARY KEY, name TEXT NOT NULL, branch TEXT NOT NULL, enabled INTEGER NOT NULL CHECK(enabled IN (0,1))
);
--> statement-breakpoint
INSERT INTO warehouses (code,name,branch,enabled) VALUES ('KHO-BAC','Kho Miền Bắc','BAC',1), ('KHO-NAM','Kho Miền Nam','NAM',1);
--> statement-breakpoint
CREATE TABLE suppliers (
  code TEXT PRIMARY KEY, name TEXT NOT NULL, contact TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '', address TEXT NOT NULL DEFAULT '', enabled INTEGER NOT NULL CHECK(enabled IN (0,1)) DEFAULT 1,
  revision TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE goods_receipts (
  code TEXT PRIMARY KEY, warehouse TEXT NOT NULL REFERENCES warehouses(code), supplier TEXT NOT NULL REFERENCES suppliers(code),
  received_date TEXT NOT NULL, creator TEXT NOT NULL, confirmed_by TEXT, confirmed_at TEXT,
  status TEXT NOT NULL CHECK(status IN ('draft','confirmed','canceled')), note TEXT NOT NULL DEFAULT '', revision TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX goods_receipts_date ON goods_receipts(received_date DESC);
--> statement-breakpoint
CREATE TABLE goods_receipt_lines (
  receipt_code TEXT NOT NULL REFERENCES goods_receipts(code), line_code TEXT NOT NULL, sku TEXT NOT NULL REFERENCES products(code),
  qty_expected INTEGER NOT NULL CHECK(qty_expected > 0), qty_received INTEGER NOT NULL DEFAULT 0 CHECK(qty_received >= 0),
  unit_cost INTEGER CHECK(unit_cost >= 0), PRIMARY KEY (receipt_code, line_code)
);
--> statement-breakpoint
CREATE TABLE goods_issues (
  code TEXT PRIMARY KEY, warehouse TEXT NOT NULL REFERENCES warehouses(code), order_code TEXT REFERENCES orders(code),
  issued_date TEXT NOT NULL, creator TEXT NOT NULL, confirmed_by TEXT, confirmed_at TEXT,
  status TEXT NOT NULL CHECK(status IN ('draft','confirmed','canceled')), reversed_by TEXT, reversed_at TEXT,
  note TEXT NOT NULL DEFAULT '', revision TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX goods_issues_date ON goods_issues(issued_date DESC);
--> statement-breakpoint
CREATE INDEX goods_issues_order ON goods_issues(order_code);
--> statement-breakpoint
CREATE TABLE goods_issue_lines (
  issue_code TEXT NOT NULL REFERENCES goods_issues(code), line_code TEXT NOT NULL, sku TEXT NOT NULL REFERENCES products(code),
  qty INTEGER NOT NULL CHECK(qty > 0), PRIMARY KEY (issue_code, line_code)
);
--> statement-breakpoint
CREATE TABLE stock_movements (
  id TEXT PRIMARY KEY, warehouse TEXT NOT NULL REFERENCES warehouses(code), sku TEXT NOT NULL REFERENCES products(code),
  direction TEXT NOT NULL CHECK(direction IN ('in','out')), qty INTEGER NOT NULL CHECK(qty > 0),
  reason TEXT NOT NULL CHECK(reason IN ('receipt','issue','issue_reversal','adjustment_in','adjustment_out','opening_balance')),
  ref_table TEXT NOT NULL, ref_code TEXT NOT NULL, at TEXT NOT NULL, actor TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX stock_movements_sku ON stock_movements(warehouse, sku, at DESC);
--> statement-breakpoint
CREATE INDEX stock_movements_ref ON stock_movements(ref_table, ref_code);
--> statement-breakpoint
CREATE TABLE inventory_balance (
  warehouse TEXT NOT NULL REFERENCES warehouses(code), sku TEXT NOT NULL REFERENCES products(code),
  qty INTEGER NOT NULL DEFAULT 0 CHECK(qty >= 0), updated_at TEXT NOT NULL, PRIMARY KEY (warehouse, sku)
);
--> statement-breakpoint
CREATE TABLE stock_min_levels (
  warehouse TEXT NOT NULL REFERENCES warehouses(code), sku TEXT NOT NULL REFERENCES products(code),
  min_qty INTEGER NOT NULL CHECK(min_qty >= 0), stale_days INTEGER NOT NULL DEFAULT 90 CHECK(stale_days > 0),
  updated_by TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (warehouse, sku)
);
--> statement-breakpoint
CREATE TABLE stocktakings (
  code TEXT PRIMARY KEY, warehouse TEXT NOT NULL REFERENCES warehouses(code), taken_date TEXT NOT NULL,
  creator TEXT NOT NULL, confirmed_by TEXT, confirmed_at TEXT,
  status TEXT NOT NULL CHECK(status IN ('draft','confirmed','canceled')), note TEXT NOT NULL DEFAULT '', revision TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX stocktakings_date ON stocktakings(taken_date DESC);
--> statement-breakpoint
CREATE TABLE stocktaking_lines (
  stocktaking_code TEXT NOT NULL REFERENCES stocktakings(code), sku TEXT NOT NULL REFERENCES products(code),
  system_qty INTEGER NOT NULL, actual_qty INTEGER NOT NULL, reason TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (stocktaking_code, sku)
);
--> statement-breakpoint
CREATE TABLE opening_balances (
  id TEXT PRIMARY KEY, warehouse TEXT NOT NULL REFERENCES warehouses(code), sku TEXT NOT NULL REFERENCES products(code),
  qty INTEGER NOT NULL CHECK(qty >= 0), unit_cost INTEGER CHECK(unit_cost >= 0), as_of_date TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'amis_misa', entered_by TEXT NOT NULL, entered_at TEXT NOT NULL,
  UNIQUE(warehouse, sku)
);
