import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { dashboardService } from '../../services/admin/dashboardService';
import { logout, sessionExpired } from './authSlice';

export const DEFAULT_FILTERS = { period: 'last_6_months', start_date: '', end_date: '', group_by: '', sort_by: 'enrollments' };

const toParams = (filters) => ({
  period: filters.period,
  group_by: filters.group_by,
  sort_by: filters.sort_by,
  ...(filters.period === 'custom' ? { start_date: filters.start_date, end_date: filters.end_date } : {}),
});

const serializeError = (e) => ({ status: e?.status ?? 0, message: e?.message || 'Something went wrong.', errors: e?.errors || {} });

const loadDashboard = async (_, { getState, signal, rejectWithValue }) => {
  try {
    return await dashboardService.getAdminDashboard(toParams(getState().adminDashboard.filters), signal);
  } catch (e) {
    return rejectWithValue(serializeError(e));
  }
};

export const fetchAdminDashboard = createAsyncThunk('adminDashboard/fetch', loadDashboard);
export const refreshAdminDashboard = createAsyncThunk('adminDashboard/refresh', loadDashboard);

export const fetchTopCourses = createAsyncThunk('adminDashboard/topCourses', async (sortBy, { getState, signal, rejectWithValue }) => {
  try {
    return await dashboardService.getTopCourses({ ...toParams(getState().adminDashboard.filters), sort_by: sortBy }, signal);
  } catch (e) {
    return rejectWithValue(serializeError(e));
  }
});

const initialState = {
  statistics: null,
  charts: null,
  topCourses: [],
  pendingInstructors: { total: 0, items: [] },
  recentTransactions: [],
  meta: null,
  filters: DEFAULT_FILTERS,
  loading: false,
  refreshing: false,
  topCoursesLoading: false,
  error: null,
  topCoursesError: null,
  lastUpdated: null,
  requestId: null,
  topCoursesRequestId: null,
};

const isCurrent = (state, action) => action.meta.requestId === state.requestId;

const onPending = (state, action) => {
  state.requestId = action.meta.requestId;
  state.error = null;
  if (state.statistics) state.refreshing = true;
  else state.loading = true;
};

const onFulfilled = (state, action) => {
  if (!isCurrent(state, action)) return;
  const d = action.payload;
  state.statistics = d.statistics;
  state.charts = d.charts;
  state.topCourses = d.top_courses;
  state.pendingInstructors = d.pending_instructors;
  state.recentTransactions = d.recent_transactions;
  state.meta = d.meta;
  state.lastUpdated = d.meta.last_updated;
  state.loading = false;
  state.refreshing = false;
  state.requestId = null;
};

const onRejected = (state, action) => {
  if (!isCurrent(state, action) || action.meta.aborted || action.payload?.canceled) return;
  state.error = action.payload || serializeError(action.error);
  state.loading = false;
  state.refreshing = false;
  state.requestId = null;
};

const adminDashboardSlice = createSlice({
  name: 'adminDashboard',
  initialState,
  reducers: {
    filtersChanged(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
    filtersReset(state) {
      state.filters = { ...DEFAULT_FILTERS, sort_by: state.filters.sort_by };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminDashboard.pending, onPending)
      .addCase(refreshAdminDashboard.pending, onPending)
      .addCase(fetchAdminDashboard.fulfilled, onFulfilled)
      .addCase(refreshAdminDashboard.fulfilled, onFulfilled)
      .addCase(fetchAdminDashboard.rejected, onRejected)
      .addCase(refreshAdminDashboard.rejected, onRejected)
      .addCase(fetchTopCourses.pending, (state, action) => {
        state.filters.sort_by = action.meta.arg;
        state.topCoursesRequestId = action.meta.requestId;
        state.topCoursesLoading = true;
        state.topCoursesError = null;
      })
      .addCase(fetchTopCourses.fulfilled, (state, action) => {
        if (action.meta.requestId !== state.topCoursesRequestId) return;
        state.topCourses = action.payload.top_courses;
        state.topCoursesLoading = false;
      })
      .addCase(fetchTopCourses.rejected, (state, action) => {
        if (action.meta.requestId !== state.topCoursesRequestId || action.meta.aborted || action.payload?.canceled) return;
        state.topCoursesError = action.payload || serializeError(action.error);
        state.topCoursesLoading = false;
      })
      .addCase(logout.fulfilled, () => initialState)
      .addCase(sessionExpired, () => initialState);
  },
});

export const { filtersChanged, filtersReset } = adminDashboardSlice.actions;

export const selectAdminDashboard = (state) => state.adminDashboard;
export const selectDashboardFilters = (state) => state.adminDashboard.filters;

export default adminDashboardSlice.reducer;
