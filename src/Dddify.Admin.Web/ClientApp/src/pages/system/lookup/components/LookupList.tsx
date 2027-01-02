import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { useQueryClient } from '@tanstack/react-query';
import { FormattedMessage, useAccess, useIntl } from '@umijs/max';
import {
  Alert,
  Button,
  Card,
  Empty,
  Flex,
  Input,
  Listy,
  Modal,
  Select,
  Skeleton,
  Space,
  Typography,
  theme,
} from 'antd';
import { useState } from 'react';
import RowActions from '@/components/business/RowActions';
import { useActionMessage } from '@/hooks/useActionMessage';
import { deleteLookup } from '@/services/v1/lookup';
import { LOOKUP_PERMISSIONS } from '../data';
import type { LookupFilter, useLookupPages } from '../queries';
import LookupForm from './LookupForm';

type Props = {
  rows: API.LookupDto[];
  list: ReturnType<typeof useLookupPages>;
  selectedId?: string;
  height: number;
  onSelect: (id: string) => void;
  onSearch: (filter: LookupFilter) => void;
};

export default function LookupList({
  rows,
  list,
  selectedId,
  height,
  onSelect,
  onSearch,
}: Props) {
  const {
    isPending: loading,
    isFetching: fetching,
    isError: failed,
    hasNextPage: hasMore,
  } = list;
  const total = list.data?.pages[0]?.total ?? 0;
  function onMore() {
    if (hasMore && !fetching) void list.fetchNextPage();
  }
  function onReload() {
    void list.refetch();
  }
  const access = useAccess();
  const intl = useIntl();
  const client = useQueryClient();
  const { token } = theme.useToken();
  const { contextHolder, deleteMessage } = useActionMessage();
  const [modalApi, modalContextHolder] = Modal.useModal();
  const [form, setForm] = useState<{ lookup?: API.LookupDto }>();
  const [field, setField] = useState<keyof LookupFilter>('Name');
  const [term, setTerm] = useState('');
  const [searchKey, setSearchKey] = useState('');
  const canManage = access.hasAny(
    LOOKUP_PERMISSIONS.update,
    LOOKUP_PERMISSIONS.delete,
  );
  function search(value: string) {
    const keyword = value.trim();
    setSearchKey(field + keyword);
    onSearch(keyword ? { [field]: keyword } : {});
  }
  function refresh() {
    void client.invalidateQueries({ queryKey: ['lookups', 'list'] });
  }
  function handleDelete(lookup: API.LookupDto) {
    modalApi.confirm({
      title: <FormattedMessage id="lookup.confirm.delete.title" />,
      content: (
        <>
          <Typography.Paragraph strong>{lookup.name}</Typography.Paragraph>
          <FormattedMessage id="lookup.confirm.delete.description" />
        </>
      ),
      okText: <FormattedMessage id="common.button.delete" />,
      okButtonProps: { danger: true },
      onOk: async () => {
        if (deleteMessage(await deleteLookup({ id: lookup.id }))) {
          refresh();
          void client.invalidateQueries({
            queryKey: ['lookups', lookup.code],
            exact: true,
          });
        }
      },
    });
  }
  function renderRow(row: API.LookupDto) {
    const selected = row.id === selectedId;
    return (
      <Flex
        align="center"
        style={{
          borderRadius: token.borderRadiusLG,
          background: selected ? token.colorPrimaryBg : undefined,
          paddingInlineEnd: token.paddingXS,
        }}
      >
        <Button
          type="text"
          aria-pressed={selected}
          onClick={() => onSelect(row.id)}
          style={{
            flex: 1,
            minWidth: 0,
            height: 'auto',
            padding: token.paddingSM,
            justifyContent: 'start',
            textAlign: 'start',
          }}
        >
          <Flex vertical style={{ minWidth: 0, width: '100%' }}>
            <Typography.Text
              strong={selected}
              ellipsis={{ tooltip: row.name }}
              style={{
                color: selected ? token.colorPrimary : token.colorText,
              }}
            >
              {row.name}
            </Typography.Text>
            <Typography.Text
              type="secondary"
              ellipsis={{ tooltip: row.code }}
              style={{
                fontSize: token.fontSizeSM,
                fontFamily: token.fontFamilyCode,
              }}
            >
              {row.code}
            </Typography.Text>
          </Flex>
        </Button>
        {canManage && (
          <RowActions
            items={[
              {
                key: 'edit',
                permission: LOOKUP_PERMISSIONS.update,
                dropdown: true,
                icon: <EditOutlined />,
                label: <FormattedMessage id="common.button.edit" />,
                onClick: () => setForm({ lookup: row }),
              },
              {
                key: 'delete',
                permission: LOOKUP_PERMISSIONS.delete,
                dropdown: true,
                divider: true,
                danger: true,
                icon: <DeleteOutlined />,
                label: <FormattedMessage id="common.button.delete" />,
                onClick: () => handleDelete(row),
              },
            ]}
          />
        )}
      </Flex>
    );
  }
  return (
    <>
      {contextHolder}
      {modalContextHolder}
      <Card
        variant="borderless"
        styles={{
          body: { padding: token.paddingSM },
          header: { paddingInline: token.padding },
        }}
        title={
          <Space size={token.marginXS}>
            <FormattedMessage id="lookup.title" />
            <Typography.Text type="secondary">{total}</Typography.Text>
          </Space>
        }
        extra={
          <Space size={token.marginXXS}>
            <Button
              type="text"
              title={intl.formatMessage({ id: 'lookup.reload' })}
              icon={<ReloadOutlined spin={fetching} />}
              disabled={fetching}
              onClick={onReload}
            />
            {access.has(LOOKUP_PERMISSIONS.create) && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setForm({})}
              >
                <FormattedMessage id="lookup.action.create" />
              </Button>
            )}
          </Space>
        }
      >
        <Space.Compact block style={{ marginBottom: token.marginSM }}>
          <Select
            value={field}
            style={{ flexShrink: 0, minWidth: 100 }}
            onChange={(next) => {
              setField(next);
              setTerm('');
              search('');
            }}
            options={[
              {
                label: <FormattedMessage id="lookup.label.name" />,
                value: 'Name',
              },
              {
                label: <FormattedMessage id="lookup.label.code" />,
                value: 'Code',
              },
            ]}
          />
          <Input
            style={{ minWidth: 0 }}
            allowClear
            value={term}
            placeholder={intl.formatMessage({
              id:
                field === 'Code' ? 'lookup.search.code' : 'lookup.search.name',
            })}
            onChange={(e) => {
              setTerm(e.target.value);
              if (!e.target.value) search('');
            }}
            onPressEnter={() => search(term)}
          />
          <Button
            icon={<SearchOutlined />}
            aria-label={intl.formatMessage({ id: 'lookup.search' })}
            onClick={() => search(term)}
          />
        </Space.Compact>
        {loading ? (
          <Skeleton active />
        ) : rows.length ? (
          <Listy<API.LookupDto>
            key={searchKey}
            virtual
            height={height}
            items={rows}
            rowKey="id"
            styles={{ item: { padding: 0, border: 0 } }}
            onScroll={({ currentTarget: el }) => {
              if (
                !failed &&
                el.scrollHeight - el.scrollTop - el.clientHeight < 100
              )
                onMore();
            }}
            itemRender={renderRow}
          />
        ) : (
          !failed && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
        )}
        {failed ? (
          <Alert
            type="error"
            title={<FormattedMessage id="lookup.loadFailed" />}
            action={
              <Button onClick={list.isFetchNextPageError ? onMore : onReload}>
                <FormattedMessage id="common.button.retry" />
              </Button>
            }
          />
        ) : (
          hasMore && (
            <Button block type="link" loading={fetching} onClick={onMore}>
              <FormattedMessage id="lookup.more" />
            </Button>
          )
        )}
      </Card>
      {form &&
        access.has(
          form.lookup ? LOOKUP_PERMISSIONS.update : LOOKUP_PERMISSIONS.create,
        ) && (
          <LookupForm
            lookup={form.lookup}
            onClose={() => setForm(undefined)}
            onSuccess={refresh}
          />
        )}
    </>
  );
}
