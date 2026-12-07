# Verification record

Local checks on 30 November 2026 used automated headed Chrome. Browser key events approximate a TV remote; physical remote behavior and a physical-TV endurance run remain unverified.

## Local coding-agent HTTP client

Added `scripts/call-local-mcp.mjs` as an explicit one-shot HTTP client, using only Node's standard library. The client negotiates the MCP protocol, discovers tool schemas, reads its token from a local file, reports tool errors with a nonzero exit status and installs no persistent agent configuration. The README documents complete local setup, command examples, percentage units, PC/TV controls and private-network access requirements.

All twelve tests pass, including the new client integration test against a separate temporary server. It verifies tool discovery, a 30% light-setting update, readback and rejection of an invalid snowfall value without changing the saved setting. Existing local Docker/browser verification above covers the application image and animations.

## HTTP-only MCP and animation refinements (1 December 2026)

Removed the persistent `winter-wonderland-local` Codex registration, its stdio adapter and launch script at Lukas's request. The connection UI and README now describe an HTTP MCP endpoint only. Registration absence was checked with the Codex CLI; no homelab changes were made.

Rebuilt Santa with two left-facing side-profile reindeer, antlers, animated legs, harnesses, red nose, seated Santa, sleigh and runners. Both manual and automatic visits now use the same right-to-left drawing, with the reindeer leading. Raised the path above the moon. A live 720p trace placed the lead nose at x=977.97 and Santa at x=1105.97; the nose moved left to x=868.47 one second later. Inspected 720p and 1080p screenshots.

Banner glyphs and spacing are 1.4 times the landscape character size, retaining individually colored ASCII rendering. The live browser reported an 8.78431px banner font against the 6.27451px landscape font.

House lighting now uses per-house delayed smooth fades of up to about 4.3 seconds, applied consistently to windows, their pools and lake reflections. Removed baked-in warm window pixels so fading can reach fully unlit frames without a sudden switch. A mid-transition browser sample contained simultaneously bright, fading and unlit houses; all reached zero, then a later on-transition reached one. A settings transition also completed with the scene paused. A unit test verifies that reversal preserves current per-house brightness without a flash. Startup controls wait for loaded preferences, and older polling responses cannot override newer revisions.

All eleven integration/animation tests pass. Builds and browser checks used local Docker only. The HTTP endpoint, token reveal and manual controls remain available; no persistent client configuration is installed.

## Manual local controls and token display (1 December 2026)

Added the MCP-enabled settings section Just for fun with event buttons and keyboard shortcuts K/J/Shift+J/P/B/X/M/H. Headed Chrome confirmed the buttons schedule a skater, two Santa crossings, portrait and custom banner; keyboard controls schedule all five variants, clear effects, cycle the moon twice in quick succession and toggle house lights. Typing in the sky-message field did not trigger a portrait. The same validated MCP tools back both interfaces.

Token display is now an intentional single-person local feature, authorized by Lukas. The local MCP token can be revealed/copied from the menu or connection page; it remains absent from Git, URLs, QR codes and browser storage. A ninth integration test checks the enabled-only no-store token endpoint, rejected cross-origin access and retained bearer protection on MCP. All nine tests pass.

Browser checks verified reveal values against the server without logging them, hide/clear on dialog close, and prevention of a delayed token response re-revealing after close. Copy-handler verification used a browser clipboard stub, avoiding changes to the host clipboard. Inspected the menu at 720p. Docker was rebuilt locally; production was not contacted or deployed.

## Local MCP prototype (1.3, 1 December 2026)

Implemented and tested on the Mac's OrbStack Docker context, using a loopback-only preview and the separate `winter-wonderland-mcp-local-settings` volume. No homelab request or deployment was used for this prototype. The work remains on a local feature branch.

