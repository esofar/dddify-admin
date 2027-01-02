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
import { Alert, Button, Modal, Space, Tag } from 'antd';
import { useCallback, useMemo, useState } from 'react';
import RowActions from '@/components/business/RowActions';
import { useActionMessage } from '@/hooks/useActionMessage';
import { deleteDepartment } from '@/services/v1/department';
import DepartmentForm, {
  type DepartmentFormState,
} from './components/DepartmentForm';
import { DEPARTMENT_PERMISSIONS, departmentStatusValueEnum } from './data';
import {
  buildDepartmentTree,
  type DepartmentFilters,
  type DepartmentTreeNode,
  filterDepartmentTree,
} from './departmentTreeUtils';
import {
  departmentListQueryOptions,
  departmentTypesQueryOptions,
} from './queries';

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

export default function DepartmentPage() {
  const access = useAccess();

  const client = useQueryClient();
  const { contextHolder, deleteMessage } = useActionMessage();
  const [modalApi, modalContextHolder] = Modal.useModal();
  const [form, setForm] = useState<DepartmentFormState>();
  const [filters, setFilters] = useState<DepartmentFilters>({});
  const [manualKeys, setManualKeys] = useState<{
    normal?: string[];
    search?: string[];
  }>({});
  const list = useQuery({
    ...departmentListQueryOptions,
    select: buildDepartmentTree,
  });
  const types = useQuery(departmentTypesQueryOptions);
  const departmentTypeValueEnum = types.data;
  const tree = list.data;
  const searching = !!(
    filters.name?.trim() ||
    filters.isEnabled != null ||
    filters.type
  );
  const { rows, branches, defaultExpandedKeys } = useMemo(
    () => filterDepartmentTree(tree?.roots ?? [], filters),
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
  function search(values: DepartmentFilters) {
    setFilters(values);
    setManualKeys((previous) => ({ normal: previous.normal }));
  }
  const reload = useCallback(() => {
    void client.invalidateQueries({ queryKey: ['departments'] });
  }, [client]);
  const handleDelete = useCallback(
    (record: API.DepartmentListDto) => {
      modalApi.confirm({
        title: <FormattedMessage id="department.confirm.delete.title" />,
        content: (
          <FormattedMessage id="department.confirm.delete.description" />
        ),
        okText: <FormattedMessage id="common.button.delete" />,
        okButtonProps: { danger: true },
        onOk: async () => {
          if (deleteMessage(await deleteDepartment({ id: record.id })))
            reload();
        },
      });
    },
    [modalApi, deleteMessage, reload],
  );

  const columns = useMemo<ProColumns<DepartmentTreeNode>[]>(
    () => [
      {
        title: <FormattedMessage id="department.label.name" />,
        dataIndex: 'name',
        minWidth: 260,
        ellipsis: true,
        render: (_, record) => (
          <span
            title={record.name}
            style={{ fontWeight: !record.parentId ? 500 : undefined }}
          >
            {highlight(record.name, filters.name)}
          </span>
        ),
      },
      {
        title: <FormattedMessage id="department.label.type" />,
        dataIndex: 'type',
        minWidth: 140,
        valueType: 'select',
        valueEnum: departmentTypeValueEnum,
        render: (_, record) => {
          const option = departmentTypeValueEnum?.[record.type];

          if (!option) {
            return record.type || '-';
          }

          return (
            <Tag color={option.color} variant="filled">
              {option.text}
            </Tag>
          );
        },
      },
      {
        title: <FormattedMessage id="department.label.leaderId" />,
        dataIndex: 'leaderName',
        minWidth: 140,
        search: false,
        render: (_, record) => record.leader?.name ?? '-',
      },
      {
        title: <FormattedMessage id="department.label.isEnabled" />,
        dataIndex: 'isEnabled',
        minWidth: 120,
        valueType: 'select',
        valueEnum: departmentStatusValueEnum,
      },
      {
        title: <FormattedMessage id="department.label.order" />,
        dataIndex: 'order',
        minWidth: 100,
        search: false,
      },
      {
        title: <FormattedMessage id="department.label.option" />,
        dataIndex: 'option',
        valueType: 'option',
        fixed: 'right',
        width: 210,
        hideInTable: !access.hasAny(...Object.values(DEPARTMENT_PERMISSIONS)),
        render: (_, record) => (
          <RowActions
            items={[
              {
                key: 'edit',
                permission: DEPARTMENT_PERMISSIONS.update,
                icon: <EditOutlined />,
                label: <FormattedMessage id="common.button.edit" />,
                onClick: () => setForm({ mode: 'edit', id: record.id }),
              },
              {
                key: 'createChild',
                disabled: !record.isEnabled,
                disabledReason: (
                  <FormattedMessage id="department.disabledParent" />
                ),
                permission: DEPARTMENT_PERMISSIONS.create,
                icon: <PlusOutlined />,
                label: <FormattedMessage id="department.action.createChild" />,
                onClick: () => setForm({ mode: 'create', parentId: record.id }),
              },
              {
                key: 'delete',
                permission: DEPARTMENT_PERMISSIONS.delete,
                icon: <DeleteOutlined />,
                label: <FormattedMessage id="common.button.delete" />,
                danger: true,
                dropdown: true,
                disabled: tree?.parents.has(record.id),
                disabledReason: (
                  <FormattedMessage id="department.tooltip.hasChildren.delete" />
                ),
                onClick: () => handleDelete(record),
              },
            ]}
          />
        ),
      },
    ],
    [access, filters, tree, departmentTypeValueEnum, handleDelete],
  );

  return (
    <PageContainer title={false}>
      {contextHolder}
      {modalContextHolder}
      {types.isError && (
        <Alert
          type="warning"
          showIcon
          title={<FormattedMessage id="department.typesFailed" />}
          action={
            <Button onClick={() => void types.refetch()}>
              <FormattedMessage id="common.button.retry" />
            </Button>
          }
        />
      )}
      <ProTable<DepartmentTreeNode, DepartmentFilters>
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
                    <FormattedMessage id="department.form.loadFailed" />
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
            {access.has(DEPARTMENT_PERMISSIONS.create) && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setForm({ mode: 'create' })}
              >
                <FormattedMessage id="department.action.create" />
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
            ? DEPARTMENT_PERMISSIONS.update
            : DEPARTMENT_PERMISSIONS.create,
        ) && (
          <DepartmentForm
            state={form}
            onClose={() => setForm(undefined)}
            onSuccess={reload}
          />
        )}
    </PageContainer>
  );
}
