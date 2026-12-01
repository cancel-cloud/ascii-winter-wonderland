# Local MCP Controls Implementation Plan

> Execute in this session without subagents; approval covers implementation and local verification, not publication or deployment.

**Goal:** Control the winter landscape from a local MCP client and play bounded ASCII events.

**Architecture:** Add a stateless JSON-RPC HTTP handler and a bounded event service beside the existing static/settings server. Reuse atomic settings persistence, with frontend polling and ASCII-only rendering. Enable through local Compose environment only.

**Tech Stack:** TypeScript, Node standard library, Vite, Canvas; bundled QR encoder; official MCP SDK as a local test client only.

1. Add server integration tests in tests/mcp.test.mjs for disabled-by-default behavior, authentication, protocol initialization/discovery, validated percentage controls, atomic persistence and bounded events. Run against compiled code and confirm new tests fail before implementation.
2. Add backward-compatible settings fields in src/settings.ts. Add MCP protocol/event handling in mcp.ts and route it from server.ts. Update tsconfig.server.json and Dockerfile to compile/copy server modules. Retain the existing serialized settings writer.
3. Add src/events.ts browser polling/rendering and local portrait loading through event payloads. Update src/main.ts for moon modes, separate house lights and overlays. Extend controls/index.html for new persistent preferences. Test migration defaults.
4. Add a hidden connection page and optional first-visit hint, QR for the instructions URL only, and local compose.mcp.local.yaml with loopback binding, token file and separate settings volume. Generate the private portrait asset locally from the supplied image.
5. Run npm test, Docker build/start and official MCP client discovery/calls. Verify enabled and disabled container behavior and settings across replacement. Inspect browser screenshots, pause/expiry, lake placement, colored portrait and UI at several resolutions. Refine rendering where necessary.
6. Document local setup, tool arguments, token handling, connection limitations and measured verification in README.md/QA.md. Commit locally on a feature branch; do not push or contact production. Keep the local Docker preview available for user review.
