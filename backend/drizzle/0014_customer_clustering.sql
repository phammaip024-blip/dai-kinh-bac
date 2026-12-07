ALTER TABLE customer_directory ADD COLUMN company_size TEXT CHECK(company_size IS NULL OR company_size IN ('micro','small','medium','large'));
--> statement-breakpoint
CREATE TABLE cluster_runs (
  id TEXT PRIMARY KEY, start_date TEXT NOT NULL, end_date TEXT NOT NULL, as_of TEXT NOT NULL,
  k INTEGER NOT NULL, seed INTEGER NOT NULL, n_init INTEGER NOT NULL, max_iter INTEGER NOT NULL,
  attributes TEXT NOT NULL, preprocessing TEXT NOT NULL, inertia REAL NOT NULL, silhouette REAL,
  iterations INTEGER NOT NULL, converged INTEGER NOT NULL CHECK(converged IN (0,1)),
  included_count INTEGER NOT NULL, excluded_count INTEGER NOT NULL, excluded_reasons TEXT NOT NULL,
  actor TEXT NOT NULL, created TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX cluster_run_time ON cluster_runs(created DESC);
--> statement-breakpoint
CREATE TABLE cluster_results (
  run_id TEXT NOT NULL REFERENCES cluster_runs(id), customer TEXT NOT NULL, cluster INTEGER NOT NULL,
  r REAL, f REAL NOT NULL, m REAL NOT NULL, sector TEXT NOT NULL, branch TEXT NOT NULL,
  company_size TEXT, product_group TEXT, distance REAL NOT NULL, PRIMARY KEY(run_id, customer)
);
--> statement-breakpoint
CREATE TABLE cluster_centroids (
  run_id TEXT NOT NULL REFERENCES cluster_runs(id), cluster INTEGER NOT NULL, feature TEXT NOT NULL, value REAL NOT NULL,
  PRIMARY KEY(run_id, cluster, feature)
);
--> statement-breakpoint
CREATE TABLE cluster_labels (
  run_id TEXT NOT NULL REFERENCES cluster_runs(id), cluster INTEGER NOT NULL, name TEXT NOT NULL, description TEXT NOT NULL,
  actor TEXT NOT NULL, updated TEXT NOT NULL, PRIMARY KEY(run_id, cluster)
);
