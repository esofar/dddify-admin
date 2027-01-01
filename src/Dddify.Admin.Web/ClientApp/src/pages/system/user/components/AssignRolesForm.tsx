import {
  ExclamationCircleOutlined,
  InfoCircleOutlined,
} from '@ant-design/icons';
import { ModalForm } from '@ant-design/pro-components';
import { useMutation, useQuery } from '@tanstack/react-query';
import { FormattedMessage, useIntl } from '@umijs/max';
import {
  Alert,
  Button,
  Flex,
  Spin,
  Tag,
  Transfer,
  Typography,
  theme,
} from 'antd';
import { useState } from 'react';
import { useActionMessage } from '@/hooks/useActionMessage';
import { assignUserRoles, getUserRoles } from '@/services/v1/user';
import { allRolesQueryOptions } from '../../role/queries';

const { Text } = Typography;

type AssignRolesFormProps = {
  user: Pick<API.UserListDto, 'id' | 'name'>;
  onClose: () => void;
  /** 保存成功后由父页面刷新列表和用户缓存。 */
  onSuccess: () => void;
};

export default function AssignRolesForm({
  user,
  onClose,
  onSuccess,
}: AssignRolesFormProps) {
  const intl = useIntl();
  const { token } = theme.useToken();
  const { contextHolder, assignMessage } = useActionMessage();
  const [draftRoleIds, setDraftRoleIds] = useState<string[]>();

  const rolesQuery = useQuery(allRolesQueryOptions);
  const assignedQuery = useQuery({
    queryKey: ['users', user.id, 'roles'],
    // 每次打开都读取最新分配，编辑期间不随窗口聚焦刷新。
    staleTime: 0,
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<string[]> => {
      const { success, data, errorMessage } = await getUserRoles({
        id: user.id,
      });
      if (!success || !Array.isArray(data)) throw new Error(errorMessage);
      return data.map((role: API.UserRoleDto) => role.roleId);
    },
  });

  const saveMutation = useMutation({
    mutationFn: (ids: string[]) => assignUserRoles({ id: user.id }, ids),
  });

  const roles = rolesQuery.data ?? [];
  const initialIds = assignedQuery.data ?? [];
  const targetKeys = draftRoleIds ?? initialIds;
  const hasRoles = targetKeys.length > 0;
  const selected = new Set(targetKeys);
  // 保留角色列表顺序，避免提交失效的角色 ID。
  const roleIds = roles
    .filter((role) => selected.has(role.id))
    .map((role) => role.id);
  const loading = rolesQuery.isFetching || assignedQuery.isFetching;
  const error = rolesQuery.error ?? assignedQuery.error;
  const conflict = roleIds.length !== selected.size;
  const changed =
    initialIds.length !== selected.size ||
    initialIds.some((id) => !selected.has(id));
  const canSubmit =
    rolesQuery.isSuccess &&
    assignedQuery.isSuccess &&
    !loading &&
    !conflict &&
    roleIds.length > 0 &&
    changed &&
    !saveMutation.isPending;

  const retry = () => {
    if (conflict) setDraftRoleIds(undefined);
    void rolesQuery.refetch();
    void assignedQuery.refetch();
  };

  return (
    <>
      {contextHolder}
      <ModalForm
        open
        width={640}
        title={
          <Flex align="center" gap="small">
            <FormattedMessage id="user.action.assignRoles" />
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
              {user.name}
            </Tag>
          </Flex>
        }
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        modalProps={{
          mask: { closable: false },
          okText: intl.formatMessage({ id: 'common.button.save' }),
        }}
        submitter={{
          submitButtonProps: {
            disabled: !canSubmit,
            loading: saveMutation.isPending,
          },
        }}
        onFinish={async () => {
          if (!canSubmit) return false;
          const result = await saveMutation.mutateAsync(roleIds);
          if (!assignMessage(result)) return false;
          onSuccess();
          return true;
        }}
      >
        {loading ||
        (!error && (rolesQuery.isPending || assignedQuery.isPending)) ? (
          <Flex align="center" justify="center" style={{ height: 320 }}>
            <Spin />
          </Flex>
        ) : error || conflict ? (
          <Alert
            type="error"
            showIcon
            title={
              <FormattedMessage
                id={
                  error
                    ? 'user.assignRoles.loadFailed'
                    : 'user.assignRoles.conflict'
                }
              />
            }
            description={error?.message}
            action={
              <Button size="small" onClick={retry}>
                <FormattedMessage id="common.button.retry" />
              </Button>
            }
          />
        ) : (
          <Flex vertical gap={token.marginSM}>
            <Transfer<API.RoleListDto>
              dataSource={roles}
              titles={[
                <FormattedMessage key="source" id="user.assignRoles.source" />,
                <FormattedMessage
                  key="target"
                  id="user.assignRoles.assigned"
                />,
              ]}
              targetKeys={targetKeys}
              onChange={(keys) => setDraftRoleIds(keys.map(String))}
              rowKey={(role) => role.id}
              render={(role) => role.name}
              oneWay
              showSearch
              disabled={saveMutation.isPending}
              locale={{
                searchPlaceholder: intl.formatMessage({
                  id: 'user.assignRoles.searchPlaceholder',
                }),
              }}
              styles={{ section: { flex: 1, minWidth: 0, height: 320 } }}
            />
            <Text type={hasRoles ? 'secondary' : 'danger'} aria-live="polite">
              {hasRoles ? (
                <InfoCircleOutlined />
              ) : (
                <ExclamationCircleOutlined />
              )}{' '}
              <FormattedMessage
                id={
                  hasRoles
                    ? 'user.assignRoles.helpText'
                    : 'user.assignRoles.required'
                }
              />
            </Text>
          </Flex>
        )}
      </ModalForm>
    </>
  );
}
