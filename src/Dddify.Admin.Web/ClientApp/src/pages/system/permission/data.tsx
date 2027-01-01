import {
  AppstoreOutlined,
  BarsOutlined,
  ControlOutlined,
} from '@ant-design/icons';
import { FormattedMessage } from '@umijs/max';
import type { ReactNode } from 'react';

/** 权限管理的操作权限码。 */
export const PERMISSION_PERMISSIONS = {
  create: 'system:permission:create',
  update: 'system:permission:update',
  delete: 'system:permission:delete',
} as const;

/** 权限列表的树节点。 */
export type PermissionTreeNode = API.PermissionDto & {
  children?: PermissionTreeNode[];
};

/** 上级权限选择器的节点。 */
export type PermissionSelectNode = {
  id: string;
  parentId?: string | null;
  name: string;
};

/** 列表和表单共用的权限类型选项。 */
export const permissionTypeValueEnum: Record<
  string,
  { text: ReactNode; icon: ReactNode; color: string }
> = {
  Catalog: {
    text: <FormattedMessage id="permission.type.catalog" />,
    icon: <AppstoreOutlined />,
    color: 'purple',
  },
  Menu: {
    text: <FormattedMessage id="permission.type.menu" />,
    icon: <BarsOutlined />,
    color: 'blue',
  },
  Button: {
    text: <FormattedMessage id="permission.type.button" />,
    icon: <ControlOutlined />,
    color: 'green',
  },
};

/** 按上级权限 ID 组装权限树。 */
export function buildPermissionTree(
  permissions: API.PermissionDto[],
): PermissionTreeNode[] {
  const map = new Map<string, PermissionTreeNode>();
  const roots: PermissionTreeNode[] = [];

  permissions.forEach((permission) => {
    map.set(permission.id, { ...permission });
  });

  permissions.forEach((permission) => {
    const node = map.get(permission.id);

    if (!node) {
      return;
    }

    if (permission.parentId && map.has(permission.parentId)) {
      const parent = map.get(permission.parentId);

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

/** 转换为上级权限选项。 */
export function toPermissionSelectNodes(
  permissions: API.PermissionDto[],
): PermissionSelectNode[] {
  return permissions.map((permission) => ({
    id: permission.id,
    parentId: permission.parentId,
    name: permission.name,
  }));
}