All eight integration tests pass: four existing persistence/migration tests plus four MCP tests covering opt-in behavior, bearer authentication, Host/Origin checks, initialization/discovery/notifications, percentage conversion, invalid-input atomicity, concurrent updates, settings restart persistence, scene-aware skating, bounded event queues, clearing and restart removal. Array-valued enums and invalid time strings are rejected.

The official MCP SDK client successfully initialized/discovered all seven tools and called the HTTP endpoint. The same client also verified the stdio-to-HTTP adapter registered for local Codex. The local adapter keeps the private token out of command arguments. The subsequent manual-controls revision adds an explicit user-authorized reveal action in the browser. A live Docker container replacement retained the complete MCP settings document, including revision 5, custom time, light settings and moon mode. The MCP-disabled container returned `enabled: false`, showed no connection hint and retained the normal hidden UI.

Inspected 720p, 1080p and 4K screenshots containing lake skaters, Santa and the local colored ASCII portrait. The supplied photo and generated character/color asset are excluded from Git and build context; the asset is a read-only mount. No raster portrait is rendered by the browser. The QR encoder is bundled; its QR contains only the local instruction-page URL, not a credential. Checked the first-visit hint, hidden connection page and custom time in settings. The connection-page favicon 404 found during inspection was fixed.

A live pause test left the skater/banner ages unchanged during pause and removed both at expiry while still paused. MCP events are wall-clock bounded and not durable. Frozen moon-region mean luminance samples were 42.89 (lit), 14.92 (dark) and 14.81 (off), with house windows/pools/reflections disabled independently of festive lights. The final 4K sample with three event types measured approximately 30.00 fps and no page errors; this is development-machine evidence, not a physical-TV guarantee.

Local screenshots and protocol/container receipts remain in `.local/mcp/qa/`. ChatGPT mobile/private-network connectivity and physical QR scanning are not claimed. A loopback QR only opens on the same computer. Codex may need its MCP connection reloaded before the newly registered tools appear in an already-open session.

## CI-gated automatic deployment

The GitHub workflow promotes `main` to `deploy` only after the existing application, Docker smoke and persistent-volume replacement tests succeed. Promotion does not run for pull requests. The promotion job alone has repository write permission. Workflow concurrency cancels superseded runs; promotion is a fast-forward push.

Validated `compose.gitops.yaml` with Docker Compose. On the homelab, migrated the web-editor stack to a Git-backed stack watching `refs/heads/deploy` every minute, with forced periodic redeployment disabled. Portainer built the source successfully using `pull_policy: build`. The replacement container became healthy, retained the existing port and named settings volume, and returned the identical settings document at revision 37. The migration required a one-time stack recreation; subsequent updates use GitOps.

## Centerpiece tree, color and motion (1.2.2)

The overlook centerpiece is now 24% of the landscape height, up from 11.2%, with a reserved crown corridor and a larger star. Its emerald foliage and gold, ruby, emerald and ice-blue ornaments use larger ASCII cores. Reduced white additive ink keeps the colored lights saturated at the 200% boost. Tree lights roll through smooth 3.8–6.6 second waves; other festive bulbs have staggered 4.8–8 second cycles. The star and lanterns stay steady.

Inspected 720p, 1080p and 4K, sunrise, daylight and blue hour, and all three scenes. At 240/340/440 columns the featured tree measured 23.5–24.3% of scene height; no tree roots were in the lake. In a live 2.3-second animation sample, 70 of 127 light stamps changed opacity by more than 0.15. Simulation time advanced normally, and a short 4K sample measured approximately 29.99 fps. The featured tree has 58 decorative glyphs at Fine density, including its star.

Local pause now displays Paused in the motion control. Adjusting that slider resumes animation; automated browser interaction verified both behaviors. All four persistence integration tests pass. Saved settings fields, defaults, schema and volume remain unchanged.

## Market and tree clarity (1.2.1)

