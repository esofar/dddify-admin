export type PermissionTreeNode = API.PermissionDto & {
  children?: PermissionTreeNode[];
};
export type PermissionFilters = { name?: string; code?: string; type?: string };

/** 先建立索引再连接父子关系。删除限制始终以完整数据为准。 */
export function buildPermissionTree(items: API.PermissionDto[]) {
  const nodes = new Map<string, PermissionTreeNode>();
  const parents = new Set<string>();
  const roots: PermissionTreeNode[] = [];
  for (const item of items) nodes.set(item.id, { ...item });
  for (const node of nodes.values()) {
    const parent = nodes.get(node.parentId);
    if (parent) {
      parent.children ??= [];
      parent.children.push(node);
      parents.add(parent.id);
    } else roots.push(node);
  }
  return { roots, parents };
}

/** 只保留匹配节点和祖先，不修改原始树。 */
export function filterPermissionTree(
  roots: PermissionTreeNode[],
  filters: PermissionFilters,
) {
  const name = filters.name?.trim().toLowerCase() ?? '';
  const code = filters.code?.trim().toLowerCase() ?? '';
  const branches: string[] = [];

  function visit(nodes: PermissionTreeNode[]): PermissionTreeNode[] {
    const result: PermissionTreeNode[] = [];
    for (const node of nodes) {
      const children = node.children ? visit(node.children) : [];
      if (children.length) {
        branches.push(node.id);
      } else if (
        (filters.type && node.type !== filters.type) ||
        !node.name.toLowerCase().includes(name) ||
        !node.code.toLowerCase().includes(code)
      )
        continue;
      result.push({
        ...node,
        children: children.length ? children : undefined,
      });
    }
    return result;
  }
  const rows = visit(roots);
  // 仅展开根节点，默认显示前两级。
  const defaultExpandedKeys = rows
    .filter((row) => row.children?.length)
    .map((row) => row.id);
  return { rows, branches, defaultExpandedKeys };
}

/** 编辑时禁止本节点及整个子树成为上级。 */
export function toPermissionSelectNodes(
  items: API.PermissionDto[],
  editingId?: string,
) {
  const disabled = new Set<string>();
  if (editingId) {
    const children = new Map<string, string[]>();
    for (const item of items) {
      const ids = children.get(item.parentId) ?? [];
      ids.push(item.id);
      children.set(item.parentId, ids);
    }
    disabled.add(editingId);
    for (const id of disabled) {
      for (const child of children.get(id) ?? []) disabled.add(child);
    }
  }
  return items.map(({ id, parentId, name }) => ({
    id,
    parentId,
    name,
    disabled: disabled.has(id),
  }));
}
