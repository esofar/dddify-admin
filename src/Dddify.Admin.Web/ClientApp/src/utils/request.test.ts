import { history, request } from '@umijs/max';
import { message } from 'antd';
import { afterEach, expect, it, vi } from 'vitest';
import { exchangeRefreshToken } from '@/services/v1/auth';
import {
  authResponseInterceptor,
  clearAccessToken,
  getAccessToken,
  saveAccessToken,
} from './request';

vi.mock('@umijs/max', () => ({
  history: { location: { pathname: '/' }, push: vi.fn() },
  request: vi.fn(),
}));
vi.mock('antd', () => ({ message: { error: vi.fn() } }));
vi.mock('@/utils/fingerprint', () => ({
  getFingerprint: async () => ({ deviceId: 'browser' }),
}));
vi.mock('@/services/v1/auth', () => ({ exchangeRefreshToken: vi.fn() }));

afterEach(() => {
  clearAccessToken();
  history.location.pathname = '/';
  vi.useRealTimers();
  vi.clearAllMocks();
});

it('treats a missing refresh cookie as a signed-out session', async () => {
  vi.useFakeTimers();
  saveAccessToken('expired-token');
  vi.mocked(exchangeRefreshToken).mockRejectedValue({
    response: { status: 401, data: { errorMessage: 'Unauthorized' } },
  });
  const response = { status: 401, config: { url: '/api/v1/me' } };

  await expect(authResponseInterceptor[0](response)).resolves.toBe(response);
  const options = vi.mocked(exchangeRefreshToken).mock.calls[0]?.[0];
  expect(options?.headers).toMatchObject({ 'X-Device-Id': 'browser' });
  expect(options?.skipErrorHandler).toBe(true);
  expect(options?.validateStatus(401)).toBe(false);
  expect(getAccessToken()).toBe('');
  expect(message.error).not.toHaveBeenCalled();
  expect(request).not.toHaveBeenCalled();

  // Startup can already have redirected with a return URL.
  history.location.pathname = '/auth/login';
  vi.runAllTimers();
  expect(history.push).not.toHaveBeenCalled();
});

it('leaves error notification to the request error handler', async () => {
  const error = { response: { status: 504 }, config: { url: '/api/v1/me' } };

  await expect(authResponseInterceptor[1](error)).rejects.toBe(error);
  expect(message.error).not.toHaveBeenCalled();
});
