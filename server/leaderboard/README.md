# Sheepy Flight scores

The game uses the Worker in this directory with a D1 database bound as DB. Apply 0000_scores.sql once to a new database. Deploy the Worker separately from Pages. The URL in extras.js points to the live service. Update the allowed origin and redirect if moving the game.

GET /scores?mode=Classic returns top and recent results. POST to the same route with a JSON body containing name, id (UUID per run), score, floor (floors gained), hero and ms. Duplicate run IDs are ignored. Daily scores reset by UTC submission day. Sprint requires floor 30 and ranks the shortest time. In local multiplayer the nickname represents the team or shared session.

Nicknames and scores are public, unverified and grouped by normalized nickname. No password, GitHub token or player account is required. The server checks score ranges and limits submissions per nickname. These are casual rankings. The client cannot establish identity or prove a run was played honestly. Private mode skips new uploads. Pending public runs retry on reconnect.

## Built-in room and commentary services

Apply 0001_races.sql after the initial schema. The same Worker handles /race and /comment. The default game uses HTTPS with credentials omitted. Only the game origin may post. Players can override either URL in Advanced.

Rooms accept two random client IDs with a shared course seed. Positions are temporary. A match ends at floor 50, a fall, a departure, or a stale opponent. A completed code can be reused after eight seconds. Empty waiting rooms time out and old rows are pruned on new joins. Disconnect detection uses polling, so latency affects close finishes.

Commentary uses the browser language model only when already available. Otherwise /comment returns rule-based reactions. The offline-only setting skips both paths.

## Score moderation

Apply 0002_moderation.sql before deploying the Worker. A separate owner-only application calls POST /manage server-to-server. Keep its audience owner-only. Configure the same randomly generated SHEEPY_ADMIN_SECRET in the two hosted secret stores. Never put this value in the game, repository or browser. Missing secrets disable management. Hiding a run excludes it from both public rankings and the race board without deleting it. A race closes only if its code and matching seed still identify an unfinished room.

## Live events

Apply 0003_events.sql before deploying the worker. GET /events returns server time and unexpired announcements and effects. The game checks every 20 seconds while visible. Owner-only /manage actions publish and stop use a revision per channel to reject stale edits. Keep the panel secret on the server. Messages are public plain text, up to 140 characters. Effects are visual only.

Apply 0005_schedule.sql for scheduling. The admin panel uses Warsaw time and stores UTC milliseconds (created = scheduled start, expires = exclusive end). The server rejects overlapping intervals per channel. GET /events returns active entries plus upcoming entries within 30 seconds for timed playback. No background job is required.