Replaced the crowded eight-stall ring with five separated open-front kiosks. Stalls now have low snow canopies, striped awnings, posts and counters instead of closed cabin walls, house windows and smoking chimneys. Overhead strings no longer cross the market. Distant bulbs are compact luminous points, including at the 200% boost; close-up scene accents keep their larger glow.

Rebuilt firs with connected trunks, opaque silhouettes, separate snow-covered boughs and small-tree shapes. The overlook forest is drawn back-to-front, and ornaments are fitted to the new branch widths. Removed the tiny wooded lake island that looked like a stray tree.

Inspected the market and forest in 720p close-ups, then the complete view at 1080p and 4K. Runtime checks found no tree roots or building footprints in the lake at 240/340/440 columns. Checked all three scenes and the 200% boost. A short 4K sample measured approximately 29.98 fps on the development machine.

Separated layout randomness from sky/text rendering. The same buildings and trees now remain in place across sunrise, daylight and blue-hour lighting; only their lighting changes. Existing persistence tests pass, and saved settings/storage formats remain unchanged.

## Lakeside mountain overlook and stronger lights (1.2)

Rebuilt the new scene after visual review rejected a regular arrangement of houses. **Scenery 4 · Mountain overlook** now uses seeded clusters and rejection sampling around an irregular frozen lake. House footprints, roof sizes and roof pitches vary. Winding lanes connect the clusters; a church has a separate nave, steeple, illuminated belfry and cross. Eight small market stalls form a local clearing around a Christmas tree. Forested mountain flanks enclose the basin, and a close snowy ridge establishes the high viewpoint.

The lake has a clear shoreline, dark ice, cracks, a small wooded island, broken window reflections and moonlight. House-footprint checks passed for two different seeds and the 240/340/440 character densities. Changing the seed changed building placement. The earlier grid-based draft was discarded.

Lighting is stronger at the existing 100% preference and the slider now extends to 200%. Wider ASCII glints and larger luminous cores are cached as text-only stamps, with a maximum of 96 entries. The full moon now has a brighter sunlit face, shaded craters and a cooler limb. Inspected midnight, sunrise, daylight and blue hour. A short 4K sample with the 200% boost measured approximately 29.99 fps on the development machine.

The persistence integration test now saves the new `overlook` scene and a 165% lighting preference, restarts with changed environment defaults, and verifies both remain intact. Existing defaults and the saved-file schema are unchanged.

## Brighter, blinking lights (1.1.1)

Inspected brighter roof lights, tree lights, garlands, steady lanterns and warmer cabin windows in both scenes. Glow is built from individual ASCII glints and additive glyph cores rather than raster shadows. Bulbs have independent smooth dim/bright cycles of 6–13 seconds; the tree-top star and lanterns do not share those blink dips.

At two fixed scene times, 73 of 281 sampled light cores changed substantially while the others stayed steadier, verifying staggered behavior. Pause produced identical pixels. Setting festive lights to zero left only the four everyday lantern cores in the Christmas scene. A short 4K sample measured approximately 29.99 fps on the development machine. No saved setting names, defaults or storage formats changed.

## TV controls and live settings (1.1)

Verified OK/Enter opens the upper-left panel, Up/Down moves focus, Left/Right adjusts sliders and scene choices, and Esc closes it. Samsung/Tizen and common browser Back codes are handled in the same path. The normal scene retains a hidden cursor and no permanent controls; pointer movement reveals the corner settings button temporarily.

The panel's computed backdrop is fully transparent. Screenshots were inspected at 1920×1080 and 1280×720, plus a 390×844 phone controller. Opening settings leaves the landscape undimmed. Snowfall, brightness, festive lights and motion are sliders with immediate previews. In Still mode, halving brightness changed sampled canvas luminance by a ratio of 0.5003 without closing the panel.

A separate fresh browser context opened `/settings`, changed snow to 35%, brightness to 70% and festive lights to 25%, and the TV page received those exact settings within four seconds.

## Saved settings and upgrades (1.1)

