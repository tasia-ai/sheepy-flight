CREATE TABLE runs (
 id TEXT PRIMARY KEY, player TEXT NOT NULL, nickname TEXT NOT NULL, mode TEXT NOT NULL,
 score INTEGER NOT NULL, floor INTEGER NOT NULL, hero TEXT NOT NULL,
 ms INTEGER NOT NULL, created INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX byMode ON runs(mode,player,created);
--> statement-breakpoint
CREATE INDEX byTime ON runs(created);
