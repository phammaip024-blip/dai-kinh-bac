ALTER TABLE orders ADD COLUMN delivery_status TEXT CHECK (delivery_status IN ('delivered','pending'));
--> statement-breakpoint
ALTER TABLE orders ADD COLUMN revenue_recorded INTEGER CHECK (revenue_recorded IN (0,1));
