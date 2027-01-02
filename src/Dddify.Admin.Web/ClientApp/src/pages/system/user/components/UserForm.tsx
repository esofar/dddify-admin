import {
  DrawerForm,
  ProFormDatePicker,
  ProFormSelect,
  ProFormText,
  ProFormTreeSelect,
} from '@ant-design/pro-components';
import { skipToken, useMutation, useQuery } from '@tanstack/react-query';
import { FormattedMessage, useIntl } from '@umijs/max';
import { Alert, Button, Col, Grid, Skeleton, Typography, theme } from 'antd';
import { useId } from 'react';
import { useActionMessage } from '@/hooks/useActionMessage';
import { createUser, getUserDetail, updateUser } from '@/services/v1/user';
import {
  emailRule,
  noSpecialRule,
  passwordRule,
  phoneNumberRule,
  requiredRule,
} from '@/utils/rules';
import type { DepartmentTreeNode } from '../data';
import { userGenderValueEnum } from '../data';

type UserFormValues = {
  password?: string;
  confirmPassword?: string;
  name: string;
  nickName?: string | null;
  gender: string;
  birthDate?: string | null;
  email: string;
  phoneNumber: string;
  departmentId: string;
};

type UserFormProps = {
  /** 不传用户 ID 时新增用户。 */
  userId?: string;
  departments: DepartmentTreeNode[];
  onClose: () => void;
  onSuccess: () => void;
};

const halfCol = { xs: 24, sm: 12 };

