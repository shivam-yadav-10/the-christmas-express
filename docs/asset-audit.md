# Asset Audit — 15 Dec 2026

Each file was checked against direct imports, `import.meta.glob` (art via `src/art/resolve.ts`, music via `src/audio/playlist.ts`) and `Art id` / `artId` usage in `src/`.

## Unused → added to `.gitignore`
| Asset (all sizes, .avif + .webp) | Note |
|---|---|
| `landscape-farmland*`, `landscape-hills*`, `landscape-town*` | Parallax layers never wired |
| `package-1225-xmas*` | Not rendered |
| `texture-envelope*`, `texture-luggage-tag*` | Not rendered |
| `train-exterior*`, `train-interior-front*`, `train-interior-room*` | Not rendered (only `train-interior-back` is used) |
| `assets/art/source/*.png` (except `damaged-poster.png`) | Raw art. The optimized copies are what ship (~110 MB). |

Only the dev-only `/style-guide` page lists these files. Without them it shows coded placeholders.

## Video delivery

The app imports web-ready MP4s from `assets/video/`, not the Firefly masters. Commit that directory, including `manifest.json`; the raw `assets/art/source/*.mp4` files are now ignored. Ignoring files does not remove any previously tracked copies from Git history.

The live derivatives now retain native master resolution for delivery benchmarking: 33 clips at 1920 x 1080 and two at 1280 x 720. There are no 4K masters. The library is **301.9 MiB**, versus 609.9 MiB of masters and the previous 61.9 MiB, 720p library. Individual downloads are 1.4-12.6 MiB; higher-quality downloads can take longer on slow connections.

Run `npm run video:optimize` after adding or replacing a local master. The pinned local FFmpeg encoder writes H.264, yuv420p, fast-start MP4 at native resolution up to 3840 x 2160 and 30 fps, without upscaling. Trailer CRF 20 / 12 Mbps and background CRF 22 / 8 Mbps prioritize quality while bounding bitrate. It strips unused audio. Originals are never overwritten. SHA-256 source fingerprints and encoding version skip unchanged files; `npm run video:optimize -- --force` rebuilds all derivatives.

Run `npm run video:check` before publishing. Pages CI checks MP4 index placement, source-import coverage, a 16 MiB per-video limit and a 400 MiB combined budget for the higher-resolution library. CI uses the committed derivatives and does not need the ignored masters. Vite generates hashed, base-path-compatible URLs.

All four films attach sources only for the current/next shot and the held outgoing frame. Later shots do not make metadata requests. The outgoing source is released only after the incoming shot starts; still-art fallbacks, retries and skip controls remain. Background loops pause in hidden tabs and do not eagerly preload their second player.

For new Firefly exports, keep clean 16:9 masters, prefer 24-30 fps, avoid unnecessary 4K, dense moving grain and rapid camera movement, and generate slow motion with matching first/last frames for loops. Do not repeatedly recompress exports: always regenerate web copies from the master. Slow connections can still buffer; these changes reduce bandwidth rather than guaranteeing stall-free playback.

## In use (kept)
- **Art:** `coach-x7`, `ghost-station`, `junction-station`, `platform-night`, `origin-*` (×5), `train-interior-back`, `texture-parchment`.
- **Videos:** 35 web-ready `.mp4` files in `assets/video/`; local masters stay in `assets/art/source/`.
- **Music:** `1–20.mp3` (jukebox), `ambient-background-music`, `trailer-music`, `origin-travel-trailer-music`, `ghost-station-trailer music`.

## Other
- `scripts/_inspect-art.mjs` is an unreferenced one-off script. Consider deleting it.
- `testing materials/screenshots/` and `*-debug.log` were already ignored.
- This folder is not a Git repository yet, so `.gitignore` has no effect until `git init`.
