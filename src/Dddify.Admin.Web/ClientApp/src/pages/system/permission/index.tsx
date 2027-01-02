import {
  DeleteOutlined,
  DownOutlined,
  EditOutlined,
  PlusOutlined,
  UpOutlined,
} from '@ant-design/icons';
import {
  PageContainer,
  type ProColumns,
  ProTable,
} from '@ant-design/pro-components';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FormattedMessage, useAccess } from '@umijs/max';
import { Button, Modal, Space, Tag, Typography, theme } from 'antd';
import { useCallback, useMemo, useState } from 'react';
import RowActions from '@/components/business/RowActions';
import { useActionMessage } from '@/hooks/useActionMessage';
import { deletePermission } from '@/services/v1/permission';
import PermissionForm, {
  type PermissionFormState,
} from './components/PermissionForm';
import {
  PERMISSION_ACTION_PERMISSIONS,
  PERMISSION_PERMISSIONS,
  permissionTypeValueEnum,
} from './data';
import {
  buildPermissionTree,
  filterPermissionTree,
  type PermissionFilters,
  type PermissionTreeNode,
} from './permissionTreeUtils';
import { permissionListQueryOptions } from './queries';

function highlight(text: string, keyword?: string) {
  const term = keyword?.trim().toLowerCase();
  if (!term) return text;
  const index = text.toLowerCase().indexOf(term);
  if (index < 0) return text;
  const end = index + term.length;
  return (
    <>
      {text.slice(0, index)}
      <mark>{text.slice(index, end)}</mark>
      {text.slice(end)}
    </>
  );
}

