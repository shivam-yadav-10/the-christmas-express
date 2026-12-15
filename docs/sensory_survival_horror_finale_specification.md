# Project Specification: Signal in the Dark (4-Stage Sensory Horror Finale)

**Target Stack:** Single-File Web Application (`index.html` with embedded CSS3, SVG, HTML5 Canvas, and Vanilla ES6+ JavaScript — zero external dependencies)  
**Theme & Atmosphere:** Claustrophobic Analog-Horror / CRT Phosphor Green & Emergency Red (`#050805`, `#22c55e`, `#dc2626`)

---

## 1. Atmospheric Audio & Visual Architecture

Build a procedural **Web Audio API Horror Soundscape (`AnalogHorrorAudio`)** triggered on the player's first interaction:

1. **CRT Cathode Hum & Static:** Low-volume bandpass-filtered white noise (`800Hz–2200Hz`) layered over a subtle `60Hz` mains hum.
2. **Dynamic Proximity Pulse:** Low-frequency heartbeat/footstep thud whose tempo accelerates when walls are struck in Stage 2 or glass cracks in Stage 4.
3. **Diegetic Sound Effects:**
   * *Time-Loop Rewind:* High-pitched tape-rewind sweep (`2000Hz → 150Hz`) + static burst when Loop 1 resets into Loop 2.
   * *Sonar Ping:* Pure `1400Hz` sine ping with exponential decay tail (`1.2s`).
   * *Breaker Throw:* Heavy mechanical relay clunk when activating fuse boxes.
   * *EVP Radio Carrier:* Dual-oscillator synthesis (`OscillatorNode` for target tone + player tone) producing an audible **acoustic beat frequency** that slows down and harmonizes as the waves sync.
4. **CRT Post-Processing (CSS):**
   * Scanline overlay (`repeating-linear-gradient(0deg, rgba(0,0,0,0.25) 0px, rgba(0,0,0,0.25) 1px, transparent 1px, transparent 3px)`), phosphor text-shadow glow, and radial edge vignette.

---

## 2. Stage-by-Stage Technical Specifications

### Stage 1: The Time-Loop Airlock (*"The Past Self"*)
* **Setting:** A flooded subterranean concrete airlock (`8 × 8` top-down grid) with two rusted floor pressure plates (`Plate A` and `Plate B`) and a sealed steel bulkhead exit door.
* **Objective:** Hold down **both** `Plate A` and `Plate B` simultaneously so the bulkhead door unlocks, allowing the player to step through before the 12-second loop expires.
* **Data & Mechanics:**
  * **Loop 1 (Recording Phase — 12.0s):** Player moves via `WASD` / Arrow Keys (or on-screen D-pad). Record `(x, y)` grid coordinates every `250ms` (48 frames total) into `loop1History[]`. The player must run to `Plate A` and remain standing on it until the 12-second timer hits `0.0s`.
  * **Loop 2 (Co-op Echo Phase — 12.0s):** Screen flashes with VHS tracking static and rewinds. A translucent cyan **Ghost Echo** spawns at the start tile and replays `loop1History[]` frame-by-frame—walking onto `Plate A` and holding it down.
  * **Player Action in Loop 2:** While the Ghost Echo holds `Plate A`, the live player sprints to `Plate B`. Once both plates are depressed simultaneously, the bulkhead door slides open (`isDoorOpen = true`), and the player must reach the exit tile before the timer runs out.
  * **Horror Paradox Rule:** If the live player steps onto the exact same tile currently occupied by the Ghost Echo, trigger a temporal paradox flash (`STATIC COLLISION`) and reset back to Loop 1.
* **Stage 1 Output Payload:**
  * Exiting the bulkhead reveals a dead security guard clutching a **Sonar Transponder**, unlocking Stage 2 and setting `maxPings = 6`.

---

### Stage 2: The Pitch-Black Catacomb (*"Sonar in the Dark"*)
* **Setting:** A `10 × 10` completely dark labyrinth where walls are invisible (`opacity: 0`).
* **Objective:** Activate **3 hidden Fuse Boxes** scattered across the maze and reach the Exit Elevator using **at most 6 Sonar Pings**.
* **Data & Mechanics:**
  * Use a deterministic or solvable randomized maze grid (`10 × 10`) containing `PlayerStart (0,0)`, `Fuse1`, `Fuse2`, `Fuse3`, `Exit (9,9)`, and a **Stalker Entity** starting at `(9,0)`.
  * **Sonar Ping Mechanic:** Pressing `SPACE` or clicking **EMIT SONAR PING** sends an expanding circular wave (`radius: 0 → 450px` over `1.1s`) from the player's current position:
    * Any wall segment within the wave's radius briefly illuminates in phosphor green (`opacity = max(0, 1 - dist / maxRadius)`) and fades back to total blackness over `1.2s`.
    * Each ping also alerts the **Stalker Entity**, advancing it `2` tiles closer to the player along the shortest path (briefly flashing as a crimson dot in the sonar sweep).
  * **Wall Collision:** Stepping into an invisible wall plays a loud metallic clang, shakes the screen, advances the Stalker `1` tile, and prevents movement.
