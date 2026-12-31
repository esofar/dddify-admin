import type { ProFormInstance } from '@ant-design/pro-components';
import {
  DrawerForm,
  ProFormDatePicker,
  ProFormSelect,
  ProFormText,
  ProFormTreeSelect,
} from '@ant-design/pro-components';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FormattedMessage, useIntl } from '@umijs/max';
import { Col, Divider, Grid, Typography, theme } from 'antd';
import type { FC, ReactElement } from 'react';
import { useCallback, useId, useRef, useState } from 'react';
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
  concurrencyStamp?: string | null;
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
  trigger: ReactElement;
  user?: API.UserListDto;
  departments: DepartmentTreeNode[];
  onSuccess?: () => void;
};

const halfCol = { xs: 24, sm: 12 };

const UserForm: FC<UserFormProps> = ({
  trigger,
  user,
  departments,
  onSuccess,
}) => {
  const passwordHintId = useId();
  const intl = useIntl();
  const queryClient = useQueryClient();
  const { token } = theme.useToken();
  const { sm } = Grid.useBreakpoint();
  const headingStyle = { margin: 0, marginBottom: token.margin };
  const formRef = useRef<ProFormInstance<UserFormValues> | undefined>(
    undefined,
  );
  const [open, setOpen] = useState(false);
  const { messageApi, contextHolder, createMessage, updateMessage } =
    useActionMessage();

  const isEditing = Boolean(user?.id);
  const notify = isEditing ? updateMessage : createMessage;

  const saveMutation = useMutation({
    mutationFn: async (values: UserFormValues) => {
      if (isEditing && user?.id) {
        const body: API.UpdateUserRequest = {
          name: values.name,
          nickName: values.nickName,
          gender: values.gender,
          birthDate: values.birthDate,
          email: values.email,
          phoneNumber: values.phoneNumber,
          departmentId: values.departmentId,
          concurrencyStamp: values.concurrencyStamp,
        };

        return updateUser({ id: user.id }, body);
      }

      const body: API.CreateUserRequest = {
        password: values.password ?? '',
        name: values.name,
        nickName: values.nickName,
        gender: values.gender,
        birthDate: values.birthDate,
        email: values.email,
        phoneNumber: values.phoneNumber,
        departmentId: values.departmentId,
      };

      return createUser(body);
    },
  });

  const loadUserDetail = useCallback(async () => {
    if (!user?.id) {
      formRef.current?.resetFields();
      return;
    }

    const { success, data, errorMessage } = await getUserDetail({
      id: user.id,
    });

    if (!success || !data) {
      messageApi.error(errorMessage);
      return;
    }

    formRef.current?.setFieldsValue({
      concurrencyStamp: data.concurrencyStamp,
      name: data.name,
      nickName: data.nickName,
      gender: data.gender,
      birthDate: data.birthDate,
      email: data.email,
      phoneNumber: data.phoneNumber,
      departmentId: data.department?.id,
    });
  }, [messageApi, user?.id]);

  const handleOpenChange = useCallback(
    async (nextOpen: boolean) => {
      setOpen(nextOpen);

      if (!nextOpen) {
        formRef.current?.resetFields();
        return;
      }

      if (isEditing) {
        await loadUserDetail();
      }
    },
    [isEditing, loadUserDetail],
  );

  return (
    <>
      {contextHolder}
      <DrawerForm<UserFormValues>
        title={
          <FormattedMessage
            id={isEditing ? 'user.action.update' : 'user.action.create'}
          />
        }
        trigger={trigger}
        grid
        layout="vertical"
        rowProps={{ gutter: token.margin }}
        colProps={{ span: 24 }}
        width={680}
        autoComplete="off"
        formRef={formRef}
        open={open}
        onOpenChange={handleOpenChange}
        onFinish={async (values) => {
          const result = await saveMutation.mutateAsync(values);

          if (!notify(result)) {
            return false;
          }

          queryClient.invalidateQueries({ queryKey: ['users'] });
          onSuccess?.();
          return true;
        }}
        submitter={{
          submitButtonProps: {
            loading: saveMutation.isPending,
          },
        }}
        drawerProps={{
          destroyOnHidden: true,
          maskClosable: false,
          styles: {
            body: { padding: sm ? token.paddingLG : token.padding },
          },
        }}
      >
        <Col span={24}>
          <Typography.Title level={5} style={headingStyle}>
            <FormattedMessage id="user.form.basicInfo" />
          </Typography.Title>
        </Col>
        <ProFormText name="concurrencyStamp" hidden colProps={{ span: 0 }} />

        <ProFormText
          name="name"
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
          colProps={halfCol}
          label={<FormattedMessage id="user.label.gender" />}
          valueEnum={userGenderValueEnum}
          rules={[requiredRule]}
        />

        <ProFormDatePicker
          name="birthDate"
          colProps={halfCol}
          label={<FormattedMessage id="user.label.birthDate" />}
          width="100%"
        />

        <ProFormText
          name="email"
          colProps={halfCol}
          label={<FormattedMessage id="user.label.email" />}
          fieldProps={{
            maxLength: 50,
          }}
          rules={[requiredRule, emailRule]}
        />

        <ProFormText
          name="phoneNumber"
          colProps={halfCol}
          label={<FormattedMessage id="user.label.phoneNumber" />}
          fieldProps={{
            maxLength: 11,
          }}
          rules={[requiredRule, phoneNumberRule]}
        />

        <ProFormTreeSelect
          name="departmentId"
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
              <Divider style={{ marginTop: 0 }} />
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
      </DrawerForm>
    </>
  );
};

export default UserForm;
