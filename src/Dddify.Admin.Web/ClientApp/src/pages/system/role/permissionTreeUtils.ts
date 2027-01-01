import type { TreeDataNode } from 'antd';
import { permissionTypeValueEnum } from '../permission/data';

type Node = Omit<TreeDataNode, 'children' | 'title'> & {
  title: string;
  key: string;
  parentId?: string;
  children: Node[];
};

/** 先索引再挂载，支持子项排在父项之前。 */
export function buildPermissionTree(items: API.PermissionDto[]) {
  const nodes = new Map<string, Node>();
  const roots: Node[] = [];
  for (const item of items) {
    nodes.set(item.id, {
      key: item.id,
      parentId: item.parentId,
      title: item.name,
      icon: permissionTypeValueEnum[item.type]?.icon,
      children: [],
    });
  }
  for (const node of nodes.values()) {
    const parent = node.parentId && nodes.get(node.parentId);
    if (parent) parent.children.push(node);
    else roots.push(node);
  }
  // 勾选时补齐上级，取消时只移除本节点及其下级。
  function toggle(ids: string[], id: string, checked: boolean) {
    const next = new Set(ids);
    const pending = [id];
    const visited = new Set<string>();
    for (const key of pending) {
      const node = nodes.get(key);
      if (!node || visited.has(key)) continue;
      visited.add(key);
      if (checked) {
        next.add(key);
        if (node.parentId) pending.push(node.parentId);
      } else {
        next.delete(key);
        for (const child of node.children) pending.push(child.key);
      }
    }
    return [...next];
  }
  return {
    roots,
    ids: [...nodes.keys()],
    has: (id: string) => nodes.has(id),
    toggle,
  };
}

/** 搜索只过滤可见节点，保留匹配项的完整上级路径。 */
export function filterPermissionTree(nodes: Node[], keyword: string) {
  const branches: string[] = [];
  function visit(items: Node[]): Node[] {
    const result: Node[] = [];
    for (const item of items) {
      const children = visit(item.children);
      if (children.length) branches.push(item.key);
      if (
        !keyword ||
        children.length ||
        item.title.toLowerCase().includes(keyword)
      ) {
        result.push(keyword ? { ...item, children } : item);
      }
    }
    return result;
  }
  return { roots: visit(nodes), branches };
}
