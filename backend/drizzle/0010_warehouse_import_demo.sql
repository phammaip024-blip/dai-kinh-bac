CREATE TABLE warehouse_imports (
  id TEXT PRIMARY KEY, warehouse TEXT NOT NULL REFERENCES warehouses(code), as_of_date TEXT NOT NULL,
  filename TEXT NOT NULL, operator TEXT NOT NULL, created_at TEXT NOT NULL,
  total_rows INTEGER NOT NULL, valid_rows INTEGER NOT NULL, note TEXT NOT NULL DEFAULT ''
);
--> statement-breakpoint
CREATE INDEX warehouse_imports_date ON warehouse_imports(created_at DESC);
--> statement-breakpoint
CREATE TABLE warehouse_demo_batches (
  id TEXT PRIMARY KEY, created_by TEXT NOT NULL, created_at TEXT NOT NULL, note TEXT NOT NULL DEFAULT ''
);
--> statement-breakpoint
ALTER TABLE opening_balances ADD COLUMN note TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE opening_balances ADD COLUMN import_id TEXT REFERENCES warehouse_imports(id);
--> statement-breakpoint
ALTER TABLE opening_balances ADD COLUMN demo_batch TEXT REFERENCES warehouse_demo_batches(id);
--> statement-breakpoint
ALTER TABLE suppliers ADD COLUMN demo_batch TEXT REFERENCES warehouse_demo_batches(id);
--> statement-breakpoint
ALTER TABLE goods_receipts ADD COLUMN demo_batch TEXT REFERENCES warehouse_demo_batches(id);
--> statement-breakpoint
ALTER TABLE goods_issues ADD COLUMN demo_batch TEXT REFERENCES warehouse_demo_batches(id);
--> statement-breakpoint
ALTER TABLE stocktakings ADD COLUMN demo_batch TEXT REFERENCES warehouse_demo_batches(id);
--> statement-breakpoint
ALTER TABLE stock_movements ADD COLUMN demo_batch TEXT REFERENCES warehouse_demo_batches(id);
--> statement-breakpoint
ALTER TABLE stock_min_levels ADD COLUMN demo_batch TEXT REFERENCES warehouse_demo_batches(id);
