CREATE TABLE scheduled_events (
 channel TEXT NOT NULL CHECK(channel IN ('announcement','season')),
 revision TEXT PRIMARY KEY, content TEXT NOT NULL, intensity INTEGER NOT NULL,
 created INTEGER NOT NULL, expires INTEGER NOT NULL CHECK(expires>created)
);
CREATE INDEX schedule_window ON scheduled_events(expires,created);
-- Warsaw midnight on January 1, 2027, in epoch milliseconds
INSERT INTO scheduled_events(channel,revision,content,intensity,created,expires) VALUES
 ('announcement','ny2027-news','🎉 Happy New Year 2027! May your jumps reach new heights and your year be full of joy. With love, Tasia & Sheepy 🐑❤️',0,1798758000000,1798844400000),
 ('season','ny2027-fireworks','fireworks',2,1798758000000,1798761600000);
