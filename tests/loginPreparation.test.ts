import { deleteApp } from 'firebase/app';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createServices, EMULATOR_CONFIG, type Services } from '../src/firebase/services';
import { createMemorySession } from '../src/firebase/session';
import { createTeamApi } from '../src/firebase/teamApi';
import { countedGetDoc } from '../src/firebase/counted';

const { authenticate } = vi.hoisted(() => ({ authenticate: vi.fn() }));
vi.mock('firebase/auth', async importOriginal => ({
  ...await importOriginal<typeof import('firebase/auth')>(),
  signInAnonymously: authenticate,
}));
vi.mock('../src/firebase/counted', () => ({
  countedGetDoc: vi.fn(async () => ({ exists: () => false })),
}));

let services: Services | undefined;
afterEach(async () => {
  if (services) await deleteApp(services.app);
  services = undefined;
  vi.restoreAllMocks();
  authenticate.mockReset();
  vi.clearAllMocks();
});

function loginApi() {
  services = createServices({ config: EMULATOR_CONFIG, useEmulator: false, appName: 'login-preparation' });
  vi.spyOn(services.auth, 'authStateReady').mockResolvedValue();
  return createTeamApi(services, createMemorySession(null));
}

describe('Login authentication preparation', () => {
  it('shares an in-flight anonymous sign-in between concurrent warm-ups', async () => {
    const api = loginApi();
    let finish!: (value: { user: { uid: string } }) => void;
    authenticate.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    const first = api.prepareSignIn();
    const second = api.prepareSignIn();
    await vi.waitFor(() => expect(authenticate).toHaveBeenCalledTimes(1));
    finish({ user: { uid: 'prepared-device' } });
    await Promise.all([first, second]);
    expect(countedGetDoc).toHaveBeenCalledTimes(1);
    expect(vi.mocked(countedGetDoc).mock.calls[0][0].path).toBe('config/main');
  });

  it('retries authentication after a failed warm-up', async () => {
    const api = loginApi();
    authenticate.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ user: { uid: 'prepared-device' } });
    await expect(api.prepareSignIn()).rejects.toThrow('offline');
    await expect(api.prepareSignIn()).resolves.toBeUndefined();
    expect(authenticate).toHaveBeenCalledTimes(2);
  });

  it('reuses pending preparation when a key is submitted before authentication finishes', async () => {
    const api = loginApi();
    let finish!: (value: { user: { uid: string } }) => void;
    authenticate.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    const preparation = api.prepareSignIn();
    const submission = expect(api.signIn('NO-SUCH-TEAM')).rejects.toMatchObject({ code: 'unknown-key' });
    await vi.waitFor(() => expect(authenticate).toHaveBeenCalledTimes(1));
    expect(countedGetDoc).not.toHaveBeenCalled();
    finish({ user: { uid: 'prepared-device' } });
    await Promise.all([preparation, submission]);
    expect(authenticate).toHaveBeenCalledTimes(1);
    expect(countedGetDoc).toHaveBeenCalledTimes(2);
    expect(vi.mocked(countedGetDoc).mock.calls.map(call => call[1])).toEqual(['login-warmup', 'claim']);
  });

  it('retries a failed Firestore connection warm-up', async () => {
    const api = loginApi();
    authenticate.mockResolvedValue({ user: { uid: 'prepared-device' } });
    vi.mocked(countedGetDoc).mockRejectedValueOnce(new Error('connection failed'));
    await expect(api.prepareSignIn()).rejects.toThrow('connection failed');
    await expect(api.prepareSignIn()).resolves.toBeUndefined();
    expect(countedGetDoc).toHaveBeenCalledTimes(2);
  });
});
