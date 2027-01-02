import { FormattedMessage } from '@umijs/max';
import type { ReactNode } from 'react';

/** 权限管理的操作权限码。 */
export const PERMISSION_PERMISSIONS = {
  create: 'system:permission:create',
  update: 'system:permission:update',
  delete: 'system:permission:delete',
} as const;

/** 行内新增下级沿用新增权限。 */
export const PERMISSION_ACTION_PERMISSIONS = Object.values(
  PERMISSION_PERMISSIONS,
);

/** 列表和表单共用的权限类型选项。 */
export const permissionTypeValueEnum: Record<
  string,
  { text: ReactNode; color: string }
> = {
  Catalog: {
    text: <FormattedMessage id="permission.type.catalog" />,
    color: 'purple',
  },
  Menu: {
    text: <FormattedMessage id="permission.type.menu" />,
    color: 'blue',
  },
  Button: {
    text: <FormattedMessage id="permission.type.button" />,
    color: 'cyan',
  },
};
