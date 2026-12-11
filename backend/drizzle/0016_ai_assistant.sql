CREATE TABLE ai_queries (
  id TEXT PRIMARY KEY, actor TEXT NOT NULL, question TEXT NOT NULL, sql TEXT, success INTEGER NOT NULL CHECK(success IN (0,1)),
  error TEXT, row_count INTEGER, duration_ms INTEGER NOT NULL, created TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX ai_queries_time ON ai_queries(created DESC);
