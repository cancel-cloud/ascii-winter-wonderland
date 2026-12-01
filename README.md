# ASCII Winter Wonderland

A living winter landscape for your TV, drawn entirely with colored ASCII characters. Self-host it on your homelab, open it in a browser, and leave it running.

![Mountain overlook and lakeside village](previews/overlook-1080p.png)

- Three scenes: an Alpine valley, a Christmas village, and a mountain overlook above a frozen lake.
- Snowfall, drifting smoke, twinkling lights, auroras, and a gradual local day/night cycle.
- Trains, snowman builders, Yeti sightings, Santa deliveries, and up to 25 ice skaters.
- Midnight fireworks and a larger New Year celebration.
- 1080p and 4K support, fullscreen, hidden controls, and saved settings.

No audio, external assets, or cloud services required.

## Run with Docker

```sh
git clone https://github.com/cancel-cloud/ascii-winter-wonderland.git
cd ascii-winter-wonderland
docker compose up -d --build
```

Open **`http://YOUR-SERVER-IP:8080`** on your TV. Change the host port in `compose.yaml` if needed.

## Deploy with Portainer

Create a **Git repository stack** using:

| Setting | Value |
| --- | --- |
| Repository | `https://github.com/cancel-cloud/ascii-winter-wonderland` |
| Reference | `refs/heads/deploy` |
| Compose file | `compose.gitops.yaml` |
| Optional stack variable | `WINTER_BIND=8080` to choose the host port |

Enable GitOps polling at **1 minute** for automatic updates. CI promotes successful builds from `main` to `deploy`; Portainer then builds the image on your server and replaces the container.

Keep the existing port binding and settings volume when updating an existing installation. Refresh the TV page after deployment to load the new version.

## Controls

The landscape has no permanent toolbar. Press **OK/Select** on your remote, or **S / Enter** on a keyboard, to open settings.

| Input | Action |
| --- | --- |
| Remote Up / Down | Move between controls |
| Remote Left / Right | Adjust the selected setting |
| Remote Back / keyboard Esc | Close settings |
| Keyboard F / double-click | Toggle fullscreen |
| Keyboard Space | Pause or resume animation |

Moving the mouse reveals a settings button. On touch screens, long-press the landscape. If your TV browser reserves the remote buttons, open **`http://YOUR-SERVER-IP:8080/settings`** on your phone instead.

Settings control the scenery, snowfall, brightness, Christmas lights, house lighting, time of day, and animation speed. **Life in the valley** controls schedules and skater count; **Just for fun** triggers individual events. Some extra controls require the optional MCP setup below.

Check the **schedule timezone** for your location; it defaults to `Europe/Berlin`. The schedule clock is independent of the displayed time-of-day preset.

## Saved settings and updates

All screens share settings stored in the Docker volume **`winter-wonderland-settings`**. They survive image rebuilds, container replacement, and upgrades. Keep this volume; deleting it deletes your preferences.

For a manual Docker update:

```sh
git pull
docker compose up -d --build
```

Portainer GitOps installations update automatically when polling is enabled. Back up the settings volume with your other homelab data.

## Optional coding-agent control

Enable the private HTTP MCP endpoint to let a local coding agent change the weather, lighting and schedules, or trigger events. The agent must be able to reach your server's network.

See [MCP setup and usage](docs/agent-control.md). MCP is disabled by default and does not install an agent connection automatically.

## Development

Built with TypeScript, Vite, HTML Canvas and a small Node.js server.

```sh
npm ci
npm run dev
npm test
```

## License

[MIT](LICENSE). Built for winter 2026/2027.
