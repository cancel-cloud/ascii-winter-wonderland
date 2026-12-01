# Fireworks local preview

Run `python3 -m http.server 4185 --bind 127.0.0.1 --directory prototypes/fireworks` from the repository root, then open http://127.0.0.1:4185/.

The preview imports a compiled copy of the exact production renderer. After editing `src/fireworks-animation.ts` or `src/newyear-banner.ts`, regenerate the copy from the repository root:

```sh
./node_modules/.bin/tsc src/fireworks-animation.ts src/newyear-banner.ts --target ES2022 --module ES2022 --outDir prototypes/fireworks --skipLibCheck --moduleResolution bundler
```

The timeline runs at real-time speed. The slider and jump buttons let you inspect any point in the fifteen-minute grand show; the individual variants and nightly celebration last fifteen seconds.
