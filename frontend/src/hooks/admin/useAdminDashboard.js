import { useCallback, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchAdminDashboard, refreshAdminDashboard, fetchTopCourses,
  filtersChanged, filtersReset, selectAdminDashboard,
} from '../../store/slices/adminDashboardSlice';

export function useAdminDashboard() {
  const dispatch = useDispatch();
  const state = useSelector(selectAdminDashboard);
  const { period, start_date: startDate, end_date: endDate, group_by: groupBy } = state.filters;
  const inflight = useRef(null);
  const topInflight = useRef(null);

  const run = useCallback((thunk) => {
    inflight.current?.abort();
    topInflight.current?.abort();
    inflight.current = dispatch(thunk());
    return inflight.current;
  }, [dispatch]);

  useEffect(() => {
    run(fetchAdminDashboard);
    return () => inflight.current?.abort();
  }, [run, period, startDate, endDate, groupBy]);

  const sortTopCourses = useCallback((sortBy) => {
    topInflight.current?.abort();
    topInflight.current = dispatch(fetchTopCourses(sortBy));
  }, [dispatch]);

  return {
    ...state,
    setFilters: (patch) => dispatch(filtersChanged(patch)),
    resetFilters: () => dispatch(filtersReset()),
    refresh: () => run(refreshAdminDashboard),
    retry: () => run(fetchAdminDashboard),
    sortTopCourses,
  };
}