* **Stage 2 Output Payload:**
  * Stepping onto each Fuse Box throws its breaker switch and reveals a stamped silhouette tag in the HUD:
    * **Fuse Box 1 (`FRONT`):** `CIRCLE` silhouette
    * **Fuse Box 2 (`SIDE`):** `TRIANGLE` silhouette
    * **Fuse Box 3 (`TOP`):** `CROSS` silhouette
  * Reaching the Exit Elevator passes `targetSilhouettes = { front: "CIRCLE", side: "TRIANGLE", top: "CROSS" }` to Stage 3.

---

### Stage 3: The Shadow Altar (*"The Three Silhouettes"*)
* **Setting:** An emergency-lit observation room with a `3 × 3 × 3` central pedestal illuminated by three orthogonal spotlights (`FRONT`, `SIDE`, `TOP`) casting shadows onto three stained projection screens.
* **Objective:** Place/toggle voxels on the `3 × 3 × 3` grid (max 12 bone/iron blocks) so that the three orthogonal 2D shadow projections simultaneously match the target silhouettes uncovered in Stage 2.
* **Data & Mechanics:**
  * Represent the central sculpture as a 3D boolean array `grid[x][y][z]` (`x, y, z ∈ {0, 1, 2}`).
  * Provide an isometric/rotatable SVG or HTML5 Canvas 3D-projection view where clicking grid cells adds/removes blocks, alongside 3 live 2D shadow preview panels (`FRONT`, `SIDE`, `TOP`).
  * **Projection Math:**
    * `Front Shadow [y][x]` is lit (`1`) if `∃ z ∈ {0,1,2}` where `grid[x][y][z] === 1`.
    * `Side Shadow [y][z]` is lit (`1`) if `∃ x ∈ {0,1,2}` where `grid[x][y][z] === 1`.
    * `Top Shadow [z][x]` is lit (`1`) if `∃ y ∈ {0,1,2}` where `grid[x][y][z] === 1`.
  * **Target `3 × 3` Binary Matrices:**
    * `CIRCLE` (Front): `[[1,1,1], [1,0,1], [1,1,1]]` (hollow ring)
    * `TRIANGLE` (Side): `[[0,1,0], [1,1,1], [1,1,1]]` (pyramid)
    * `CROSS` (Top): `[[0,1,0], [1,1,1], [0,1,0]]` (plus/cross)
    *(Verify at least one valid `grid[x][y][z]` configuration satisfies all three matrices simultaneously—e.g., center pillar `(1,1,1)` plus perimeter ring/diagonal anchors—and display a green match indicator on each screen as its target is satisfied.)*
* **Stage 3 Output Payload:**
  * When all 3 projection screens turn green simultaneously, the screens burn away to reveal three etched radio calibration parameters:
    * **Amplitude:** `75`
    * **Frequency:** `4.5`
    * **Phase Shift:** `180`
  * Passes `targetWave = { amp: 75, freq: 4.5, phase: 180 }` to Stage 4.

---

### Stage 4: The EVP Radio Tuner (*"The Final Broadcast"*)
* **Setting:** The rooftop dispatch booth. Reinforced glass behind the console shows dark silhouettes pounding against the frame as cracks spiderweb across the glass.
* **Objective:** Tune three rotary Bakelite dials (**Amplitude**, **Frequency**, **Phase**) on an analog CRT oscilloscope so the yellow carrier wave aligns with the green target distress signal (`≥ 95%` accuracy) for **3.0 consecutive seconds**.
* **Data & Mechanics:**
  * Render a `60 FPS` `<canvas>` oscilloscope (`600 × 260px`) with grid graticules.
  * Target waveform formula:  
    $$y_{\text{target}}(x, t) = A_t \cdot \sin(f_t \cdot x + \phi_t + 3t)$$
  * Player waveform formula:  
    $$y_{\text{player}}(x, t) = A_p \cdot \sin(f_p \cdot x + \phi_p + 3t)$$
  * **Sync Calculation:** Sample 100 points across the canvas width; compute normalized accuracy `syncPercent` (`0%` to `100%`).
  * **Hold-to-Unlock Mechanic:** When `syncPercent >= 95%`, increment `lockTimer += deltaTime` and display a progress bar (`LOCKING SIGNAL: 0.0s / 3.0s`). Dropping below `95%` decays `lockTimer` rapidly.
  * **Escalating Dread:** As `syncPercent` rises above `80%`, display scrolling transcript text on the CRT terminal (*"DON'T OPEN IT... IT'S ALREADY INSIDE THE BOOTH..."*) while CSS crack overlays appear on the viewport.
* **Final Ending Reveal:**
  * Reaching `3.0s` of signal lock triggers an electromagnetic hatch release sound, floods the screen with blinding white light (`fade-to-white`), and displays the **Survival Telemetry Summary** (Total Time, Sonar Pings Used, Temporal Loops Taken, and Final Signal Integrity).

---

## 3. Coding Agent Implementation Guidelines

1. **Single-File Delivery (`index.html`):** Keep all CSS, SVG/Canvas rendering logic, and Web Audio synthesis self-contained in one HTML file with zero external asset links.
2. **Mobile & Keyboard Support:** Support both keyboard (`WASD` / Arrow Keys / `Space`) and on-screen touch buttons for Stage 1 and Stage 2 so the game plays smoothly on both desktop and mobile browsers.
3. **Debug Mode & Hints:**
   * Include `?debug=true` URL parameter support to render a subtle top stage-jumper (`[1] [2] [3] [4] [END]`).
   * Include a collapsible **"Emergency Protocol Manual"** drawer at the bottom with 2 progressive, in-universe hints per stage.