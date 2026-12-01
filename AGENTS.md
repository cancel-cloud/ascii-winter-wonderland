# Project instructions

## Test locally before deployment

- Develop and test with Docker on this Mac. Do not use the homelab as a development or test environment.
- Docker is either already running or starts on the first Docker command. Try the command and allow startup time before concluding the daemon is unavailable.
- Run application tests with `npm test`, then build and smoke-test the production container locally when application or deployment behavior changes.
- Use a separate local test volume for settings. Never attach tests to the production settings volume or modify production settings for QA.
- Validate changes locally before pushing to `main`: successful CI advances `deploy`, which Portainer polls every minute and automatically rebuilds/redeploys on the homelab. A push to `main` can therefore cause a production deployment.
- Use the homelab only for deliberate production deployments and bounded post-deployment checks, after local verification. Do not iterate or experiment there.

## Portainer connection details

- Read `.local/portainer/AGENTS.md` for this installation's private connection details and credential location, when present.
- `.local/` is local-only and excluded from Git and Docker build contexts. Never publish its contents or include credentials in logs, screenshots, commits or documentation.
- Preserve the production port mapping and the named settings volume during upgrades. Deployment source is the CI-approved `deploy` branch using `compose.gitops.yaml`.

## Project context

- ASCII Winter Wonderland was built and completed on 30 November 2026 for winter 2026/2027.
- Keep code, tests, technical documentation and QA artifacts in this repository. Personal OS holds the project overview and enabled repository bridge.

## Local MCP prototype

- MCP is opt-in. Test it using the separate local Docker preview. Do not push or deploy to the homelab as a substitute for local testing; publishing and production deployment require the user’s authorization.
- Lukas explicitly permits revealing/copying the local MCP token in the single-user settings and connection page. Keep it out of Git, logs, URLs, QR codes and browser storage. This permission does not apply to the separate Portainer API credential.
- Manual event buttons and PC shortcuts are documented in README.md; they use the same validated MCP tools as HTTP MCP clients.

- Web/HTTP MCP only: do not add persistent Codex registrations or stdio adapters. Lukas explicitly requested their removal. The connection page should show the HTTP endpoint and token controls only.
