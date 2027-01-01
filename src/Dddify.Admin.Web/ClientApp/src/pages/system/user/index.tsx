import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
  UndoOutlined,
  UserOutlined,
} from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FormattedMessage, useAccess, useIntl } from '@umijs/max';
import { Avatar, Button, Modal, Space, Tag, Typography } from 'antd';
import type { FC } from 'react';
import { useCallback, useMemo, useRef, useState } from 'react';
import RowActions from '@/components/business/RowActions';
import TagPopover from '@/components/TagPopover';
import { useActionMessage } from '@/hooks/useActionMessage';
import { getAllDepartments } from '@/services/v1/department';
import { getAllRoles } from '@/services/v1/role';
import {
  deleteUser,
  disableUser,
  enableUser,
  resetUserPassword,
  searchUsers,
} from '@/services/v1/user';
import AssignRolesForm from './components/AssignRolesForm';
import UserForm from './components/UserForm';
import {
  toDepartmentTreeNodes,
  toRoleValueEnum,
  USER_ACTION_PERMISSIONS,
  USER_PERMISSIONS,
  USER_STATUS,
  userGenderValueEnum,
  userStatusValueEnum,
} from './data';

const { Text } = Typography;

const UserPage: FC = () => {
  const access = useAccess();
  const { locale } = useIntl();
  const queryClient = useQueryClient();
  const actionRef = useRef<ActionType | null>(null);
  const {
    resetMessage,
    contextHolder,
    deleteMessage,
    enableMessage,
    disableMessage,
  } = useActionMessage();
  const [modalApi, modalContextHolder] = Modal.useModal();
  const [assigningUser, setAssigningUser] = useState<API.UserListDto>();

  const { data: departments = [] } = useQuery({
    queryKey: ['users', 'departments', 'all'],
    queryFn: async () => {
      const { success, data, errorMessage } = await getAllDepartments();

      if (!success) {
        throw new Error(errorMessage);
      }

      return toDepartmentTreeNodes(data);
    },
  });

  const { data: roleValueEnum = {} } = useQuery({
    queryKey: ['users', 'roles', 'all'],
    queryFn: async () => {
      const { success, data, errorMessage } = await getAllRoles();

      if (!success) {
        throw new Error(errorMessage);
      }

      return toRoleValueEnum(data);
    },
  });

  const reloadTable = useCallback(() => {
    actionRef.current?.reload();
    queryClient.invalidateQueries({ queryKey: ['users'] });
  }, [queryClient]);

  const handleResetPassword = useCallback(
    (record: API.UserListDto) => {
      modalApi.confirm({
        title: <FormattedMessage id="user.resetPassword.title" />,
        content: (
          <Space orientation="vertical" size="small" style={{ width: '100%' }}>
            <Text>
              <FormattedMessage id="user.resetPassword.summary" />
            </Text>
            <Text type="secondary">{record.email}</Text>
          </Space>
        ),
        okButtonProps: {
          danger: true,
        },
        maskClosable: false,
        onOk: async () => {
          const result = await resetUserPassword({ id: record.id });

          if (!resetMessage(result)) {
            throw new Error(result.errorMessage ?? 'Reset password failed.');
          }
        },
      });
    },
    [modalApi, resetMessage],
  );

  const handleEnable = useCallback(
    (record: API.UserListDto) => {
      modalApi.confirm({
        title: <FormattedMessage id="user.confirm.enable.title" />,
        content: <FormattedMessage id="user.confirm.enable.description" />,
        okText: <FormattedMessage id="common.button.enable" />,
        onOk: async () => {
          const result = await enableUser({ id: record.id });
          if (enableMessage(result)) {
            reloadTable();
          }
        },
      });
    },
    [enableMessage, modalApi, reloadTable],
  );

  const handleDisable = useCallback(
    (record: API.UserListDto) => {
      modalApi.confirm({
        title: <FormattedMessage id="user.confirm.disable.title" />,
        content: <FormattedMessage id="user.confirm.disable.description" />,
        okText: <FormattedMessage id="common.button.disable" />,
        okButtonProps: { danger: true },
        onOk: async () => {
          const result = await disableUser({ id: record.id });
          if (disableMessage(result)) {
            reloadTable();
          }
        },
      });
    },
    [disableMessage, modalApi, reloadTable],
  );

  const handleDelete = useCallback(
    (record: API.UserListDto) => {
      modalApi.confirm({
        title: <FormattedMessage id="user.confirm.delete.title" />,
        content: <FormattedMessage id="user.confirm.delete.description" />,
        okText: <FormattedMessage id="common.button.delete" />,
        okButtonProps: { danger: true },
        onOk: async () => {
          const result = await deleteUser({ id: record.id });
          if (deleteMessage(result)) {
            reloadTable();
          }
        },
      });
    },
    [deleteMessage, modalApi, reloadTable],
  );

  const columns = useMemo<ProColumns<API.UserListDto>[]>(
    () => [
      {
        title: <FormattedMessage id="user.label.index" />,
        dataIndex: 'index',
        valueType: 'index',
        width: 64,
        align: 'center',
        fixed: 'left',
        search: false,
      },
      {
        title: <FormattedMessage id="user.label.name" />,
        dataIndex: 'name',
        minWidth: 140,
        ellipsis: true,
        render: (_, record) => (
          <Space>
            {record.avatar ? (
              <Avatar size="small" src={record.avatar} />
            ) : (
              <Avatar icon={<UserOutlined />} size="small" />
            )}
            <Text>{record.name}</Text>
          </Space>
        ),
      },
      {
        title: <FormattedMessage id="user.label.nickName" />,
        dataIndex: 'nickName',
        minWidth: 120,
        search: false,
        ellipsis: true,
      },
      {
        title: <FormattedMessage id="user.label.gender" />,
        dataIndex: 'gender',
        valueType: 'select',
        valueEnum: userGenderValueEnum,
        width: 120,
        render: (_, record) => {
          const option = userGenderValueEnum[record.gender];

          if (!option) {
            return '-';
          }

          return (
            <Tag icon={option.icon} color={option.color} variant="filled">
              {option.text}
            </Tag>
          );
        },
      },
      {
        title: <FormattedMessage id="user.label.email" />,
        dataIndex: 'email',
        minWidth: 180,
        ellipsis: true,
        copyable: false,
      },
      {
        title: <FormattedMessage id="user.label.phoneNumber" />,
        dataIndex: 'phoneNumber',
        minWidth: 150,
        ellipsis: true,
        copyable: false,
      },
      {
        title: <FormattedMessage id="user.label.departmentId" />,
        dataIndex: 'departmentId',
        valueType: 'treeSelect',
        minWidth: 160,
        fieldProps: {
          treeData: departments,
          allowClear: true,
          treeDataSimpleMode: true,
          treeDefaultExpandAll: true,
          treeLine: true,
          fieldNames: {
            label: 'name',
            value: 'id',
          },
        },
        render: (_, record) => record.department?.name ?? '-',
      },
      {
        title: <FormattedMessage id="user.label.roles" />,
        dataIndex: 'roleId',
        valueType: 'select',
        valueEnum: roleValueEnum,
        minWidth: 200,
        render: (_, record) => {
          const roles = record.roles ?? [];

          if (!roles.length) {
            return '-';
          }

          return (
            <TagPopover
              items={roles.map((role) => ({
                key: role.roleId,
                label: role.roleName,
                color: 'geekblue',
              }))}
              showAllInPopover={false}
            />
          );
        },
      },
      {
        title: <FormattedMessage id="user.label.status" />,
        dataIndex: 'status',
        valueType: 'select',
        width: 120,
        valueEnum: userStatusValueEnum,
      },
      {
        title: <FormattedMessage id="user.label.option" />,
        dataIndex: 'option',
        valueType: 'option',
        fixed: 'right',
        width: 220,
        hideInTable: !access.hasAny(...USER_ACTION_PERMISSIONS),
        render: (_, record) => (
          <RowActions
            items={[
              {
                key: 'update',
                permission: USER_PERMISSIONS.update,
                render: (
                  <UserForm
                    trigger={
                      <Button type="link" size="small" icon={<EditOutlined />}>
                        <FormattedMessage id="common.button.update" />
                      </Button>
                    }
                    user={record}
                    departments={departments}
                    onSuccess={reloadTable}
                  />
                ),
              },
              {
                key: 'assignRoles',
                permission: USER_PERMISSIONS.assignRoles,
                icon: <SafetyCertificateOutlined />,
                label: <FormattedMessage id="user.action.assignRoles" />,
                onClick: () => setAssigningUser(record),
              },
              {
                key: 'disable',
                permission: USER_PERMISSIONS.disable,
                dropdown: true,
                visible: record.status === USER_STATUS.Enabled,
                icon: <CloseCircleOutlined />,
                label: <FormattedMessage id="user.action.disableAccount" />,
                onClick: () => handleDisable(record),
              },
              {
                key: 'enable',
                permission: USER_PERMISSIONS.enable,
                dropdown: true,
                visible: record.status !== USER_STATUS.Enabled,
                icon: <CheckCircleOutlined />,
                label: <FormattedMessage id="user.action.enableAccount" />,
                onClick: () => handleEnable(record),
              },
              {
                key: 'resetPassword',
                permission: USER_PERMISSIONS.resetPassword,
                dropdown: true,
                icon: <UndoOutlined />,
                label: <FormattedMessage id="user.action.resetPassword" />,
                onClick: () => handleResetPassword(record),
              },
              {
                key: 'delete',
                permission: USER_PERMISSIONS.delete,
                dropdown: true,
                divider: true,
                danger: true,
                disabled: record.isBuiltIn,
                disabledReason: (
                  <FormattedMessage id="user.tooltip.builtIn.delete" />
                ),
                icon: <DeleteOutlined />,
                label: <FormattedMessage id="common.button.delete" />,
                onClick: () => handleDelete(record),
              },
            ]}
          />
        ),
      },
    ],
    [
      access,
      locale,
      departments,
      handleEnable,
      handleDisable,
      handleDelete,
      handleResetPassword,
      reloadTable,
      roleValueEnum,
    ],
  );

  return (
    <PageContainer title={false}>
      {contextHolder}
      {modalContextHolder}
      <ProTable<API.UserListDto, API.SearchUsersParams>
        actionRef={actionRef}
        rowKey="id"
        columns={columns}
        scroll={{ x: 'max-content' }}
        search={{ labelWidth: 120 }}
        pagination={{ showSizeChanger: true }}
        request={async (params) => {
          const { success, data } = await searchUsers(params);

          return {
            data: data?.items ?? [],
            total: data?.total ?? 0,
            success: success ?? false,
          };
        }}
        headerTitle={
          <Space>
            {access.has(USER_PERMISSIONS.create) && (
              <UserForm
                trigger={
                  <Button type="primary" icon={<PlusOutlined />}>
                    <FormattedMessage id="common.button.create" />
                  </Button>
                }
                departments={departments}
                onSuccess={reloadTable}
              />
            )}
          </Space>
        }
      />
      {access.has(USER_PERMISSIONS.assignRoles) && assigningUser && (
        <AssignRolesForm
          open
          user={assigningUser}
          onOpenChange={(open) => {
            if (!open) {
              setAssigningUser(undefined);
            }
          }}
          onSuccess={reloadTable}
        />
      )}
    </PageContainer>
  );
};

export default UserPage;
