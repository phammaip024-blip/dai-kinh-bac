ALTER TABLE orders ADD COLUMN sales_rep TEXT;
--> statement-breakpoint
ALTER TABLE orders ADD COLUMN delivery_address TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE orders ADD COLUMN expected_delivery TEXT;
--> statement-breakpoint
ALTER TABLE orders ADD COLUMN payment_terms TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE orders ADD COLUMN note TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE orders ADD COLUMN revision TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE sales_lines ADD COLUMN list_price INTEGER;
--> statement-breakpoint
ALTER TABLE sales_lines ADD COLUMN discount INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE sales_lines ADD COLUMN tax INTEGER NOT NULL DEFAULT 0;