`npm test` passed four integration tests covering:

- Saving settings, stopping the process, and loading the same values after restart, even with different new environment defaults.
- Loading an older settings file, adding newly introduced options, retaining existing values, and preserving unknown future fields on disk.
- Concurrent writes: one request succeeds and another receives a revision conflict; invalid and cross-origin changes cannot modify the saved document.
- Corrupt JSON and newer schema versions are preserved while startup fails clearly instead of silently resetting the configuration.

A browser migration test loaded the old browser-only shape with brightness 75%, motion 50%, snow 180%, blue-hour lighting, a custom seed and sleigh visits off. The server and the rendered TV both retained those values and supplied defaults for the new scene/light options. This was also checked against the initial untouched server defaults, so an initial deployment inspection does not prevent an old TV from migrating.

The Compose files attach the explicitly named `winter-wonderland-settings` volume at `/data`. Both pass `docker compose config --quiet`. CI builds the production image, writes settings through the API, removes/replaces its test container, and checks that the same volume retains the saved snow value.

## Live stack upgrade (1.1)

The updated image was built on the Debian Docker endpoint and deployed through Portainer while preserving the existing host port. Container inspection confirmed an unprivileged Node process, a read-only root filesystem and the read/write `winter-wonderland-settings` volume mounted at `/data`. The health check passed.

The live `/settings` page was inspected at 1080p: upper-left panel at (20,20), transparent backdrop, server-confirmed saved status, successful OK/Enter opening and no console errors in the steady-state check. Saved settings were then read before and after restarting the live application container and were identical, including their revision. CI independently passed the full Docker container-replacement persistence check.

## Christmas scene and rendering (1.1)

The second composition has a large decorated fir, star, gifts, market stalls, a chapel, festive roof lines, hanging garlands, lanterns, snowy paths and a small frozen pond. The original Alpine valley remains available. Everyday window and lantern light is separate from the adjustable Christmas decorations.

Inspected the Christmas composition at midnight, daylight and blue hour, at 1080p and 4K. A short 4K development-machine sample measured approximately 29.98 fps against the 30 fps cap. Dynamic glyph sampling contained only printable ASCII. This is not a guarantee of frame rate on every television.

The renderer caches the landscape, paints animated effects separately, uses bounded effect calculations, and avoids repeated paints in Still/paused states unless a setting or clock changes. Hidden tabs skip painting.

## Original landscape validation (1.0)

Three visual passes refined snow brightness, mountain ridges, fir branches, riverbanks and event visibility. Inspected 720p, 1080p and 4K, densities of 240/340/440 columns, and midnight/sunrise/daylight/sunset/blue-hour lighting. Local-clock lighting matched the browser clock. Inspected aurora, deer, meteor and sleigh through deterministic preview times.

The original production container was built and deployed successfully through Portainer and served a healthy browser-inspected page. Version 1.1 replaces its static Nginx runtime with the Node standard-library static server and settings API. The source, saved preferences, and runtime image remain separate so future image replacement retains settings.

## Limits

The automated Chrome environment denied fullscreen API requests with `TypeError: not granted`; the helpful fallback message was verified. Actual television fullscreen entry, long-press on a physical touch screen, and multi-day TV operation remain unverified. The lighting schedule is artistic rather than astronomical. No external fonts, images, audio, analytics or production npm packages are required.

## 2026-12-01 — Local Alpine attractions review

Local feature branch only; no push or homelab deployment.

