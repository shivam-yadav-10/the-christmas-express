# Ghost Station Murder Mystery: Case File #1225

Design specification for *The Christmas Express*. The live integration is being
prepared locally and has not yet been deployed.

## Latest requested live flow

The current override mockup's Vikram Sen case supersedes the older case proposed
below for the live integration. Keep the existing Ghost Station instruments
unchanged. After a team completes those instruments, its `/override` screen
waits until the assigned Ghost team has also completed them. The Ghost team
then receives the murder mystery; other teams see only the request to help.
Waiting teams use a manual refresh button rather than an automatic listener.
After the Ghost team submits the supported verdict, teams proceed directly to
the Last Ticket; the existing Network relay is not required in this flow.

The historical proposal and its earlier all-active-teams barrier below do not
describe the latest requested flow. The archive content is bundled in the
client, so the role-specific screens do not provide confidentiality against
someone inspecting downloaded assets.

An interactive standalone design study is available at
`/testing%20materials/override-preview.html` on the local Vite server.
It includes the evidence chest, pinned-record board, structured verdict, other
teams' help-request view, progressive hints and an assisted-release demonstration.
All scoring is deliberately local and visible in the preview source; it is not
production authorization and never changes live team progress.

## 1. Agreed Story and Collective Flow

The case concerns the murder aboard Coach X-7 on December 24-25, **1997**.
The secretary was wrongly convicted; the business partner killed the victim and
planted evidence against her. This supersedes the original secretary-as-killer solution.

Each team's Ghost Station instruments unknowingly authenticate one part of an
old containment order. The order activates only after **all active teams**
complete Ghost Station, not when the Ghost team submits alone. An organizer can
mark absent teams inactive so they do not hold up this barrier.

The Ghost team discovers that its authorization completed the lockdown.
The station archive will accept an override only after the false verdict is
corrected: the original conviction is the unresolved record binding the order.
This is a supernatural archive rule, not a claim about real railway security.

Only the Ghost team receives the full case. Other teams receive a help request,
remain locked out of their final challenges, and can collaborate verbally using
information the Ghost team shares. No private clue packets are given to them.
An accepted corrected verdict releases everyone to their final challenges.

## 2. Cast

Use fictional names that avoid the existing player-name overlaps:

| Person | Role | Compartment |
|---|---|---|
| Harish Bedi, 54 | Victim; managing director of Bedi Heavy Engineering | 4 |
| Devendra Rao | Business partner; actual killer | 2 |
| Kiran Vaid | Secretary; wrongly convicted | 5 |
| Inspector Deshmukh | Off-duty railway inspector | 3 |
| Dr. Arvind Kapoor | Physician | 6 |

Compartment 1 is the travelling examiner's records room. Supporting railway staff
are named consistently in the final dossier and witness documents.

## 3. Case Construction

### Door and access

Remove the interior deadbolt, thread, sewing needle and hollow typewriter-platen
mechanism. Compartment 4 has an ordinary keyed mortise lock, operable from inside
with a thumbturn and outside with its numbered key. Closing the door does not
automatically lock it.

At 12:15 AM, Bedi admits the ticket examiner and then locks his door. His delivery
appointment is an explicit exception to his request not to be disturbed.
At approximately 1:08 AM, he voluntarily admits Rao, who has intercepted Vaid's
scheduled ledger delivery. Rao kills him during the blackout, leaves, and locks
the door with the key stolen from the delivery wallet.

There is no unexplained entry into a bolted room. The exterior windows are sealed,
and the ordinary corridor door is the documented access route.

### Timing

