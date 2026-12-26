import {
  CloseOutlined,
  UserAddOutlined,
  UserOutlined,
} from '@ant-design/icons';
import type { ProColumns } from '@ant-design/pro-components';
import { ProForm, ProTable } from '@ant-design/pro-components';
import { useQuery } from '@tanstack/react-query';
import { request, useIntl } from '@umijs/max';
import type { FormItemProps, TableProps } from 'antd';
import {
  Alert,
  Avatar,
  Button,
  Card,
  Col,
  ConfigProvider,
  Empty,
  Flex,
  Form,
  Input,
  Modal,
  Row,
  Tag,
  Typography,
  theme,
} from 'antd';
import type { Key } from 'react';
import { useState } from 'react';

export type UserOption = {
  value: string;
  label?: string;
};

type UserRow = {
  id: string;
  name: string;
  avatar?: string | null;
  departmentName: string;
};

type UserPage = { items: UserRow[]; total: number };

type PickerProps = {
  id?: string;
  disabled?: boolean;
  'aria-describedby'?: string;
} & (
  | {
      multiple?: false;
      value?: UserOption | null;
      onChange?: (value: UserOption | null) => void;
    }
  | {
      multiple: true;
      value?: UserOption[];
      onChange?: (value: UserOption[]) => void;
      maxCount?: number;
    }
);

type DialogProps = {
  open: boolean;
  initialSelection: UserOption[];
  multiple: boolean;
  maxCount?: number;
  disabled: boolean;
  onCancel: () => void;
  afterClose: () => void;
  onConfirm: (selection: UserOption[]) => void;
};

