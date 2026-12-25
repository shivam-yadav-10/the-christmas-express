# Polish Pass — Transitions, UI and Atmosphere

Fix list from playtest observations, in play order. Status: **open**.

## Trailers and fonts
1. ✅ **First trailer:** remove the chapter sub-headings (e.g. "Boarding Call"). `src/components/trailer/BoardingTrailer.tsx`
2. ✅ **First trailer font:** match the trailer typography used in `/origin/travel`. `BoardingTrailer.tsx`, `src/pages/OriginTravelPage.tsx`

## Abrupt transitions (smooth each with a fade or veil and a short bridge line)
3. ✅ **Audit every hand-off.** Known: `/ticket` → `/origin/travel`. Check all `navigate(...)` calls and `RouteTransition` exclusions in `src/components/layout/Layouts.tsx`. Shared `RouteVeil` (`src/components/transition/RouteVeil.tsx`): fade to black, one bridge line, fade in.
5. ✅ **Bombay or X-7** → `/train/luggage`.
6. ✅ `/train/luggage` → `/ghost-station`.
7. ✅ **Ghost Station:** trailer → puzzle. `src/components/GhostStationTrailer.tsx`
10. ✅ → `/override`: four 8-second Firefly clips before the Case Archive, with captions and crossfades. `OverrideTrailer`: once per team per browser session, skippable.
11. **Line released:** animate the release card in (seal, then copy, then button). `src/pages/OverridePage.tsx`, `override.css`
12. ✅ "Continue to the Last Ticket" → `/last-ticket`.
15. ✅ `/last-ticket` → `/deadmans-brake` → `/finale`: same smooth transition style.

## Puzzles
4. ✅ **Bombay Diversion:** the current 2nd hint is too revealing. Make it the 3rd and promote the gentler one. `src/game/hints.ts` (bombay)
8. ✅ **Hints:** use one shared hint button everywhere, with the dark visual style. `src/components/puzzle/HintSection.tsx`, plus each puzzle's custom hint UI and both mockups' whisper panels.
9. ✅ **Meridian lock:** remove the exact column/emblem sequence from the right panel. `GhostStationInstruments.tsx:267`

## Last Ticket and Deadman's Brake
13. ✅ **Backgrounds:** looping Firefly video backgrounds on both, with still-art fallbacks for reduced motion or playback errors. `src/components/puzzle/EmbeddedPuzzle.tsx`, `SceneBackdrop.tsx`
14. ✅ **Live headers:** both final puzzles use the shared journey header; duplicate study headers and local sound toggles are hidden in live mode. Shared Nunito/JetBrains fonts, hint cards and primary actions are injected by `liveSrcdoc`; motion settings update without reloading progress. Standalone studies retain their preview controls.

## Finale
16. **Revamp `/finale`:** animated scenes in sequence (van coupling → lantern turns green → stations light up → arrival at GTCI). `src/pages/FinalePage.tsx`. Firefly video backdrop is wired; scene sequencing remains open.

## Audio
17. ✅ **Ducking:** when the jukebox is playing, lower the background score to 50%; restore it when the jukebox stops. `src/audio/useAmbience.ts`, `src/audio/JukeboxProvider.tsx`

## Home train reacts to progress (`src/pages/HomePage.tsx`, `home.css`)
18. ✅ **Weather by stage:** (Five Departures and Junction also show snow)

| Stages | Scene |
|---|---|
| Boarding Call · Find Your Ticket · Your Ticket | Snow |
| Vanishing Destination → Ghost Station | Rain |
| Case Archive → Deadman's Brake | Sunrise, light drizzle |
| Journey complete | Clear sky, train lit and vibrant, happy ending |

On completion, the home text should say the story is over and ended happily.
The Junction boarding, Ghost Station reveal, and Deadman's Brake completion return teams to Home
to show each weather change; Home's continue action leads to the next chapter.
