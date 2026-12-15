export type Exhibit = {
  id: string;
  chapter: string;
  category: 'Verdict' | 'Forensics' | 'Witnesses' | 'Documents';
  title: string;
  subtitle: string;
  provenance: string;
  illustration?: 'train' | 'tonic' | 'watch' | 'timeline' | 'coach';
  sections: readonly { heading: string; text: string }[];
};

export const CAST = [
  { name: 'Vikram Sen', role: 'Victim · Financier', room: '04' },
  { name: 'Dr. Elena D’Souza', role: 'Physician', room: '06' },
  { name: 'Meera Nair', role: 'Niece · Convicted', room: '05' },
  { name: 'Rohan Kapoor', role: 'Business partner', room: '02' },
  { name: 'Capt. Arjun Verma', role: 'Retired officer', room: '03' },
  { name: 'Nalini Bose', role: 'Antique dealer', room: '01' },
  { name: 'Siddharth Menon', role: 'Estranged brother', room: '07' },
  { name: 'Ananya Chatterjee', role: 'Journalist', room: '08' },
] as const;

export const EXHIBITS: readonly Exhibit[] = [
  {
    id: 'E01', chapter: 'Chapter I', category: 'Verdict', title: 'The 1998 conviction',
    subtitle: 'Case 1225 / Christmas Eve, 1997', provenance: 'Certified verdict extract, 1998',
    illustration: 'train',
    sections: [
      { heading: 'The fatal night', text: 'At 11:45 PM on Christmas Eve, 1997, the corridor attendant heard a muffled cry and the crash of a crystal brandy glass inside Compartment 4. When the conductor unlocked the door at 11:52 PM, financier Vikram Sen lay dead beside his shattered glass.' },
      { heading: 'The doctor’s ruling', text: 'His personal physician, Dr. Elena D’Souza—who had been sitting in the dining car when the crash occurred—examined the body and declared: “Fast-acting poison. He drank it from that brandy glass no more than five minutes ago.”' },
      { heading: 'Why Meera Nair was convicted', text: 'Vikram’s niece, Meera Nair, had argued loudly with him at 11:15 PM after he cut her from his will and delivered his brandy tray at 11:18 PM. Her pearl hairpin was found on the floor beside his body. Reopen the sealed railway records before accepting the prosecution’s account.' },
      { heading: 'The case put to the court', text: 'The prosecution joined the argument, the brandy delivery and the hairpin to the physician’s bedside opinion. It presented them as one sequence: a quarrel over the will, an opportunity to poison the glass and a personal object left behind. The verdict does not record an eyewitness to anyone administering poison.' },
      { heading: 'What the verdict leaves open', text: 'The extract describes where the hairpin was found, but does not establish when it arrived there. It also relies on the preliminary assessment of the drink. The later laboratory annex and witness records are separate documents; their contents were not part of this verdict extract.' },
    ],
  },
  {
    id: 'E02', chapter: 'Chapter II', category: 'Forensics', title: 'The brandy & stomach lab annex',
    subtitle: 'Decanter, glass & toxicology review', provenance: 'Later forensic chemistry annex, linked to sealed exhibits',
    illustration: 'tonic',
    sections: [
      { heading: 'The untouched brandy', text: 'Chemical testing of the leftover brandy inside the crystal decanter and the residue on the shattered glass shards detected zero traces of poison. The brandy Meera delivered at 11:18 PM was completely harmless.' },
      { heading: 'What was actually in his stomach', text: 'Aconite alkaloid was found in Vikram’s stomach contents, together with warm milk and a mild sleeping tonic. The laboratory found no poison in the brandy samples. The original bedside opinion was made before toxicology results were available.' },
      { heading: 'A second sample', text: 'A dark residue on a folded handkerchief found near the service tray also tested positive for aconite. Its embroidered initials, R.K., were noted in the inventory. The chemist could not determine when the residue was deposited.' },
      { heading: 'Separate exhibits', text: 'The inventory lists the decanter, glass fragments, stomach sample and handkerchief as separate exhibits. A positive result in one item does not mean every item contained the same substance. The laboratory recorded the handkerchief’s initials as an identifying detail, not as proof of who last handled it.' },
      { heading: 'The limits of this annex', text: 'The annex describes what was found in the submitted samples, not who prepared the drink or when. It gives no account of the unattended tray. The microscopy notes and supplementary comparison examine the samples in greater detail.' },
    ],
  },
  {
    id: 'E03', chapter: 'Chapter III', category: 'Forensics', title: 'The toxicology notes',
    subtitle: 'Microscopy & sample comparison', provenance: 'Sealed toxicology annex, post-conviction review',
    illustration: 'watch',
    sections: [
      { heading: 'The capsule fragments', text: 'The laboratory identified fragments of a slow-release capsule in the stomach contents. In this case the laboratory estimated a 20–30 minute interval between swallowing and collapse; the interval is an estimate, not a clock.' },
      { heading: 'A wider window', text: 'Working backward from the 11:45 PM collapse places ingestion approximately between 11:15 and 11:25 PM. The analysis cannot establish when the drink was prepared or who handled it beforehand.' },
      { heading: 'The handkerchief', text: 'The aconite on R.K.’s handkerchief came from a liquid preparation, whereas the stomach sample contained a dry capsule preparation. The two samples also had different manufacturing markers. The handkerchief was not the source of the fatal dose.' },
      { heading: 'Reading the interval', text: 'The estimated window describes when Vikram may have swallowed the dose, not necessarily when it was placed in the tonic. A drink prepared earlier could have been left where someone else might handle it. The estimate alone cannot exclude a guest who was elsewhere at the moment of collapse.' },
      { heading: 'A comparison still needed', text: 'Finding capsule fragments establishes a form of delivery, but the fragments do not name an owner. The search inventory describes two supplies of a similar type; the later comparison records whether the samples can be distinguished. Both records are needed to follow that trail.' },
    ],
  },
  {
    id: 'E04', chapter: 'Chapter IV', category: 'Witnesses', title: 'The 11:20 PM corridor & dining logs',
    subtitle: 'Witnessed movements and gaps in the record', provenance: 'Corridor attendant Ramesh & dining steward K. Joseph',
    illustration: 'timeline',
    sections: [
      { heading: 'The dining car', text: 'Steward K. Joseph logged Siddharth Menon at 11:10 PM, Ananya Chatterjee at 11:15 PM, Meera Nair at 11:25 PM and Dr. D’Souza at 11:30 PM. He saw them there when the alarm sounded, but could not watch the door continuously while serving.' },
      { heading: 'The bridge game', text: 'Ramesh served tea to Rohan Kapoor, Captain Verma and Nalini Bose in Compartment 3 at 11:20 PM. They say their game began at 11:15 and lasted until the alarm; Ramesh cannot independently confirm their whereabouts before or after his visit.' },
      { heading: 'The tonic and the corridor', text: 'Meera delivered the brandy at 11:18 PM. At about 11:20 PM, Ramesh saw Dr. D’Souza carry the nightly tonic into Compartment 4. The tonic had waited unattended on a service tray in the corridor before then; Ramesh did not watch it continuously. Meera reported her hairpin missing at 11:00 PM.' },
      { heading: 'A torn ticket and a missing minute', text: 'Ramesh found a torn luggage receipt marked “N. Bose” by the service tray. He also saw Siddharth leave the dining car briefly at 11:17, returning with a sealed envelope before 11:20. Neither observation establishes what happened to the tonic.' },
      { heading: 'What Joseph could verify', text: 'Joseph’s entries record arrivals and his later sighting at the alarm. They are not a continuous roll call: while he served passengers, the dining-car door was not always in view. An entry therefore places a guest at a particular time, not necessarily at the table for every intervening minute.' },
      { heading: 'What Ramesh could verify', text: 'The tea service places the three bridge players together at 11:20 PM. Their longer account comes from the players themselves. The receipt and the brief absence are recorded observations; the interviews contain the explanations offered for each.' },
    ],
  },
  {
    id: 'E05', chapter: 'Chapter V', category: 'Forensics', title: 'The locked door & search inventory',
    subtitle: 'Coach X-7 blueprint & sealed search inventory', provenance: 'Railway carriage plan and sealed luggage searches',
    illustration: 'coach',
    sections: [
      { heading: 'No intruder at 11:45 PM', text: 'Compartment 4’s exterior windows were sealed against the winter storm, and the door was locked from the inside with its thumbturn. No one entered or escaped at 11:45 PM; Vikram was alone when the delayed capsule took effect.' },
      { heading: 'Three items collected', text: 'Investigators recorded a partially used capsule strip in Dr. D’Souza’s locked medical bag, a railway first-aid box in the service cupboard, and a small stoppered bottle in Rohan’s luggage. The bottle and the handkerchief both bore R.K.’s initials. Each item was sealed separately for later review.' },
      { heading: 'Two similar supplies', text: 'Both the doctor’s strip and the railway box contained capsules of the same type. The original inventory recorded a green seal on the doctor’s strip and a blue seal on the railway box. Ramesh says the service cupboard was unlocked; the doctor kept the key to her own bag on her person throughout the evening.' },
      { heading: 'The door and its key', text: 'The carriage plan shows the compartment opening onto the shared corridor. The conductor used the railway master key after the alarm; the interior thumbturn and sealed windows are recorded in the search. These observations concern the room at discovery, not every approach to the service tray beforehand.' },
      { heading: 'From inventory to laboratory', text: 'The green and blue seals identify separately collected supplies in the inventory. Their similar appearance cannot by itself establish which, if either, matches the stomach fragments. The supplementary record contains the controls used for that comparison.' },
    ],
  },
  {
    id: 'E06', chapter: 'Chapter VI', category: 'Documents', title: 'Vikram’s locked desk drawer',
    subtitle: 'Seven scores to settle on Christmas Day', provenance: 'Sealed correspondence recovered from Compartment 4',
    sections: [
      { heading: 'The seven sealed files', text: 'Vikram had prepared a Medical Council complaint about Dr. D’Souza’s records; evidence of Rohan’s embezzlement; a demand for Verma’s debt secured on his home; proof of Nalini’s forged dagger; a refusal to rescue Siddharth’s tea estate; a threatened lawsuit against Ananya’s newspaper; and a will excluding Meera. Each was to be delivered or announced on Christmas Day.' },
      { heading: 'Two unsigned threats', text: 'An unsigned note tucked into the debt file reads, “Before morning, this ends.” Another, in the shipping file, says, “You will not post those papers.” Neither note was attributed by the handwriting examiner; both files were handled by multiple people.' },
      { heading: 'Instructions for Christmas morning', text: 'The files contain a series of replies: the physician asked for the complaint to be withdrawn; Rohan requested time to repay the trust; and Nalini offered to buy back the dagger. Vikram refused each request in writing. His letters show urgency for more than one guest, but establish no killer on their own.' },
      { heading: 'The debt and the estate', text: 'Verma’s file concerns a debt secured against his home. Siddharth’s records concern a failing tea estate and Vikram’s refusal to help. Both faced serious consequences, but the correspondence does not say where either man was during the relevant interval.' },
      { heading: 'The will and the newspaper', text: 'The will excludes Meera; the legal papers threaten Ananya’s newspaper. Each document offers a reason for anger, not evidence that its subject handled the tonic. The unsigned threats are likewise unattributed, even though they were found among other guests’ files.' },
    ],
  },
  {
    id: 'E07', chapter: 'Chapter VII', category: 'Witnesses', title: 'Suspect interviews (1997)',
    subtitle: 'Seven accounts, recorded separately', provenance: 'Original December 25 transcripts',
    sections: [
      { heading: 'Meera Nair · Compartment 5', text: '“I argued with my uncle about the will, then brought his brandy at 11:18. I went to the dining car after that. My pearl hairpin was missing before dinner.” Joseph confirms her arrival at 11:25, but not every minute after she left the tray.' },
      { heading: 'Rohan Kapoor · Compartment 2', text: '“Vikram threatened to expose my accounts. I joined bridge at 11:15 and stayed until the crash. The bottle is an old specimen from our shipping trust: I intended to show him evidence of mislabeled cargo.” Verma and Nalini support the game; Ramesh independently saw all three at 11:20. The bottle’s seal was found intact.' },
      { heading: 'Captain Arjun Verma · Compartment 3', text: '“He meant to take my home over an old debt. I hosted bridge from 11:15; I did not leave the table.” His fellow players agree, and Ramesh saw him at 11:20. The other intervals depend on the players’ accounts.' },
      { heading: 'Nalini Bose · Compartment 1', text: '“Vikram threatened to call my dagger a forgery. I left my luggage receipt on the tray when I asked Ramesh for directions before bridge.” Ramesh remembers the question at 11:12. Both players corroborate her game; the attendant confirms her presence at 11:20, not the entire game.' },
      { heading: 'Siddharth Menon · Compartment 7', text: '“My brother refused to save the estate. I entered the dining car at 11:10 and was there when the glass broke.” When confronted with his brief absence, Siddharth admits collecting an envelope. Joseph’s 11:19 receipt records a sealed telegram for him; it remained sealed until Joseph saw him open it in the dining car.' },
      { heading: 'Ananya Chatterjee · Compartment 8', text: '“His lawsuit would have ruined my newspaper. I reached the dining car at 11:15 and was still there at the crash.” Joseph logged her arrival and saw her at the alarm; he cannot vouch for every intervening minute.' },
      { heading: 'Dr. Elena D’Souza · Compartment 6', text: '“I took Vikram his tonic, then joined the dining car at 11:30. When the glass broke I rushed to help; I thought he had taken fast-acting poison in his brandy.” Joseph confirms her arrival and presence at the alarm. Her bedside opinion preceded the laboratory examination.' },
    ],
  },
  {
    id: 'E08', chapter: 'Chapter VIII', category: 'Documents', title: 'The supplementary comparison',
    subtitle: 'Chain of custody, sample controls & correspondence', provenance: 'Post-conviction laboratory and railway records',
    sections: [
      { heading: 'The bottle and the handkerchief', text: 'Rohan’s sealed bottle contained the same kind of liquid preparation as the handkerchief, with matching manufacturing markers. The bottle’s seal was intact when collected; the handkerchief contained an older, dried trace. The chemist could not determine who left it near the tray or whether the trace came from this bottle.' },
      { heading: 'Two capsule controls', text: 'Both capsule supplies in E05 belong to the same broad product line. The manufacturer’s retained records distinguish the green-sealed sample from the blue-sealed sample by a trace marker in the shell. The stomach fragments carry the green-seal marker, not the blue-seal marker. A control test of each sealed sample confirmed the distinction.' },
      { heading: 'The search record', text: 'Ramesh and the conductor signed the inventory: the physician’s bag was locked when opened in her presence. Earlier, both had seen its key attached to her wrist chain; Ramesh noted it there at 11:15 and again as she delivered the tonic. The service cupboard, by contrast, was accessible to passengers. The records do not show anyone else obtaining her key.' },
      { heading: 'The unanswered question', text: 'The laboratory cannot identify the person who administered the dose. Compare the marked supply and its custody with the tonic delivery, the witnesses’ gaps and the correspondence. A suspicious object can have an innocent explanation; an alibi for the crash need not cover preparation.' },
      { heading: 'The meaning of a match', text: 'The green-seal marker connects the stomach fragments to the same identified supply represented by the green control. It does not record who removed a capsule or placed it in a drink. The inventory and the witness accounts must be considered alongside the laboratory result.' },
      { heading: 'An incomplete chain of events', text: 'The search record describes custody of the bag and observations of its key, while the corridor log leaves a period when the tray was unattended. Neither observation fills every minute of the evening. A conclusion must account for both, rather than treating either as a complete eyewitness account.' },
    ],
  },
];

