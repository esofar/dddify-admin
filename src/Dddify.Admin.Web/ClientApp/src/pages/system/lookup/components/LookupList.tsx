import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { ProList } from '@ant-design/pro-components';
import { FormattedMessage, useAccess } from '@umijs/max';
import { Button, Modal, Space, Tag, Typography, theme } from 'antd';
import type { FC, RefObject } from 'react';
import { useCallback, useMemo } from 'react';
import RowActions from '@/components/business/RowActions';
import { useActionMessage } from '@/hooks/useActionMessage';
import { deleteLookup, searchLookups } from '@/services/v1/lookup';
import { LOOKUP_PERMISSIONS } from '../data';
import LookupForm from './LookupForm';

const { Text } = Typography;

type LookupListProps = {
  actionRef?: RefObject<ActionType | null>;
  selectedRowKey?: React.Key;
  onLoaded?: (lookups: API.LookupDto[]) => void;
  onSelect: (lookup: API.LookupDto) => void;
  onSuccess?: () => void;
};

const LookupList: FC<LookupListProps> = ({
  actionRef,
  selectedRowKey,
  onLoaded,
  onSelect,
  onSuccess,
}) => {
  const access = useAccess();
  const { token } = theme.useToken();
  const { contextHolder, deleteMessage } = useActionMessage();
  const [modalApi, modalContextHolder] = Modal.useModal();

  const handleDelete = useCallback(
    (lookup: API.LookupDto) => {
      modalApi.confirm({
        title: <FormattedMessage id="lookup.confirm.delete.title" />,
        content: <FormattedMessage id="lookup.confirm.delete.description" />,
        okText: <FormattedMessage id="common.button.delete" />,
        okButtonProps: {
          danger: true,
        },
        onOk: async () => {
          const result = await deleteLookup({ id: lookup.id });

          if (!deleteMessage(result)) {
            return;
          }
          onSuccess?.();
        },
      });
    },
    [deleteMessage, modalApi, onSuccess],
  );

  const columns = useMemo<ProColumns<API.LookupDto>[]>(
    () => [
      {
        dataIndex: 'name',
        title: <FormattedMessage id="lookup.label.name" />,
        listSlot: 'title',
        render: (_: unknown, record: API.LookupDto) => (
          <Text strong ellipsis>
            {record.name}
          </Text>
        ),
      },
      {
        dataIndex: 'code',
        title: <FormattedMessage id="lookup.label.code" />,
        listSlot: 'subTitle',
        render: (_: unknown, record: API.LookupDto) => (
          <Tag color="secondary" variant="filled">
            {record.code}
          </Tag>
        ),
      },
      {
        dataIndex: 'description',
        title: <FormattedMessage id="lookup.label.description" />,
        search: false,
        listSlot: 'description',
        render: (_: unknown, record: API.LookupDto) =>
          record.description ? (
            <Text type="secondary" ellipsis>
              {record.description}
            </Text>
          ) : (
            <Text type="secondary">-</Text>
          ),
      },
      ...(access.hasAny(LOOKUP_PERMISSIONS.update, LOOKUP_PERMISSIONS.delete)
        ? [
            {
              dataIndex: 'actions',
              valueType: 'option' as const,
              listSlot: 'actions' as const,
              render: (_: unknown, record: API.LookupDto) => [
                <RowActions
                  key="actions"
                  items={[
                    {
                      key: 'update',
                      permission: LOOKUP_PERMISSIONS.update,
                      render: (
                        <LookupForm
                          trigger={
                            <Button
                              type="link"
                              size="small"
                              icon={<EditOutlined />}
                            >
                              <FormattedMessage id="common.button.update" />
                            </Button>
                          }
                          lookup={record}
                          onSuccess={onSuccess}
                        />
                      ),
                    },
                    {
                      key: 'delete',
                      permission: LOOKUP_PERMISSIONS.delete,
                      icon: <DeleteOutlined />,
                      label: <FormattedMessage id="common.button.delete" />,
                      onClick: () => handleDelete(record),
                      danger: true,
                    },
                  ]}
                />,
              ],
            },
          ]
        : []),
    ],
    [access, handleDelete, onSuccess],
  );

  return (
    <>
      {contextHolder}
      {modalContextHolder}
      <ProList<API.LookupDto, API.SearchLookupsParams>
        rowKey="id"
        actionRef={actionRef}
        split={true}
        variant="borderless"
        columns={columns}
        search={{ filterType: 'light' }}
        pagination={{ showSizeChanger: true }}
        onItem={(record) => ({
          onClick: () => onSelect(record),
          style: {
            cursor: 'pointer',
            backgroundColor:
              record.id === selectedRowKey
                ? token.colorFillTertiary
                : undefined,
          },
        })}
        request={async (params) => {
          const { success, data } = await searchLookups(params);
          const items = data?.items ?? [];

          onLoaded?.(items);

          return {
            data: items,
            total: data?.total ?? 0,
            success: success ?? false,
          };
        }}
        headerTitle={
          <Space>
            {access.has(LOOKUP_PERMISSIONS.create) && (
              <LookupForm
                trigger={
                  <Button type="primary" icon={<PlusOutlined />}>
                    <FormattedMessage id="lookup.action.create" />
                  </Button>
                }
                onSuccess={onSuccess}
              />
            )}
          </Space>
        }
        options={{ density: false }}
      />
    </>
  );
};

export default LookupList;
