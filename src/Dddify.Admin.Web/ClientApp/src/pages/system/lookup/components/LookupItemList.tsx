import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import type { ProColumns } from '@ant-design/pro-components';
import { DragSortTable } from '@ant-design/pro-components';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormattedMessage, useAccess } from '@umijs/max';
import { Alert, Button, Modal, Space, Tag, Typography, theme } from 'antd';
import { useCallback, useMemo, useState } from 'react';
import RowActions from '@/components/business/RowActions';
import { useActionMessage } from '@/hooks/useActionMessage';
import {
  deleteLookupItem,
  disableLookupItem,
  enableLookupItem,
  sortLookupItems,
} from '@/services/v1/lookup';
import {
  LOOKUP_PERMISSIONS,
  lookupItemStatusValueEnum,
  yesOrNoValueEnum,
} from '../data';
import { lookupItems } from '../queries';
import LookupItemForm from './LookupItemForm';

export default function LookupItemList({ lookup }: { lookup: API.LookupDto }) {
  const access = useAccess();
  const { token } = theme.useToken();
  const {
    contextHolder,
    disableMessage,
    enableMessage,
    deleteMessage,
    orderMessage,
  } = useActionMessage();
  const [modalApi, modalContextHolder] = Modal.useModal();

  const lookupId = lookup.id;
  const [form, setForm] = useState<{ item?: API.LookupItemDto }>();
  const client = useQueryClient();
  const items = useQuery(lookupItems(lookupId));
  const onSuccess = useCallback(() => {
    void client.invalidateQueries({ queryKey: ['lookups', 'items', lookupId] });
    void client.invalidateQueries({
      queryKey: ['lookups', lookup.code],
      exact: true,
    });
  }, [client, lookupId, lookup.code]);
  const sort = useMutation({
    mutationFn: (rows: API.LookupItemDto[]) =>
      sortLookupItems(
        { id: lookupId },
        rows.map((row) => row.id),
      ),
    onSuccess: (result, rows) => {
      if (orderMessage(result)) {
        client.setQueryData(lookupItems(lookupId).queryKey, rows);
        onSuccess();
      }
    },
  });

  const handleDisable = useCallback(
    (item: API.LookupItemDto) => {
      modalApi.confirm({
        title: <FormattedMessage id="lookup.item.confirm.disable.title" />,
        okText: <FormattedMessage id="common.button.disable" />,
        content: (
          <FormattedMessage id="lookup.item.confirm.disable.description" />
        ),
        okButtonProps: {
          danger: true,
        },
        onOk: async () => {
          const result = await disableLookupItem({
            id: lookupId,
            itemId: item.id,
          });
          if (disableMessage(result)) {
            onSuccess();
          }
        },
      });
    },
    [disableMessage, lookupId, modalApi, onSuccess],
  );

  const handleEnable = useCallback(
    (item: API.LookupItemDto) => {
      modalApi.confirm({
        title: <FormattedMessage id="lookup.item.confirm.enable.title" />,
        okText: <FormattedMessage id="common.button.enable" />,
        content: (
          <FormattedMessage id="lookup.item.confirm.enable.description" />
        ),
        onOk: async () => {
          const result = await enableLookupItem({
            id: lookupId,
            itemId: item.id,
          });
          if (enableMessage(result)) {
            onSuccess();
          }
        },
      });
    },
    [enableMessage, lookupId, modalApi, onSuccess],
  );

  const handleDelete = useCallback(
    (item: API.LookupItemDto) => {
      modalApi.confirm({
        title: <FormattedMessage id="lookup.item.confirm.delete.title" />,
        okText: <FormattedMessage id="common.button.delete" />,
        content: (
          <FormattedMessage id="lookup.item.confirm.delete.description" />
        ),
        okButtonProps: {
          danger: true,
        },
        onOk: async () => {
          const result = await deleteLookupItem({
            id: lookupId,
            itemId: item.id,
          });
          if (deleteMessage(result)) {
            onSuccess();
          }
        },
      });
    },
    [deleteMessage, lookupId, modalApi, onSuccess],
  );

  const columns = useMemo<ProColumns<API.LookupItemDto>[]>(
    () => [
      {
        title: <FormattedMessage id="lookup.item.label.sort" />,
        dataIndex: 'sort',
        width: 60,
        className: 'drag-visible',
      },
      {
        title: <FormattedMessage id="lookup.item.label.label" />,
        dataIndex: 'label',
        minWidth: 120,
        render: (_, record) => (
          <Tag color={record.color || 'default'} variant="filled">
            {record.label}
          </Tag>
        ),
      },
      {
        title: <FormattedMessage id="lookup.item.label.value" />,
        dataIndex: 'value',
        minWidth: 120,
        ellipsis: true,
        render: (_, record) => (
          <Typography.Text
            style={{ fontFamily: token.fontFamilyCode, maxWidth: '100%' }}
            ellipsis={{ tooltip: record.value }}
            copyable
          >
            {record.value}
          </Typography.Text>
        ),
      },
      {
        title: <FormattedMessage id="lookup.item.label.isPreset" />,
        dataIndex: 'isPreset',
        minWidth: 100,
        valueEnum: yesOrNoValueEnum,
      },
      {
        title: <FormattedMessage id="lookup.item.label.status" />,
        dataIndex: 'isEnabled',
        minWidth: 100,
        valueEnum: lookupItemStatusValueEnum,
      },
      {
        title: <FormattedMessage id="lookup.item.label.option" />,
        dataIndex: 'option',
        valueType: 'option',
        hideInTable: !access.hasAny(
          LOOKUP_PERMISSIONS.updateItem,
          LOOKUP_PERMISSIONS.disableItem,
          LOOKUP_PERMISSIONS.enableItem,
          LOOKUP_PERMISSIONS.deleteItem,
        ),
        width: 130,
        fixed: 'right',
        render: (_, record) => (
          <RowActions
            items={[
              {
                key: 'updateItem',
                permission: LOOKUP_PERMISSIONS.updateItem,
                icon: <EditOutlined />,
                label: <FormattedMessage id="common.button.edit" />,
                onClick: () => setForm({ item: record }),
              },
              {
                key: 'disableItem',
                dropdown: true,
                permission: LOOKUP_PERMISSIONS.disableItem,
                visible: record.isEnabled,
                icon: <CloseCircleOutlined />,
                label: <FormattedMessage id="lookup.item.action.disable" />,
                onClick: () => handleDisable(record),
              },
              {
                key: 'enableItem',
                dropdown: true,
                permission: LOOKUP_PERMISSIONS.enableItem,
                visible: !record.isEnabled,
                icon: <CheckCircleOutlined />,
                label: <FormattedMessage id="lookup.item.action.enable" />,
                onClick: () => handleEnable(record),
              },
              {
                key: 'deleteItem',
                divider: true,
                dropdown: true,
                permission: LOOKUP_PERMISSIONS.deleteItem,
                icon: <DeleteOutlined />,
                label: <FormattedMessage id="common.button.delete" />,
                onClick: () => handleDelete(record),
                danger: true,
                disabled: record.isPreset,
                disabledReason: (
                  <FormattedMessage id="lookup.item.tooltip.preset.delete" />
                ),
              },
            ]}
          />
        ),
      },
    ],
    [access, handleDelete, handleDisable, handleEnable, token.fontFamilyCode],
  );

  return (
    <>
      {contextHolder}
      {modalContextHolder}
      {items.isError && (
        <Alert
          type="error"
          showIcon
          title={<FormattedMessage id="lookup.loadFailed" />}
          action={
            <Button onClick={() => void items.refetch()}>
              <FormattedMessage id="common.button.retry" />
            </Button>
          }
        />
      )}
      <DragSortTable<API.LookupItemDto>
        rowKey="id"
        dragSortKey="sort"
        dataSource={sort.isPending ? sort.variables : (items.data ?? [])}
        loading={items.isFetching || sort.isPending}
        options={{ reload: () => void items.refetch() }}
        columns={columns}
        scroll={{ x: 'max-content' }}
        search={false}
        pagination={false}
        onDragSortEnd={(_, __, rows) => {
          if (!sort.isPending && !items.isFetching) sort.mutate(rows);
        }}
        headerTitle={
          <Space>
            <Space orientation="vertical" size={0}>
              <Typography.Text
                strong
                ellipsis={{ tooltip: lookup.name }}
                style={{ maxWidth: 200 }}
              >
                {lookup.name}
              </Typography.Text>
              {lookup.description && (
                <Typography.Text
                  type="secondary"
                  style={{ maxWidth: 200, fontSize: 12 }}
                  ellipsis={{ tooltip: lookup.description }}
                >
                  {lookup.description}
                </Typography.Text>
              )}
            </Space>
            {access.has(LOOKUP_PERMISSIONS.createItem) && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setForm({})}
              >
                <FormattedMessage id="lookup.item.action.create" />
              </Button>
            )}
          </Space>
        }
      />
      {form &&
        access.has(
          form.item
            ? LOOKUP_PERMISSIONS.updateItem
            : LOOKUP_PERMISSIONS.createItem,
        ) && (
          <LookupItemForm
            lookupId={lookupId}
            item={form.item}
            onClose={() => setForm(undefined)}
            onSuccess={onSuccess}
          />
        )}
    </>
  );
}
