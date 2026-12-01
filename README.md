# ASCII Winter Wonderland

A silent, living winter landscape drawn entirely with individually colored ASCII characters. Snow, smoke, stars, changing wind, occasional deer, meteors, auroras and a rare sleigh bring the scene to life. No images, remote fonts, audio, analytics or runtime npm dependencies.

![Moonlit alpine valley](previews/moonlit-1080p.png)

Choose **Alpine valley**, **Christmas village**, or **Scenery 4 · Mountain overlook**. The overlook looks down from a snowy ridge at an irregular lakeside settlement: clustered chalets, winding lanes, a church with a bell tower, a small Christmas market, and warm lights reflected across frozen water. Steep mountains and forests enclose the lake. House positions, roof sizes and roof pitches vary with the landscape seed. Five open-front market kiosks have separate canopies, counters and clear paths. The lake stays open and free of decorative islands. Firs use opaque, connected silhouettes and distinct snow-covered branches.

![Christmas village](previews/christmas-1080p.png)

![Mountain overlook and lakeside village](previews/overlook-1080p.png)

## Quick start

```sh
git clone https://github.com/cancel-cloud/ascii-winter-wonderland.git
cd ascii-winter-wonderland
docker compose up -d --build
```

Open `http://YOUR-SERVER-IP:8080` on the TV. Change the host side of the port mapping if 8080 is occupied. The application uses a lightweight Node.js static server and a small settings API, both using only Node's standard library. Everything runs in one unprivileged container on port 8080.

## TV remote controls

There is no permanent toolbar. Press **OK/Select** to open the centered settings page. The backdrop stays clear and changes update the landscape immediately.

| Remote button | Action |
| --- | --- |
| OK / Select | Open settings |
| Up / Down | Move to the previous / next setting |
| Left / Right | Adjust a slider or choose a scene/time preset |
| Back / Return | Close settings |

Samsung/Tizen and common browser Back key codes are handled. Physical remote behavior still depends on the TV browser forwarding keys to the page. If it reserves those keys, use the phone controller below. A pointer remote or mouse reveals a small settings button in the top-left corner; it fades away after three seconds. Touch screens support a long press.

Keyboard shortcuts remain available: **S** or **Enter** for settings, **F** for fullscreen, **Space** to pause, **Esc** to close settings. Double-click toggles fullscreen. Browser fullscreen requires browser support and a user gesture; kiosk mode is another option.

## Sliders and phone control

Sliders control snowfall (0–200%), brightness (15–120%), Christmas lights (0–200%) and animation speed (0–100%, including Still). Scene and lighting presets work with left/right remote buttons. More options includes character detail, the landscape seed, sleigh visits, screen shifting and fullscreen.

Open `http://YOUR-SERVER-IP:8080/settings` on a phone or another computer. The controller changes the same saved settings as the television. Other open screens pick up changes within approximately four seconds. Each TV still uses its own local clock when Follow local time is selected.

The Christmas lights slider controls tree decorations, festive garlands and roof lights. The normal 100% setting has a stronger luminous core; 100–200% adds extra glow without changing your saved base preference. Bright ASCII cores give them a warm glow. Distant village bulbs use compact points so they do not cover roofs or resemble floating rings, while individual bulbs blink on staggered 4.8–8 second cycles. The tall centerpiece tree has larger, saturated gold, ruby, emerald and ice-blue bulbs with rolling 3.8–6.6 second twinkle waves. The tree-top star and lanterns remain steadier; Still mode and pause freeze the light animation. The motion slider displays Paused when locally paused; adjusting it resumes animation. Everyday cabin windows and lanterns keep their warm glow even when Christmas decorations are turned off.

## Scheduled life in the valley

The centered **Life in the valley** settings section enables/disables visits and saves train, builder and Yeti intervals. Intervals run on clock-aligned boundaries (for example 15 minutes means :00/:15/:30/:45), with no replay of missed visits. Only an actively polling display counts as a viewer; hidden tabs stop polling. A phone open on the landscape/controller also counts as a viewer. The default schedule timezone is **Europe/Berlin**; change it to your installation's IANA timezone. Scheduling is independent of the landscape's time-of-day override and animation speed.

