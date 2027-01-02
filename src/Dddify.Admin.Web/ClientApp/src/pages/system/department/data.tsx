import { FormattedMessage } from '@umijs/max';

/** 部门管理权限码。 */
export const DEPARTMENT_PERMISSIONS = {
  create: 'system:department:create',
  update: 'system:department:update',
  delete: 'system:department:delete',
} as const;

/** 部门启用状态及徽标样式。 */
export const departmentStatusValueEnum = {
  true: {
    text: (
      <FormattedMessage id="common.button.enable" defaultMessage="Enable" />
    ),
    status: 'Success',
  },
  false: {
    text: (
      <FormattedMessage id="common.button.disable" defaultMessage="Disable" />
    ),
    status: 'Default',
  },
} as const;

/** 按字典项值生成部门类型选项，保留标签颜色。 */
export function toDepartmentTypeValueEnum(
  items: API.LookupActiveItemDto[],
): Record<string, { text: string; color?: string }> {
  return Object.fromEntries(
    items.map(
      ({ value, label, color }) => [value, { text: label, color }] as const,
    ),
  );
}
