import {
  ExclamationCircleOutlined,
  InfoCircleOutlined,
} from '@ant-design/icons';
import { DrawerForm } from '@ant-design/pro-components';
import { useMutation, useQuery } from '@tanstack/react-query';
import { FormattedMessage } from '@umijs/max';
import { Divider, Flex, Grid, Tag, Typography, theme } from 'antd';
import { useId, useState } from 'react';
import { useActionMessage } from '@/hooks/useActionMessage';
import { getAllPermissions } from '@/services/v1/permission';
import { assignRolePermissions, getRolePermissions } from '@/services/v1/role';
import { buildPermissionTree } from '../permissionTreeUtils';
import PermissionTree from './PermissionTree';
import RoleLoadState from './RoleLoadState';

type AssignPermissionsFormProps = {
  role: Pick<API.RoleListDto, 'id' | 'name'>;
  onClose: () => void;
  onSuccess: () => void;
};
export default function AssignPermissionsForm({
  role,
  onClose,
  onSuccess,
}: AssignPermissionsFormProps) {
  const { token } = theme.useToken();
  const { sm } = Grid.useBreakpoint();
  const { contextHolder, assignMessage } = useActionMessage();
  const [draft, setDraft] = useState<string[]>();
  const sessionId = useId();
  // 权限目录跨角色复用，角色的已分配权限每次打开重新读取。
  const catalog = useQuery({
    queryKey: ['permissions', 'all'],
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async ({ signal }): Promise<API.PermissionDto[]> => {
      const { success, data, errorMessage } = await getAllPermissions({
        signal,
      });
      if (!success || !Array.isArray(data)) throw new Error(errorMessage);
      return data;
    },
    select: buildPermissionTree,
  });
  const assigned = useQuery({
    queryKey: ['roles', role.id, 'permissions', sessionId],
    staleTime: 'static',
    gcTime: 0,
    retry: false,
    queryFn: async ({ signal }): Promise<string[]> => {
      const { success, data, errorMessage } = await getRolePermissions(
        { id: role.id },
        { signal },
      );
      if (!success || !Array.isArray(data)) throw new Error(errorMessage);
      return data.map((item: API.RolePermissionDto) => item.permissionId);
    },
  });
  const save = useMutation({
    mutationFn: (ids: string[]) => assignRolePermissions({ id: role.id }, ids),
  });
  const tree = catalog.data;
  const initial = assigned.data ?? [];
  const checked = draft ?? initial;
  const selected = new Set(checked);
  const error = catalog.error ?? assigned.error;
  const loading = catalog.isFetching || assigned.isFetching;
  const conflict = !!tree && checked.some((id) => !tree.has(id));
  const ready = !!tree && assigned.isSuccess && !loading && !error && !conflict;
  const changed =
    initial.length !== selected.size || initial.some((id) => !selected.has(id));
  const hasPermissions = checked.length > 0;
  const canSubmit = ready && changed && hasPermissions && !save.isPending;
  function retry() {
    if (conflict) {
      setDraft(undefined);
    }
    if (catalog.isError || conflict) void catalog.refetch();
    if (assigned.isError || conflict) void assigned.refetch();
  }

  return (
    <>
      {contextHolder}
      <DrawerForm
        open
        width={560}
        style={{ height: '100%' }}
        title={
          <Flex align="center" gap="small">
            <FormattedMessage id="role.action.assignPermissions" />
            <Tag
              color="blue"
              variant="filled"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                height: token.controlHeightSM,
                fontWeight: 400,
              }}
            >
              {role.name}
            </Tag>
          </Flex>
        }
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        onFinish={async () => {
          if (!canSubmit) return false;
          if (!assignMessage(await save.mutateAsync(checked))) return false;
          onSuccess();
          return true;
        }}
        submitter={{
          searchConfig: {
            submitText: <FormattedMessage id="common.button.save" />,
          },
          submitButtonProps: { disabled: !canSubmit, loading: save.isPending },
        }}
        drawerProps={{
          destroyOnHidden: true,
          mask: { closable: false },
          styles: { body: { padding: sm ? token.paddingLG : token.padding } },
        }}
      >
        {!ready ? (
          <RoleLoadState
            error={error}
            loading={loading}
            conflict={conflict}
            onRetry={retry}
          />
        ) : (
          <Flex vertical gap={token.marginSM} style={{ height: '100%' }}>
            <PermissionTree
              tree={tree}
              checked={checked}
              disabled={save.isPending}
              onChange={setDraft}
            />
            <Divider style={{ margin: 0 }} />
            <Typography.Text
              type={hasPermissions ? 'secondary' : 'danger'}
              aria-live="polite"
            >
              {hasPermissions ? (
                <InfoCircleOutlined />
              ) : (
                <ExclamationCircleOutlined />
              )}{' '}
              <FormattedMessage
                id={
                  hasPermissions
                    ? 'role.assignPermissions.helpText'
                    : 'role.assignPermissions.required'
                }
              />
            </Typography.Text>
          </Flex>
        )}
      </DrawerForm>
    </>
  );
}
