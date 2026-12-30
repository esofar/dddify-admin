import type { RequestConfig } from '@umijs/max';
import { getIntl } from '@umijs/max';
import { message, notification } from 'antd';
import {
  authRequestInterceptor,
  authResponseInterceptor,
  getHttpErrorMessage,
} from '@/utils/request';

// 错误处理方案： 错误类型
enum ErrorShowType {
  SILENT = 0,
  WARN_MESSAGE = 1,
  ERROR_MESSAGE = 2,
  NOTIFICATION = 3,
  REDIRECT = 9,
}
// 与后端约定的响应数据格式
interface ResponseStructure {
  success: boolean;
  data: unknown;
  errorCode?: number;
  errorMessage?: string;
  showType?: ErrorShowType;
}

/**
 * @name 错误处理
 * pro 自带的错误处理， 可以在这里做自己的改动
 * @doc https://umijs.org/docs/max/request#配置
 */
export const errorConfig: RequestConfig = {
  validateStatus: (status) => (status >= 200 && status < 300) || status === 401,
  // 错误处理： umi@3 的错误处理方案。
  errorConfig: {
    // 错误抛出
    errorThrower: (res) => {
      const { success, data, errorCode, errorMessage, showType } =
        res as unknown as ResponseStructure;
      if (!success) {
        const error: any = new Error(errorMessage);
        error.name = 'BizError';
        error.info = { errorCode, errorMessage, showType, data };
        throw error; // 抛出自制的错误
      }
    },
    // 错误接收及处理
    errorHandler: (error: any, opts: any) => {
      if (opts?.skipErrorHandler) throw error;
      // 我们的 errorThrower 抛出的错误。
      if (error.name === 'BizError') {
        const errorInfo: ResponseStructure | undefined = error.info;
        if (errorInfo) {
          const { errorMessage, errorCode } = errorInfo;
          switch (errorInfo.showType) {
            case ErrorShowType.SILENT:
              // do nothing
              break;
            case ErrorShowType.WARN_MESSAGE:
              message.warning(errorMessage);
              break;
            case ErrorShowType.ERROR_MESSAGE:
              message.error(errorMessage);
              break;
            case ErrorShowType.NOTIFICATION:
              notification.open({
                title: errorCode,
                description: errorMessage,
              });
              break;
            case ErrorShowType.REDIRECT:
              window.location.href = '/auth/login';
              break;
            default:
              message.error(errorMessage);
          }
        }
      } else if (error.response) {
        // Axios 的错误
        // 请求成功发出且服务器也响应了状态码，但状态代码超出了 2xx 的范围
        // 同一个 key 的提示会替换旧提示，避免并发请求失败时堆叠刷屏
        message.error({
          key: `http-error-${error.response.status}`,
          content: getHttpErrorMessage(error),
        });
      } else if (typeof navigator !== 'undefined' && !navigator.onLine) {
        message.error({
          key: 'http-error-offline',
          content: getIntl().formatMessage({
            id: 'app.request.offline',
            defaultMessage:
              'Network unavailable. Please check your connection and try again.',
          }),
        });
      } else if (
        error?.code === 'ECONNABORTED' ||
        error?.message?.includes('timeout')
      ) {
        message.error({
          key: 'http-error-timeout',
          content: getHttpErrorMessage(error),
        });
      } else if (error.request) {
        message.error({
          key: 'http-error-network',
          content: getHttpErrorMessage(error),
        });
      } else {
        message.error({
          key: 'request-error',
          content: 'Request error, please retry.',
        });
      }
    },
  },

  // 请求拦截器
  requestInterceptors: [authRequestInterceptor],

  // 响应拦截器
  responseInterceptors: [authResponseInterceptor],
};