| Time | Event and evidentiary status |
|---|---|
| 11:35 PM | Passengers board X-7. |
| 11:40 PM | Departure. The published tunnel schedule is available to all passengers. |
| 12:15 AM | Examiner sees Bedi alive. Bedi confirms the forthcoming ledger delivery and locks his door. |
| 12:50 AM | Bedi's signed note asks Vaid to bring the original Pune ledger at 1:08 AM. |
| 1:04 AM | Rao takes the delivery wallet from Vaid, claiming Bedi requested him to carry it. Their transfer receipt lists the ledger and a sealed envelope containing Key 4. |
| 1:05-1:16 AM | Vaid works in the records room with the examiner and records clerk. Both independently witness her continuous presence. |
| About 1:08 AM | Bedi admits Rao for the expected delivery. Do not present this as an independently witnessed fact: it is reconstructed from the evidence. |
| 1:10-1:14 AM | Tunnel blackout. A railway incident log establishes its interval, not the exact instant of death. |
| 1:07-1:16 AM | Kapoor treats a sick attendant in Compartment 6, corroborated by the attendant and another staff witness. |
| 1:10-1:14 AM | Deshmukh remains with a guard at the emergency panel in Compartment 3, corroborated by the guard's report. |
| 1:18 AM | Rao returns the emptied wallet to the records room; the Key 4 envelope is missing. |
| 1:50 AM | Conductor discovers blood and opens Compartment 4 using the railway master key. |

The murder is reconstructed within the blackout interval; no broken watch or
mirrored clock is treated as an exact time-of-death instrument. The examiner's
12:15 visit explicitly contradicts Deshmukh's sweeping original claim that nobody
approached the victim after departure.

### Motive and frame-up

Rao diverted Pune payments through a supplier he controlled. Vaid prepared the
ledger but did not authorize those payments. Rao plants an amended ledger page
attributing authorization to her and an altered appointment note suggesting she
retained the delivery and key throughout the blackout.

The original verdict relied on these planted documents, her apparent proximity,
and Deshmukh's unreliable corridor observations. The present archive includes
independent records omitted from the original prosecution bundle.

## 4. Required Evidence Packet

Every decisive fact below must be available to players, not confined to creator
notes or revealed only after a successful answer.

| Exhibit | Contents | Deduction supported |
|---|---|---|
| E01: Original verdict | Vaid convicted; lists the accusation's documents and assumptions. | Establishes the false case players must overturn. |
| E02: Appointment originals | Bedi's signed note and its independently preserved carbon copy; separately displays the altered prosecution version. | Vaid had a legitimate delivery appointment; the accusation changed its contents. |
| E03: Delivery transfer | Rao's signed carbon-copy receipt listing the ledger and sealed Key 4 envelope; records-room return entry shows the envelope absent. | Rao intercepted the delivery and obtained the key, contrary to his statement. |
| E04: Payment trail | Original ledger, bank payment advices, supplier ownership record and authorized-signatory register. Clearly distinguishes preparation from authorization. | Rao controlled the diverted payments; the amended page falsely assigns responsibility to Vaid. |
| E05: Records-room witnesses | Examiner and clerk's separate contemporaneous statements and the completed work record. | Vaid could not have carried out the blackout attack. |
| E06: Other witness records | Attendant and staff statements for Kapoor; guard report for Deshmukh. | Independently excludes the other named suspects during the attack interval. |
| E07: Door and key records | Accurate lock cross-section, numbered key inventory, master-key custody record and sealed-window plan. | A stolen Key 4 could secure the door from outside; no thread mechanism is needed. |
| E08: Search and laboratory record | Key 4 recovered from Rao's locked document case; victim's blood identified on its handle and inside its carrying pocket. Documents search, collection and custody. | Positive physical corroboration links Rao's retained key to the victim, rather than proving only opportunity. |
| E09: Medical and incident reports | Fatal narrow-blade wound; no poison or sedatives detected; documented blackout interval. | Establishes the murder method and timing limits without unsupported certainty. |
| E10: Suspect statements | Rao denies receiving the wallet or leaving his compartment; Vaid describes the handover. Deshmukh overstates his sightline; Kapoor makes the original rain claim. | Contradictions must be checked against reliable records, not treated as automatic proof of murder. |

The mockup expands E09 with a corridor attendant's contemporaneous account of
Bedi speaking before the outage and a cry and impact during it. This supports
the attack interval covered by the witness alibis without identifying the visitor
or asserting an exact minute of death. E08's victim-specific laboratory finding
is a later forensic annex, not a claim that the 1997 search immediately produced
that identification.

The archive explains why E03-E06 and E08 were excluded from the original case:
the prosecution bundle was assembled from selected copies while the railway's
separately sealed originals remained in X-7's records archive.

Evidence provenance is explicit. Do not require players to assume that every
record is authentic while simultaneously asking them to detect forgery.
Preserved originals, amended copies, independent witness records and later
laboratory findings must be visibly distinguished.

