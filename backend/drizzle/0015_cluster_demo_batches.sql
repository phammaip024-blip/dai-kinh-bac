CREATE TABLE cluster_demo_batches (
  id TEXT PRIMARY KEY, created_by TEXT NOT NULL, created_at TEXT NOT NULL, note TEXT NOT NULL,
  customer_count INTEGER NOT NULL, order_count INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX cluster_demo_batch_time ON cluster_demo_batches(created_at DESC);
--> statement-breakpoint
ALTER TABLE customer_directory ADD COLUMN demo_batch TEXT REFERENCES cluster_demo_batches(id);
--> statement-breakpoint
ALTER TABLE orders ADD COLUMN demo_batch TEXT REFERENCES cluster_demo_batches(id);
