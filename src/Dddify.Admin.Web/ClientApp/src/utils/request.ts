import type { RequestOptions } from '@@/plugin-request/request';
import { getIntl, history, request } from '@umijs/max';
import { message } from 'antd';
import { exchangeRefreshToken } from '@/services/v1/auth';
import { getFingerprint } from '@/utils/fingerprint';

const AUTHORIZATION_HEADER = 'Authorization';
const DEVICE_ID_HEADER = 'X-Device-Id';

const TOKEN_WHITELIST = [
  '/api/v1/auth/login/password',
  '/api/v1/auth/login/verification-code',
  '/api/v1/auth/login/verification-code/send',
  '/api/v1/auth/login/sms',
  '/api/v1/auth/login/sms-code',
  '/api/v1/auth/token/exchange',
];

const HTTP_ERROR_MESSAGE_MAP: Record<number, string> = {
  400: 'error.http.badRequest',
  403: 'error.http.forbidden',
  404: 'error.http.notFound',
  409: 'error.http.conflict',
  500: 'error.http.internalServerError',
  502: 'error.http.badGateway',
  503: 'error.http.serviceUnavailable',
  504: 'error.http.gatewayTimeout',
};

const HTTP_ERROR_DEFAULT_MESSAGE_MAP: Record<number, string> = {
  400: '请求参数错误',
  403: '没有权限访问此资源',
  404: '请求资源不存在',
  409: '资源已被修改，请刷新页面后重试',
  500: '服务器内部错误',
  502: '网关错误，请稍后重试',
  503: '服务暂时不可用，请稍后重试',
  504: '服务响应超时，请稍后重试',
};

const DEFAULT_ERROR_MESSAGE = '请求失败，请稍后重试';

let refreshAccessTokenPromise: Promise<API.ApiResultOfstring> | null = null;
let accessToken = '';

export function saveAccessToken(token: string) {
  accessToken = token;
}

export function clearAccessToken() {
  accessToken = '';
}

export function getAccessToken() {
  return accessToken;
}

/**
 * 将 HTTP / 网络错误转换为用户可读的提示文案。
 * 提示统一由 requestErrorConfig 的 errorHandler 展示，响应拦截器只负责透传错误。
 */
export function getHttpErrorMessage(error: any) {
  const intl = getIntl();
  let messageId = 'error.http.network';
  let defaultMessage = '网络错误';

  const status = error?.response?.status;

  if (status) {
    messageId = HTTP_ERROR_MESSAGE_MAP[status] || 'error.http.unknown';
    defaultMessage =
      HTTP_ERROR_DEFAULT_MESSAGE_MAP[status] || DEFAULT_ERROR_MESSAGE;
  } else if (
    error?.code === 'ECONNABORTED' ||
    error?.message?.includes('timeout')
  ) {
    messageId = 'error.http.timeout';
    defaultMessage = '请求超时';
  }

  return intl.formatMessage({ id: messageId, defaultMessage });
}

function getRequestPath(url: string) {
  try {
    const baseUrl =
      typeof window === 'undefined'
        ? 'http://localhost'
        : window.location.origin;

    return new URL(url, baseUrl).pathname;
  } catch {
    return url.split('?')[0];
  }
}

function isTokenWhiteUrl(url: string) {
  const path = getRequestPath(url);

  return TOKEN_WHITELIST.some((whiteUrl) => path === whiteUrl);
}

async function refreshAccessToken(): Promise<API.ApiResultOfstring> {
  if (!refreshAccessTokenPromise) {
    refreshAccessTokenPromise = (async () => {
      try {
        const { deviceId } = await getFingerprint();

        return await exchangeRefreshToken({
          skipErrorHandler: true,
          validateStatus: (status: number) => status >= 200 && status < 300,
          headers: {
            [DEVICE_ID_HEADER]: deviceId,
          },
        });
      } catch (error: any) {
        if (error?.response?.status === 401) {
          return { success: false };
        }

        return {
          success: false,
          errorMessage:
            error?.info?.errorMessage ||
            error?.response?.data?.errorMessage ||
            error?.data?.errorMessage,
        };
      } finally {
        refreshAccessTokenPromise = null;
      }
    })();
  }

  return refreshAccessTokenPromise;
}

export const authRequestInterceptor = (config: RequestOptions) => {
  const url = config.url ?? '';
  const accessToken = getAccessToken();

  if (!accessToken || isTokenWhiteUrl(url)) {
    return config;
  }

  return {
    ...config,
    headers: {
      ...config.headers,
      [AUTHORIZATION_HEADER]: `Bearer ${accessToken}`,
    },
  };
};

export const authResponseInterceptor: [
  (response: any) => Promise<any>,
  (error: any) => Promise<never>,
] = [
  async (response: any) => {
    const originalConfig = response?.config || {};
    const status = response?.status;
    const requestUrl =
      response?.request?.responseURL || originalConfig.url || '';

    if (
      status !== 401 ||
      isTokenWhiteUrl(requestUrl) ||
      originalConfig._retry
    ) {
      return response;
    }

    const {
      success,
      data: newAccessToken,
      errorMessage,
    } = await refreshAccessToken();

    if (!success || !newAccessToken) {
      clearAccessToken();
      if (errorMessage) {
        message.error(errorMessage);
      }
      setTimeout(() => {
        if (history.location.pathname !== '/auth/login') {
          history.push('/auth/login');
        }
      }, 100);
      return response;
    }

    saveAccessToken(newAccessToken);

    originalConfig._retry = true;
    originalConfig.headers = {
      ...(originalConfig.headers || {}),
      [AUTHORIZATION_HEADER]: `Bearer ${newAccessToken}`,
    };

    try {
      const retriedData = await request(originalConfig.url, {
        ...originalConfig,
      });

      return {
        ...response,
        status: 200,
        data: retriedData,
      };
    } catch {
      return response;
    }
  },
  (error: any) => {
    // 提示统一交给 Umi request 的 errorHandler，避免同一次失败被弹两次。
    return Promise.reject(error);
  },
];
