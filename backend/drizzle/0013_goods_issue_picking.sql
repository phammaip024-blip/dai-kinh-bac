ALTER TABLE goods_issues ADD COLUMN pick_status TEXT NOT NULL DEFAULT 'pending' CHECK(pick_status IN ('pending','picking','issued'));
--> statement-breakpoint
ALTER TABLE goods_issues ADD COLUMN picker TEXT REFERENCES dkb_accounts(username);
--> statement-breakpoint
UPDATE goods_issues SET pick_status='issued' WHERE status='confirmed';
--> statement-breakpoint
ALTER TABLE goods_issue_lines ADD COLUMN note TEXT NOT NULL DEFAULT '';
