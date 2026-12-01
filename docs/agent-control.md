# Control the landscape with a coding agent

The optional HTTP MCP server lets an agent change saved settings and trigger temporary events. It runs in the same container at `/mcp`, uses a bearer token, and is disabled by default. Your agent needs network access to the installation; a QR code does not give a cloud-hosted agent access to your LAN.

## Enable it in Portainer

After deploying the app, create a token in its persistent data volume:

```sh
docker exec winter-wonderland node -e "require('node:fs').writeFileSync('/data/mcp-token', require('node:crypto').randomBytes(32).toString('hex'), {mode:0o600, flag:'wx'})"
```

This creates a new token without printing it. If the file already exists, keep the existing token.

For a stack using `compose.gitops.yaml`, set these Portainer stack variables, then redeploy:

| Variable | Value |
| --- | --- |
| `WINTER_MCP_ENABLED` | `true` |
| `WINTER_MCP_HOSTS` | `localhost,127.0.0.1,[::1],YOUR-SERVER-IP` |
| `WINTER_MCP_TOKEN_FILE` | `/data/mcp-token` |

Use the hostname or IP your browser and agent actually connect to. For plain Docker Compose, add the same variables under the service's `environment` section instead.

Open **`http://YOUR-SERVER-IP:8080/connect`** to view the endpoint and reveal/copy the token. Treat this as a trusted, single-user LAN feature; keep the token out of Git and public URLs. The token stays in the settings volume across upgrades.

## Use an HTTP MCP client

Connect to **`http://YOUR-SERVER-IP:8080/mcp`** with the header:

```text
Authorization: Bearer YOUR_TOKEN
```

Discover the available tools, then ask for changes such as:

> Set Christmas lights to 150%, lower the snowfall, and send 20 skaters onto the lake.

Skaters require Mountain overlook. Settings are saved; temporary events expire and clear on container restart.

## Use the repository's one-shot client

Save the token in a private local file. From the repository directory, set:

```sh
export WINTER_MCP_URL='http://YOUR-SERVER-IP:8080/mcp'
export WINTER_MCP_TOKEN_FILE='/path/to/private/token'

node scripts/call-local-mcp.mjs list
node scripts/call-local-mcp.mjs get_winter_state
node scripts/call-local-mcp.mjs set_winter_settings '{"christmasLightsPercent":150,"snowPercent":30}'
node scripts/call-local-mcp.mjs skate_on_lake '{"count":20,"durationSeconds":90}'
```

Give a local coding agent this repository and ask it to use that client. It initializes MCP, discovers tools, and makes the requested call without adding a persistent Codex registration. Percentages use values such as `30`, `100`, and `200`.

## Local Docker preview

To try MCP on your development machine with a separate settings volume:

```sh
node scripts/prepare-local-mcp.mjs
docker compose -p winter-mcp-local -f compose.mcp.local.yaml up -d --build
```

Open **`http://127.0.0.1:4180/connect`**. This preview binds to loopback and uses its own token and data volume.
