# Background music brief

Drop the music files into `public/audio/`. The game picks them up with no code changes.

| File | Where it plays | Notes |
|---|---|---|
| `platform-theme.ogg` | Landing page (later also the Prologue) | Preferred format: smaller and loops cleanly |
| `platform-theme.mp3` | Same | Fallback for Safari |

## Brief: "Platform Theme"

- **Mood:** mysterious, gloomy, hushed. A deserted railway platform on Christmas Eve, something is wrong. Cold, not horror.
- **Texture:** low sustained pads, distant wind, faint steam hiss, soft metallic resonance (rail or bell), occasional far-off train whistle. A music-box or celesta carol melody, slow and slightly out of tune, hinting at "Silent Night" without quoting it, buried in reverb.
- **Tempo and dynamics:** free or very slow (50–60 BPM). No drums. No sudden loud events. It sits behind text and puzzle thinking.
- **Instruments to avoid:** sleigh bells, upbeat choirs, anything cheerful or cartoonish.
- **Length and loop:** 90–180 seconds, seamless loop (the end must flow into the start with no click or silence). Test it on repeat.
- **Loudness:** about -20 LUFS integrated, peaks below -3 dBFS. The game plays it at 45% volume.
- **Size:** keep each file under about 2 MB (OGG around 96-128 kbps).
- **Rights:** use music you generated or hold the licence to, for an internal GTCI event.

### Prompt for an AI music generator

> Dark ambient cinematic loop, 55 BPM, deserted Indian railway platform on Christmas Eve at night. Low sustained drone pad, distant howling wind, faint steam hiss, soft metallic rail resonance, a lone detuned celesta playing a slow, sparse carol-like melody drenched in reverb, far-off train whistle once in a while. Mysterious, melancholic, hushed, slightly unsettling but gentle. No drums, no vocals, no sleigh bells. Seamless loop, 2 minutes.

Later screens can get their own tracks (the Junction, the Ghost Station, the finale). Add them in `src/audio/tracks.ts`.
