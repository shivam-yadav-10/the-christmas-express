import { StrictMode, type ReactElement } from 'react';
import { act, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { JukeboxProvider } from '../src/audio/JukeboxProvider';
import { createMemorySession, type SessionStore } from '../src/firebase/session';
import { GameProvider } from '../src/game/GameProvider';
import type { TeamApi } from '../src/game/teamApi';
import { SettingsProvider } from '../src/settings/SettingsProvider';
import { SETTINGS_STORAGE_KEY, type MotionPreference, type StoredSettings } from '../src/settings/settingsContext';

interface Options {
  route?: string;
  motion?: MotionPreference;
  settings?: Partial<StoredSettings>;
  /** The database for this test. Without one, nothing can sign in. */
  api?: TeamApi;
  /** A saved team id, as if the player had refreshed the page. */
  session?: SessionStore;
  /** Render inside React's strict mode, which runs effects twice in development. */
  strict?: boolean;
}

/** Wait for route imports started by a render or navigation, then commit the resolved page. */
export async function settleRouteImports() {
  await act(async () => { await vi.dynamicImportSettled(); });
}

/** Render with the settings, jukebox and game providers and a memory router. */
export function renderWithProviders(ui: ReactElement, { route = '/', motion, settings, api, session, strict = false }: Options = {}) {
  if (motion || settings) {
    window.localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ audioEnabled: false, motionPreference: motion ?? 'system', ...settings }),
    );
  }
  const store = session ?? createMemorySession(null);
  const tree = (
    <SettingsProvider>
      <JukeboxProvider>
        <GameProvider session={store} loadApi={async () => api ?? Promise.reject(new Error('No database in this test.'))}>
          <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
        </GameProvider>
      </JukeboxProvider>
    </SettingsProvider>
  );
  return render(strict ? <StrictMode>{tree}</StrictMode> : tree);
}
