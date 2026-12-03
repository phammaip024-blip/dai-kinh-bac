CREATE TABLE customer_requests (
  code TEXT PRIMARY KEY, customer TEXT NOT NULL, product TEXT NOT NULL, qty_expected INTEGER NOT NULL CHECK(qty_expected > 0),
  note TEXT NOT NULL, received_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('moi','dang_xu_ly','da_bao_gia','hoan_tat','huy')),
  assignee TEXT NOT NULL, creator TEXT NOT NULL, created TEXT NOT NULL, revision TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX customer_requests_by_assignee ON customer_requests(assignee, received_date DESC);
--> statement-breakpoint
CREATE INDEX customer_requests_by_customer ON customer_requests(customer, received_date DESC);