Each midnight, an open display gets a 15-second fireworks show in staggered waves. On January 1 it gets a 15-minute grand celebration with continuous launches every 0.48–0.86 seconds and alternating density, and a larger **HAPPY NEW YEAR** sky message flies in from the left over 12 seconds, holds centered, then flies out to the right during the final 12 seconds before 00:30. Opening the display during that half hour still shows the greeting until the original deadline. Schedule receipts in `/data/schedule.json` prevent duplicate midnight shows after reload/restart.

The distant Alpine train travels along a mountain shelf. Snowman builders and gifts use open snow patches checked against generated buildings, firs and water; the Yeti hides behind a foreground fir. A scene/seed with no suitable patch omits that character rather than drawing it on a roof or in water. Manual attraction buttons override automatic enable switches. **Toggle house lights** is an explicit button, with no H keyboard shortcut; windows fade independently.

Santa's single flyby delivers a gift when gift delivery is enabled. The parcel visibly falls to snow, sparkles occasionally, and remains for **15 minutes after landing**. The dedicated gift-delivery button always requests a delivery. Seasonal visits run every 30 minutes while a display is open. Gifts and other temporary attractions expire by wall clock and clear on container restart; their configuration survives upgrades.

For actual in-scene scale and tree occlusion, open `/?review=villagers` or `/?review=yeti`. These review pages open paused at a visible pose; Replay, Pause and a timeline let you inspect the complete sequence. They do not save preferences or send events to other displays. Villagers use small rear-view winter coats and hats rather than cartoon faces; their open foreground patch is checked against terrain. The Yeti keeps its original artwork and can emerge behind the left fir or the giant bottom-right fir, walking inward from the right. Snowman visits choose among the original patch, left clearing, front-center snow, right lakeshore, and a larger close-foreground scene when those areas are clear for the current landscape seed. Each visit keeps its chosen location. The villagers leave after 24 seconds; the finished snowman then remains alone for 80% of the saved builder interval (an 8-minute interval gives 6 minutes 24 seconds alone). The interval is captured when the visit starts. It then collapses from head to torso to base into opaque loose snow over five seconds. The pile shrinks into the ground without alpha fading. The Life in the valley settings section shows the calculated standing time and the 80% rule. The review’s Finished snowman alone and Preview collapse buttons skip directly to those states. The review page’s Spawn location selector and Next location button inspect every available spot.

For skating in the actual scene, open `/?review=skaters`: select Mixed crowd or one of twenty varied routes, choose 1–25 skaters, show the route guide, replay or seek. Normal visits mix individually seeded routes, speeds, directions and phases across most of the ice. Leaning, limb strokes and scarf movement animate independently. Whole moving silhouettes are fitted to the irregular lake boundary. Saved Skaters per visit (1–25) controls the settings button and keyboard K; MCP can supply an explicit count. Character styling is provisional while three separate studies under prototypes/people-styles await selection.

For enlarged local animation studies, serve `prototypes/villagers`, `prototypes/yeti` or `prototypes/fireworks` with a local static server. Each provides manual playback controls and an optional terrain guide; the studies deliberately enlarge figures for review.

## Settings that survive upgrades

Settings live in `/data/settings.json` in the named Docker volume **`winter-wonderland-settings`**. All browsers share this installation's preferences. Saves are debounced, validated and written atomically; the panel confirms when the server has saved them. A browser cache provides recovery while the service is temporarily unavailable, and the panel reports unsaved changes instead of claiming they reached the stack.

To upgrade:

```sh
git pull
docker compose up -d --build
```

Normal image rebuilds, container replacements, stack redeployments and host reboots retain the volume. Keep the named volume when upgrading; removing it (including `docker compose down -v`) removes the saved configuration. Its explicit name also keeps it stable if the Compose project or Portainer stack is renamed. Use a different volume name if you intentionally want a separate installation.