export default function UserForm({
  userId,
  departments,
  onClose,
  onSuccess,
}: UserFormProps) {
  const passwordHintId = useId();
  const intl = useIntl();

  const { token } = theme.useToken();
  const { sm } = Grid.useBreakpoint();
  const headingStyle = {
    margin: 0,
    marginBottom: token.margin,
    paddingBottom: token.paddingXS,
    borderBottom: `${token.lineWidth}px ${token.lineType} ${token.colorBorderSecondary}`,
  };
  const { contextHolder, createMessage, updateMessage } = useActionMessage();
  const isEditing = Boolean(userId);
  const notify = isEditing ? updateMessage : createMessage;

  // 每次打开独立加载，编辑期间保持字段初值与并发版本一致。
  const sessionId = useId();
  const {
    data: detail,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['users', userId, 'detail', sessionId],

    staleTime: 'static',
    gcTime: 0,
    retry: false,
    queryFn: !userId
      ? skipToken
      : async ({ signal }): Promise<API.UserDetailDto> => {
          const { success, data, errorMessage } = await getUserDetail(
            { id: userId },
            { signal },
          );
          if (!success || !data) throw new Error(errorMessage);
          return data;
        },
  });
  const ready = !isEditing || !!detail;

  const saveMutation = useMutation({
    mutationFn: (values: UserFormValues) => {
      // 只提交业务字段，确认密码仅用于前端校验。
      const body = {
        name: values.name,
        nickName: values.nickName,
        gender: values.gender,
        birthDate: values.birthDate,
        email: values.email,
        phoneNumber: values.phoneNumber,
        departmentId: values.departmentId,
      };
      return userId
        ? updateUser(
            { id: userId },
            { ...body, concurrencyStamp: detail?.concurrencyStamp },
          )
        : createUser({ ...body, password: values.password ?? '' });
    },
  });

  return (
    <>
      {contextHolder}
      <DrawerForm<UserFormValues>
        title={
          <FormattedMessage
            id={isEditing ? 'user.action.edit' : 'user.action.create'}
          />
        }
        open
        grid
        layout="vertical"
        rowProps={{ gutter: token.margin }}
        colProps={{ span: 24 }}
        width={680}
        autoComplete="off"
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        onFinish={async (values) => {
          if (!ready || saveMutation.isPending) return false;
          const result = await saveMutation.mutateAsync(values);

          if (!notify(result)) {
            return false;
          }

          onSuccess();
          return true;
        }}
        submitter={{
          submitButtonProps: {
            disabled: !ready,
            loading: saveMutation.isPending,
          },
        }}
        drawerProps={{
          destroyOnHidden: true,
          mask: { closable: false },
          styles: {
            body: { padding: sm ? token.paddingLG : token.padding },
          },
        }}
      >
        {!ready ? (
          <Col span={24}>
            {error && !isFetching ? (
              <Alert
                type="error"
                showIcon
                title={<FormattedMessage id="user.form.loadFailed" />}
                description={error.message}
                action={
                  <Button size="small" onClick={() => void refetch()}>
                    <FormattedMessage id="common.button.retry" />
                  </Button>
                }
              />
            ) : (
              <Skeleton active />
            )}
          </Col>
        ) : (
          <>
            <Col span={24}>
              <Typography.Title level={5} style={headingStyle}>
                <FormattedMessage id="user.form.basicInfo" />
              </Typography.Title>
            </Col>

            <ProFormText
              name="name"
              initialValue={detail?.name}
              colProps={halfCol}
              label={<FormattedMessage id="user.label.name" />}
              fieldProps={{
                showCount: true,
                maxLength: 20,
              }}
              rules={[requiredRule, noSpecialRule]}
            />

            <ProFormText
              name="nickName"
              initialValue={detail?.nickName}
              colProps={halfCol}
              label={<FormattedMessage id="user.label.nickName" />}
              fieldProps={{
                showCount: true,
                maxLength: 20,
              }}
              rules={[noSpecialRule]}
            />

            <ProFormSelect
              name="gender"
              initialValue={detail?.gender}
              colProps={halfCol}
              label={<FormattedMessage id="user.label.gender" />}
              valueEnum={userGenderValueEnum}
              rules={[requiredRule]}
            />

            <ProFormDatePicker
              name="birthDate"
              initialValue={detail?.birthDate}
              colProps={halfCol}
              label={<FormattedMessage id="user.label.birthDate" />}
              width="100%"
            />

            <ProFormText
              name="email"
              initialValue={detail?.email}
              colProps={halfCol}
              label={<FormattedMessage id="user.label.email" />}
              fieldProps={{
                maxLength: 50,
              }}
              rules={[requiredRule, emailRule]}
            />

            <ProFormText
              name="phoneNumber"
              initialValue={detail?.phoneNumber}
              colProps={halfCol}
              label={<FormattedMessage id="user.label.phoneNumber" />}
              fieldProps={{
                maxLength: 11,
              }}
              rules={[requiredRule, phoneNumberRule]}
            />

            <ProFormTreeSelect
              name="departmentId"
              initialValue={detail?.department?.id}
              label={<FormattedMessage id="user.label.departmentId" />}
              fieldProps={{
                treeData: departments,
                allowClear: true,
                showSearch: true,
                treeNodeFilterProp: 'name',
                treeDataSimpleMode: true,
                treeDefaultExpandAll: true,
                treeLine: true,
                fieldNames: {
                  label: 'name',
                  value: 'id',
                },
              }}
              rules={[requiredRule]}
            />
            {!isEditing && (
              <>
                <Col span={24}>
                  <Typography.Title level={5} style={headingStyle}>
                    <FormattedMessage id="user.form.passwordSetup" />
                  </Typography.Title>
                </Col>
                <ProFormText.Password
                  name="password"
                  colProps={halfCol}
                  formItemProps={{
                    style: { marginBottom: sm ? token.marginXXS : undefined },
                  }}
                  label={<FormattedMessage id="user.label.password" />}
                  fieldProps={{
                    'aria-describedby': passwordHintId,
                    showCount: false,
                    maxLength: 16,
                    autoComplete: 'new-password',
                  }}
                  rules={[requiredRule, passwordRule]}
                />
                <ProFormText.Password
                  name="confirmPassword"
                  colProps={halfCol}
                  formItemProps={{ style: { marginBottom: token.marginXXS } }}
                  label={<FormattedMessage id="user.label.confirmPassword" />}
                  dependencies={['password']}
                  fieldProps={{
                    showCount: false,
                    maxLength: 16,
                    autoComplete: 'new-password',
                  }}
                  rules={[
                    requiredRule,
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        if (!value || getFieldValue('password') === value) {
                          return Promise.resolve();
                        }
                        return Promise.reject(
                          new Error(
                            intl.formatMessage({
                              id: 'form.rules.confirmPassword',
                            }),
                          ),
                        );
                      },
                    }),
                  ]}
                />
                <Col span={24}>
                  <Typography.Text type="secondary" id={passwordHintId}>
                    <FormattedMessage id="user.form.passwordRequirements" />
                  </Typography.Text>
                </Col>
              </>
            )}
          </>
        )}
      </DrawerForm>
    </>
  );
}
