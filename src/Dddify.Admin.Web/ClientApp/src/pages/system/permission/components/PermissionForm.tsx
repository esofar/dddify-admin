import {
  DrawerForm,
  ProFormDigit,
  ProFormSegmented,
  ProFormText,
  ProFormTreeSelect,
} from '@ant-design/pro-components';
import { useMutation, useQuery } from '@tanstack/react-query';
import { FormattedMessage } from '@umijs/max';
import { Alert, Button, Col, Grid, Skeleton, theme } from 'antd';
import { useMemo } from 'react';
import { useActionMessage } from '@/hooks/useActionMessage';
import { createPermission, updatePermission } from '@/services/v1/permission';
import { permissionCodeRule, requiredRule } from '@/utils/rules';
import { permissionTypeValueEnum } from '../data';
import { toPermissionSelectNodes } from '../permissionTreeUtils';
import { allPermissionsQueryOptions } from '../queries';

export type PermissionFormState =
  | { mode: 'create'; parentId?: string }
  | { mode: 'edit'; permission: API.PermissionDto };

type Props = {
  state: PermissionFormState;
  onClose: () => void;
  onSuccess: () => void;
};

export default function PermissionForm({ state, onClose, onSuccess }: Props) {
  const permission = state.mode === 'edit' ? state.permission : undefined;
  const { token } = theme.useToken();
  const { sm } = Grid.useBreakpoint();
  const { contextHolder, createMessage, updateMessage } = useActionMessage();
  const notify = permission ? updateMessage : createMessage;
  const catalog = useQuery(allPermissionsQueryOptions);
  const options = useMemo(
    () => toPermissionSelectNodes(catalog.data ?? [], permission?.id),
    [catalog.data, permission?.id],
  );
  const save = useMutation({
    mutationFn: (values: API.CreateOrUpdatePermissionRequest) => {
      const body = { ...values, parentId: values.parentId ?? null };
      return permission
        ? updatePermission(
            { id: permission.id },
            { ...body, code: permission.code },
          )
        : createPermission(body);
    },
  });
  const ready = catalog.isSuccess && !catalog.isFetching;
  return (
    <>
      {contextHolder}
      <DrawerForm<API.CreateOrUpdatePermissionRequest>
        open
        width={560}
        grid
        layout="vertical"
        autoComplete="off"
        rowProps={{ gutter: token.margin }}
        colProps={{ span: 24 }}
        title={
          <FormattedMessage
            id={
              permission ? 'permission.action.edit' : 'permission.action.create'
            }
          />
        }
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
        {!catalog.data && catalog.isPending ? (
          <Col span={24}>
            <Skeleton active />
          </Col>
        ) : (
          <>
            {catalog.isError && (
              <Col span={24}>
                <Alert
                  type="error"
                  showIcon
                  style={{ marginBottom: token.margin }}
                  title={<FormattedMessage id="permission.form.loadFailed" />}
                  description={catalog.error.message}
                  action={
                    <Button size="small" onClick={() => void catalog.refetch()}>
                      <FormattedMessage id="common.button.retry" />
                    </Button>
                  }
                />
              </Col>
            )}
            <ProFormText
              name="code"
              initialValue={permission?.code}
              label={<FormattedMessage id="permission.label.code" />}
              tooltip={<FormattedMessage id="permission.label.code.tooltip" />}
              fieldProps={{
                disabled: !!permission,
                showCount: !permission,
                maxLength: 50,
              }}
              rules={[requiredRule, permissionCodeRule]}
            />
            <ProFormText
              name="name"
              colProps={{ xs: 24, sm: 12 }}
              initialValue={permission?.name}
              label={<FormattedMessage id="permission.label.name" />}
              fieldProps={{ showCount: true, maxLength: 50 }}
              rules={[requiredRule]}
            />
            <ProFormTreeSelect
              name="parentId"
              colProps={{ xs: 24, sm: 12 }}
              initialValue={
                state.mode === 'edit'
                  ? state.permission.parentId
                  : state.parentId
              }
              label={<FormattedMessage id="permission.label.parentId" />}
              tooltip={
                <FormattedMessage id="permission.label.parentId.tooltip" />
              }
              fieldProps={{
                treeData: options,
                loading: catalog.isFetching,
                disabled: !ready,
                allowClear: true,
                showSearch: true,
                treeNodeFilterProp: 'name',
                treeDataSimpleMode: { id: 'id', pId: 'parentId' },
                treeLine: true,
                fieldNames: { label: 'name', value: 'id' },
              }}
            />
            <ProFormSegmented
              name="type"
              colProps={{ xs: 24, sm: 12 }}
              initialValue={permission?.type ?? 'Menu'}
              label={<FormattedMessage id="permission.label.type" />}
              valueEnum={permissionTypeValueEnum}
              fieldProps={{ block: true }}
              rules={[requiredRule]}
            />
            <ProFormDigit
              name="order"
              initialValue={permission?.order ?? 0}
              colProps={{ xs: 24, sm: 12 }}
              label={<FormattedMessage id="permission.label.order" />}
              fieldProps={{
                style: { width: '100%' },
                min: 0,
                max: 999,
                changeOnWheel: true,
              }}
              rules={[
                requiredRule,
                {
                  type: 'integer',
                  min: 0,
                  max: 999,
                  message: <FormattedMessage id="form.rules.permissionOrder" />,
                },
              ]}
            />
          </>
        )}
      </DrawerForm>
    </>
  );
}