- `npm test`: 18 passed, 0 failed. Covers legacy defaults, schedule validation/persistence, midnight timezone/viewer gating, duplicate prevention, bounded gift lifetime, local actions with MCP disabled, and HTTP MCP schedule controls.
- Production Docker image built and local service started healthy on loopback port 4180. Changed train/Yeti/fireworks settings, replaced the container with its existing separate local volume, confirmed the complete saved document matched, then restored the original values.
- Browser inspected at 1920×1080, 3840×2160 (night and sunrise), and 390×844. Centered settings fit the viewport without horizontal overflow; backdrop computes as fully transparent. House-light button toggled saved lighting; H left it unchanged. Train, gift and grand-show buttons produced their corresponding events.
- Dedicated local Docker clock simulation at January 1 midnight produced grand fireworks and the centered greeting. The pure scheduler tests also check late arrival at 00:20 and removal at 00:30. This changes only the QA process clock, never the Mac or homelab clock.
- Agents built independent manually triggered villagers, Yeti and five-variant fireworks studies under `prototypes/`; reusable renderers integrated locally. The villagers preview includes the helper carrying the head. Grand fireworks have an opening salvo, pauses and a finale. User visual review remains open.
- Ignored local evidence: `.local/work/attractions-all-1080.png`, `attractions-4k-night.png`, `attractions-4k-sunrise.png`, `settings-mobile.png`, `settings-final-1080.png`, `newyear-midnight-final.png`, and per-agent screenshots under `.local/work/{villagers,yeti,fireworks}/`.

Temporary events expire by wall clock and clear on container restart. The 15-minute parcel period was checked through its event timestamps, not by waiting 15 real minutes. Saved configuration survives restart; original hardware TV-remote behavior remains dependent on the TV browser forwarding keys. Loopback previews are reachable from this Mac, not the television.

## 2026-12-01 — Review feedback: scale, villagers and continuous celebrations

Supersedes the initial 45-second nightly / three-minute grand timing above.

- Villagers redesigned as compact bundled rear-view figures without drawn faces. Bounds reduced to 38×11 study cells. Actual placement now uses a smaller open foreground patch; Yeti artwork retained and its tree selected using emerged-pose visibility plus dry-ground checks.
- Added explicit `/?review=villagers` and `/?review=yeti` views showing the actual landscape, size and occlusion. They open paused at a visible pose; replay, pause, seek and outline controls operate only on that browser. Browser checks confirmed unchanged settings documents before/after opening both views. Inspected at 1080p and 4K.
- Fireworks source and compiled standalone preview share the same renderer. Nightly lasts 15 seconds with staggered waves. Grand lasts 900 seconds, continuously alternating low/high-density waves. Final shells finish their ascent and bloom before expiry. The fixed greeting renders above fireworks; manual grand uses a matching 900-second greeting, while automatic New Year retains its 00:30 deadline.
- `npm test`: 20 passed, 0 failed. New regression samples every 0.5 seconds of the complete timelines for default and all five selected variants: no empty output, no empty sky after initial ascent, bounded glyph work, visible final fade and zero output at expiry. Manual grand lifetime also checked server-side.
- Local production Docker image rebuilt and healthy. Headed browser verified nightly status becomes “Show finished” at 00:15, grand timeline reports 05:00/15:00 and 14:40/15:00, actor replay runs from its initial pose, and the final greeting stays centered in the real scene.
- Evidence under ignored `.local/work/`: `villagers-in-scene-final.png`, `yeti-in-scene-v2-4k.png`, `fireworks-v2-five-minutes.png`, `newyear-centered-v2.png`. The long show was sampled/seeked, not watched for 15 minutes wall clock. User artistic approval remains pending. No push or homelab changes.

## 2026-12-01 — Marked alternate locations and tighter New Year cadence

