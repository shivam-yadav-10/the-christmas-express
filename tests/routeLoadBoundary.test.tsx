import { lazy, Suspense } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RouteLoadBoundary } from '../src/components/RouteLoadBoundary';

afterEach(() => vi.restoreAllMocks());

describe('Lazy route recovery', () => {
  it('shows loading while a route is downloading and renders it when available', async () => {
    let finish!: (value: { default: () => JSX.Element }) => void;
    const Page = lazy(() => new Promise<{ default: () => JSX.Element }>(resolve => { finish = resolve; }));
    render(
      <MemoryRouter>
        <RouteLoadBoundary pathname="/puzzle">
          <Suspense fallback={<p role="status">Arriving...</p>}><Page /></Suspense>
        </RouteLoadBoundary>
      </MemoryRouter>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Arriving...');
    await act(async () => { finish({ default: () => <h1>Puzzle ready</h1> }); });
    expect(screen.getByRole('heading', { name: 'Puzzle ready' })).toBeInTheDocument();
  });

  it('reports a rejected chunk and provides reload and platform recovery', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const Page = lazy(() => Promise.reject(new Error('Chunk unavailable')));
    render(
      <MemoryRouter>
        <RouteLoadBoundary pathname="/puzzle">
          <Suspense fallback={<p role="status">Arriving...</p>}><Page /></Suspense>
        </RouteLoadBoundary>
      </MemoryRouter>,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('saved progress will not be reset');
    expect(screen.getByRole('button', { name: 'Reload journey' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Return to the platform' })).toHaveAttribute('href', '/');
    expect(log).toHaveBeenCalled();
  });

  it('clears the route error when navigating to another screen', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    function BrokenPage(): JSX.Element { throw new Error('Render failed'); }
    const { rerender } = render(
      <MemoryRouter><RouteLoadBoundary pathname="/broken"><BrokenPage /></RouteLoadBoundary></MemoryRouter>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Return to the platform' }));
    rerender(
      <MemoryRouter><RouteLoadBoundary pathname="/"><h1>The platform</h1></RouteLoadBoundary></MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: 'The platform' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
