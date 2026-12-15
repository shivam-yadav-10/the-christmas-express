import { useEffect, useRef, useState, type ReactNode } from 'react';
import { EXHIBITS, type Exhibit } from '../game/overrideCase';

type ArchiveProps = {
  pins: string[];
  onTogglePin: (id: string) => void;
  requestedExhibit: string | null;
  onRequestHandled: () => void;
  illustration: (kind: Exhibit['illustration']) => ReactNode;
};

export function OverrideArchive({ pins, onTogglePin, requestedExhibit, onRequestHandled, illustration }: ArchiveProps) {
  const [folderOpen, setFolderOpen] = useState(false);
  const [selected, setSelected] = useState<Exhibit | null>(null);
  const [page, setPage] = useState(0);
  const [turn, setTurn] = useState<{ from: number; to: number; direction: 'forward' | 'backward' } | null>(null);
  const [closing, setClosing] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const spread = useRef<HTMLDivElement>(null);
  const leaf = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const turnTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function openExhibit(item: Exhibit, trigger?: HTMLElement) {
    returnFocus.current = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setFolderOpen(true);
    setSelected(item);
    setPage(0);
    setTurn(null);
    setClosing(false);
  }

  useEffect(() => {
    if (!requestedExhibit) return;
    const item = EXHIBITS.find((exhibit) => exhibit.id === requestedExhibit);
    if (item) openExhibit(item);
    onRequestHandled();
  }, [requestedExhibit, onRequestHandled]);

  useEffect(() => {
    if (!selected) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (closeTimer.current) clearTimeout(closeTimer.current);
      if (turnTimer.current) clearTimeout(turnTimer.current);
    };
  }, [selected]);

  function closeBook() {
    if (closing) return;
    setClosing(true);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    closeTimer.current = setTimeout(() => {
      setSelected(null);
      setClosing(false);
      returnFocus.current?.focus();
    }, reducedMotion ? 0 : 420);
  }

  function turnPage(next: number) {
    if (!selected || closing || turn || next < 0 || next >= selected.sections.length) return;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion) {
      setTurn({ from: page, to: next, direction: next > page ? 'forward' : 'backward' });
      turnTimer.current = setTimeout(() => setTurn(null), 850);
    }
    setPage(next);
    if (window.matchMedia?.('(max-width: 47.5rem)').matches && spread.current && leaf.current) {
      const top = spread.current.scrollTop + leaf.current.getBoundingClientRect().top - spread.current.getBoundingClientRect().top;
      spread.current.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  }

  function pageContent(index: number) {
    if (!selected) return null;
    return <>
      <span className="ov-page-kicker">THE CHRISTMAS EXPRESS · {selected.id}</span>
      <section className="ov-document-section ov-dropcap">
        <h3>{selected.sections[index].heading}</h3>
        <p>{selected.sections[index].text}</p>
      </section>
      <span className="ov-page-number">{index + 1} / {selected.sections.length}</span>
    </>;
  }

  function handleKeys(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeBook();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      turnPage(page + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      turnPage(page - 1);
    } else if (event.key === 'Tab') {
      const controls = dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])');
      if (!controls?.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  return <section className="ov-archive" aria-labelledby="ov-archive-title">
    <div className="ov-archive-heading">
      <div><p className="ov-eyebrow">Recovered from Coach X-7</p><h2 id="ov-archive-title">The case archive</h2></div>
      <p>{folderOpen ? 'Choose a document to open its pages.' : 'A forgotten case, waiting to be opened.'}</p>
    </div>
    <div className={`ov-folder ${folderOpen ? 'ov-folder-open' : ''}`}>
      {folderOpen && <div className="ov-folder-documents" aria-label="Archive documents">
        {EXHIBITS.map((item, index) => <button
          type="button" className="ov-folder-document" key={item.id}
          style={{ '--document-index': index } as React.CSSProperties}
          onClick={(event) => openExhibit(item, event.currentTarget)}
        >
          <span>{item.id} / {item.category}</span><strong>{item.title}</strong><small>{item.chapter}{pins.includes(item.id) ? ' · Pinned' : ''}</small>
        </button>)}
      </div>}
      <button type="button" className="ov-folder-cover" aria-expanded={folderOpen} onClick={() => setFolderOpen(!folderOpen)}>
        <span className="ov-folder-stamp">X–7</span>
        <span className="ov-folder-label"><small>RAILWAY ARCHIVES · CASE 1225</small><strong>The 11:45 Collapse</strong><em>{folderOpen ? 'Close the folder' : 'Open the case folder'}</em></span>
        <span className="ov-folder-action" aria-hidden="true">{folderOpen ? '−' : '+'}</span>
      </button>
    </div>

    {selected && <div className={`ov-book-overlay ${closing ? 'ov-book-overlay-closing' : ''}`} onClick={(event) => {
      if (event.target === event.currentTarget) closeBook();
    }}>
      <div className={`ov-book ${closing ? 'ov-book-closing' : ''}`} role="dialog" aria-modal="true" aria-labelledby="ov-book-title" tabIndex={-1} ref={dialog} onKeyDown={handleKeys}>
        <button className="ov-book-close" type="button" onClick={closeBook} aria-label="Close book">×</button>
        <div className="ov-book-spread" ref={spread}>
          <div className="ov-book-cover-page">
            <span className="ov-book-ornament" aria-hidden="true">✦</span>
            <p className="ov-eyebrow">{selected.chapter} · {selected.id}</p>
            <h2 id="ov-book-title">{selected.title}</h2>
            <p className="ov-book-subtitle">{selected.subtitle}</p>
            <div className="ov-book-rule" aria-hidden="true">❧</div>
            <p className="ov-provenance"><span>Archive source</span>{selected.provenance}</p>
            {illustration(selected.illustration)}
            <button type="button" className="ov-book-pin" aria-pressed={pins.includes(selected.id)} onClick={() => onTogglePin(selected.id)}>{pins.includes(selected.id) ? 'Unpin chapter' : 'Pin to evidence board'}</button>
          </div>
          <div className="ov-book-leaf" ref={leaf}>
            <div className="ov-book-page">{pageContent(turn?.direction === 'backward' ? turn.from : page)}</div>
            {turn && <div className={`ov-turning-sheet ov-turn-${turn.direction}`} aria-hidden="true">
              <div className="ov-sheet-front ov-book-page">{pageContent(turn.direction === 'forward' ? turn.from : turn.to)}</div>
              <div className="ov-sheet-back"><span>✦</span></div>
            </div>}
          </div>
        </div>
        <div className="ov-book-controls">
          <button type="button" disabled={page === 0 || closing} aria-disabled={turn ? true : undefined} onClick={() => turnPage(page - 1)}>← Previous page</button>
          <span aria-live="polite">Page {page + 1} of {selected.sections.length}</span>
          <button type="button" disabled={page === selected.sections.length - 1 || closing} aria-disabled={turn ? true : undefined} onClick={() => turnPage(page + 1)}>Next page →</button>
        </div>
      </div>
    </div>}
  </section>;
}