- Retained the approved original snowman spot; added left clearing, front-center, right lakeshore and close foreground candidates using the user's annotated screenshot. Default overlook exposes all five. Close foreground figures use scale 1.05 versus 0.65 at the original location; distant lakeshore figures use 0.48. Placement remains dry and clear of roofs, with foreground bough occlusion.
- Added the giant bottom-right fir as a second Yeti origin. Its movement and glyphs are mirrored inward, with enough travel to emerge beyond the wider branches. Original left placement and artwork retained. Event IDs deterministically vary normal visit locations, keeping a visit fixed across frames/displays.
- Review pages now offer Spawn location and Next location; `&spot=N` links directly to an option. Browser inspected all five snowman options and the right Yeti at 1080p, plus close foreground and right Yeti at 4K. Sampled feet across every snowman footprint stayed outside lake water.
- New Year launch intervals are 0.48–0.86 seconds through the launch phase, followed by the natural final bloom. Nightly launch timings are explicitly regression-checked against the approved sequence and were not changed. Renderer remains bounded at 16 active shells; agent sampling measured a peak 1,731 glyph calls/frame.
- `npm test`: 23 passed, 0 failed. Includes stable/varying placement selection, inward Yeti travel, maximum New Year launch interval, unchanged nightly choreography, full timeline coverage and existing persistence/auth checks. Latest local Docker build is healthy; no push or homelab deployment.
- Ignored screenshots: `.local/work/villager-spot-{0..4}.png`, `villager-near-right-4k.png`, `yeti-right-giant-fir.png`, `yeti-right-giant-fir-4k.png`. User visual review remains open.

## 2026-12-01 — Depth-dependent snowman sizing

- Increased original, left-clearing and right-lakeshore scales by exactly 10% (0.715, 0.715 and 0.528 at density 340).
- Increased front-center scale from 0.85 to 1.25, and close foreground from 1.05 to 1.55 (about 47–48% larger). The closest placement remains largest. Expanded the candidate search slightly to keep the larger footprints clear of buildings and within the frame.
- Ran application tests and rebuilt the local production Docker container. Browser inspected all five locations at 1080p; all five remain available. Evidence: `.local/work/scale-villager-{original,left-forest,front-center,right-shore,near-right}.png`. No push or homelab deployment.

## 2026-12-01 — Greeting fly-in and interval-based snowman lifetime

- New Year greeting now shares a reusable entrance renderer between the app and fireworks preview: a larger sky message flies in from the left for 12 seconds and then holds. It does not fly out. Manual show and automatic 00:30 deadlines are retained.
- Finished snowman now remains alone for 80% of the saved builder interval, after the 24-second building/departure sequence. Default eight-minute interval: 384 seconds alone, 408 seconds total. Both manual and automatic visits calculate this at event creation. Previously, the fixed 110-second event left about 86 seconds alone.
- Added Finished snowman alone review button, full-duration review timeline, duration explanation and `&finished` direct link.
- `npm test`: 25 passed, zero failed. New tests cover banner entry and stable hold, plus snowman lifetime at 1-, 8- and 15-minute intervals. Local production Docker build healthy. Browser verified fly-in/settled frames, and finished-state preview at age 30 with a 408-second timeline. Evidence: `.local/work/newyear-flying-in.png`, `newyear-arrived.png`, `snowman-alone-preview.png`.
- Local-only; no push or homelab changes.

## 2026-12-01 — Rightward text exit, snowman collapse, and deliberate skating routes

- New Year banner enters from the left, holds, and exits completely off the right during its final 12 seconds. The helper uses each event's actual deadline (900-second manual show or automatic 00:30 greeting). Fireworks study uses the same compiled helper; `?grand&at=890` previews the exit.
- Life in the valley settings now show the calculated standing duration, the 80% rule, 24-second construction and five-second collapse. Snowman's completed standing phase remains the full 80%, followed by a five-second tumble/slump/settling sequence. Default eight-minute interval now totals 413 seconds. Added a collapse review button and direct `&collapse` review link.
- Villagers sub-agent produced four skating routes: shoreline oval, closed S, figure eight, broad crescent. Integrated with event-stable selection and staggered skater phases. Actual-scene review at `/?review=skaters`; standalone overview/close-up at loopback port 4186. Guide, route/count controls, playback and timeline checked in headed browser. All four routes inspected with four skaters on the real lake.
- `npm test`: 27 passed, zero failed. New regression checks snowman falling/fading/expiry; text left entry/right exit; all four routes closing and keeping skater glyphs inside lake margins at 240/340/440 densities and 10/45/120-second durations. Local production container rebuilt and healthy.
- Browser verified settings text, watched five-second collapse, and captured all four in-scene skating paths. Agent additionally sampled 10,000 route points and full-silhouette margins; reported maximum lake metric 0.729 against allowed 0.90. Evidence: `.local/work/snowman-collapse-middle.png`, `skating-{Shoreline-oval,Gentle-S-loop,Figure-eight,Broad-arc}.png` and `.local/work/skaters/`.
- Local-only; no push, production deployment or permanent coding-agent registration.

