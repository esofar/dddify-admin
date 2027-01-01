import {
  DrawerForm,
  ProFormDigit,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
} from '@ant-design/pro-components';
import { skipToken, useMutation, useQuery } from '@tanstack/react-query';
import { FormattedMessage } from '@umijs/max';
import { Col, Grid, theme } from 'antd';
import { useId } from 'react';
import { useActionMessage } from '@/hooks/useActionMessage';
import { createRole, getRoleDetail, updateRole } from '@/services/v1/role';
import { noSpecialRule, requiredRule } from '@/utils/rules';
import RoleLoadState from './RoleLoadState';

type RoleFormProps = {
  /** 未传角色 ID 时新增角色。 */
  roleId?: string;
  onClose: () => void;
  onSuccess: () => void;
};
const halfCol = { xs: 24, sm: 12 };

export default function RoleForm({
  roleId,
  onClose,
  onSuccess,
}: RoleFormProps) {
  const { token } = theme.useToken();
  const { sm } = Grid.useBreakpoint();
  const { contextHolder, createMessage, updateMessage } = useActionMessage();
  const notify = roleId ? updateMessage : createMessage;
  // 每次打开读取最新详情，编辑期间保持初值和并发版本一致。
  const sessionId = useId();
  const detailQuery = useQuery({
    queryKey: ['roles', roleId, 'detail', sessionId],
    staleTime: 'static',
    gcTime: 0,
    retry: false,
    queryFn: roleId
      ? async ({ signal }): Promise<API.RoleDetailDto> => {
          const { success, data, errorMessage } = await getRoleDetail(
            { id: roleId },
            { signal },
          );
          if (!success || !data) throw new Error(errorMessage);
          return data;
        }
      : skipToken,
  });
  const detail = detailQuery.data;
  const ready = !roleId || !!detail;
  const save = useMutation({
    mutationFn: (values: API.CreateRoleRequest) =>
      roleId
        ? updateRole(
            { id: roleId },
            { ...values, concurrencyStamp: detail?.concurrencyStamp },
          )
        : createRole(values),
  });
  return (
    <>
      {contextHolder}
      <DrawerForm<API.CreateRoleRequest>
        title={
          <FormattedMessage
            id={roleId ? 'role.action.update' : 'role.action.create'}
          />
        }
        open
        grid
        layout="vertical"
        rowProps={{ gutter: token.margin }}
        colProps={{ span: 24 }}
        width={560}
        autoComplete="off"
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        onFinish={async (values) => {
          if (!ready || save.isPending) return false;
          if (!notify(await save.mutateAsync(values))) return false;
          onSuccess();
          return true;
        }}
        submitter={{
          searchConfig: {
            submitText: <FormattedMessage id="common.button.save" />,
          },
          submitButtonProps: { disabled: !ready, loading: save.isPending },
        }}
        drawerProps={{
          destroyOnHidden: true,
          mask: { closable: false },
          styles: { body: { padding: sm ? token.paddingLG : token.padding } },
        }}
      >
        {!ready ? (
          <Col span={24}>
            <RoleLoadState
              error={detailQuery.error}
              loading={detailQuery.isFetching}
              onRetry={() => void detailQuery.refetch()}
            />
          </Col>
        ) : (
          <>
            <ProFormText
              name="name"
              initialValue={detail?.name}
              label={<FormattedMessage id="role.label.name" />}
              fieldProps={{ showCount: true, maxLength: 50 }}
              rules={[requiredRule, noSpecialRule]}
            />
            <ProFormDigit
              name="order"
              initialValue={detail?.order}
              colProps={halfCol}
              label={<FormattedMessage id="role.label.order" />}
              fieldProps={{
                style: { width: '100%' },
                min: 0,
                max: 999,
                changeOnWheel: true,
              }}
              rules={[requiredRule, { type: 'number' }]}
            />
            <ProFormSelect
              name="isDefault"
              initialValue={detail?.isDefault?.toString()}
              rules={[requiredRule]}
              allowClear={false}
              options={[
                {
                  label: <FormattedMessage id="common.label.yes" />,
                  value: 'true',
                },
                {
                  label: <FormattedMessage id="common.label.no" />,
                  value: 'false',
                },
              ]}
              transform={(value) => ({ isDefault: value === 'true' })}
              colProps={halfCol}
              label={<FormattedMessage id="role.label.isdefault" />}
              tooltip={<FormattedMessage id="role.label.isdefault.tooltip" />}
            />
            <ProFormTextArea
              name="description"
              initialValue={detail?.description}
              label={<FormattedMessage id="role.label.description" />}
              fieldProps={{
                showCount: true,
                maxLength: 100,
                autoSize: { minRows: 3, maxRows: 5 },
              }}
            />
          </>
        )}
      </DrawerForm>
    </>
  );
}
