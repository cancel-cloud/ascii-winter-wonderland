# Alpine attractions and reviewable animation studies

User-directed design, local-only implementation. No push or homelab changes.

- Three independent, manually triggered ASCII Canvas studies: villagers making snowmen, rare Yeti, five fireworks variants. Keep previews running for user review before integrating their artwork.
- Root implements a small distant train along a mountain shelf, emerging from tunnels; saved interval and enable switch, manual trigger.
- Santa can drop a visible parcel, falling onto safe snowy ground; occasional ASCII sparkles for 15 minutes after landing.
- Center the settings panel, keep the backdrop clear, group persistent attraction controls and manual fun buttons. Remove H keyboard binding and expose an explicit house-light toggle button.
- Persist schedules, timezone and switches in existing settings.json on Docker /data. Server coordinates events across viewers, independent of reloads. Persist schedule receipts separately to avoid duplicate midnight shows on restart.
- Every midnight: short fireworks if display active. January 1 midnight: grand fireworks and centered HAPPY NEW YEAR through 00:30, also visible on late join. Scheduling follows saved installation timezone, independent of displayed time override.
- Test validation, migration/restart persistence, scheduler boundaries/viewer presence/duplicate prevention, event lifetime. Run npm test, local production Docker build, browser checks at 1080p/4K and settings on a narrow screen. Each prototype gets separate screenshot evidence and a live manual preview.
