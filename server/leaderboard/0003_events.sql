CREATE TABLE live_events (
 channel TEXT PRIMARY KEY CHECK(channel IN ('announcement','season')),
 revision TEXT NOT NULL, content TEXT NOT NULL, intensity INTEGER NOT NULL,
 created INTEGER NOT NULL, expires INTEGER NOT NULL
);
