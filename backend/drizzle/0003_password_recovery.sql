ALTER TABLE password_requests ADD COLUMN source TEXT NOT NULL DEFAULT 'account'
  CHECK (source IN ('account','recovery'));
