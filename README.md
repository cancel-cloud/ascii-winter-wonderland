# ASCII Winter Wonderland

A silent alpine valley drawn entirely with individually colored ASCII characters on a Canvas. Snow, smoke, stars, cloud veils, changing wind, occasional deer, meteors, a rare aurora and a very occasional sleigh bring the landscape to life. There are no images, remote fonts, audio, analytics or runtime network dependencies.

![A moonlit alpine valley rendered entirely in ASCII](previews/moonlit-1080p.png)

Built with TypeScript, Vite and HTML Canvas. Made for a television, a quiet corner of a homelab, or any screen that needs a little winter.

## Quick start with Docker

```sh
git clone https://github.com/cancel-cloud/ascii-winter-wonderland.git
cd ascii-winter-wonderland
docker compose up -d --build
```

Visit `http://YOUR-SERVER-IP:8080`. Press **S** for the hidden settings and **F** for fullscreen. Change the host port in `compose.yaml` if 8080 is occupied. See the Portainer instructions below for Stack deployment.

## Run locally

Node.js 22.12+ is recommended.

```sh
npm ci
npm run dev
```

For an optimized production build:

```sh
npm run build
npm run preview
```

Open the address printed by Vite. The production `dist/` directory can also be served by any static web server. Opening `index.html` directly from disk does not support JavaScript modules.

## Debian / Docker Compose

Copy this directory to your Debian Docker host, for example `/opt/winter-wonderland`, then run inside it:

```sh
docker compose up -d --build
```

Open `http://YOUR-HOMELAB-IP:8080` in the television's browser. To update, replace the source files and run the same command. To stop, use `docker compose down`.

The multi-stage build compiles TypeScript with Vite, then serves the result with unprivileged Nginx on port 8080. The container has a read-only root filesystem, writable temporary RAM storage, no Linux capabilities, a health check and bounded logs. The container's timezone does not affect the scene: the clock comes from the viewing device.

## Portainer (Docker Standalone)

Portainer's Stack web editor does not receive your local build context. Build the image once on the **same Docker endpoint** that Portainer manages:

```sh
cd /opt/winter-wonderland
docker build -t winter-wonderland:local .
```

Then choose **Stacks → Add stack → Web editor**, name the stack `winter-wonderland`, paste the contents of `compose.portainer.yaml` and deploy. Keep “Always pull the image” disabled, because the image is local. This setup targets a standalone Debian Docker host, not a Swarm cluster.

After rebuilding for an update, recreate/redeploy the container with pulling disabled. If Portainer and the build use different Docker endpoints, transfer the image using `docker save` / `docker load`, or push it to your own registry and change the image reference.

If port 8080 is already occupied, change only the host side, e.g. `8081:8080`.

## TV controls

There is deliberately no startup overlay or visible toolbar.

| Control | Action |
| --- | --- |
| `S` or `Enter` | Open settings |
| `F` or double-click | Toggle fullscreen |
| `Space` | Pause / resume motion |
| `Esc` | Close settings / leave browser fullscreen |
| Press and hold for 0.85 seconds | Open settings on touch screens |

Settings include 240 / 340 / 440 character columns, brightness, motion speed, snow amount, local or fixed lighting, landscape seed, sleigh events and screen shifting. They persist in local browser storage. Reduced-motion preference initially selects Still. Settings remain usable if browser storage is unavailable. The cursor is hidden over the landscape and restored inside settings.

Set the TV browser's time and timezone correctly. Local lighting uses a gradual artistic winter timetable: dawn around 07:00, daylight, sunset around 17:00 and blue hour around 18:30. It is not an astronomical sun-position calculation and does not request location. A fixed lighting preset can keep the valley moonlit all day.

The scene always preserves its 16:9 composition. Other display shapes have letterboxing. Drawing resolution follows device pixel ratio and is capped at 3840×2160; density changes the number of characters independently. A cached landscape and a 30 fps animation ceiling limit ongoing work. Hidden browser tabs suspend painting and do not accumulate elapsed simulation time. No animation creates an ever-growing particle list.

Rare-event timing is based on unpaused scene time: the first deer appears around 1m35s, aurora around 2m50s, meteor around 3m, and sleigh around 15m50s. They repeat at different intervals. Sky events fade out in daylight. Very slow mode stretches these timings; Still freezes them. The seed changes procedural snow textures, vegetation and small terrain details while preserving the composed valley.

Use the TV's kiosk/autostart facilities if desired; browsers generally require a user gesture for fullscreen. Screen shifting moves the scene by a fraction of a character over several minutes. It is a mitigation, not a guarantee against OLED burn-in; normal TV panel protection should remain enabled.

## Visual inspection / development

Append `?preview` to expose a console-only helper:

```js
winterPreview.setHour(0)   // 0–24, without changing the saved preset
winterPreview.setTime(270) // scene seconds: aurora
winterPreview.stats()
```

Use settings to change character density. Remove `?preview` for normal operation. There is no visible preview UI. See `QA.md` for the verification record and screenshots in the `previews` folder.

## License

MIT. You can use, modify and self-host the project. See [LICENSE](LICENSE).
