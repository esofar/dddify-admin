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
import {
  PageContainer,
  ProTable,
  TableDropdown,
} from '@ant-design/pro-components';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FormattedMessage, useAccess } from '@umijs/max';
import {
  Avatar,
  Button,
  Divider,
  Modal,
  Space,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import type { FC } from 'react';
import { useCallback, useMemo, useRef, useState } from 'react';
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
  USER_PERMISSIONS,
  USER_STATUS,
  userGenderValueEnum,
  userStatusValueEnum,
} from './data';

const { Text } = Typography;

type UserAction = (params: { id: string }) => Promise<API.ApiResult>;

const UserPage: FC = () => {
  const access = useAccess();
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

  const handleConfirmUserAction = useCallback(
    (
      record: API.UserListDto,
      action: UserAction,
      titleId: string,
      descriptionId: string,
      notify: (result: API.ApiResult) => boolean,
      danger?: boolean,
    ) => {
      modalApi.confirm({
        title: <FormattedMessage id={titleId} />,
        content: <FormattedMessage id={descriptionId} />,
        okButtonProps: {
          danger,
        },
        onOk: async () => {
          const result = await action({ id: record.id });
          if (notify(result)) {
            reloadTable();
          }
        },
      });
    },
    [modalApi, reloadTable],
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

            {record.isBuiltIn && (
              <Tag color="purple" variant="filled">
                <FormattedMessage id="user.tag.builtIn" />
              </Tag>
            )}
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
        width: 300,
        render: (_, record) => {
          const canAssignRoles = access.has(USER_PERMISSIONS.assignRoles);
          const canResetPassword = access.has(USER_PERMISSIONS.resetPassword);

          return (
            <Space size={0} separator={<Divider orientation="vertical" />}>
              {access.has(USER_PERMISSIONS.update) && (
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
              )}

              {record.status === USER_STATUS.Enabled
                ? access.has(USER_PERMISSIONS.disable) && (
                    <Button
                      type="link"
                      size="small"
                      danger
                      icon={<CloseCircleOutlined />}
                      onClick={() =>
                        handleConfirmUserAction(
                          record,
                          disableUser,
                          'user.confirm.disable.title',
                          'user.confirm.disable.description',
                          disableMessage,
                          true,
                        )
                      }
                    >
                      <FormattedMessage id="common.button.disable" />
                    </Button>
                  )
                : access.has(USER_PERMISSIONS.enable) && (
                    <Button
                      type="link"
                      size="small"
                      icon={<CheckCircleOutlined />}
                      onClick={() =>
                        handleConfirmUserAction(
                          record,
                          enableUser,
                          'user.confirm.enable.title',
                          'user.confirm.enable.description',
                          enableMessage,
                        )
                      }
                    >
                      <FormattedMessage id="common.button.enable" />
                    </Button>
                  )}

              {access.has(USER_PERMISSIONS.delete) && (
                <Tooltip
                  title={
                    record.isBuiltIn ? (
                      <FormattedMessage id="user.tooltip.builtIn.delete" />
                    ) : undefined
                  }
                >
                  <Button
                    type="link"
                    size="small"
                    danger
                    disabled={record.isBuiltIn}
                    icon={<DeleteOutlined />}
                    onClick={() =>
                      handleConfirmUserAction(
                        record,
                        deleteUser,
                        'user.confirm.delete.title',
                        'user.confirm.delete.description',
                        deleteMessage,
                        true,
                      )
                    }
                  >
                    <FormattedMessage id="common.button.delete" />
                  </Button>
                </Tooltip>
              )}

              {(canAssignRoles || canResetPassword) && (
                <TableDropdown
                  menus={[
                    ...(canAssignRoles
                      ? [
                          {
                            key: 'assignRoles',
                            name: (
                              <Space size={4}>
                                <SafetyCertificateOutlined />
                                <FormattedMessage id="user.action.assignRoles" />
                              </Space>
                            ),
                          },
                        ]
                      : []),
                    ...(canResetPassword
                      ? [
                          {
                            key: 'resetPassword',
                            name: (
                              <Space size={4}>
                                <UndoOutlined />
                                <FormattedMessage id="user.action.resetPassword" />
                              </Space>
                            ),
                          },
                        ]
                      : []),
                  ]}
                  onSelect={(key) => {
                    if (key === 'assignRoles' && canAssignRoles) {
                      setAssigningUser(record);
                      return;
                    }

                    if (key === 'resetPassword' && canResetPassword) {
                      handleResetPassword(record);
                    }
                  }}
                />
              )}
            </Space>
          );
        },
      },
    ],
    [
      access,
      departments,
      handleConfirmUserAction,
      handleResetPassword,
      reloadTable,
      roleValueEnum,
      deleteMessage,
      enableMessage,
      disableMessage,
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
