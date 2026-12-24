CREATE TABLE races (
 room TEXT PRIMARY KEY, seed INTEGER NOT NULL,
 a TEXT NOT NULL, b TEXT, pos_a TEXT NOT NULL, pos_b TEXT,
 seen_a INTEGER NOT NULL, seen_b INTEGER, start_at INTEGER, winner TEXT, ended INTEGER
);