Old browser-only preferences are imported on the first visit to an unconfigured installation. An older TV browser can also import them while the server still has untouched defaults. Once shared settings have been customized, those server settings take precedence. New application versions fill in newly introduced options while retaining existing values. The file has a schema version, and a newer/incompatible file is preserved rather than silently reset.

Optional stack environment variables provide **initial defaults**, used before preferences are saved:

```yaml
environment:
  WINTER_SCENE: christmas
  WINTER_SNOW: "0.8"
  WINTER_BRIGHTNESS: "85"
  WINTER_CHRISTMAS_LIGHTS: "0.7"
```

Existing saved settings win over new environment defaults during upgrades. The volume can be backed up using Portainer's volume tools, or copy `/data/settings.json` out of the container. Only one running application container should write to a given settings volume.

## Portainer on Debian (Docker Standalone)

Build the image on the **same Docker endpoint** managed by Portainer:

```sh
cd /opt/ascii-winter-wonderland
docker build -t winter-wonderland:local .
```

In **Stacks → Add stack → Web editor**, paste `compose.portainer.yaml`. Keep “Always pull the image” disabled because this image is local. The file includes the persistent settings volume. The web editor does not receive a local source build context.

For an update, rebuild the image, then redeploy/recreate the stack with pulling disabled and the existing volume retained. If the build and Portainer use different Docker endpoints, transfer the image with `docker save` / `docker load` or use your own registry. This configuration targets Docker Standalone, not Swarm.

### Automatic deployment with small changes

Portainer can poll the CI-approved **deploy** branch. On each push to `main`, GitHub runs the application tests, Docker smoke test and settings-volume replacement test. Only after all checks pass does it advance `deploy` to that exact commit. Failed checks leave the running version unchanged.

In Portainer, deploy a **Git repository** stack using this repository, reference `refs/heads/deploy`, and Compose path `compose.gitops.yaml`. Enable GitOps polling at `1m`; leave force redeployment off. Set the stack environment variable `WINTER_BIND` if you want a custom binding, for example `38635` for that host port. The default is 8080. No GitHub or Portainer credentials need to be committed or shared between the two services: Portainer reads the public repository over outbound HTTPS.

The GitOps Compose file builds on your Docker host (`build: .`, `pull_policy: build`) rather than relying on a registry. Each approved source change rebuilds with Docker's cache and replaces the container, retaining `winter-wonderland-settings`. Allow the CI duration, up to one polling interval and the build time for updates. An already-open TV page needs a refresh to load the new artwork code.

To migrate an existing web-editor stack, retain its named settings volume and port binding, then recreate the stack from Git. Export the old Compose file first for rollback. To pause automatic updates, disable GitOps polling in Portainer. Self-hosted installations can continue using the existing manual Compose files.

The container runs as the unprivileged `node` user with a read-only root filesystem, dropped Linux capabilities, bounded logs, a health check and a writable data volume. No cloud services are required.

## Optional private HTTP MCP controls

This feature is opt-in. The regular Compose/Portainer configuration does **not** enable MCP. Test changes in local Docker before publishing: pushing to `main` can automatically deploy production. The MCP preview uses a separate container and settings volume.

Prepare private local files, then start the isolated preview:

```sh
node scripts/prepare-local-mcp.mjs
docker compose -p winter-mcp-local -f compose.mcp.local.yaml up -d --build
```

Open `http://127.0.0.1:4180/`; connection instructions are at `/connect`. The preview binds to loopback and uses **winter-wonderland-mcp-local-settings**, a separate Docker volume. It never uses the production settings volume. Docker may need time to start on the first command. Existing local tokens and portraits are preserved by the preparation script.

