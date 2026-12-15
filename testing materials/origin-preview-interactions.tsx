import { createRoot } from 'react-dom/client';
import { GoaPuzzle, JaipurPuzzle, KolkataPuzzle, MumbaiPuzzle } from '../src/pages/OriginInteractions';
import '../src/pages/origin.css';

const puzzles = { goa: GoaPuzzle, mumbai: MumbaiPuzzle, jaipur: JaipurPuzzle, kolkata: KolkataPuzzle };
const origin = document.body.dataset.origin;
if (!origin || !(origin in puzzles)) throw new Error('Preview origin is not configured.');
const Puzzle = puzzles[origin as keyof typeof puzzles];
const clues = document.querySelector<HTMLElement>('.layout > section');
const answer = document.querySelector<HTMLInputElement>('#answer');
const status = document.querySelector<HTMLElement>('#preview-status');
if (!clues || !answer || !status) throw new Error('Preview puzzle elements are missing.');

answer.disabled = true;
answer.readOnly = origin === 'kolkata';
if (answer.readOnly) answer.placeholder = 'Select a compass direction';
status.textContent = 'INTERACTIVE DESIGN PREVIEW · COMPLETE THE OBJECTS TO UNLOCK ANSWER · NO SUBMISSION';
clues.classList.add('origin-objects');
createRoot(clues).render(
  <Puzzle
    onReady={(ready) => {
      answer.disabled = !ready;
      status.textContent = ready
        ? 'INTERACTIVE DESIGN PREVIEW · ANSWER UNLOCKED · NO SUBMISSION'
        : 'INTERACTIVE DESIGN PREVIEW · COMPLETE THE OBJECTS TO UNLOCK ANSWER · NO SUBMISSION';
    }}
    onDirection={(direction) => { answer.value = direction; }}
  />,
);
