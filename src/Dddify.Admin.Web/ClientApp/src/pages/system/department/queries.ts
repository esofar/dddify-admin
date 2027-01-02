import { queryOptions } from '@tanstack/react-query';
import { getAllDepartments, searchDepartments } from '@/services/v1/department';
import { getLookupActiveItems } from '@/services/v1/lookup';
import { toDepartmentTypeValueEnum } from './data';

function readDepartments(
  result: API.ApiResultOfIEnumerableOfDepartmentListDto,
): API.DepartmentListDto[] {
  if (!result.success || !Array.isArray(result.data))
    throw new Error(result.errorMessage);
  return result.data;
}

/** 上级选择器与用户、公告表单共享原始目录，各自转换为所需的树。 */
export const allDepartmentsQueryOptions = queryOptions({
  queryKey: ['departments', 'all'],
  retry: false,
  staleTime: 60_000,
  refetchOnWindowFocus: false,
  queryFn: async ({ signal }) =>
    readDepartments(await getAllDepartments({ signal })),
});

/** 管理列表有独立的访问权限，使用原列表接口和独立缓存。 */
export const departmentListQueryOptions = queryOptions({
  queryKey: ['departments', 'list'],
  retry: false,
  staleTime: 0,
  queryFn: async ({ signal }) =>
    readDepartments(await searchDepartments({}, { signal })),
});

export const departmentTypesQueryOptions = queryOptions({
  queryKey: ['lookups', 'department_type'],
  retry: false,
  staleTime: 60_000,
  queryFn: async ({ signal }) => {
    const result = await getLookupActiveItems(
      { code: 'department_type' },
      { signal },
    );
    if (!result.success || !Array.isArray(result.data))
      throw new Error(result.errorMessage);
    return toDepartmentTypeValueEnum(result.data);
  },
});