The MCP server lives inside the same container at `/mcp`. It uses bearer authentication and the JSON-response form of Streamable HTTP, negotiating MCP versions through `2025-11-25`. It supports initialization, ping, tool discovery and calls; it does not offer a long-lived SSE stream. Host and Origin checks apply when enabled. The Node runtime still uses only the standard library; the QR encoder is bundled at build time and requires no external service.

This is an **HTTP MCP server only**. It does not install or persist a Codex connection. Connect your chosen HTTP MCP client explicitly to `http://127.0.0.1:4180/mcp` with `Authorization: Bearer <your token>` when wanted. The token can be revealed/copied on `/connect`. No persistent Codex registration or stdio adapter is created.

### Enable MCP on a private GitOps/Portainer installation

The GitOps Compose file accepts installation-specific stack variables. Keep them unset for the standard MCP-disabled deployment. To opt in on your private server, set `WINTER_MCP_ENABLED=true`, `WINTER_MCP_HOSTS` to a comma-separated list containing the hostname/IP used by your browsers and agent (plus localhost for health checks), and `WINTER_MCP_TOKEN_FILE` to a private token file readable by the container's `node` user. A token must contain at least 32 characters. Optionally set `WINTER_PORTRAIT_FILE` to a private ASCII portrait JSON file.

For example, files at `/data/mcp-token` and `/data/ascii-portrait.json` live in the existing named settings volume and survive image/stack upgrades. Provision them privately with owner UID/GID 1000 and mode 0600; do not commit them or paste the token into Compose. Portainer stack variables persist independently of Git updates. Keep the existing `WINTER_BIND` port mapping and settings volume when redeploying. This opt-in configuration does not create any coding-agent registration.

### Use it with a local coding agent

Start the Docker preview with the commands above. Give your coding agent this repository and ask it to use the one-shot HTTP client below. It runs on your computer, reads the token from `.local/mcp/token` in memory and calls the container’s `/mcp` endpoint. It uses Node’s standard library, performs MCP initialization and leaves your agent configuration unchanged.

```sh
# Discover available tools and their argument schemas.
node scripts/call-local-mcp.mjs list

# Read the current display settings and active events.
node scripts/call-local-mcp.mjs get_winter_state

# Apply percentages and choose a scene/time.
node scripts/call-local-mcp.mjs set_winter_settings '{"scene":"overlook","christmasLightsPercent":200,"snowPercent":30,"timeOfDay":"21:30"}'

# Add two skaters for a minute, then request two Santa crossings.
node scripts/call-local-mcp.mjs skate_on_lake '{"count":2,"durationSeconds":60}'
node scripts/call-local-mcp.mjs santa_flyby '{"passes":2}'

# Trigger a scheduled attraction now, independent of its automatic enable switch.
node scripts/call-local-mcp.mjs trigger_winter_attraction '{"attraction":"train"}'
node scripts/call-local-mcp.mjs trigger_winter_attraction '{"attraction":"fireworks","grand":true}'

# Fly a message or the locally mounted portrait, then clear temporary events.
node scripts/call-local-mcp.mjs sky_banner '{"text":"HAPPY WINTER","durationSeconds":25}'
node scripts/call-local-mcp.mjs fly_ascii_portrait '{"durationSeconds":25}'
node scripts/call-local-mcp.mjs clear_winter_events
```

For example, tell the agent: “Use this project’s HTTP MCP client to select Mountain overlook, set Christmas lights to 200%, and send two skaters onto the lake.” The agent should discover the tool schemas first, make only the requested calls and report tool errors rather than silently switching scenery or changing other settings. Arguments use **30, 100, 200** for percentages, not 0.3, 1, 2.

If the display is on a different reachable machine, set `WINTER_MCP_URL` to its `/mcp` address and `WINTER_MCP_TOKEN_FILE` to a local file containing that installation’s token. For a LAN deployment, deliberately configure the container binding and `WINTER_MCP_HOSTS` to include the hostname or IP used by the client. The loopback-only preview cannot be reached from your TV or phone. The requests originate from the agent’s computer; a cloud-hosted agent does not acquire access to your private network through the QR code.

