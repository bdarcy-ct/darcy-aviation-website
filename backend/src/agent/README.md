# Darcy Copilot

AI assistant for darcyaviation.com: chat + voice on the website, a chat API, and an MCP server.

## Endpoints
- POST /api/copilot/chat  { message, state?, history? } -> { reply, speech, cards, suggestions, state, mode }
- GET  /api/copilot/info  status, MCP URL, tool list
- GET  /api/copilot/booking-options
- POST /mcp               MCP server (Streamable HTTP, stateless, read-only). Browser GET redirects to /copilot#connect.
- /copilot                full-page chat + "connect your AI app" instructions

## How it answers (no API key needed)
- Darcy facts come live from the CMS database (site.ts), so edits in /admin show up within 30 s.
- Weather: aviationweather.gov METAR/TAF/airport data (weather.ts). Not an official briefing.
- FARs: curated plain-English summaries (farQuick.ts) + official text and search from ecfr.gov (ecfr.ts).
- Booking: hands out the Flight Circle checkout links (same ones the Experiences page uses). It never books anything itself.

## Optional AI mode
Set COPILOT_AI=anthropic (or openai) and COPILOT_AI_KEY (or ANTHROPIC_API_KEY / OPENAI_API_KEY).
Optional COPILOT_AI_MODEL. The model uses the same read-only tools; any failure falls back to the keyless engine.

## Tests
- RAILWAY_VOLUME_MOUNT_PATH=<dir with darcy.db> npx tsx scripts/copilot-selftest.ts --far
  (conversation bank + checks every FAR summary phrase against the live eCFR text)
- npx tsx scripts/mcp-smoketest.ts http://localhost:3001/mcp