export default function PermissionPage() {
  const access = useAccess();
  const { token } = theme.useToken();
  const client = useQueryClient();
  const { contextHolder, deleteMessage } = useActionMessage();
  const [modalApi, modalContextHolder] = Modal.useModal();
  const [form, setForm] = useState<PermissionFormState>();
  const [filters, setFilters] = useState<PermissionFilters>({});
  const [manualKeys, setManualKeys] = useState<{
    normal?: string[];
    search?: string[];
  }>({});
  const list = useQuery({
    ...permissionListQueryOptions,
    select: buildPermissionTree,
  });
  const tree = list.data;
  const searching = !!(
    filters.name?.trim() ||
    filters.code?.trim() ||
    filters.type
  );
  const { rows, branches, defaultExpandedKeys } = useMemo(
    () => filterPermissionTree(tree?.roots ?? [], filters),
    [tree, filters],
  );
  // 搜索只影响当前视图，重置时恢复手动展开状态。
  const view = searching ? 'search' : 'normal';
  const expandedKeys =
    manualKeys[view]?.filter((id) => tree?.parents.has(id)) ??
    (searching ? branches : defaultExpandedKeys);
  const allExpanded =
    branches.length > 0 && expandedKeys.length === branches.length;
  function setKeys(keys: string[]) {
    setManualKeys((previous) => ({ ...previous, [view]: keys }));
  }
  function search(values: PermissionFilters) {
    setFilters(values);
    setManualKeys((previous) => ({ normal: previous.normal }));
  }
  const reload = useCallback(() => {
    void client.invalidateQueries({ queryKey: ['permissions'] });
  }, [client]);
  const handleDelete = useCallback(
    (record: API.PermissionDto) => {
      modalApi.confirm({
        title: <FormattedMessage id="permission.confirm.delete.title" />,
        content: (
          <FormattedMessage id="permission.confirm.delete.description" />
        ),
        okText: <FormattedMessage id="common.button.delete" />,
        okButtonProps: { danger: true },
        onOk: async () => {
          if (deleteMessage(await deletePermission({ id: record.id })))
            reload();
        },
      });
    },
    [modalApi, deleteMessage, reload],
  );

  const columns = useMemo<ProColumns<PermissionTreeNode>[]>(
    () => [
      {
        title: <FormattedMessage id="permission.label.name" />,
        dataIndex: 'name',
        minWidth: 260,
        ellipsis: true,
        render: (_, record) => (
          <span
            title={record.name}
            style={{ fontWeight: record.type === 'Catalog' ? 500 : undefined }}
          >
            {highlight(record.name, filters.name)}
          </span>
        ),
      },
      {
        title: <FormattedMessage id="permission.label.code" />,
        dataIndex: 'code',
        minWidth: 300,
        ellipsis: true,
        render: (_, record) => (
          <Typography.Text
            style={{ fontFamily: token.fontFamilyCode, maxWidth: '100%' }}
            ellipsis={{ tooltip: record.code }}
            copyable={true}
          >
            {highlight(record.code, filters.code)}
          </Typography.Text>
        ),
      },
      {
        title: <FormattedMessage id="permission.label.type" />,
        dataIndex: 'type',
        width: 120,
        valueType: 'select',
        valueEnum: permissionTypeValueEnum,
        render: (_, record) => {
          const option = permissionTypeValueEnum[record.type];
          return option ? (
            <Tag color={option.color} variant="filled">
              {option.text}
            </Tag>
          ) : (
            '-'
          );
        },
      },
      {
        title: <FormattedMessage id="permission.label.order" />,
        dataIndex: 'order',
        width: 90,
        search: false,
      },
      {
        title: <FormattedMessage id="permission.label.option" />,
        dataIndex: 'option',
        valueType: 'option',
        fixed: 'right',
        width: 210,
        hideInTable: !access.hasAny(...PERMISSION_ACTION_PERMISSIONS),
        render: (_, record) => (
          <RowActions
            items={[
              {
                key: 'edit',
                permission: PERMISSION_PERMISSIONS.update,
                icon: <EditOutlined />,
                label: <FormattedMessage id="common.button.edit" />,
                onClick: () => setForm({ mode: 'edit', permission: record }),
              },
              {
                key: 'createChild',
                permission: PERMISSION_PERMISSIONS.create,
                icon: <PlusOutlined />,
                label: <FormattedMessage id="permission.action.createChild" />,
                onClick: () => setForm({ mode: 'create', parentId: record.id }),
              },
              {
                key: 'delete',
                permission: PERMISSION_PERMISSIONS.delete,
                icon: <DeleteOutlined />,
                label: <FormattedMessage id="common.button.delete" />,
                danger: true,
                dropdown: true,
                disabled: tree?.parents.has(record.id),
                disabledReason: (
                  <FormattedMessage id="permission.tooltip.hasChildren.delete" />
                ),
                onClick: () => handleDelete(record),
              },
            ]}
          />
        ),
      },
    ],
    [access, filters, tree, token.fontFamilyCode, handleDelete],
  );

  return (
    <PageContainer title={false}>
      {contextHolder}
      {modalContextHolder}
      <ProTable<PermissionTreeNode, PermissionFilters>
        columns={columns}
        rowKey="id"
        scroll={{ x: 'max-content' }}
        pagination={false}
        dataSource={rows}
        loading={list.isFetching}
        onSubmit={search}
        onReset={() => search({})}
        options={{ reload: () => void list.refetch() }}
        locale={
          list.isError
            ? {
                emptyText: (
                  <Space>
                    <FormattedMessage id="permission.form.loadFailed" />
                    <Button size="small" onClick={() => void list.refetch()}>
                      <FormattedMessage id="common.button.retry" />
                    </Button>
                  </Space>
                ),
              }
            : undefined
        }
        expandable={{
          expandedRowKeys: expandedKeys,
          onExpandedRowsChange: (keys) => setKeys(keys.map(String)),
        }}
        headerTitle={
          <Space>
            {access.has(PERMISSION_PERMISSIONS.create) && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setForm({ mode: 'create' })}
              >
                <FormattedMessage id="permission.action.create" />
              </Button>
            )}
            <Button
              disabled={!branches.length}
              icon={allExpanded ? <UpOutlined /> : <DownOutlined />}
              onClick={() => setKeys(allExpanded ? [] : branches)}
            >
              <FormattedMessage
                id={
                  allExpanded
                    ? 'common.button.collapseAll'
                    : 'common.button.expandAll'
                }
              />
            </Button>
          </Space>
        }
      />
      {form &&
        access.has(
          form.mode === 'edit'
            ? PERMISSION_PERMISSIONS.update
            : PERMISSION_PERMISSIONS.create,
        ) && (
          <PermissionForm
            state={form}
            onClose={() => setForm(undefined)}
            onSuccess={reload}
          />
        )}
    </PageContainer>
  );
}
