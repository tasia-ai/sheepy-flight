-- One-time holiday broadcast. Never re-launch on a later database installation.
INSERT INTO live_events (channel,revision,content,intensity,created,expires)
SELECT 'announcement','christmas-news-2026','🎄 Merry Christmas, everyone! May your jumps be high and your landings soft. With love, Tasia & Sheepy 🐑❤️',0,unixepoch()*1000,(unixepoch()+86400)*1000
WHERE date('now')='2026-12-24'
ON CONFLICT(channel) DO UPDATE SET revision=excluded.revision,content=excluded.content,intensity=excluded.intensity,created=excluded.created,expires=excluded.expires WHERE live_events.expires<=excluded.created;
INSERT INTO live_events (channel,revision,content,intensity,created,expires)
SELECT 'season','christmas-snow-2026','christmas',2,unixepoch()*1000,(unixepoch()+172800)*1000
WHERE date('now')='2026-12-24'
ON CONFLICT(channel) DO UPDATE SET revision=excluded.revision,content=excluded.content,intensity=excluded.intensity,created=excluded.created,expires=excluded.expires WHERE live_events.expires<=excluded.created;
