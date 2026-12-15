# Project Specification: The Deadman’s Brake (Railway Horror Game Finale)

**Target Stack:** Single-File Web Application (`index.html` with embedded CSS3, SVG, HTML5 Canvas, and Vanilla ES6+ JavaScript — zero external dependencies)  
**Theme & Setting:** 1960s Indian Railways Psychological & Industrial Horror aboard the runaway *Christmas Express* (Train No. 1225 | Guard’s Brake Van **X-7**) hurtling down the Khandala Ghat mountain pass toward a collapsed trestle bridge.

---

## 1. Narrative Framing & Endgame Stakes

* **The Scenario:** You have survived the haunted sleeper coaches of **Train No. 1225** (*Christmas Express*), only to be trapped inside the pitch-black, grease-slicked **Guard’s Brake Van (Coach X-7)** at the rear of the runaway consist.
* **The Threat:** The vacuum brake hose was severed by an unseen entity. Outside the barred rear observation window, red emergency flares streak past in the freezing mountain fog as the train accelerates toward the **Khandala Gorge Washout**.
* **The Finale Objective:** Beneath the slumped, lifeless body of the Guard lies the shattered **Cast-Iron Emergency Brake-Governor Gearbox** and the **Master Pneumatic Deadbolt** sealing the only escape hatch to the coupling platform. To engage the emergency wheel-brakes and unlatch the exit hatch before impact, you must solve a **3-Phase Interlocked Mechanical Gauntlet**:
  1. **Phase I — The Locomotive Gauge & Pressure Calibration** *(Diegetic clue discovery + valve balancing)*
  2. **Phase II — The Cast-Iron Brake-Governor Gearbox** *(Hard multi-stage Gear-Ratio Torque & Parity Graph)*
  3. **Phase III — The Deadman’s Over-Torque Hold & Hatch Release** *(Real-time stability & pursuit survival)*

---

## 2. Procedural Web Audio & Visual Horror Engine (`RailwayHorrorFX`)

Implement a zero-asset Web Audio API synthesizer and CSS/Canvas shader pipeline:

1. **Accelerating Rail-Joint Cadence:** Rhythmic metallic *clack-clack... clack-clack* wheel-on-rail impacts whose BPM scales up dynamically as the train accelerates (`80 BPM → 170 BPM`) or when wrong gears are tested.
2. **Distant Mountain Steam Whistle & Tunnel Echo:** Periodic low-pass filtered dual-oscillator whistle (`293Hz` + `349Hz` minor third) drenched in cathedral-style delay feedback.
3. **Visceral Mechanical Foley:**
   * *Cast-Iron Gear Snap:* Heavy low-end metallic thud + high-Q bandpass ring (`1100Hz`).
   * *Over-Torque Tooth Shear (Failure):* Violent white-noise spark burst + downward pitch screech (`2400Hz → 180Hz`) + viewport camera shake (`@keyframes violentShake`).
   * *Pneumatic Brake Screech (Victory):* Sustained friction howl ramping down to a dead stop, followed by heavy deadbolt retraction.
4. **Visual Atmosphere:**
   * Swinging overhead **kerosene Guard’s Lantern** casting dynamic rotating shadows of the gears across a blood-and-soot-stained cast-iron bulkhead.
   * Fogged rear caboose window where pale, ghostly handprints periodically press against the glass from outside as attempts decrease.

---

## 3. Tough Multi-Phase Finale Mechanics

### Phase I: The Guard’s Operating Manual & Brake-Valve Balance
Before engaging the gearbox, the player must deduce the **exact target RPM and rotation direction** from two physical props on the Guard’s desk (preventing brute-force guessing):

1. **Torn 1964 Indian Railways Operating Manual (Canvas-Rendered):**
   > *"EMERGENCY SCREW-BRAKE GOVERNOR (COACH X-7):*  
   > *Main Axle Pinion rotates at **72 RPM Clockwise** on a 1-in-37 mountain descent.*  
   > *To clamp brake shoes without shearing the cast-iron crown wheel, the Brake-Screw Spindle must be driven at **exactly one-sixth (1/6) of Axle Input Speed**, rotating **Widdershins (Counter-Clockwise)** to draw the chain taut.*  
   > *WARNING: Engagement exceeding **12 RPM** will shatter the governor teeth. Clockwise rotation will unwind the brake slack."*
   * *(Player deduces target output:* $\frac{72}{6} = \mathbf{12\text{ RPM Counter-Clockwise (CCW)}}$*.)*

2. **Auxiliary Air-Reservoir Equalization (Quick Pre-Check):**
   * Three ungraduated cast-iron pressure cylinders (`120 PSI` full tank, `70 PSI` reserve, `50 PSI` auxiliary). Player must equalize valves to isolate **exact `60 PSI`** in two cylinders to unlock the hinged iron cover of the **Brake-Governor Gearbox**.

---

### Phase II: The Cast-Iron Brake-Governor Gearbox *(Core Hard Puzzle)*
* **Board Geometry (SVG / Canvas Interactive Pegboard):**
  * A `5 × 4` grid of cast-iron mounting studs (`20` studs total, spaced `70px` apart horizontally and vertically, plus diagonal `99px` spacing) inside a grease-blackened gearbox casing.
  * **3 Broken/Jammed Studs** (`(1,1)`, `(2,2)`, `(3,1)`) fused shut with rusted shrapnel—blocking direct straight-line gear chains and forcing the player to route a **winding, non-linear gear train** around obstacles!
