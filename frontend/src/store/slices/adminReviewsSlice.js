import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { reviewsService } from '../../services/admin/reviewsService';
import { logout, sessionExpired } from './authSlice';

export const PER_PAGE = 10;

export const DEFAULT_REVIEW_FILTERS = { search: '', rating: '', start_date: '', end_date: '', sort_by: 'newest' };

const serializeError = (e) => ({ status: e?.status ?? 0, message: e?.message || 'Something went wrong.', errors: e?.errors || {} });

export const fetchReviews = createAsyncThunk('adminReviews/fetch', async (_, { getState, signal, rejectWithValue }) => {
  const { type, filters, page } = getState().adminReviews;
  try {
    return await reviewsService.getReviews(type, { ...filters, page, per_page: PER_PAGE }, signal);
  } catch (e) {
    return rejectWithValue(serializeError(e));
  }
});

export const deleteReview = createAsyncThunk('adminReviews/delete', async ({ type, id }, { rejectWithValue }) => {
  try {
    return await reviewsService.deleteReview(type, id);
  } catch (e) {
    return rejectWithValue(serializeError(e));
  }
});

const initialState = {
  type: 'courses',
  filters: DEFAULT_REVIEW_FILTERS,
  page: 1,
  reviews: [],
  meta: null,
  statistics: null,
  distribution: null,
  loading: false,
  error: null,
  deleting: false,
  requestId: null,
};

const adminReviewsSlice = createSlice({
  name: 'adminReviews',
  initialState,
  reducers: {
    typeChanged(state, action) {
      state.type = action.payload;
      state.page = 1;
      state.reviews = [];
      state.meta = null;
    },
    filtersChanged(state, action) {
      state.filters = { ...state.filters, ...action.payload };
      state.page = 1;
    },
    filtersCleared(state) {
      state.filters = DEFAULT_REVIEW_FILTERS;
      state.page = 1;
    },
    pageChanged(state, action) {
      state.page = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchReviews.pending, (state, action) => {
        state.requestId = action.meta.requestId;
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchReviews.fulfilled, (state, action) => {
        if (action.meta.requestId !== state.requestId) return;
        state.loading = false;
        state.reviews = action.payload.reviews;
        state.meta = action.payload.meta;
        state.statistics = action.payload.statistics;
        state.distribution = action.payload.distribution;
      })
      .addCase(fetchReviews.rejected, (state, action) => {
        if (action.meta.requestId !== state.requestId || action.meta.aborted || action.payload?.canceled) return;
        state.loading = false;
        state.error = action.payload ?? { status: 0, message: 'Something went wrong.', errors: {} };
      })
      .addCase(deleteReview.pending, (state) => { state.deleting = true; })
      .addCase(deleteReview.fulfilled, (state) => { state.deleting = false; })
      .addCase(deleteReview.rejected, (state) => { state.deleting = false; })
      .addCase(logout.fulfilled, () => initialState)
      .addCase(sessionExpired, () => initialState);
  },
});

export const { typeChanged, filtersChanged, filtersCleared, pageChanged } = adminReviewsSlice.actions;
export const selectAdminReviews = (state) => state.adminReviews;
export default adminReviewsSlice.reducer;
