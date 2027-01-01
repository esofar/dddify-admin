/** 角色管理权限码。 */
export const ROLE_PERMISSIONS = {
  create: 'system:role:create',
  update: 'system:role:update',
  delete: 'system:role:delete',
  assignPermissions: 'system:role:assign-permissions',
} as const;

export const ROLE_ACTION_PERMISSIONS = [
  ROLE_PERMISSIONS.update,
  ROLE_PERMISSIONS.assignPermissions,
  ROLE_PERMISSIONS.delete,
] as const;
