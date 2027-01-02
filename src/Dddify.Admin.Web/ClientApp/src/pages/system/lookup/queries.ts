import { queryOptions, useInfiniteQuery } from '@tanstack/react-query';
import { getLookupItems, searchLookups } from '@/services/v1/lookup';

export type LookupFilter = Pick<API.SearchLookupsParams, 'Name' | 'Code'>;

export function useLookupPages(filter: LookupFilter) {
  return useInfiniteQuery({
    queryKey: ['lookups', 'list', filter],
    initialPageParam: 1,
    retry: false,
    queryFn: async ({ pageParam, signal }) => {
      const { success, data, errorMessage } = await searchLookups(
        { ...filter, Current: pageParam, PageSize: 50 },
        { signal },
      );
      if (!success || !data) throw new Error(errorMessage);
      return data;
    },
    getNextPageParam: (last, pages) => {
      const count = pages.reduce((n, page) => n + page.items.length, 0);
      return last.items.length && count < last.total
        ? pages.length + 1
        : undefined;
    },
  });
}

/** 切换字典时按 ID 隔离结果，并取消未完成的请求。 */
export function lookupItems(id: string) {
  return queryOptions({
    queryKey: ['lookups', 'items', id],
    retry: false,
    queryFn: async ({ signal }): Promise<API.LookupItemDto[]> => {
      const { success, data, errorMessage } = await getLookupItems(
        { id },
        { signal },
      );
      if (!success || !Array.isArray(data)) throw new Error(errorMessage);
      return data;
    },
  });
}