export const VERDICT_FIELDS = [
  { id: 'killer', label: 'Who killed Vikram Sen?', options: ['Dr. Elena D’Souza', 'Meera Nair', 'Rohan Kapoor', 'Captain Arjun Verma', 'Nalini Bose', 'Siddharth Menon', 'Ananya Chatterjee'] },
  { id: 'framed', label: 'Whose conviction must be overturned?', options: ['Meera Nair', 'Dr. Elena D’Souza', 'Rohan Kapoor', 'Captain Arjun Verma', 'Nalini Bose', 'Siddharth Menon', 'Ananya Chatterjee'] },
  { id: 'motive', label: 'What was the killer’s motive?', options: ['Prevent a professional complaint from being posted', 'Inherit the estate after being cut from the will', 'Conceal embezzlement from the shipping trust', 'Prevent a forged dagger from being exposed', 'Protect a home from a debt', 'Prevent a newspaper lawsuit', 'Save a failing tea estate'] },
  { id: 'access', label: 'Which account best fits the medical evidence?', options: ['A delayed dose in the tonic, followed by a misleading account of the brandy', 'A delayed dose in the brandy, followed by an accurate medical account', 'A liquid dose in the tonic, followed by an accurate medical account', 'A liquid dose in the brandy, followed by a misleading account of the tonic'] },
] as const;