### Spatial evidence

The coach blueprint supports movement and challenges Deshmukh's testimony.
Draw his seated position and the actual visible corridor sector; do not claim a
door resting flat against a wall automatically blocks the corridor.
The geometry must match the rendered plan.

The sightline issue is supporting evidence, not the sole reason the killer could
pass. Deshmukh cannot establish what happened in darkness, and his false universal
claim is already contradicted by the examiner's documented visit.

### Removed or downgraded deductions

- Remove the mirror and frozen-watch time puzzle.
- Remove the typewriter ribbon claim as proof of guilt.
- Remove the hidden weapon inside a hollow platen.
- Remove the full tumbler as proof that no drink was consumed. Toxicology supports
  only what was actually tested and detected.
- Kapoor's rain claim is unreliable testimony, not an impossible-murder proof.
  His independently witnessed location excludes him.
- The tunnel schedule explains a possible planned opportunity. It does not prove
  Rao engineered the power failure.

## 5. Corrected Verdict and Validation

Replace the hyphenated arrest passkey with a structured verdict:

| Field | Correct finding |
|---|---|
| Actual killer | Devendra Rao |
| Framed suspect | Kiran Vaid |
| Motive | Conceal his diversion of the Pune payments |
| Access and exit | Intercepted the expected delivery; Bedi admitted him; he stole and retained Key 4 to lock the door after leaving |
| False-verdict rebuttal | Altered appointment/payment records contradicted by preserved originals and Vaid's independently witnessed alibi |
| Supporting evidence | Required references covering transfer/key custody, payment responsibility, alibi and physical corroboration |

Use explicit choices and evidence-reference selection for deterministic scoring;
optional explanatory prose must not be the only machine-graded input.
The exact control layout and acceptable evidence combinations are implementation
details still to be specified. Merely selecting Rao is insufficient.

Validation and progression are server-authoritative using the project's existing
answer and role checks. Do not ship accepted verdicts or validation hashes as
client-side secrets. Client SHA-256 cannot secure progression.

Only an authorized Ghost-team verdict can release the shared lockdown through
normal play. The organizer's emergency release is a distinct privileged action,
recorded as assistance rather than a successfully solved verdict.

On acceptance, show **CORRECTED VERDICT ACCEPTED - CONTAINMENT ORDER REVOKED**,
explain the reconstructed case, then release all teams to their final challenges.
Do not issue a present-day arrest warrant for a historical case.

## 6. Presentation, Assistance and Difficulty

Use an accessible, readable dossier with selectable text, semantic headings,
keyboard-operable evidence controls, legible mobile layouts and text equivalents
for diagrams. Illustrated document treatments may accompany the text.

Remove "AI-proof" and anti-OCR claims. Canvas, screenshots, visual traps and
client hashes do not reliably prevent outside assistance. Difficulty comes from
reconstructing custody, separating original records from altered copies, and
disproving a plausible accusation with converging evidence.

Provide optional progressive hints:

1. Separate each suspect's assertion from independently witnessed facts.
2. Trace who held the delivery wallet and Key 4; compare original and prosecution copies.
3. Distinguish ledger preparation from payment authorization, then reconcile Vaid's location with the accusation.

There is no automatic timeout or automatic release. The organizer can perform an
emergency release if the collective game stalls. Other teams continue to see only
the help request and can assist verbally.

## 7. Pre-Implementation Acceptance Criteria

- A blind solve establishes one culprit from visible evidence, without creator-only facts.
- A skeptical reading cannot retain Vaid, Kapoor or Deshmukh as an equally supported culprit.
- The planted records are contradicted by identifiable, trustworthy evidence.
- Lock geometry, key custody and delivery timing are internally consistent.
- No exact time of death is inferred from a damaged watch or an approximate medical estimate.
- Wrong verdicts do not release the lockdown; normal acceptance requires the full supported verdict.
- All-active-team activation, organizer exclusion, Ghost-only case access,
  emergency release and return to final challenges are enforced consistently on
  the server and client.
- Existing Ghost Station instruments remain unchanged during this design phase.
- Final-challenge content and the production verdict controls require separate design work.
