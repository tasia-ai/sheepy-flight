CREATE TABLE hidden_runs (run_id TEXT PRIMARY KEY REFERENCES runs(id), hidden_at INTEGER NOT NULL);