export type VerdictField = (typeof VERDICT_FIELDS)[number]['id'];
export type VerdictAnswers = Record<VerdictField, string>;

export const EVIDENCE_CLAIMS = [
  { id: 'brandy', label: 'Proof the brandy was not poisoned', expected: 'E02', pages: [1, 2] },
  { id: 'timing', label: 'The estimated delay or ingestion window', expected: 'E03', pages: [1, 2] },
  { id: 'opportunity', label: 'The tonic delivery and unattended tray', expected: 'E04', pages: [3] },
  { id: 'physical', label: 'The laboratory comparison of the two capsule supplies', expected: 'E08', pages: [2] },
  { id: 'motive', label: 'The killer’s motive to silence Vikram', expected: 'E06', pages: [1, 3] },
] as const;

export type EvidenceClaim = (typeof EVIDENCE_CLAIMS)[number]['id'];
export type EvidenceAnswers = Record<EvidenceClaim, { chapter: string; page: string }>;

/** Scores this standalone study only; never authorizes live game progression. */
export function checkPreviewVerdict(answers: VerdictAnswers, evidence: EvidenceAnswers): 'incomplete' | 'incorrect' | 'accepted' {
  if (VERDICT_FIELDS.some((field) => !answers[field.id]) || EVIDENCE_CLAIMS.some((claim) => !evidence[claim.id]?.chapter || !evidence[claim.id]?.page)) return 'incomplete';
  const findingsMatch = VERDICT_FIELDS.every((field) => answers[field.id] === field.options[0]);
  const evidenceMatches = EVIDENCE_CLAIMS.every((claim) => {
    const reference = evidence[claim.id];
    return reference.chapter === claim.expected && claim.pages.some((page) => reference.page === String(page));
  });
  return findingsMatch && evidenceMatches ? 'accepted' : 'incorrect';
}