## 2026-12-01 — Solid collapse, three people studies, and full-lake crowds

- Replaced alpha collapse with opaque, deduplicated character cells: head falls first, middle follows, base compacts and a ground pile shrinks. No alpha fade. Frozen-clock browser pixel sampling at 0.05-second intervals over the five-second collapse and one second afterward found first disappearance at age 413 and no reappearance. Earlier moving-background sampling was inconclusive; this is a bounded closest-foreground check, not a claim about every possible device.
- Completed event IDs are remembered temporarily, and event polling is serialized. Delayed responses cannot reinsert an already-completed event. Added a regression for the completion guard.
- User-requested new agent produced three independent people-style drafts at loopback port 4187 (Alpine coats, knit silhouette, gliding gesture), enlarged and approximate real scale. These remain review drafts; none selected or applied automatically.
- Villagers agent rebuilt skating around 20 varied routes and mixed crowds up to 25, with individual speed/direction/phase, continuous body lean, strides and scarf motion. Full-scene preview defaults to 25 and offers Mixed crowd plus 20 route options. Guide fitting is cached. Character art remains provisional.
- Added saved `skaterCount` 1–25 (default 8), settings slider and MCP field. K/menu uses saved count for a 90-second visit; MCP accepts explicit 1–25. Persistence across server restart and rejection of 26 are covered by regression tests.
- The first actual-glyph safety regression caught a shoreline inlet missed by the agent's corner-only checks. Agent expanded fitting to a buffered grid covering the complete moving figure; actual marks now pass all routes, densities and durations. No partial-person clipping is used.
- `npm test`: 30 passed, zero failed. Production Docker rebuilt locally. Browser verified 25-person in-scene preview, 21 selector entries (mixed + 20), count slider maximum 25, and ~60 requestAnimationFrame callbacks/sec over a two-second check while playing (the app's landscape renderer remains capped at 30 fps; this is not a TV performance guarantee).
- Evidence: `.local/work/collapse-solid-{0,1.2,2.5,4.4}.png`, `full-lake-25-skater-scene.png`, `full-lake-tests.log`, `.local/work/people-styles/final.png`, `.local/work/skaters/crowd-25.png`. Preview servers 4186 and 4187 left available for user review. No push or homelab deployment.

## 2026-12-07 — Manual MCP controls over LAN HTTP

- Reproduced `crypto.randomUUID is not a function` in the shared manual-controls transport with a regression test that provides a browser crypto object without randomUUID. The test failed before the fix.
- JSON-RPC requests now use distinct numeric correlation IDs, avoiding a secure-context-only browser API. Authentication remains unchanged. Concurrent portrait and Santa calls are covered by the regression.
- `npm test`: 31 passed, zero failed. Production Docker image built locally and ran healthy using a separate disposable settings volume.
- Headed browser on this Mac's plain LAN HTTP address confirmed `isSecureContext === false` and `typeof crypto.randomUUID === 'undefined'`. Clicking Flying portrait showed success and published one portrait event through the actual container's MCP endpoint.
- No homelab mutations, push or deployment performed for this check. Local evidence: `.local/work/http-controls-tests.log` and `.local/work/http-controls-docker.log`.
