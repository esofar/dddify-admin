import { queryOptions } from '@tanstack/react-query';
import { getAllRoles } from '@/services/v1/role';

/** 缓存原始角色列表，筛选器通过 select 转换为选项。 */
export const allRolesQueryOptions = queryOptions({
  queryKey: ['roles', 'all'],
  queryFn: async (): Promise<API.RoleListDto[]> => {
    const { success, data, errorMessage } = await getAllRoles();
    if (!success || !Array.isArray(data)) throw new Error(errorMessage);
    return data;
  },
});
