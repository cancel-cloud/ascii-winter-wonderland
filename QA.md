# Verification record

Inspected in automated headed Chrome on 30 November 2026. These are local browser and configuration checks, not a physical television endurance test.

## Visual quality

Three visual passes improved snow brightness, mountain ridges, the branching snow on firs, icy riverbanks, cloud and aurora restraint, and event visibility. The first sleigh trajectory passed behind a summit; its final route was moved into open sky and inspected again.

Screenshots were captured and visually inspected at 1280×720, 1920×1080 and 3840×2160. The 4K screenshot preserves the complete 16:9 valley and uses a 3840×2160 canvas. Character densities of 240, 340 and 440 columns were inspected. The grid sizes are respectively 240×81, 340×115 and 440×149. A 390×844 viewport was also inspected for the hidden settings panel: no horizontal page overflow, dialog width 352px.

## Lighting

Visually inspected midnight, sunrise (06:30), daylight (12:00), sunset (17:00) and blue hour (18:30). Local-clock mode was compared directly with the browser clock and matched. The timetable is artistic, with fixed winter dawn/dusk hours; it is not location-based astronomy.

## Animations

Inspected snowfall, smoke, light variation, stars and clouds in the live scene. Jumped the scene clock to inspect aurora (270s), wildlife (115s), shooting star (181.3s) and sleigh (967s). The event previews are in `previews/`. Wind and snowfall change smoothly with scene time. Pause yielded identical canvas pixels after settling, with zero repaints during a 250ms sample. Still mode froze the scene clock.

## Controls and persistence

Opened and closed settings through keyboard and controls. Changed density, seed, snow and light; reloaded and confirmed persisted values. Restored the default seed, 340 columns, natural snow, gentle motion, 100% brightness and local-clock mode after testing. The normal scene has no visible dialog and uses a hidden cursor. Brightness changes were exercised; mobile settings were visually inspected. Long-press support is implemented but was not tested on a physical touch screen.

Fullscreen API requests were exercised by keyboard and the settings button. The automated Chrome session returned `TypeError: not granted` despite reporting fullscreen support. The app's fallback message was verified. Actual fullscreen entry on the television remains unverified.

## Rendering and performance

A short 4K sample on this development machine rendered 60 frames in 2.0015 seconds, approximately 29.98 fps, against the 30 fps cap. This is not a TV hardware benchmark or a long-duration soak test. A separate dynamic text sample detected no characters outside printable ASCII. The landscape is cached; active effects use bounded calculations rather than accumulating particles. Paused/Still scenes avoid repeated painting, and hidden documents skip drawing.

No JavaScript page errors were observed during the final interaction checks. The production page loaded only its own JavaScript and CSS assets, with no remote resource requests. An initial missing favicon request was fixed with an empty inline favicon.

## Build

TypeScript checking and the Vite production build passed. The final build consists of HTML, CSS and approximately 16 kB of JavaScript before compression. There are no production npm dependencies. The production dependency audit reported zero vulnerabilities.

## Docker and Portainer

Both `compose.yaml` and `compose.portainer.yaml` passed `docker compose config --quiet`. The Portainer file references a prebuilt local image and the README explains building it on the managed endpoint, because the web editor does not receive a local build context.

The Docker client is installed, but its configured daemon socket is unavailable. Docker image build, container startup, Nginx runtime configuration, health check and read-only filesystem operation could not be executed here. These need verification on the Debian host. Nginx is configured for one worker, port 8080, an unprivileged runtime and temporary paths under `/tmp`.
