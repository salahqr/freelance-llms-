import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { catalogService } from '../../services/public/catalogService';
import { login, logout, register, sessionExpired } from './authSlice';

export const fetchCourses = createAsyncThunk(
  'courses/fetchCourses',
  async ({ signal, ...params } = {}, { rejectWithValue, signal: thunkSignal }) => {
    try { return await catalogService.courses(params, signal || thunkSignal); }
    catch (error) { return rejectWithValue(error); }
  },
);

export const fetchCourseById = createAsyncThunk(
  'courses/fetchCourseById',
  async (id, { rejectWithValue, signal }) => {
    try { return await catalogService.course(id, signal); }
    catch (error) { return rejectWithValue(error); }
  },
);

const initialState = {
  list: [],
  listMeta: null,
  listStatus: 'idle',
  listError: null,
  listRequestId: null,
  current: null,
  currentStatus: 'idle',
  currentError: null,
  currentRequestId: null,
};

const coursesSlice = createSlice({
  name: 'courses',
  initialState,
  reducers: {
    clearCurrentCourse(state) {
      state.current = null;
      state.currentStatus = 'idle';
      state.currentError = null;
      state.currentRequestId = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCourses.pending, (state, action) => {
        state.listStatus = 'loading';
        state.listError = null;
        state.listRequestId = action.meta.requestId;
      })
      .addCase(fetchCourses.fulfilled, (state, action) => {
        if (action.meta.requestId !== state.listRequestId) return;
        state.list = action.payload.data;
        state.listMeta = action.payload.meta;
        state.listStatus = 'succeeded';
      })
      .addCase(fetchCourses.rejected, (state, action) => {
        if (action.meta.requestId !== state.listRequestId) return;
        if (action.meta.aborted) {
          state.listStatus = state.list.length ? 'succeeded' : 'idle';
          return;
        }
        state.listStatus = 'failed';
        state.listError = action.payload || action.error;
      })
      .addCase(fetchCourseById.pending, (state, action) => {
        state.currentStatus = 'loading';
        state.currentError = null;
        state.currentRequestId = action.meta.requestId;
      })
      .addCase(fetchCourseById.fulfilled, (state, action) => {
        if (action.meta.requestId !== state.currentRequestId) return;
        state.current = action.payload;
        state.currentStatus = 'succeeded';
      })
      .addCase(fetchCourseById.rejected, (state, action) => {
        if (action.meta.requestId !== state.currentRequestId) return;
        if (action.meta.aborted) {
          state.currentStatus = state.current ? 'succeeded' : 'idle';
          return;
        }
        state.currentStatus = 'failed';
        state.currentError = action.payload || action.error;
      })
      .addCase(logout.fulfilled, () => initialState)
      .addCase(sessionExpired, () => initialState)
      .addCase(login.fulfilled, () => initialState)
      .addCase(register.fulfilled, () => initialState);
  },
});

export const { clearCurrentCourse } = coursesSlice.actions;
export const selectCourses = (state) => state.courses;
export default coursesSlice.reducer;
