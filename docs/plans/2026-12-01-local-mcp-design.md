# Local MCP winter controls

Approved by Lukas on 1 December 2026. Local prototype only: no push, production change or homelab tests.

Use an opt-in authenticated HTTP MCP endpoint in the existing Node container. Default installs keep it disabled. Reuse the serialized atomic settings writer, adding backward-compatible moon and house-light preferences. MCP controls use percentages; the settings API retains its existing internal units.

Offer read state, update settings, and bounded temporary event tools: skater on the overlook lake, one/two Santa crossings, local ASCII portrait flyby and an ASCII text banner. Event state is process-local, bounded, expires, and never modifies saved settings. Browsers poll enabled event state; reconnecting displays see only currently active events. Motion pause freezes animations; temporary events still expire by wall clock and never replay after restart.

Protect MCP with an explicit token, origin/host checks and no permissive CORS. Keep tokens out of URLs, QR codes and browser storage. A hidden /connect page explains Codex configuration and offers an optional QR link to these instructions; a first-visit hint is small, dismissible and restricted to MCP-enabled installations. This is not a ChatGPT mobile connector or a public tunnel.

The supplied photo is converted locally to colored ASCII character data. The portrait file remains under ignored .local/ and is mounted read-only into the local test container. It is not embedded in source or sent to external services.

Test protocol behavior with an official MCP client, persistent settings across restart/replacement, token/origin rejection, bounded events and invalid input. Inspect actual browser rendering at 720p, 1080p and 4K. Use local Docker with an isolated settings volume. Leave the working local preview running for review.

## User clarification after the prototype

Lukas requested web/HTTP MCP only. The persistent Codex entry and local stdio adapter were removed. The connection UI now presents the HTTP endpoint and token controls; do not install client registrations automatically.