function UserPickerDialog({
  open,
  initialSelection,
  multiple,
  maxCount,
  disabled,
  onCancel,
  afterClose,
  onConfirm,
}: DialogProps) {
  const intl = useIntl();
  const { token } = theme.useToken();
  const [selection, setSelection] = useState(initialSelection);
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState({ current: 1, pageSize: 10 });
  const [limitExceeded, setLimitExceeded] = useState(false);
  const query = useQuery({
    queryKey: ['users', 'options', keyword, page],
    enabled: open,
    gcTime: 0,
    retry: false,
    queryFn: async ({ signal }) => {
      const result = await request<API.ApiResult & { data?: UserPage }>(
        '/api/v1/users/options',
        {
          params: { keyword, ...page },
          signal,
          skipErrorHandler: true,
        },
      );
      if (!result.success || !result.data) {
        throw new Error(result.errorMessage);
      }
      return result.data;
    },
  });

  const rows = query.data?.items ?? [];
  const selectedKeys = selection.map((option) => option.value);
  const count = intl.formatMessage(
    {
      id:
        maxCount === undefined
          ? 'component.userSelect.count'
          : 'component.userSelect.countWithLimit',
    },
    { count: selection.length, max: maxCount },
  );
  const unavailable = intl.formatMessage({
    id: 'component.userSelect.unavailable',
  });
  const columns: ProColumns<UserRow>[] = [
    {
      title: intl.formatMessage({ id: 'user.label.name' }),
      dataIndex: 'name',
      render: (_, user) => (
        <Flex gap={8} align="center">
          <Avatar
            size="small"
            src={user.avatar}
            icon={<UserOutlined />}
            style={{
              flexShrink: 0,
              backgroundColor: token.colorFillSecondary,
              color: token.colorTextSecondary,
            }}
          />
          <Typography.Text ellipsis={{ tooltip: user.name }}>
            {user.name}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: intl.formatMessage({ id: 'user.label.departmentId' }),
      dataIndex: 'departmentName',
      ellipsis: true,
    },
  ];

  function changeSelection(keys: Key[]) {
    if (
      maxCount !== undefined &&
      keys.length > maxCount &&
      keys.length >= selection.length
    ) {
      setLimitExceeded(true);
      return;
    }

    const options = new Map(selection.map((option) => [option.value, option]));
    rows.forEach((row) => {
      options.set(row.id, { value: row.id, label: row.name });
    });
    const next = keys
      .map((key) => options.get(String(key)))
      .filter((option) => option !== undefined);
    setSelection(next);
    setLimitExceeded(false);
  }

  const rowSelection: TableProps<UserRow>['rowSelection'] = {
    type: multiple ? 'checkbox' : 'radio',
    selectedRowKeys: selectedKeys,
    preserveSelectedRowKeys: true,
    hideSelectAll: maxCount !== undefined,
    onChange: changeSelection,
    getCheckboxProps: ({ id }) => ({
      disabled:
        disabled ||
        (maxCount !== undefined &&
          selection.length >= maxCount &&
          !selectedKeys.includes(id)),
    }),
  };

  return (
    <Modal
      open={open}
      width={880}
      title={intl.formatMessage({ id: 'component.userSelect.modal.title' })}
      onCancel={onCancel}
      afterClose={afterClose}
      onOk={() => onConfirm(selection)}
      okButtonProps={{
        disabled:
          disabled ||
          (!multiple && !selection.length) ||
          (maxCount !== undefined && selection.length > maxCount),
      }}
    >
      <Row gutter={[16, 16]}>
        <Col xs={24} md={16}>
          <Flex vertical gap={12}>
            <Input.Search
              allowClear
              maxLength={100}
              aria-label={intl.formatMessage({
                id: 'component.userSelect.search',
              })}
              placeholder={intl.formatMessage({
                id: 'component.userSelect.search',
              })}
              onSearch={(value) => {
                setKeyword(value.trim());
                setPage((previous) => ({ ...previous, current: 1 }));
              }}
            />
            {query.isError ? (
              <Alert
                showIcon
                type="error"
                title={intl.formatMessage({
                  id: 'component.userSelect.loadError',
                })}
                action={
                  <Button size="small" onClick={() => void query.refetch()}>
                    {intl.formatMessage({ id: 'component.userSelect.retry' })}
                  </Button>
                }
              />
            ) : (
              <ProTable<UserRow>
                rowKey="id"
                columns={columns}
                dataSource={rows}
                loading={query.isFetching}
                rowSelection={rowSelection}
                search={false}
                options={false}
                toolBarRender={false}
                tableAlertRender={false}
                cardBordered={false}
                cardProps={{ styles: { body: { padding: 0 } } }}
                size="small"
                tableLayout="fixed"
                scroll={{ y: 340 }}
                pagination={{
                  ...page,
                  total: query.data?.total,
                  showSizeChanger: true,
                  pageSizeOptions: [10, 20, 50],
                  onChange: (current, pageSize) =>
                    setPage((previous) => ({
                      current: previous.pageSize === pageSize ? current : 1,
                      pageSize,
                    })),
                }}
              />
            )}
          </Flex>
        </Col>
        <Col xs={24} md={8}>
          <Card
            size="small"
            styles={{ header: { backgroundColor: token.colorFillAlter } }}
            title={<span aria-live="polite">{count}</span>}
          >
            {limitExceeded && <Alert type="warning" showIcon title={count} />}
            {selection.length ? (
              <Flex
                vertical
                gap={4}
                style={{ maxHeight: 340, overflowY: 'auto' }}
              >
                {selection.map((option) => (
                  <Flex
                    align="center"
                    justify="space-between"
                    gap={8}
                    key={option.value}
                  >
                    <Typography.Text
                      ellipsis={{ tooltip: option.label ?? option.value }}
                    >
                      {option.label ?? unavailable}
                    </Typography.Text>
                    <Button
                      type="text"
                      size="small"
                      icon={<CloseOutlined />}
                      aria-label={intl.formatMessage(
                        { id: 'component.userSelect.remove' },
                        { name: option.label ?? unavailable },
                      )}
                      disabled={disabled}
                      onClick={() =>
                        changeSelection(
                          selectedKeys.filter((key) => key !== option.value),
                        )
                      }
                    />
                  </Flex>
                ))}
              </Flex>
            ) : (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={intl.formatMessage({
                  id: 'component.userSelect.emptySelection',
                })}
              />
            )}
          </Card>
        </Col>
      </Row>
    </Modal>
  );
}

function UserPicker(props: PickerProps) {
  const intl = useIntl();
  const { token } = theme.useToken();
  const { componentDisabled } = ConfigProvider.useConfig();
  const { status } = Form.Item.useStatus();
  const [open, setOpen] = useState(false);
  const [dialogMounted, setDialogMounted] = useState(false);
  const disabled = Boolean(props.disabled || componentDisabled);
  const selected = props.multiple
    ? (props.value ?? [])
    : props.value
      ? [props.value]
      : [];
  const unavailable = intl.formatMessage({
    id: 'component.userSelect.unavailable',
  });

  function commit(selection: UserOption[]) {
    if (disabled) return;
    if (props.multiple) {
      props.onChange?.(selection);
    } else {
      props.onChange?.(selection[0] ?? null);
    }
  }

  return (
    <Flex vertical gap={8} align="start">
      <Button
        id={props.id}
        icon={<UserAddOutlined />}
        disabled={disabled}
        aria-label={intl.formatMessage({
          id: 'component.userSelect.modal.title',
        })}
        aria-describedby={props['aria-describedby']}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-invalid={status === 'error'}
        onClick={() => {
          if (dialogMounted) return;
          setDialogMounted(true);
          setOpen(true);
        }}
      >
        {intl.formatMessage({ id: 'component.userSelect.modal.title' })}
      </Button>
      {!!selected.length && (
        <Flex
          wrap="wrap"
          gap={4}
          style={{ maxHeight: token.controlHeight * 3, overflowY: 'auto' }}
        >
          {selected.map((option) => (
            <Tag
              key={option.value}
              color={option.label ? undefined : 'warning'}
              title={option.label ?? option.value}
              closable={
                disabled
                  ? false
                  : {
                      'aria-label': intl.formatMessage(
                        { id: 'component.userSelect.remove' },
                        { name: option.label ?? unavailable },
                      ),
                    }
              }
              onClose={(event) => {
                event.preventDefault();
                commit(selected.filter((item) => item.value !== option.value));
              }}
            >
              {option.label ?? unavailable}
            </Tag>
          ))}
          {props.multiple && selected.length > 1 && (
            <Button
              type="link"
              size="small"
              disabled={disabled}
              onClick={() => commit([])}
            >
              {intl.formatMessage({ id: 'component.userSelect.clear' })}
            </Button>
          )}
        </Flex>
      )}
      {dialogMounted && (
        <UserPickerDialog
          open={open}
          initialSelection={selected}
          multiple={Boolean(props.multiple)}
          maxCount={props.multiple ? props.maxCount : undefined}
          disabled={disabled}
          onCancel={() => setOpen(false)}
          afterClose={() => setDialogMounted(false)}
          onConfirm={(selection) => {
            commit(selection);
            setOpen(false);
          }}
        />
      )}
    </Flex>
  );
}

type ProFormUserSelectProps = Pick<
  FormItemProps,
  'name' | 'label' | 'rules'
> & {
  disabled?: boolean;
} & ({ multiple?: false } | { multiple: true; maxCount?: number });

export default function ProFormUserSelect({
  name,
  label,
  rules,
  ...pickerProps
}: ProFormUserSelectProps) {
  return (
    <ProForm.Item name={name} label={label} rules={rules}>
      <UserPicker {...pickerProps} />
    </ProForm.Item>
  );
}
