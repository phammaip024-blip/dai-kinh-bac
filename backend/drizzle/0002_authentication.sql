ALTER TABLE dkb_accounts ADD COLUMN auth_version TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE dkb_accounts ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE dkb_sessions ADD COLUMN credential_version TEXT;
--> statement-breakpoint
CREATE TABLE password_requests (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL REFERENCES dkb_accounts(username),
  requested_at TEXT NOT NULL,
  note TEXT NOT NULL,
  completed_at TEXT,
  completed_by TEXT REFERENCES dkb_accounts(username)
);
--> statement-breakpoint
CREATE UNIQUE INDEX one_open_password_request ON password_requests(username) WHERE completed_at IS NULL;
