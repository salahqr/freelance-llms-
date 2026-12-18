import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { courseService } from '../../services/instructor';

export const fetchInstructorCourses = createAsyncThunk('instructorCourses/fetchMine', async (_, { rejectWithValue }) => {
  try { return await courseService.mine(); } catch (error) { return rejectWithValue(error); }
});
export const createCourse = createAsyncThunk('instructorCourses/create', async (payload, { rejectWithValue }) => {
  try { return await courseService.create(payload); } catch (error) { return rejectWithValue(error); }
});
export const updateCourse = createAsyncThunk('instructorCourses/update', async ({ id, payload }, { rejectWithValue }) => {
  try { return await courseService.update(id, payload); } catch (error) { return rejectWithValue(error); }
});
export const deleteCourse = createAsyncThunk('instructorCourses/delete', async (id, { rejectWithValue }) => {
  try { await courseService.remove(id); return id; } catch (error) { return rejectWithValue(error); }
});
export const publishCourse = createAsyncThunk('instructorCourses/publish', async (id, { rejectWithValue }) => {
  try { return await courseService.setPublished(id, true); } catch (error) { return rejectWithValue(error); }
});
export const unpublishCourse = createAsyncThunk('instructorCourses/unpublish', async (id, { rejectWithValue }) => {
  try { return await courseService.setPublished(id, false); } catch (error) { return rejectWithValue(error); }
});

const slice = createSlice({
  name: 'instructorCourses',
  initialState: { mine: [], mineStatus: 'idle', mineError: null, saving: false },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchInstructorCourses.pending, (state) => { state.mineStatus = 'loading'; state.mineError = null; })
      .addCase(fetchInstructorCourses.fulfilled, (state, action) => { state.mineStatus = 'succeeded'; state.mine = action.payload; })
      .addCase(fetchInstructorCourses.rejected, (state, action) => { state.mineStatus = 'failed'; state.mineError = action.payload || action.error; })
      .addCase(createCourse.fulfilled, (state, action) => { state.mine.unshift(action.payload); })
      .addCase(updateCourse.fulfilled, (state, action) => { state.mine = state.mine.map((course) => course.id === action.payload.id ? { ...course, ...action.payload } : course); })
      .addCase(publishCourse.fulfilled, (state, action) => { state.mine = state.mine.map((course) => course.id === action.payload.id ? { ...course, ...action.payload } : course); })
      .addCase(unpublishCourse.fulfilled, (state, action) => { state.mine = state.mine.map((course) => course.id === action.payload.id ? { ...course, ...action.payload } : course); })
      .addCase(deleteCourse.fulfilled, (state, action) => { state.mine = state.mine.filter((course) => course.id !== action.payload); })
      .addMatcher((action) => [createCourse.pending.type, updateCourse.pending.type, deleteCourse.pending.type, publishCourse.pending.type, unpublishCourse.pending.type].includes(action.type), (state) => { state.saving = true; })
      .addMatcher((action) => [createCourse.fulfilled.type, createCourse.rejected.type, updateCourse.fulfilled.type, updateCourse.rejected.type, deleteCourse.fulfilled.type, deleteCourse.rejected.type, publishCourse.fulfilled.type, publishCourse.rejected.type, unpublishCourse.fulfilled.type, unpublishCourse.rejected.type].includes(action.type), (state) => { state.saving = false; });
  },
});

export const selectInstructorCourses = (state) => state.instructorCourses;
export default slice.reducer;
