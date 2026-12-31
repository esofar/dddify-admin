import { useIntl } from '@umijs/max';
import { message } from 'antd';
import { useMemo } from 'react';

/**
 * 根据接口返回的 API.ApiResult 显示国际化操作提示。
 *
 * 在组件的 JSX 中渲染一次 `{contextHolder}`。自定义提示可直接使用 `messageApi`。
 * 各操作方法成功时返回 true，失败时返回 false。失败提示优先使用后端的
 * `errorMessage`，缺失时使用对应的国际化文案。请求抛出的异常由调用方处理。
 *
 * 根据操作类型调用对应的提示方法。可用方法包括
 * `createMessage`、`updateMessage`、`deleteMessage`、`resetMessage`、
 * `disableMessage`、`enableMessage`、`assignMessage` 或 `orderMessage`。
 * 发布和撤回分别使用 `publishMessage` 和 `withdrawMessage`。
 *
 * @example
 * ```tsx
 * const { contextHolder, createMessage, updateMessage } = useActionMessage();
 *
 * const notify = isEditing ? updateMessage : createMessage;
 * return (
 *   <>
 *     {contextHolder}
 *     <DrawerForm onFinish={async (values) => {
 *       const result = await saveMutation.mutateAsync(values);
 *       if (!notify(result)) return false;
 *       reloadTable();
 *       return true;
 *     }}>
 *       <ProFormText name="name" />
 *     </DrawerForm>
 *   </>
 * );
 * ```
 */
export function useActionMessage() {
  const intl = useIntl();
  const [messageApi, contextHolder] = message.useMessage();

  const actions = useMemo(() => {
    const createHandler =
      (action: string) =>
      ({ success, errorMessage }: API.ApiResult) => {
        if (!success) {
          messageApi.error(
            errorMessage ??
              intl.formatMessage({ id: `message.${action}.failure` }),
          );
          return false;
        }

        messageApi.success(
          intl.formatMessage({ id: `message.${action}.success` }),
        );
        return true;
      };

    return {
      createMessage: createHandler('create'),
      updateMessage: createHandler('update'),
      deleteMessage: createHandler('delete'),
      resetMessage: createHandler('reset'),
      disableMessage: createHandler('disable'),
      enableMessage: createHandler('enable'),
      assignMessage: createHandler('assign'),
      orderMessage: createHandler('order'),
      publishMessage: createHandler('publish'),
      withdrawMessage: createHandler('withdraw'),
    };
  }, [intl, messageApi]);

  return { messageApi, contextHolder, ...actions };
}
