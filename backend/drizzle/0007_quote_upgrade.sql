ALTER TABLE quotes RENAME TO quotes_before_upgrade;
--> statement-breakpoint
CREATE TABLE quotes (
  code TEXT PRIMARY KEY, customer TEXT NOT NULL, created TEXT NOT NULL, expires TEXT NOT NULL,
  creator TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('draft','pending_approval','sent','accepted','rejected','converted')),
  lines TEXT NOT NULL, note TEXT NOT NULL, total INTEGER NOT NULL CHECK(total >= 0),
  payment_terms TEXT NOT NULL DEFAULT '', delivery_terms TEXT NOT NULL DEFAULT '', order_code TEXT,
  revision TEXT NOT NULL
);
--> statement-breakpoint
INSERT INTO quotes (code,customer,created,expires,creator,status,lines,note,total,revision)
  SELECT code,customer,created,expires,creator,status,lines,note,total,revision FROM quotes_before_upgrade;
--> statement-breakpoint
DROP TABLE quotes_before_upgrade;
--> statement-breakpoint
CREATE INDEX quotes_customer ON quotes(customer, created DESC);
--> statement-breakpoint
ALTER TABLE orders ADD COLUMN quote_code TEXT;
