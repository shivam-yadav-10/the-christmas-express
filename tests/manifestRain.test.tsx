import { render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ManifestRain } from '../src/pages/ManifestRain';

const scene = vi.hoisted(() => ({
  setReducedMotion: vi.fn(),
  setSurfacesVisible: vi.fn(),
  dispose: vi.fn(),
  mount: vi.fn(),
}));
vi.mock('../src/pages/manifestRainScene', () => ({ mountManifestRain: scene.mount }));

describe('Manifest rain', () => {
  afterEach(() => vi.clearAllMocks());

  it('mounts the homepage rain renderer, updates motion and disposes it', async () => {
    scene.mount.mockReturnValue({ setReducedMotion: scene.setReducedMotion, setSurfacesVisible: scene.setSurfacesVisible, dispose: scene.dispose });
    const { container, rerender, unmount } = render(<ManifestRain reducedMotion={false} />);
    await waitFor(() => expect(scene.mount).toHaveBeenCalledWith(container.querySelector('.manifest-rain'), false, true));
    rerender(<ManifestRain reducedMotion />);
    expect(scene.setReducedMotion).toHaveBeenCalledWith(true);
    unmount();
    expect(scene.dispose).toHaveBeenCalledTimes(1);
  });

  it('keeps panel splash surfaces disabled during the introduction and enables them for the puzzle', async () => {
    scene.mount.mockReturnValue({ setReducedMotion: scene.setReducedMotion, setSurfacesVisible: scene.setSurfacesVisible, dispose: scene.dispose });
    const { container, rerender } = render(<ManifestRain reducedMotion={false} surfacesVisible={false} />);
    await waitFor(() => expect(scene.mount).toHaveBeenCalledWith(container.querySelector('.manifest-rain'), false, false));
    rerender(<ManifestRain reducedMotion={false} surfacesVisible />);
    expect(scene.setSurfacesVisible).toHaveBeenLastCalledWith(true);
    expect(scene.mount).toHaveBeenCalledOnce();
  });

  it('does not mount if the page closes before the renderer loads', async () => {
    const { unmount } = render(<ManifestRain reducedMotion />);
    unmount();
    await import('../src/pages/manifestRainScene');
    await Promise.resolve();
    expect(scene.mount).not.toHaveBeenCalled();
  });
});
