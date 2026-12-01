CREATE TABLE product_lines (
  code TEXT PRIMARY KEY, name TEXT NOT NULL, group_code TEXT NOT NULL,
  enabled INTEGER NOT NULL CHECK(enabled IN (0,1)), revision TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX product_lines_by_group ON product_lines(group_code);
--> statement-breakpoint
ALTER TABLE product_directory ADD COLUMN product_code TEXT;
