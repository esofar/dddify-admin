import { CloseOutlined, UserOutlined } from '@ant-design/icons';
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
  Select,
  Typography,
  theme,
} from 'antd';
import type { Key } from 'react';
import { useState } from 'react';

export type UserOption = {
  /** 用户 ID。 */
  value: string;
  /** 回显名称。缺失时显示“用户不可用”。 */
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
  const [draftSelection, setDraftSelection] = useState(initialSelection);
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState({ current: 1, pageSize: 10 });
  const [limitExceeded, setLimitExceeded] = useState(false);
  const query = useQuery({
    queryKey: ['components', 'users', keyword, page],
    enabled: open,
    gcTime: 0,
    retry: false,
    queryFn: async ({ signal }) => {
      const result = await request<API.ApiResult & { data?: UserPage }>(
        '/api/v1/components/users',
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
  const selectedKeys = draftSelection.map(({ value }) => value);
  const selectionCount = draftSelection.length;
  const hasReachedLimit = maxCount !== undefined && selectionCount >= maxCount;
  const isOverLimit = maxCount !== undefined && selectionCount > maxCount;
  const canConfirm =
    !disabled && (multiple || selectionCount > 0) && !isOverLimit;
  const selectionCountLabel = intl.formatMessage(
    {
      id:
        maxCount === undefined
          ? 'component.userSelect.count'
          : 'component.userSelect.countWithLimit',
    },
    { count: selectionCount, max: maxCount },
  );
  const searchLabel = intl.formatMessage({ id: 'component.userSelect.search' });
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

  function updateDraftSelection(keys: Key[]) {
    // 已有选择超限时，允许继续移除，直到降到上限以内。
    const exceedsLimitWithoutRemoving =
      maxCount !== undefined &&
      keys.length > maxCount &&
      keys.length >= selectionCount;
    if (exceedsLimitWithoutRemoving) {
      setLimitExceeded(true);
      return;
    }

    const optionsById = new Map(
      draftSelection.map((option) => [option.value, option]),
    );
    rows.forEach((row) => {
      optionsById.set(row.id, { value: row.id, label: row.name });
    });
    const nextSelection = keys
      .map((key) => optionsById.get(String(key)))
      .filter((option) => option !== undefined);
    setDraftSelection(nextSelection);
    setLimitExceeded(false);
  }

  const rowSelection: TableProps<UserRow>['rowSelection'] = {
    type: multiple ? 'checkbox' : 'radio',
    selectedRowKeys: selectedKeys,
    preserveSelectedRowKeys: true,
    hideSelectAll: maxCount !== undefined,
    onChange: updateDraftSelection,
    getCheckboxProps: ({ id }) => ({
      disabled: disabled || (hasReachedLimit && !selectedKeys.includes(id)),
    }),
  };

  return (
    <Modal
      open={open}
      width={880}
      title={intl.formatMessage({ id: 'component.userSelect.modal.title' })}
      onCancel={onCancel}
      afterClose={afterClose}
      onOk={() => onConfirm(draftSelection)}
      okButtonProps={{ disabled: !canConfirm }}
    >
      <Row gutter={[16, 16]}>
        <Col xs={24} md={16}>
          <Flex vertical gap={12}>
            <Input.Search
              allowClear
              maxLength={100}
              aria-label={searchLabel}
              placeholder={searchLabel}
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
            title={<span aria-live="polite">{selectionCountLabel}</span>}
          >
            {limitExceeded && (
              <Alert type="warning" showIcon title={selectionCountLabel} />
            )}
            {selectionCount > 0 ? (
              <Flex
                vertical
                gap={4}
                style={{ maxHeight: 340, overflowY: 'auto' }}
              >
                {draftSelection.map((option) => (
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
                        updateDraftSelection(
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
  const { componentDisabled } = ConfigProvider.useConfig();
  const { status } = Form.Item.useStatus();
  const [open, setOpen] = useState(false);
  const [dialogMounted, setDialogMounted] = useState(false);
  const disabled = Boolean(props.disabled || componentDisabled);
  const committedSelection = props.multiple
    ? (props.value ?? [])
    : props.value
      ? [props.value]
      : [];
  const unavailable = intl.formatMessage({
    id: 'component.userSelect.unavailable',
  });
  const placeholder = intl.formatMessage({
    id: 'component.userSelect.modal.title',
  });
  const selectValue = props.multiple
    ? committedSelection.map(({ value }) => value)
    : committedSelection[0]?.value;
  const selectOptions = committedSelection.map(({ value, label }) => ({
    value,
    label: label ?? unavailable,
  }));

  function commitSelection(selection: UserOption[]) {
    if (disabled) return;
    if (props.multiple) {
      props.onChange?.(selection);
    } else {
      props.onChange?.(selection[0] ?? null);
    }
  }

  return (
    <>
      <Select<string | string[] | undefined>
        id={props.id}
        style={{ width: '100%' }}
        mode={props.multiple ? 'multiple' : undefined}
        value={selectValue}
        options={selectOptions}
        placeholder={placeholder}
        allowClear
        showSearch={false}
        maxTagCount={props.multiple ? 'responsive' : undefined}
        open={false}
        disabled={disabled}
        aria-label={placeholder}
        aria-describedby={props['aria-describedby']}
        aria-haspopup="dialog"
        aria-invalid={status === 'error'}
        status={status === 'error' || status === 'warning' ? status : undefined}
        onOpenChange={(nextOpen) => {
          if (!nextOpen || dialogMounted) return;
          setDialogMounted(true);
          setOpen(true);
        }}
        onChange={(value) => {
          const remaining = Array.isArray(value) ? value : [value];
          commitSelection(
            committedSelection.filter((option) =>
              remaining.includes(option.value),
            ),
          );
        }}
      />
      {dialogMounted && (
        <UserPickerDialog
          open={open}
          initialSelection={committedSelection}
          multiple={Boolean(props.multiple)}
          maxCount={props.multiple ? props.maxCount : undefined}
          disabled={disabled}
          onCancel={() => setOpen(false)}
          afterClose={() => setDialogMounted(false)}
          onConfirm={(selection) => {
            commitSelection(selection);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

export type ProFormUserSelectProps = {
  /** 表单字段名，支持嵌套路径。 */
  name?: FormItemProps['name'];
  /** 编辑时回显已选用户。 */
  initialValue?: UserOption | UserOption[] | null;
  /** 表单标签。 */
  label?: FormItemProps['label'];
  /** 表单校验规则。 */
  rules?: FormItemProps['rules'];
  /** 禁止选择和清空，也继承表单的禁用状态。 */
  disabled?: boolean;
} & (
  | { /** 单选，清空后表单值为 null。 */ multiple?: false }
  | {
      /** 多选，清空后表单值为空数组。 */
      multiple: true;
      /** 最多允许选择的用户数，省略时不限。 */
      maxCount?: number;
    }
);

/** 表单中的用户选择框，确认弹窗后将 UserOption 或 UserOption[] 写入表单。 */
export default function ProFormUserSelect({
  name,
  initialValue,
  label,
  rules,
  ...pickerProps
}: ProFormUserSelectProps) {
  return (
    <ProForm.Item
      initialValue={initialValue}
      name={name}
      label={label}
      rules={rules}
    >
      <UserPicker {...pickerProps} />
    </ProForm.Item>
  );
}
