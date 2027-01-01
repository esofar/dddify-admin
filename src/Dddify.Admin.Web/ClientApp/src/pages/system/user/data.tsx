import { ManOutlined, WomanOutlined } from '@ant-design/icons';
import { FormattedMessage } from '@umijs/max';
import type { ReactNode } from 'react';

/** 用户状态，用于展示和判断可用操作。 */
export const USER_STATUS = {
  Enabled: 'Enabled',
  Disabled: 'Disabled',
} as const;

/** 用户管理权限码。 */
export const USER_PERMISSIONS = {
  create: 'system:user:create',
  update: 'system:user:update',
  delete: 'system:user:delete',
  disable: 'system:user:disable',
  enable: 'system:user:enable',
  assignRoles: 'system:user:assign-roles',
  resetPassword: 'system:user:reset-password',
} as const;

/** 决定操作列是否显示，不包含新增权限。 */
export const USER_ACTION_PERMISSIONS = [
  USER_PERMISSIONS.update,
  USER_PERMISSIONS.delete,
  USER_PERMISSIONS.enable,
  USER_PERMISSIONS.disable,
  USER_PERMISSIONS.assignRoles,
  USER_PERMISSIONS.resetPassword,
] as const;

/** 部门树选择器的节点。 */
export type DepartmentTreeNode = {
  id: string;
  pId?: string | null;
  name: string;
  disabled?: boolean;
};

/** 列表和表单共用的性别选项。 */
export const userGenderValueEnum: Record<
  string,
  { text: ReactNode; icon: ReactNode; color: string }
> = {
  Male: {
    text: <FormattedMessage id="user.gender.male" />,
    icon: <ManOutlined />,
    color: 'blue',
  },
  Female: {
    text: <FormattedMessage id="user.gender.female" />,
    icon: <WomanOutlined />,
    color: 'magenta',
  },
};

/** 用户状态文案及对应的徽标样式。 */
export const userStatusValueEnum = {
  [USER_STATUS.Enabled]: {
    text: (
      <FormattedMessage id="user.status.enabled" defaultMessage="Enabled" />
    ),
    status: 'Success',
  },
  [USER_STATUS.Disabled]: {
    text: (
      <FormattedMessage id="user.status.disabled" defaultMessage="Disabled" />
    ),
    status: 'Error',
  },
} as const;

/** 转换部门节点，停用的部门不可选。 */
export function toDepartmentTreeNodes(
  departments: API.DepartmentListDto[],
): DepartmentTreeNode[] {
  return departments.map((department) => ({
    id: department.id,
    pId: department.parentId,
    name: department.name,
    disabled: !department.isEnabled,
  }));
}

/** 按角色 ID 生成筛选选项。 */
export function toRoleValueEnum(roles: API.RoleListDto[]) {
  return Object.fromEntries(
    roles.map(({ id, name }) => [id, { text: name }] as const),
  );
}