An agent with native HTTP MCP support can instead connect explicitly to the same endpoint with a bearer header. The helper is an ordinary one-shot HTTP client, not a server, stdio transport adapter, or Codex installer. Neither method changes `~/.codex/config.toml`.

### Buttons, keyboard and token

Press **S** or **Enter** to open settings, then use **Just for fun · play something now**. Train, snowman builders, Yeti, gift delivery, fireworks and the explicit house-light toggle work without enabling MCP. On an MCP-enabled installation, additional buttons are available. Buttons trigger an ice skater, Santa once/twice, the local portrait, your sky message, or clearing all temporary effects. Skating requires Mountain overlook; an unavailable action reports its reason. The buttons use the same validated HTTP MCP tools as other clients.

| PC key | Action |
| --- | --- |
| **S** / **Enter** | Open settings. |
| **Esc** | Close settings. |
| **F** | Toggle fullscreen. |
| **Space** | Pause/resume scene movement. |
| **K** | One ice skater for 60 seconds; requires Mountain overlook. |
| **J** / **Shift+J** | Santa crosses once / twice, led by his reindeer. |
| **P** | Fly the locally mounted ASCII portrait. |
| **B** | Fly the message entered in settings; default HAPPY WINTER. |
| **X** | Clear temporary effects without changing preferences. |
| **M** | Cycle sunlit moon, dark disk and hidden moon. |

Event shortcuts work with the settings menu closed and ignore text fields, Ctrl/Command/Alt combinations and held-key repeats. On a TV remote, use Up/Down to move, Left/Right to adjust, OK to activate and Back to close. House-light and moon settings are also available under **More options**.

For this single-person local installation, **MCP connection → Show MCP token** in the menu and **Show MCP token** on `/connect` reveal the token on demand, with a copy button. Closing the settings dialog hides and clears the displayed value. The token is not put into URLs, QR codes, browser storage, source or logs. `/api/control-token` is available only when MCP is enabled, uses no-store responses and the existing Host/Origin checks. This intentionally allows the trusted local display to reveal its own token; the normal MCP endpoint still requires bearer authentication. MCP-disabled installations retain the local attraction controls but do not expose the token endpoint or MCP tools.

| Tool | Arguments / behavior |
| --- | --- |
| `get_winter_state` | Current preferences in percentages, active events and portrait availability. |
| `set_winter_settings` | Any supplied `snowPercent` 0–200, `brightnessPercent` 15–120, `christmasLightsPercent` 0–200, `animationPercent` 0–100, `houseLightsPercent` 0–100, `moon` = `lit`/`dark`/`off`, `scene`, or `timeOfDay` = `local`, `HH:MM`, or numeric hour 0–24. Also accepts `trainEnabled`, `trainMinutes`, `villagersEnabled`, `villagersMinutes`, `yetiEnabled`, `yetiMinutes`, `giftsEnabled`, `fireworksEnabled`, `skaterCount` 1–25, and `scheduleTimezone`. Intervals are integer minutes 1–240. Saves only supplied values. |
| `skate_on_lake` | `count` 1–25 (defaults to saved `skaterCount`), `durationSeconds` 10–120. Requires `overlook`; does not switch scenery automatically. |
| `santa_flyby` | `passes` 1 or 2. Bypasses the rare automatic visit schedule. |
| `fly_ascii_portrait` | `durationSeconds` 10–60; uses the locally mounted ASCII asset. |
| `sky_banner` | `text`: 1–48 printable ASCII characters; `durationSeconds` 10–60. |
| `trigger_winter_attraction` | `attraction`: `train`, `gift`, `villagers`, `yeti` or `fireworks`; optional `grand: true` for the larger fireworks show, and `variant` 0–4 for a specific firework style. Standard show: 15 seconds. Grand: 15 minutes with a large greeting that flies in and holds. |
| `clear_winter_events` | Clears temporary effects without changing saved preferences. |

