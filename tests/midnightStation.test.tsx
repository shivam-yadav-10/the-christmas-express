import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MidnightStation } from '../src/components/scene/MidnightStation';
import { mountMidnightDiorama } from '../src/components/scene/midnightDiorama';
import { SettingsControls } from '../src/components/SettingsControls';
import { renderWithProviders } from './render';

const mount = vi.mocked(mountMidnightDiorama);

beforeEach(() => {
  mount.mockReset();
  mount.mockImplementation(() => ({ setReducedMotion: vi.fn(), setWeather: vi.fn(), dispose: vi.fn() }));
});

describe('midnight scene lifecycle', () => {
  it('passes reduced motion to the scene and releases resources on unmount', async () => {
    const { unmount } = renderWithProviders(<MidnightStation />, { motion: 'reduce' });
    await waitFor(() => expect(mount).toHaveBeenCalledOnce());
    expect(mount.mock.calls[0][1].reducedMotion).toBe(true);
    const controller = mount.mock.results[0].value;
    unmount();
    expect(controller.dispose).toHaveBeenCalledOnce();
  });

  it('updates the live motion preference without remounting WebGL', async () => {
    renderWithProviders(<><SettingsControls /><MidnightStation /></>, { motion: 'reduce' });
    await waitFor(() => expect(mount).toHaveBeenCalledOnce());
    const controller = mount.mock.results[0].value;
    fireEvent.change(screen.getByRole('combobox', { name: 'Animation preference' }), { target: { value: 'full' } });
    expect(controller.setReducedMotion).toHaveBeenCalledWith(false);
    expect(mount).toHaveBeenCalledOnce();
  });

  it('shows a visible graphics failure and permits a retry without blocking gameplay', async () => {
    const log = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mount.mockImplementationOnce(() => { throw new Error('WebGL unavailable'); });
    try {
      renderWithProviders(<MidnightStation />);
      expect(await screen.findByRole('status')).toHaveTextContent('Your journey is still available');
      fireEvent.click(screen.getByRole('button', { name: 'Retry 3D scene' }));
      await waitFor(() => expect(mount).toHaveBeenCalledTimes(2));
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
      expect(log).toHaveBeenCalled();
    } finally { log.mockRestore(); }
  });

  it('surfaces context-loss errors after initialization', async () => {
    const log = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      renderWithProviders(<MidnightStation />);
      await waitFor(() => expect(mount).toHaveBeenCalledOnce());
      act(() => mount.mock.calls[0][1].onError(new Error('Context lost')));
      expect(screen.getByRole('status')).toHaveTextContent('could not be displayed');
    } finally { log.mockRestore(); }
  });
});
