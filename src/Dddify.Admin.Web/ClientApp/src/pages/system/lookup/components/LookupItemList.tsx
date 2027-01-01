import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { DragSortTable } from '@ant-design/pro-components';
import { FormattedMessage, useAccess } from '@umijs/max';
import { Button, Modal, Space, Tag, Tooltip } from 'antd';
import type { FC, MutableRefObject } from 'react';
import { useCallback, useMemo } from 'react';
import RowActions from '@/components/business/RowActions';
import { useActionMessage } from '@/hooks/useActionMessage';
import {
  deleteLookupItem,
  disableLookupItem,
  enableLookupItem,
  getLookupItems,
  sortLookupItems,
} from '@/services/v1/lookup';
import {
  LOOKUP_PERMISSIONS,
  lookupItemStatusValueEnum,
  yesOrNoValueEnum,
} from '../data';
import LookupItemForm from './LookupItemForm';

type LookupItemListProps = {
  lookup?: API.LookupDto;
  actionRef?: MutableRefObject<ActionType | null>;
  onSuccess?: () => void;
};

const LookupItemList: FC<LookupItemListProps> = ({
  lookup,
  actionRef,
  onSuccess,
}) => {
  const access = useAccess();
  const {
    contextHolder,
    disableMessage,
    enableMessage,
    deleteMessage,
    orderMessage,
  } = useActionMessage();
  const [modalApi, modalContextHolder] = Modal.useModal();

  const lookupId = lookup?.id;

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
          if (!lookupId) return;
          const result = await disableLookupItem({
            id: lookupId,
            itemId: item.id,
          });
          if (disableMessage(result)) {
            onSuccess?.();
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
          if (!lookupId) return;
          const result = await enableLookupItem({
            id: lookupId,
            itemId: item.id,
          });
          if (enableMessage(result)) {
            onSuccess?.();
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
          if (!lookupId) return;
          const result = await deleteLookupItem({
            id: lookupId,
            itemId: item.id,
          });
          if (deleteMessage(result)) {
            onSuccess?.();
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
        copyable: false,
        ellipsis: true,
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
        width: 240,
        fixed: 'right',
        render: (_, record) => (
          <RowActions
            items={[
              {
                key: 'updateItem',
                permission: LOOKUP_PERMISSIONS.updateItem,
                render: (
                  <LookupItemForm
                    trigger={
                      <Button type="link" size="small" icon={<EditOutlined />}>
                        <FormattedMessage id="common.button.update" />
                      </Button>
                    }
                    lookupId={lookupId}
                    item={record}
                    onSuccess={onSuccess}
                  />
                ),
              },
              {
                key: 'disableItem',
                permission: LOOKUP_PERMISSIONS.disableItem,
                visible: record.isEnabled,
                icon: <CloseCircleOutlined />,
                label: <FormattedMessage id="common.button.disable" />,
                onClick: () => handleDisable(record),
                danger: true,
              },
              {
                key: 'enableItem',
                permission: LOOKUP_PERMISSIONS.enableItem,
                visible: !record.isEnabled,
                icon: <CheckCircleOutlined />,
                label: <FormattedMessage id="common.button.enable" />,
                onClick: () => handleEnable(record),
              },
              {
                key: 'deleteItem',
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
    [access, handleDelete, handleDisable, handleEnable, lookupId, onSuccess],
  );

  return (
    <>
      {contextHolder}
      {modalContextHolder}
      <DragSortTable<API.LookupItemDto>
        rowKey="id"
        dragSortKey="sort"
        actionRef={actionRef}
        columns={columns}
        scroll={{ x: 'max-content' }}
        search={false}
        pagination={false}
        onDragSortEnd={async (_, __, list) => {
          if (!lookupId) {
            return;
          }

          const result = await sortLookupItems(
            { id: lookupId },
            list.map((item) => item.id),
          );

          if (!orderMessage(result)) {
            return;
          }
          onSuccess?.();
        }}
        request={async () => {
          if (!lookupId) {
            return { data: [], success: true, total: 0 };
          }

          const { success, data } = await getLookupItems({ id: lookupId });

          return {
            data: data ?? [],
            success: success ?? false,
          };
        }}
        headerTitle={
          <Space>
            {access.has(LOOKUP_PERMISSIONS.createItem) && (
              <Tooltip
                title={
                  !lookupId ? (
                    <FormattedMessage id="lookup.item.tooltip.selectLookup" />
                  ) : undefined
                }
              >
                <span>
                  <LookupItemForm
                    trigger={
                      <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        disabled={!lookupId}
                      >
                        <FormattedMessage id="lookup.item.action.create" />
                      </Button>
                    }
                    lookupId={lookupId}
                    onSuccess={onSuccess}
                  />
                </span>
              </Tooltip>
            )}
          </Space>
        }
      />
    </>
  );
};

export default LookupItemList;
