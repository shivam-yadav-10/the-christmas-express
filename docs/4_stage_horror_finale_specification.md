# Project Specification: The Stygian Threshold (4-Stage Horror Game Finale)
**Target Stack:** Single-File Web Application (`index.html` with embedded CSS3, SVG, HTML5 Canvas, and Vanilla ES6+ JavaScript — zero external dependencies)  
**Theme & Atmosphere:** Psychological & Visceral Industrial/Occult Horror (Cold surgical steel, flickering tungsten bulbs, black water ripples, tallow candlelight, grinding iron)

---

## 1. Atmospheric Audio & Visual Architecture

To deliver genuine horror tension without external `.mp3` or `.wav` files, implement a procedural **Web Audio API Horror Synthesizer (`HorrorAudioEngine`)** initialized on the user's first click:

1. **Ambient Sub-Bass Drone:** Continuous low-frequency oscillator (`55Hz` + `58Hz` sawtooth routed through a `120Hz` low-pass filter) creating a claustrophobic binaural hum.
2. **Dynamic Heartbeat Pulse:** Two-tap low-pass filtered thump (`lub-dub`) whose BPM scales dynamically from `65 BPM` (calm) to `145 BPM` as remaining moves/chances decrease or footsteps draw near.
3. **Tactile Foley Effects:**
   * *Glass/Metal Clink:* Bandpass-filtered noise burst + metallic FM chime when placing jars on the scale.
   * *Water Oar & Ripple:* Filtered pink-noise swell when rowing across the black cellar.
   * *Candle Ignite / Snuff:* High-frequency air burst (`ignite`) and downward pitch sweep (`snuff`).
   * *Grinding Iron & Footsteps:* Heavy low-end thuds and metallic scraping when rotating the 7 bone/iron rings in Stage 4.
4. **Visual Post-Processing (CSS/Canvas):**
   * Radial vignette overlay (`radial-gradient(circle, transparent 45%, rgba(0,0,0,0.92) 100%)`) with subtle randomized CSS `@keyframes` tungsten flicker (`opacity: 0.94` to `1.0`).
   * Blood-crimson accents (`#8b0000` / `#dc2626`) against bone-ash (`#d6d3d1`) and rusted iron (`#1c1917`).

---

## 2. Stage-by-Stage Technical Specifications

### Stage 1: The Mortician’s Scale (*"The Weight of Sin"*)
* **Setting:** Cold operating theater. A rusted brass two-pan balance scale sits beneath a swinging overhead surgical lamp.
* **Objective:** Identify which of the **9 preserved specimen jars** (`Jar #1` to `Jar #9`, filled with murky formaldehyde) contains a concealed lead-lined heart (heavier than the rest) in **strictly 2 weighings**, then place it onto the central autopsy receptacle.
* **Data & Mechanics:**
  * 9 jars (`id: 1..9`). Standard jar = `100g`, heavy jar = `115g` (set `heavyJarId = 7` or randomize on init).
  * Players assign jars to `Left Pan` or `Right Pan` (via drag-and-drop or click-assign) and press **WEIGH SPECIMENS**.
  * **Escalating Dread:** Each weighing reduces `Weighings Remaining` (`2 → 1 → 0`) and visually lowers an overhead mechanical bone-saw closer to the table while increasing heartbeat BPM.
  * If `weighings === 0` and the wrong jar is placed in the receptacle, the surgical lamp shatters into darkness (`red flash + scream sting`) and resets Stage 1.
* **Stage 1 Output Payload:**
  * Placing the correct heavy jar into the receptacle unlocks a rusted autopsy drawer revealing a blood-stained **Post-Mortem Polaroid** with handwritten text on the reverse:
    > *"Three must cross the black water before the bell tolls. Never leave the Butcher with the Child, or the Child with the Hound."*
  * Unlocks Stage 2 and sets grid dimension `N = 7`.

---

### Stage 2: The Stygian Ferry (*"The Black Water Crossing"*)
* **Setting:** A flooded subterranean cellar shrouded in mist. A rotting wooden skiff holds the **Ferryman (Player) + at most 1 passenger**.
* **Objective:** Transport all three entities—**The Butcher**, **The Blindfolded Child**, and **The Starving Hound**—from the West Landing to the East Landing.
* **Rules & Failure Feedback:**
  * Incompatible unattended pairs (on either shore when the skiff is on the opposite bank):
    * `BUTCHER` + `CHILD`
    * `CHILD` + `HOUND`
  * **Visceral Failure State:** Clicking **ROW ACROSS** when an incompatible pair is left behind triggers a 1.5-second blackout with a distant scream, crimson water ripples across the canvas, and an automatic reset to the start of Stage 2.
