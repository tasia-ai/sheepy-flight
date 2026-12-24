# Sheepy Flight scores

The game uses the Worker in this directory with a D1 database bound as DB. Apply 0000_scores.sql once to a new database. Deploy the Worker separately from Pages. The URL in extras.js points to the live service. Update the allowed origin and redirect if moving the game.

GET /scores?mode=Classic returns top and recent results. POST to the same route with a JSON body containing name, id (UUID per run), score, floor (floors gained), hero and ms. Duplicate run IDs are ignored. Daily scores reset by UTC submission day. Sprint requires floor 30 and ranks the shortest time. In local multiplayer the nickname represents the team or shared session.

Nicknames and scores are public, unverified and grouped by normalized nickname. No password, GitHub token or player account is required. The server checks score ranges and limits submissions per nickname. These are casual rankings. The client cannot establish identity or prove a run was played honestly. Private mode skips new uploads. Pending public runs retry on reconnect.
