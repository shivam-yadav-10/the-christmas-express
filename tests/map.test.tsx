import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { NetworkMap, ORIGIN_STATIONS, type MapRoute } from '../src/components/map/NetworkMap';
import { ORIGINS, originById } from '../src/game/origins';
import { curvedPath, graticulePaths, MAP_HEIGHT, MAP_WIDTH, projectToMap } from '../src/lib/geo';
import { renderWithProviders } from './render';

describe('map projection', () => {
  it('places the five cities where they belong relative to each other', () => {
    const at = (id: Parameters<typeof originById>[0]) => projectToMap(originById(id));
    expect(at('kolkata').x).toBeGreaterThan(at('hyderabad').x); // Kolkata is east of Hyderabad
    expect(at('hyderabad').x).toBeGreaterThan(at('mumbai').x); // Hyderabad is east of Mumbai
    expect(at('jaipur').y).toBeLessThan(at('mumbai').y); // Jaipur is north of Mumbai (smaller y is further up)
    expect(at('goa').y).toBeGreaterThan(at('mumbai').y); // Goa is south of Mumbai
    expect(at('mumbai').x).toBeGreaterThan(at('goa').x - 40);
  });

  it('keeps every city inside the map box', () => {
    ORIGINS.forEach((origin) => {
      const { x, y } = projectToMap(origin);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(MAP_WIDTH);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(MAP_HEIGHT);
    });
  });

  it('draws curves between two points and a graticule', () => {
    expect(curvedPath({ x: 0, y: 0 }, { x: 100, y: 0 }, 0)).toBe('M0 0 Q 50.00 0.00 100 0');
    expect(curvedPath({ x: 0, y: 0 }, { x: 100, y: 0 }, 0.2)).toBe('M0 0 Q 50.00 20.00 100 0');
    expect(graticulePaths(5).length).toBeGreaterThan(8);
  });

  it('gives each origin a named colour, so colour is never the only signal', () => {
    expect(ORIGINS.map((origin) => origin.colour.name)).toEqual(['Amber', 'Red', 'Blue', 'Green', 'Turquoise']);
  });
});

describe('NetworkMap', () => {
  const routes: MapRoute[] = [
    { id: 'goa-mumbai', from: 'goa', to: 'mumbai', state: 'lit' },
    { id: 'mumbai-hyderabad', from: 'mumbai', to: 'hyderabad', state: 'dim' },
    { id: 'jaipur-kolkata', from: 'jaipur', to: 'kolkata', state: 'hidden' },
  ];

  it('draws every station and only the routes that are not hidden', () => {
    const { container } = renderWithProviders(<NetworkMap stations={ORIGIN_STATIONS} routes={routes} />, { motion: 'full' });
    expect(container.querySelectorAll('[data-station]')).toHaveLength(5);
    expect(container.querySelector('[data-route="goa-mumbai"]')).toHaveAttribute('data-state', 'lit');
    expect(container.querySelector('[data-route="mumbai-hyderabad"]')).toHaveAttribute('data-state', 'dim');
    expect(container.querySelector('[data-route="jaipur-kolkata"]')).toBeNull();
  });

  it('describes the network in text for screen readers', () => {
    renderWithProviders(<NetworkMap stations={ORIGIN_STATIONS} routes={routes} label="Demo network" />);
    expect(screen.getByRole('img', { name: 'Demo network' })).toBeInTheDocument();
    const list = screen.getByRole('list');
    expect(within(list).getByText('Goa to Mumbai: restored')).toBeInTheDocument();
    expect(within(list).getByText('Mumbai to Hyderabad: not yet restored')).toBeInTheDocument();
    expect(within(list).queryByText(/Jaipur to Kolkata/)).toBeNull();
  });

  it('adds the travelling pulse only with full motion', () => {
    const full = renderWithProviders(<NetworkMap stations={ORIGIN_STATIONS} routes={routes} />, { motion: 'full' });
    expect(full.container.querySelector('.animate-route-pulse')).not.toBeNull();
    full.unmount();
    const reduced = renderWithProviders(<NetworkMap stations={ORIGIN_STATIONS} routes={routes} />, { motion: 'reduce' });
    expect(reduced.container.querySelector('.animate-route-pulse')).toBeNull();
    expect(reduced.container.querySelector('[data-route="goa-mumbai"]')).toHaveAttribute('data-state', 'lit');
  });

  it('marks a location that is not decided yet with a dashed ring and no invented place', () => {
    const { container } = renderWithProviders(
      <NetworkMap stations={[{ id: 'gtci', name: 'GTCI', lat: 20, lon: 80, placeholder: true }]} routes={[]} />,
    );
    expect(container.querySelector('[data-station="gtci"] circle[stroke-dasharray]')).not.toBeNull();
  });
});
