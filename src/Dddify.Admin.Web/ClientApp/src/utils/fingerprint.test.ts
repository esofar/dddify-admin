import { beforeEach, expect, it, vi } from 'vitest';

const getThumbmark = vi.hoisted(() => vi.fn());
vi.mock('@thumbmarkjs/thumbmarkjs', () => ({ getThumbmark }));

beforeEach(() => {
  vi.resetModules();
  getThumbmark.mockReset();
});

it('shares pending and completed results and prefers visitorId', async () => {
  const { getFingerprint } = await import('./fingerprint');
  getThumbmark.mockResolvedValue({
    visitorId: 'visitor',
    thumbmark: 'hash',
    components: {
      system: {
        platform: 'Win32',
        browser: { name: 'Chrome', version: '143.1.2' },
      },
    },
  });
  const pending = getFingerprint();
  expect(getFingerprint()).toBe(pending);
  await expect(pending).resolves.toEqual({
    deviceId: 'visitor',
    deviceName: 'Chrome 143 on Windows',
  });
  expect(getFingerprint()).toBe(pending);
  expect(getThumbmark).toHaveBeenCalledOnce();
});

it.each([
  ['iPhone like Mac OS X', 'iOS'],
  ['iPad like Mac OS X', 'iPadOS'],
  ['Linux Android', 'Android'],
  ['MacIntel', 'macOS'],
  ['Linux x86_64', 'Linux'],
])(
  'identifies %s and uses thumbmark without visitorId',
  async (useragent, os) => {
    const { getFingerprint } = await import('./fingerprint');
    getThumbmark.mockResolvedValue({
      visitorId: '',
      thumbmark: 'hash',
      components: { system: { useragent, browser: { name: 'Browser' } } },
    });
    await expect(getFingerprint()).resolves.toEqual({
      deviceId: 'hash',
      deviceName: `Browser on ${os}`,
    });
  },
);

it('retains the ID when metadata is unavailable', async () => {
  const { getFingerprint } = await import('./fingerprint');
  getThumbmark.mockResolvedValue({
    thumbmark: 'hash',
    components: { system: false },
  });
  await expect(getFingerprint()).resolves.toEqual({
    deviceId: 'hash',
    deviceName: 'Unknown Device',
  });
});

it.each(['empty', 'rejected', 'thrown'])(
  'caches the fallback for %s results',
  async (mode) => {
    const { getFingerprint } = await import('./fingerprint');
    if (mode === 'empty') getThumbmark.mockResolvedValue({ thumbmark: '' });
    if (mode === 'rejected')
      getThumbmark.mockRejectedValue(new Error('failed'));
    if (mode === 'thrown')
      getThumbmark.mockImplementation(() => {
        throw new Error('failed');
      });
    const result = await getFingerprint();
    expect(result).toEqual({
      deviceId: 'unknown',
      deviceName: 'Unknown Device',
    });
    expect(await getFingerprint()).toBe(result);
    expect(getThumbmark).toHaveBeenCalledOnce();
  },
);
