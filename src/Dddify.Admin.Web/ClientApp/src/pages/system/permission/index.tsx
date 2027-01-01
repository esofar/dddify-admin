import {
  DeleteOutlined,
  DownOutlined,
  EditOutlined,
  PlusOutlined,
  UpOutlined,
} from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { useQueryClient } from '@tanstack/react-query';
import { FormattedMessage, useAccess } from '@umijs/max';
import { Button, Modal, Space, Tag } from 'antd';
import type { FC, Key } from 'react';
import { useCallback, useMemo, useRef, useState } from 'react';
import RowActions from '@/components/business/RowActions';
import { useActionMessage } from '@/hooks/useActionMessage';
import { deletePermission, searchPermissions } from '@/services/v1/permission';
import PermissionForm from './components/PermissionForm';
import type { PermissionTreeNode } from './data';
import {
  buildPermissionTree,
  PERMISSION_PERMISSIONS,
  permissionTypeValueEnum,
} from './data';

const PermissionPage: FC = () => {
  const access = useAccess();
  const queryClient = useQueryClient();
  const actionRef = useRef<ActionType | null>(null);
  const { contextHolder, deleteMessage } = useActionMessage();
  const [modalApi, modalContextHolder] = Modal.useModal();
  const [expandedRowKeys, setExpandedRowKeys] = useState<Key[]>([]);
  const [allRowKeys, setAllRowKeys] = useState<Key[]>([]);

  const reloadTable = useCallback(() => {
    actionRef.current?.reload();
    queryClient.invalidateQueries({ queryKey: ['permissions'] });
  }, [queryClient]);

  const handleDelete = useCallback(
    (permission: API.PermissionDto) => {
      modalApi.confirm({
        title: <FormattedMessage id="permission.confirm.delete.title" />,
        content: (
          <FormattedMessage id="permission.confirm.delete.description" />
        ),
        okText: <FormattedMessage id="common.button.delete" />,
        okButtonProps: {
          danger: true,
        },
        onOk: async () => {
          const result = await deletePermission({
            id: permission.id,
          });

          if (!deleteMessage(result)) {
            return;
          }
          reloadTable();
        },
      });
    },
    [deleteMessage, modalApi, reloadTable],
  );

  const columns = useMemo<ProColumns<PermissionTreeNode>[]>(
    () => [
      {
        title: <FormattedMessage id="permission.label.name" />,
        dataIndex: 'name',
        minWidth: 160,
        ellipsis: true,
      },
      {
        title: <FormattedMessage id="permission.label.code" />,
        dataIndex: 'code',
        minWidth: 180,
        ellipsis: true,
        copyable: true,
      },
      {
        title: <FormattedMessage id="permission.label.type" />,
        dataIndex: 'type',
        valueType: 'select',
        valueEnum: permissionTypeValueEnum,
        minWidth: 130,
        render: (_, record) => {
          const option = permissionTypeValueEnum[record.type];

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
        title: <FormattedMessage id="permission.label.order" />,
        dataIndex: 'order',
        minWidth: 100,
        search: false,
      },
      {
        title: <FormattedMessage id="permission.label.option" />,
        dataIndex: 'option',
        valueType: 'option',
        hideInTable: !access.hasAny(
          PERMISSION_PERMISSIONS.update,
          PERMISSION_PERMISSIONS.delete,
        ),
        fixed: 'right',
        width: 170,
        render: (_, record) => (
          <RowActions
            items={[
              {
                key: 'update',
                permission: PERMISSION_PERMISSIONS.update,
                render: (
                  <PermissionForm
                    trigger={
                      <Button type="link" size="small" icon={<EditOutlined />}>
                        <FormattedMessage id="common.button.update" />
                      </Button>
                    }
                    permission={record}
                    onSuccess={reloadTable}
                  />
                ),
              },
              {
                key: 'delete',
                permission: PERMISSION_PERMISSIONS.delete,
                icon: <DeleteOutlined />,
                label: <FormattedMessage id="common.button.delete" />,
                onClick: () => handleDelete(record),
                danger: true,
              },
            ]}
          />
        ),
      },
    ],
    [access, handleDelete, reloadTable],
  );

  return (
    <PageContainer title={false}>
      {contextHolder}
      {modalContextHolder}
      <ProTable<PermissionTreeNode, API.SearchPermissionsParams>
        actionRef={actionRef}
        columns={columns}
        scroll={{ x: 'max-content' }}
        rowKey="id"
        pagination={false}
        search={{ labelWidth: 120 }}
        request={async (params) => {
          const { success, data } = await searchPermissions(params);
          const permissions = (data ?? []) as API.PermissionDto[];

          setAllRowKeys(permissions.map((item) => item.id));

          return {
            data: buildPermissionTree(permissions),
            success: success ?? false,
          };
        }}
        expandable={{
          expandedRowKeys,
          onExpandedRowsChange: (keys) => setExpandedRowKeys([...keys]),
        }}
        headerTitle={
          <Space>
            {access.has(PERMISSION_PERMISSIONS.create) && (
              <PermissionForm
                trigger={
                  <Button type="primary" icon={<PlusOutlined />}>
                    <FormattedMessage id="common.button.create" />
                  </Button>
                }
                onSuccess={reloadTable}
              />
            )}
            <Button
              key="expand"
              icon={
                expandedRowKeys.length > 0 ? <UpOutlined /> : <DownOutlined />
              }
              onClick={() =>
                setExpandedRowKeys(
                  expandedRowKeys.length > 0 ? [] : [...allRowKeys],
                )
              }
            >
              {expandedRowKeys.length > 0 ? (
                <FormattedMessage id="common.button.collapseAll" />
              ) : (
                <FormattedMessage id="common.button.expandAll" />
              )}
            </Button>
          </Space>
        }
      />
    </PageContainer>
  );
};

export default PermissionPage;