Example settings: `{"christmasLightsPercent":200,"snowPercent":30,"timeOfDay":"21:30","moon":"dark","houseLightsPercent":0}`. House lighting changes use independently delayed short fades, taking about four seconds across the village, rather than switching every window simultaneously. Turning off house lighting removes window illumination, window pools and their lake reflections while preserving festive lights and outdoor lanterns. A dark moon retains a dim disk; `off` removes it. Unlit modes suppress its ice highlights. Preferences survive restarts and are reflected in the TV controls; connected MCP-enabled displays normally pick up changes within about a second.

Events are bounded to eight active entries, expire by wall clock, and are not saved. Restarting the container clears them. Motion pause freezes their movement but does not stop expiry. Skaters are restricted to the lake; other scenery simply does not draw them. No tool uploads files, fetches arbitrary URLs, runs commands or accepts arbitrary code.

Custom photos, their converted character/color data, tokens, local MCP client test dependencies and QA screenshots stay under ignored `.local/`. They are excluded from Git and Docker build context. The image mounts its local ASCII portrait read-only rather than baking it into the image. `prepare-local-mcp.mjs` creates an anonymous ASCII placeholder only when no portrait exists. A portrait JSON object has `lines` (at most 36 printable ASCII rows, up to 72 columns each) and `colors` (one `#rrggbb` color per character).

A small first-visit hint offers a QR link to `/connect`, dismisses automatically and never contains a token. The QR opens instructions; it does **not** connect ChatGPT mobile voice mode or make your home network publicly accessible. A localhost QR cannot be opened from another device. LAN access would require deliberately changing the loopback binding and allowed hosts; no public tunnel is part of this prototype.

To stop the preview while preserving its test settings:

```sh
docker compose -p winter-mcp-local -f compose.mcp.local.yaml down
```

## Local development

Node.js 22.12+ is recommended.

```sh
npm ci
npm run dev
```

This starts Vite and the settings service, with the API proxied to port 8081. Local preferences are stored in the ignored `.data/` directory. For a production build:

```sh
npm run build
npm start
```

The production server listens on 8080. `PORT`, `DATA_DIR` and `STATIC_DIR` can override the port, settings directory and static asset directory. A static-only host can display the artwork, but installation-wide saved settings require the settings service.

```sh
npm test
```

Tests cover persistence across restarts/upgrades, older settings, concurrent controllers, validation and corrupt/newer file protection. CI also builds Docker and checks settings across container replacement with a persistent volume.

## Rendering and lighting

The full moon has a bright, softly sunlit face, a cooler limb, and shaded craters. Its light and halo are also made of ASCII characters.

The fixed 16:9 composition supports 1080p and 4K, with letterboxing on other shapes. Drawing resolution follows device pixel ratio and is capped at 3840×2160. Character detail selects 240, 340 or 440 columns. Static scenery and text-only light glows are cached (at most 96 glow stamps), effects are bounded, animation is capped at 30 fps, hidden tabs skip drawing, and Still/paused scenes avoid identical repaints.

Local lighting follows a gradual artistic winter timetable: sunrise around 07:00, sunset around 17:00, then blue hour and moonlight. It is not location-based astronomy. Check the TV's clock/timezone or choose a fixed preset.

Rare events follow unpaused scene time: the first deer appears around 1m35s, aurora around 2m50s, meteor around 3m, and sleigh around 15m50s. They repeat on different schedules; sky events fade in daylight. Slower animation stretches these times.

Screen shifting moves the scene a fraction of a character over several minutes. It mitigates static pixels but cannot guarantee protection against OLED burn-in; retain the TV's normal panel protection.

Append `?preview` for console-only visual QA helpers:

```js
winterPreview.setHour(0)
winterPreview.setTime(270)
winterPreview.stats()
```

See [QA.md](QA.md) for verification and `previews/` for screenshots.

## License

MIT. Use, modify and self-host the project. See [LICENSE](LICENSE).
