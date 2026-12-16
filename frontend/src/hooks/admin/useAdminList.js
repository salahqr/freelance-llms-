import { useCallback, useMemo, useState } from 'react';
import { useAsync, useDebounce } from '..';

export function useAdminList(fetchPage, initialFilters = {}, { perPage = 10 } = {}) {
  const [page, setPage] = useState(1);
  const [search, setSearchValue] = useState('');
  const [filters, setFilters] = useState(initialFilters);
  const debouncedSearch = useDebounce(search, 350);

  const params = useMemo(
    () => ({ page, per_page: perPage, search: debouncedSearch, ...filters }),
    [page, perPage, debouncedSearch, filters],
  );
  const { data, loading, error, reload } = useAsync(() => fetchPage(params), [params]);

  const setSearch = useCallback((value) => { setSearchValue(value); setPage(1); }, []);
  const setFilter = useCallback((key, value) => { setFilters((f) => ({ ...f, [key]: value })); setPage(1); }, []);
  const resetFilters = useCallback(() => { setFilters(initialFilters); setSearchValue(''); setPage(1); }, [initialFilters]);

  return {
    rows: data?.data ?? [],
    meta: data?.meta ?? null,
    loading,
    error,
    reload,
    params,
    page,
    setPage,
    search,
    setSearch,
    filters,
    setFilter,
    resetFilters,
  };
}
