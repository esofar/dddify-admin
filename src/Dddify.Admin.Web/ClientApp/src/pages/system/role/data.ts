/** 角色管理权限码。 */
export const ROLE_PERMISSIONS = {
  create: 'system:role:create',
  update: 'system:role:update',
  delete: 'system:role:delete',
  assignPermissions: 'system:role:assign-permissions',
} as const;
