import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OverridePreview } from '../testing materials/override-preview';
import { checkPreviewVerdict, EVIDENCE_CLAIMS, EXHIBITS, VERDICT_FIELDS, type EvidenceAnswers } from '../testing materials/override-case';

const CORRECT_FINDINGS = {
  killer: 'Dr. Elena D’Souza', framed: 'Meera Nair',
  motive: 'Prevent a professional complaint from being posted',
  access: 'A delayed dose in the tonic, followed by a misleading account of the brandy',
};
const CORRECT_EVIDENCE: EvidenceAnswers = {
  brandy: { chapter: 'E02', page: '1' }, timing: { chapter: 'E03', page: '1' },
  opportunity: { chapter: 'E04', page: '3' }, physical: { chapter: 'E08', page: '2' }, motive: { chapter: 'E06', page: '1' },
};

function openVerdict() {
  fireEvent.click(screen.getByRole('button', { name: /02\s*Corrected verdict/ }));
}

function fillVerdict() {
  for (const field of VERDICT_FIELDS) fireEvent.change(screen.getByLabelText(field.label), { target: { value: CORRECT_FINDINGS[field.id] } });
  for (const claim of EVIDENCE_CLAIMS) {
    fireEvent.change(screen.getByLabelText(claim.label, { exact: true }), { target: { value: CORRECT_EVIDENCE[claim.id].chapter } });
    fireEvent.change(screen.getByLabelText(`Page for ${claim.label}`), { target: { value: CORRECT_EVIDENCE[claim.id].page } });
  }
}

function openDocument(name: RegExp) {
  fireEvent.click(screen.getByRole('button', { name: /Open the case folder/ }));
  fireEvent.click(screen.getByRole('button', { name }));
}

