import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { instructorsService } from '../../services/admin/instructorsService';

export const fetchInstructors = createAsyncThunk('adminInstructors/fetchList', async (params, { signal }) => instructorsService.list(params, { signal }));
export const fetchInstructor = createAsyncThunk('adminInstructors/fetchOne', async (id, { rejectWithValue }) => {
  try { return { id, detail: await instructorsService.get(id) }; }
  catch (error) { return rejectWithValue(error); }
});
export const decideInstructorApplication = createAsyncThunk('adminInstructors/decide', async ({ id, approval_status }, { rejectWithValue }) => {
  try { await instructorsService.updateApproval(id, { approval_status }); return { id, approval_status }; }
  catch (error) { return rejectWithValue(error); }
});
export const setInstructorActive = createAsyncThunk('adminInstructors/setActive', async ({ id, is_active }, { rejectWithValue }) => {
  try { await instructorsService.updateStatus(id, { is_active }); return { id, is_active }; }
  catch (error) { return rejectWithValue(error); }
});

const initialState = { list: null, listStatus: 'idle', listError: null, detailById: {}, mutationStatus: 'idle' };
const slice = createSlice({
  name: 'adminInstructors',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchInstructors.pending, (state, action) => { state.listStatus = 'loading'; state.listError = null; state.listRequestId = action.meta.requestId; })
      .addCase(fetchInstructors.fulfilled, (state, action) => { if (state.listRequestId === action.meta.requestId) { state.list = action.payload; state.listStatus = 'succeeded'; } })
      .addCase(fetchInstructors.rejected, (state, action) => { if (state.listRequestId === action.meta.requestId) { state.listStatus = action.meta.aborted ? 'idle' : 'failed'; state.listError = action.meta.aborted ? null : action.payload || action.error; } })
      .addCase(fetchInstructor.pending, (state, action) => { state.detailById[action.meta.arg] = { ...state.detailById[action.meta.arg], status: 'loading', error: null, requestId: action.meta.requestId }; })
      .addCase(fetchInstructor.fulfilled, (state, action) => { const entry = state.detailById[action.payload.id]; if (entry?.requestId === action.meta.requestId) state.detailById[action.payload.id] = { data: action.payload.detail, status: 'succeeded', error: null }; })
      .addCase(fetchInstructor.rejected, (state, action) => { const entry = state.detailById[action.meta.arg]; if (entry?.requestId === action.meta.requestId) state.detailById[action.meta.arg] = { ...entry, status: action.meta.aborted ? 'idle' : 'failed', error: action.meta.aborted ? null : action.payload || action.error }; })
      .addMatcher((action) => [decideInstructorApplication.pending.type, setInstructorActive.pending.type].includes(action.type), (state) => { state.mutationStatus = 'loading'; })
      .addMatcher((action) => [decideInstructorApplication.fulfilled.type, setInstructorActive.fulfilled.type].includes(action.type), (state) => { state.mutationStatus = 'succeeded'; })
      .addMatcher((action) => [decideInstructorApplication.rejected.type, setInstructorActive.rejected.type].includes(action.type), (state) => { state.mutationStatus = 'failed'; })
      .addMatcher((action) => [decideInstructorApplication.fulfilled.type, setInstructorActive.fulfilled.type].includes(action.type), (state, action) => {
        const patch = action.payload;
        if (state.list?.data) state.list.data = state.list.data.map((row) => row.id === patch.id ? { ...row, ...patch } : row);
        const detail = state.detailById[patch.id]?.data;
        if (detail?.instructor) detail.instructor = { ...detail.instructor, ...patch };
      });
  },
});

export const selectInstructorList = (state) => state.adminInstructors;
export const selectInstructorDetail = (state, id) => state.adminInstructors.detailById[id] || { status: 'idle', data: null, error: null };
export default slice.reducer;
