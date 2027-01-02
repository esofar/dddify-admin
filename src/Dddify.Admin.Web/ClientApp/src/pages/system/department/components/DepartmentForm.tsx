import {
  DrawerForm,
  ProFormDigit,
  ProFormSelect,
  ProFormText,
  ProFormTreeSelect,
} from '@ant-design/pro-components';
import { useMutation, useQuery } from '@tanstack/react-query';
import { FormattedMessage } from '@umijs/max';
import { Alert, Button, Col, Skeleton, theme } from 'antd';
import { useMemo } from 'react';
import ProFormUserSelect, {
  type UserOption,
} from '@/components/business/ProFormUserSelect';
import { useActionMessage } from '@/hooks/useActionMessage';
import {
  createDepartment,
  getDepartmentDetail,
  updateDepartment,
} from '@/services/v1/department';
import { noSpecialRule, requiredRule } from '@/utils/rules';
import { departmentStatusValueEnum } from '../data';
import { toDepartmentSelectNodes } from '../departmentTreeUtils';
import {
  allDepartmentsQueryOptions,
  departmentTypesQueryOptions,
} from '../queries';

export type DepartmentFormState =
  | { mode: 'create'; parentId?: string }
  | { mode: 'edit'; id: string };
type Values = Omit<API.CreateDepartmentRequest, 'leaderId'> & {
  leaderId: UserOption;
};
type Props = {
  state: DepartmentFormState;
  onClose: () => void;
  onSuccess: () => void;
};
const half = { xs: 24, sm: 12 };

export default function DepartmentForm({ state, onClose, onSuccess }: Props) {
  const id = state.mode === 'edit' ? state.id : undefined;
  const { token } = theme.useToken();
  const { contextHolder, createMessage, updateMessage } = useActionMessage();
  const catalog = useQuery(allDepartmentsQueryOptions);
  const types = useQuery(departmentTypesQueryOptions);
  const departments = useMemo(
    () => toDepartmentSelectNodes(catalog.data ?? [], id),
    [catalog.data, id],
  );
  // 每次编辑获取新的并发标记，避免后台刷新覆盖正在编辑的数据。
  const detail = useQuery({
    queryKey: ['departments', 'detail', id],
    enabled: !!id,
    gcTime: 0,
    staleTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => {
      if (!id) throw new Error();
      const result = await getDepartmentDetail({ id }, { signal });
      if (!result.success || !result.data) throw new Error(result.errorMessage);
      return result.data;
    },
  });
  const current = detail.data;
  const failed = [catalog, types, detail].filter((q) => q.isError);
  const ready =
    catalog.isSuccess && types.isSuccess && (!id || detail.isSuccess);
  const save = useMutation({
    mutationFn: (values: Values) => {
      const body = {
        ...values,
        parentId: values.parentId ?? null,
        leaderId: values.leaderId.value,
      };
      return id
        ? updateDepartment(
            { id },
            { ...body, concurrencyStamp: current?.concurrencyStamp },
          )
        : createDepartment(body);
    },
  });
  return (
    <>
      {contextHolder}
      <DrawerForm<Values>
        open
        width={560}
        grid
        layout="vertical"
        autoComplete="off"
        rowProps={{ gutter: token.margin }}
        colProps={{ span: 24 }}
        title={
          <FormattedMessage
            id={id ? 'department.action.edit' : 'department.action.create'}
          />
        }
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        onFinish={async (values) => {
          if (!ready || save.isPending || !values.leaderId?.value) return false;
          const notify = id ? updateMessage : createMessage;
          if (!notify(await save.mutateAsync(values))) return false;
          onSuccess();
          return true;
        }}
        submitter={{
          searchConfig: {
            submitText: <FormattedMessage id="common.button.save" />,
          },
          submitButtonProps: { disabled: !ready, loading: save.isPending },
        }}
        drawerProps={{ destroyOnHidden: true, mask: { closable: false } }}
      >
        {failed.length ? (
          <Col span={24}>
            <Alert
              type="error"
              showIcon
              title={<FormattedMessage id="department.form.loadFailed" />}
              description={failed[0].error?.message}
              action={
                <Button
                  size="small"
                  onClick={() => {
                    for (const q of failed) void q.refetch();
                  }}
                >
                  <FormattedMessage id="common.button.retry" />
                </Button>
              }
            />
          </Col>
        ) : !ready ? (
          <Col span={24}>
            <Skeleton active />
          </Col>
        ) : (
          <>
            <ProFormText
              name="name"
              colProps={half}
              initialValue={current?.name}
              label={<FormattedMessage id="department.label.name" />}
              fieldProps={{
                showCount: true,
                maxLength: 50,
              }}
              rules={[requiredRule, noSpecialRule]}
            />

            <ProFormTreeSelect
              name="parentId"
              colProps={half}
              initialValue={
                state.mode === 'create' ? state.parentId : current?.parentId
              }
              label={<FormattedMessage id="department.label.parentId" />}
              tooltip={
                <FormattedMessage id="department.label.parentId.tooltip" />
              }
              fieldProps={{
                treeData: departments,
                allowClear: true,
                showSearch: { treeNodeFilterProp: 'name' },
                treeDataSimpleMode: {
                  id: 'id',
                  pId: 'parentId',
                },
                treeLine: true,
                fieldNames: {
                  label: 'name',
                  value: 'id',
                },
              }}
            />

            <ProFormSelect
              name="type"
              colProps={half}
              initialValue={current?.type}
              label={<FormattedMessage id="department.label.type" />}
              valueEnum={types.data}
              rules={[requiredRule]}
            />

            <Col {...half}>
              <ProFormUserSelect
                name="leaderId"
                initialValue={
                  current?.leader?.id
                    ? { value: current.leader.id, label: current.leader.name }
                    : null
                }
                label={<FormattedMessage id="department.label.leaderId" />}
                rules={[requiredRule]}
              />
            </Col>
            <ProFormSelect
              name="isEnabled"
              colProps={half}
              initialValue={String(current?.isEnabled ?? true)}
              allowClear={false}
              rules={[requiredRule]}
              options={[
                { value: 'true', label: departmentStatusValueEnum.true.text },
                { value: 'false', label: departmentStatusValueEnum.false.text },
              ]}
              transform={(value) => ({ isEnabled: value === 'true' })}
              label={<FormattedMessage id="department.label.isEnabled" />}
            />
            <ProFormDigit
              name="order"
              colProps={half}
              initialValue={current?.order}
              label={<FormattedMessage id="department.label.order" />}
              fieldProps={{
                style: { width: '100%' },
                min: 0,
                max: 999,
                changeOnWheel: true,
              }}
              rules={[
                requiredRule,
                {
                  type: 'integer',
                  min: 0,
                  max: 999,
                  message: <FormattedMessage id="department.order.invalid" />,
                },
              ]}
            />
          </>
        )}
      </DrawerForm>
    </>
  );
}