describe('override design study', () => {
  it('opens the folder and book and supports pinning and unpinning', () => {
    render(<OverridePreview />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /E01.*The 1998 conviction/ })).not.toBeInTheDocument();
    openDocument(/E01.*The 1998 conviction/);
    expect(screen.getByRole('dialog', { name: 'The 1998 conviction' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Pin to evidence board' }));
    const board = screen.getByRole('complementary', { name: 'Evidence board' });
    expect(within(board).getByRole('button', { name: /E01\s*The 1998 conviction/ })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Unpin chapter' }));
    expect(within(board).getByText('No chapters pinned yet.')).toBeVisible();
  });

  it('turns the selected document pages in both directions', async () => {
    render(<OverridePreview />);
    openDocument(/E07.*Suspect interviews/);
    expect(screen.getByRole('heading', { name: /Meera Nair · Compartment 5/ })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: /Next page/ }));
    expect(screen.getByRole('heading', { name: /Rohan Kapoor · Compartment 2/ })).toBeVisible();
    expect(document.querySelector('.ov-turn-forward')).toBeInTheDocument();
    await waitFor(() => expect(document.querySelector('.ov-turn-forward')).not.toBeInTheDocument(), { timeout: 1500 });
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowLeft' });
    expect(document.querySelector('.ov-turn-backward')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('heading', { name: /Meera Nair · Compartment 5/ })).toBeVisible(), { timeout: 1500 });
    expect(screen.getByText('Page 1 of 7')).toBeVisible();
  });

  it('closes on the backdrop and returns focus to the open folder', async () => {
    render(<OverridePreview />);
    openDocument(/E05.*The locked door/);
    expect(screen.getByRole('img', { name: 'Coach X-7 compartment plan' })).toBeVisible();
    const overlay = screen.getByRole('dialog').parentElement!;
    fireEvent.click(overlay);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: /E05.*The locked door/ })).toHaveFocus();
    expect(screen.getByRole('button', { name: /Close the folder/ })).toHaveAttribute('aria-expanded', 'true');
  });

  it('closes with Escape and reopens a pinned document from the evidence board', async () => {
    render(<OverridePreview />);
    openDocument(/E01.*The 1998 conviction/);
    fireEvent.click(screen.getByRole('button', { name: 'Pin to evidence board' }));
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const board = screen.getByRole('complementary', { name: 'Evidence board' });
    fireEvent.click(within(board).getByRole('button', { name: /E01.*The 1998 conviction/ }));
    expect(screen.getByRole('dialog', { name: 'The 1998 conviction' })).toBeVisible();
  });

  it('gives each suspect an individual account and acknowledges timeline gaps', () => {
    const interviews = EXHIBITS.find((item) => item.id === 'E07')!;
    expect(interviews.sections).toHaveLength(7);
    for (const name of ['Meera', 'Rohan', 'Arjun', 'Nalini', 'Siddharth', 'Ananya', 'Elena']) {
      expect(interviews.sections.some((section) => section.heading.includes(name))).toBe(true);
    }
    expect(EXHIBITS.find((item) => item.id === 'E04')!.sections.map((section) => section.text).join(' ')).toMatch(/unattended/);
  });

  it('expands every chapter except the seven suspect interviews', () => {
    const expectedPages: Record<string, number> = {
      E01: 5, E02: 5, E03: 5, E04: 6, E05: 5, E06: 5, E07: 7, E08: 6,
    };
    for (const exhibit of EXHIBITS) {
      expect(exhibit.sections).toHaveLength(expectedPages[exhibit.id]);
      expect(new Set(exhibit.sections.map((section) => section.heading)).size).toBe(exhibit.sections.length);
    }
  });

  it('navigates through all pages of an expanded chapter', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduced-motion') }));
    try {
      render(<OverridePreview />);
      openDocument(/E01.*The 1998 conviction/);
      for (let page = 2; page <= 5; page++) {
        fireEvent.click(screen.getByRole('button', { name: /Next page/ }));
        expect(screen.getByText(`Page ${page} of 5`)).toBeVisible();
      }
      expect(screen.getByRole('heading', { name: 'What the verdict leaves open' })).toBeVisible();
      expect(screen.getByRole('button', { name: /Next page/ })).toBeDisabled();
      fireEvent.click(screen.getByRole('button', { name: /Previous page/ }));
      expect(screen.getByText('Page 4 of 5')).toBeVisible();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('presents testable false trails and a comparison requiring more than one exhibit', () => {
    const text = (id: string) => EXHIBITS.find((item) => item.id === id)!.sections.map((section) => section.text).join(' ');
    expect(text('E02')).toMatch(/handkerchief.*R\.K\./);
    expect(text('E03')).toMatch(/handkerchief was not the source/);
    expect(text('E04')).toMatch(/N\. Bose.*Siddharth/);
    expect(text('E07')).toMatch(/11:12.*sealed telegram/);
    expect(text('E05')).toMatch(/green seal.*blue seal/);
    expect(text('E08')).toMatch(/green-seal marker, not the blue-seal marker/);
    expect(text('E08')).not.toMatch(/Dr\. Elena D’Souza/);
  });

  it('opens the supplementary comparison from the archive and offers it as evidence', async () => {
    render(<OverridePreview />);
    openDocument(/E08.*The supplementary comparison/);
    expect(screen.getByRole('dialog', { name: 'The supplementary comparison' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'The bottle and the handkerchief' })).toBeVisible();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /02\s*Corrected verdict/ }));
    expect(within(screen.getByLabelText('The laboratory comparison of the two capsule supplies', { exact: true })).getByRole('option', { name: /E08/ })).toBeInTheDocument();
  });

  it('does not accept a verdict based on the red-herring handkerchief', () => {
    expect(checkPreviewVerdict({ ...CORRECT_FINDINGS, killer: 'Rohan Kapoor' }, CORRECT_EVIDENCE)).toBe('incorrect');
    expect(checkPreviewVerdict(CORRECT_FINDINGS, { ...CORRECT_EVIDENCE, physical: { chapter: 'E05', page: '2' } })).toBe('incorrect');
  });

  it('keeps the line locked for incomplete findings', () => {
    render(<OverridePreview />); openVerdict();
    fireEvent.click(screen.getByRole('button', { name: /Transmit corrected verdict/ }));
    expect(screen.getByRole('status', { name: 'Verdict feedback' })).toHaveTextContent('Complete every finding');
    expect(screen.getByText('ALL TEAMS HELD')).toBeVisible();
  });

  it('rejects an accusation of the framed niece', () => {
    render(<OverridePreview />); openVerdict(); fillVerdict();
    fireEvent.change(screen.getByLabelText('Who killed Vikram Sen?'), { target: { value: 'Meera Nair' } });
    fireEvent.click(screen.getByRole('button', { name: /Transmit corrected verdict/ }));
    expect(screen.getByRole('status', { name: 'Verdict feedback' })).toHaveTextContent('cannot accept');
    expect(screen.getByText('ALL TEAMS HELD')).toBeVisible();
  });

  it('requires the correct evidence references, not just correct findings', () => {
    expect(checkPreviewVerdict(CORRECT_FINDINGS, { ...CORRECT_EVIDENCE, brandy: { chapter: 'E07', page: '1' } })).toBe('incorrect');
  });

  it('requires a page and rejects a wrong or invalid page in the right chapter', () => {
    expect(checkPreviewVerdict(CORRECT_FINDINGS, { ...CORRECT_EVIDENCE, brandy: { chapter: 'E02', page: '' } })).toBe('incomplete');
    expect(checkPreviewVerdict(CORRECT_FINDINGS, { ...CORRECT_EVIDENCE, brandy: { chapter: 'E02', page: '3' } })).toBe('incorrect');
    expect(checkPreviewVerdict(CORRECT_FINDINGS, { ...CORRECT_EVIDENCE, brandy: { chapter: 'E02', page: '99' } })).toBe('incorrect');
  });

  it('accepts alternate directly supporting pages', () => {
    expect(checkPreviewVerdict(CORRECT_FINDINGS, {
      ...CORRECT_EVIDENCE, brandy: { chapter: 'E02', page: '2' },
      timing: { chapter: 'E03', page: '2' }, motive: { chapter: 'E06', page: '3' },
    })).toBe('accepted');
  });

  it('updates page choices and clears the old page when the chapter changes', () => {
    render(<OverridePreview />); openVerdict();
    const claim = 'Proof the brandy was not poisoned';
    const chapter = screen.getByLabelText(claim, { exact: true });
    const page = screen.getByLabelText(`Page for ${claim}`);
    expect(page).toBeDisabled();
    fireEvent.change(chapter, { target: { value: 'E07' } });
    expect(within(page).getAllByRole('option')).toHaveLength(8);
    fireEvent.change(page, { target: { value: '7' } });
    fireEvent.change(chapter, { target: { value: 'E02' } });
    expect(page).toHaveValue('');
    expect(within(page).getAllByRole('option')).toHaveLength(6);
  });

  it('keeps the line locked when a supporting page is missing', () => {
    render(<OverridePreview />); openVerdict(); fillVerdict();
    fireEvent.change(screen.getByLabelText('Page for Proof the brandy was not poisoned'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /Transmit corrected verdict/ }));
    expect(screen.getByRole('status', { name: 'Verdict feedback' })).toHaveTextContent('Complete every finding');
    expect(screen.getByText('ALL TEAMS HELD')).toBeVisible();
  });

  it('releases only the preview for a supported verdict and resets it', () => {
    render(<OverridePreview />); openVerdict(); fillVerdict();
    fireEvent.click(screen.getByRole('button', { name: /Transmit corrected verdict/ }));
    expect(screen.getByText('LINE RELEASED')).toBeVisible();
    expect(screen.getByText(/does not navigate to or unlock the live game/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Reset preview' }));
    expect(screen.getByText('ALL TEAMS HELD')).toBeVisible();
    openVerdict();
    expect(screen.getByLabelText('Who killed Vikram Sen?')).toHaveValue('');
    expect(screen.getByLabelText('Proof the brandy was not poisoned', { exact: true })).toHaveValue('');
    expect(screen.getByLabelText('Page for Proof the brandy was not poisoned')).toBeDisabled();
  });

  it('shows other teams only a help request, not the dossier or verdict form', () => {
    render(<OverridePreview />);
    fireEvent.click(screen.getByRole('button', { name: /03\s*Other teams/ }));
    expect(screen.getByRole('heading', { name: 'The Ghost team needs you.' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'The 1998 conviction' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Who killed Vikram Sen?')).not.toBeInTheDocument();
  });

  it('opens hints progressively and marks emergency release as assistance', () => {
    render(<OverridePreview />);
    fireEvent.click(screen.getByText('Station assistance', { exact: false, selector: 'summary' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reveal hint 1 of 3' }));
    expect(screen.getByRole('button', { name: 'Reveal hint 2 of 3' })).toBeVisible();
    fireEvent.click(screen.getByText('Organizer preview tools', { exact: false, selector: 'summary' }));
    const release = screen.getByRole('button', { name: 'Demonstrate emergency release' });
    expect(release).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(release);
    expect(screen.getByRole('heading', { name: 'The line has been released with assistance.' })).toBeVisible();
    expect(screen.queryByText(/CORRECTED VERDICT ACCEPTED/)).not.toBeInTheDocument();
  });
});
