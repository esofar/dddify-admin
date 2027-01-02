import { queryOptions } from '@tanstack/react-query';
import { getAllPermissions, searchPermissions } from '@/services/v1/permission';

function readPermissions(
  result: API.ApiResultOfIEnumerableOfPermissionDto,
): API.PermissionDto[] {
  if (!result.success || !Array.isArray(result.data))
    throw new Error(result.errorMessage);
  return result.data;
}

/** 上级选择器与角色分配共享原始目录，各自转换为所需的树。 */
export const allPermissionsQueryOptions = queryOptions({
  queryKey: ['permissions', 'all'],
  retry: false,
  refetchOnWindowFocus: false,
  queryFn: async ({ signal }) =>
    readPermissions(await getAllPermissions({ signal })),
});

/** 管理列表有独立的访问权限，使用原列表接口和独立缓存。 */
export const permissionListQueryOptions = queryOptions({
  queryKey: ['permissions', 'list'],
  retry: false,
  staleTime: 0,
  queryFn: async ({ signal }) =>
    readPermissions(await searchPermissions({}, { signal })),
});
