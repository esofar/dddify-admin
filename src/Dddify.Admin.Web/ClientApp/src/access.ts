/**
 * 根据当前用户的权限码生成权限判断方法。
 * @see https://umijs.org/docs/max/access#access
 */
export default function access(
  initialState: { currentUser?: API.CurrentUserDto } | undefined,
) {
  const { currentUser } = initialState ?? {};
  const userPermissions = currentUser?.permissions || [];
  const userPermissionsSet = new Set(userPermissions);
  const accessMap: Record<string, boolean> = {};

  userPermissions.forEach((permissionCode) => {
    accessMap[permissionCode] = true;
  });

  /** 精确匹配单个权限码。 */
  const has = (permission: string) => userPermissionsSet.has(permission);

  return {
    /** 是否拥有管理员权限码 *。 */
    canAdmin: userPermissionsSet.has('*'),
    has,
    /** 拥有任一指定权限时返回 true。 */
    hasAny: (...permissions: string[]) => permissions.some(has),
    /** 拥有全部指定权限时返回 true，未传权限时返回 false。 */
    hasAll: (...permissions: string[]) =>
      permissions.length > 0 && permissions.every(has),
    ...accessMap,
  };
}
