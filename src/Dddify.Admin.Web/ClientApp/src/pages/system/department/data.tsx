import { FormattedMessage } from '@umijs/max';

/** 部门管理权限码。 */
export const DEPARTMENT_PERMISSIONS = {
  create: 'system:department:create',
  update: 'system:department:update',
  delete: 'system:department:delete',
} as const;

/** 部门列表的树节点。 */
export type DepartmentTreeNode = API.DepartmentListDto & {
  children?: DepartmentTreeNode[];
};

/** 部门选择器的节点。 */
export type DepartmentSelectNode = {
  id: string;
  parentId?: string | null;
  name: string;
  disabled?: boolean;
};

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

/** 按父部门 ID 组装部门树。 */
export function buildDepartmentTree(
  departments: API.DepartmentListDto[],
): DepartmentTreeNode[] {
  const map = new Map<string, DepartmentTreeNode>();
  const roots: DepartmentTreeNode[] = [];

  departments.forEach((department) => {
    map.set(department.id, { ...department });
  });

  departments.forEach((department) => {
    const node = map.get(department.id);

    if (!node) {
      return;
    }

    if (department.parentId && map.has(department.parentId)) {
      const parent = map.get(department.parentId);

      if (parent) {
        parent.children ??= [];
        parent.children.push(node);
      }

      return;
    }

    roots.push(node);
  });

  return roots;
}

/** 转换部门选项，停用的部门不可选。 */
export function toDepartmentSelectNodes(
  departments: API.DepartmentListDto[],
): DepartmentSelectNode[] {
  return departments.map((department) => ({
    id: department.id,
    parentId: department.parentId,
    name: department.name,
    disabled: !department.isEnabled,
  }));
}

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