* **Fixed Input & Output Gears:**
  * **Top-Left Input (Axle Drive Pinion):** Fixed **`10-Tooth`** blackened steel gear spinning at **`72 RPM Clockwise (CW)`**.
  * **Bottom-Right Output (Brake-Screw Spindle):** Fixed **`30-Tooth`** crimson-notched receiver gear requiring **`12 RPM Counter-Clockwise (CCW)`**.
* **Player Gear Tray (Limited Inventory — Hard Difficulty):**
  Players are given **only 6 loose gears** and must choose the exact subset and spatial path:
  * `1 × 10-Tooth` Steel Pinion (`radius = 22px`)
  * `2 × 15-Tooth` Tarnished Brass Gears (`radius = 33px`)
  * `2 × 20-Tooth` Bone-Inlaid Iron Gears (`radius = 44px`)
  * `1 × 30-Tooth` Signal-Box Spoked Wheel (`radius = 66px`)
* **Physics & Graph Validation Rules:**
  1. **Physical Mesh Constraint:** Two gears on adjacent studs mesh **if and only if** the Euclidean distance between their stud centers equals the sum of their pitch radii (`dist(A, B) ≈ r_A + r_B`, within `±4px` tolerance). Overlapping gears (`dist < r_A + r_B - 4px`) are rejected with a metallic *clank* and red highlight.
  2. **Compound / Coaxial Mounting (The Tough Twist):** Stud `(2, 3)` is a **Compound Double-Axle Stud** allowing two gears to be stacked coaxially (sharing the same rotational speed and direction while changing tooth ratio!).
  3. **Exact Mathematical Solution Path (72 RPM CW → 12 RPM CCW):**
     * Required total ratio: $\frac{12}{72} = \frac{1}{6}$.
     * **Step 1:** `10T Drive (72 RPM CW)` meshes with `20T` Gear A $\rightarrow$ `36 RPM CCW`.
     * **Step 2:** `20T Gear A (36 RPM CCW)` meshes with `15T Idler` $\rightarrow$ `48 RPM CW`.
     * **Step 3:** `15T Idler (48 RPM CW)` meshes with `30T Great Wheel` mounted on **Compound Stud `(2, 3)`** $\rightarrow$ `24 RPM CCW`.
     * **Step 4:** Stacked coaxially on Compound Stud `(2, 3)` is a `15T Pinion` (`24 RPM CCW`), which meshes directly with the **`30T Target Brake Spindle`** $\rightarrow$ `12 RPM CW`... *Wait: CW unwinds the brakes!*
     * **Parity Trap Correction:** To flip the final parity to **Counter-Clockwise (`CCW`)**, the player must insert the remaining **`10T` or `20T` idler gear** into the chain before the Compound Stud, adding one extra mesh inversion so the `30T Target Spindle` spins at **exact `12 RPM Counter-Clockwise (CCW)`**!
* **Strict 3-Strike Clutch Lever:**
  * Clicking **ENGAGE BRAKE CLUTCH** runs a BFS graph traversal from the Drive Pinion to the Target Spindle, calculating exact RPM and direction (`CW` vs `CCW`).
  * If disconnected, wrong RPM, or `CW` direction: sparks erupt, a gear tooth snaps visually, `Attempts Remaining` drops (`3 → 2 → 1 → 0`), and at `0` attempts the train plunges off the Khandala trestle (`GAME OVER — DERAILED`).

---

### Phase III: The Deadman’s Over-Torque Hold & Escape
* Once the Target Spindle achieves **`12 RPM CCW`**, the emergency brake shoes clamp onto the screaming steel wheels.
* **Final Survival Check (5-Second Hold):** As sparks and smoke fill the caboose, the pressure needle surges violently into the red zone. The player must hold down the **DEADMAN’S RELEASE LEVER** (`Spacebar` or hold-click) while tapping a **BLEED VALVE** button whenever pressure spikes above `90%` for **5.0 seconds**.
* **Finale Ending Sequence:**
  * At `5.0s`, the *Christmas Express* grinds to a shuddering halt inside the pitch-black mountain tunnel.
  * The heavy pneumatic deadbolt on the rear hatch blows open. Stepping out onto the rear coupling platform, the fog parts to reveal the collapsed trestle bridge **inches** ahead of the locomotive—and on the tunnel wall beside the caboose, a rusted milestone reads: **`KHANDALA GORGE — DEC 25, 1964 (ALL SOULS LOST)`**.
  * Displays the **Final Completion Telemetry Screen** (Total Time, Clutch Attempts Used, and Survival Rank).

---

## 4. Coding Agent Implementation Checklist

1. **Single-File Delivery (`index.html`):** Self-contained HTML5, CSS3, inline SVG/Canvas rendering, and Vanilla JS with zero external asset links.
2. **Interactive Pegboard UX:**
   * Support both drag-and-drop and click-to-select / click-stud placement.
   * Render animated rotating gear teeth (`requestAnimationFrame`) in real time for every gear physically connected to the Drive Pinion—visually showing `CW` vs `CCW` spin and proportional angular velocity $\omega$ so players can *see* their gear train working before pulling the Clutch Lever!
   * Display live **RPM & Direction Readout Dials** only on the **Input Drive** (`72 RPM CW`), hiding the Target Spindle's live RPM until the Clutch Lever is pulled (so players must calculate the gear ratios themselves rather than trial-and-erroring effortlessly).
3. **Debug & Hint Hooks:**
   * Include `?debug=true` URL query support to reveal live RPM tooltips on every gear and a stage-skip bar.
   * Include a collapsible **"Guard’s Torn Notebook"** drawer with 3 progressive diegetic hints explaining gear ratios, odd/even mesh direction reversal, and the compound double-axle stud.