* **Stage 2 Output Payload:**
  * Upon safely landing all three figures on the East Landing, the cellar water drains with a roaring sound, exposing a sunken **$7 \times 7$ stone flagstone floor** below.
  * Each of the three figures turns around to reveal a branded Roman numeral and coordinate burned into their coats, automatically igniting **3 Anchor Candles** on the $7 \times 7$ floor (0-indexed `(row, col)`):
    * **The Blindfolded Child:** `(0, 1)` *(Row 1, Col 2)*
    * **The Butcher:** `(1, 3)` *(Row 2, Col 4)*
    * **The Starving Hound:** `(2, 5)` *(Row 3, Col 6)*

---

### Stage 3: The Séance Grid (*"The Seven Watchers"*)
* **Setting:** The drained $7 \times 7$ stone cellar floor etched with occult sightlines. Three black tallow candles already burn at `(0, 1)`, `(1, 3)`, and `(2, 5)` (locked in melted wax).
* **Objective:** Place **4 remaining ritual candles** onto the $7 \times 7$ grid so that all 7 candles burn in complete isolation—**no two candles may share the same row, column, or diagonal**.
* **Deterministic Unique Solution (0-indexed `(row, col)`):**
  * **Locked Anchor Candles:** `(0, 1)`, `(1, 3)`, `(2, 5)`
  * **Player Target Placements:** `(3, 0)`, `(4, 2)`, `(5, 4)`, `(6, 6)`
* **Visceral Conflict Mechanic:**
  * Whenever two candles share a row, column, or diagonal line of sight, a flickering crimson beam (`#991b1b`) connects them, shadow tendrils creep inward from the screen edges, and the player cannot proceed until the conflict is resolved.
* **Stage 3 Output Payload:**
  * When all 7 candles burn steadily with zero overlapping sightlines, their shadows stretch across the stone floor to illuminate **7 carved bone runes** along the perimeter wall from Row 1 to Row 7:
    1. Row 1 (Col 1): `CRESCENT`
    2. Row 2 (Col 3): `KEY`
    3. Row 3 (Col 5): `EYE`
    4. Row 4 (Col 0): `SUN`
    5. Row 5 (Col 2): `STAR`
    6. Row 6 (Col 4): `CROWN`
    7. Row 7 (Col 6): `SERPENT`
  * Passes `targetRunes = ["CRESCENT", "KEY", "EYE", "SUN", "STAR", "CROWN", "SERPENT"]` to Stage 4.

---

### Stage 4: The Bone & Iron Cryptex (*"The Whispering Door"*)
* **Setting:** A massive riveted iron blast door blocking the exit stairwell, fitted with **7 nested, bone-inlaid concentric rings** smeared with ash and dried blood.
* **Objective:** Align all 7 concentric rings along the top vertical blood-groove (`12 o'clock` indicator) to match the 7 bone runes uncovered in Stage 3 (`Outer Ring 1 = CRESCENT` down to `Inner Ring 7 = SERPENT`).
* **Mechanical Coupling Rules:**
  * Each ring has 7 sectors (`51.43°` per step) with clockwise (`↻`) and counter-clockwise (`↺`) rotation controls.
  * **Coupled Gears:**
    * Rings `1, 3, 5, 7` rotate independently.
    * Rotating Ring `2` by `Δ` also rotates Ring `1` by `Δ`.
    * Rotating Ring `4` by `Δ` also rotates Ring `3` by `Δ`.
    * Rotating Ring `6` by `Δ` also rotates Ring `5` by `Δ`.
* **Escalating Pursuit Tension:**
  * Track total ring rotations (`moveCount`). Every 5 rotations plays a heavy echoing footstep sound closer behind the player (`Footstep Distance: 30ft → 20ft → 10ft → AT THE DOOR`), pulsing the screen vignette crimson and raising the heartbeat audio to `145 BPM`.
  * Include a **RESET RINGS** lever (which resets ring positions without resetting the tension atmosphere).
* **Final Ending Reveal (Twist Ending):**
  * Once all 7 runes lock into alignment along the vertical groove, heavy deadbolts retract with a deafening metallic clang.
  * The iron door swings open into a dimly lit mirror-lined morgue chamber. On the steel table lies a covered corpse—zooming in on the brass toe-tag reveals the player’s own case number (`SUBJECT #00 — DOA`), accompanied by an atmospheric credits/completion summary (total time, total rotations, and sanity rating).

---

## 3. Coding Agent Implementation Guidelines

1. **Single-File Delivery (`index.html`):** Embed all CSS, inline SVGs, and ES6+ JavaScript inside one self-contained HTML file with zero external asset URLs.
2. **State Persistence & Debug Hook:**
   * Store current stage progress in `sessionStorage` so accidental refreshes don't wipe progress.
   * Support `?debug=true` in the URL to render a subtle top-corner stage switcher (`[1] [2] [3] [4] [END]`) for rapid playtesting.
3. **2-Tier Diegetic Hint System:** Provide a collapsible **"Whispered Clues"** journal icon in the corner offering 2 atmospheric, in-universe hints per stage without directly giving away the clicks.