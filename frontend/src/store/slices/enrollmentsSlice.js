import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { coursesService } from '../../services/student/coursesService';
import { login, logout, register, sessionExpired } from './authSlice';

// The student's enrollments, loaded from Laravel. The server decides who is enrolled:
// paid courses are added only after Stripe confirms the payment (webhook or payment check),
// so the frontend never "unlocks" a course by itself.

export const fetchMyCourses = createAsyncThunk('enrollments/fetchMyCourses', async (params, { rejectWithValue }) => {
  try { return await coursesService.getEnrollments(params); } catch (e) { return rejectWithValue(e); }
});

// Free courses only. Laravel answers 422 for a paid course (checkout is needed).
export const enrollInCourse = createAsyncThunk('enrollments/enrollInCourse', async (courseId, { rejectWithValue }) => {
  try { return await coursesService.enrollFree(courseId); } catch (e) { return rejectWithValue(e); }
});

// Reloads the list, e.g. after Stripe confirmed a payment on the result page.
export const refreshEnrollments = createAsyncThunk('enrollments/refreshEnrollments', async (_, { rejectWithValue }) => {
  try { return await coursesService.getEnrollments(); } catch (e) { return rejectWithValue(e); }
});

export const fetchCourseLearning = createAsyncThunk('enrollments/fetchCourseLearning', async (courseId, { rejectWithValue }) => {
  try { return await coursesService.getLearning(courseId); } catch (e) { return rejectWithValue(e); }
});

export const completeCourseLesson = createAsyncThunk('enrollments/completeCourseLesson', async ({ lessonId }, { rejectWithValue }) => {
  try { return await coursesService.completeLesson(lessonId); } catch (e) { return rejectWithValue(e); }
});

const initialState = {
  items: [], // enrollment cards: {id, status, course, progress, next_lesson, ...}
  status: 'idle', // idle | loading | succeeded | failed
  error: null,
  enrollingId: null, // course being enrolled right now (prevents double clicks)
  enrollError: null,
  learning: {},
};

const enrollmentsSlice = createSlice({
  name: 'enrollments',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    const loading = (state) => { state.status = 'loading'; state.error = null; };
    const loaded = (state, action) => { state.status = 'succeeded'; state.items = action.payload; };
    const failed = (state, action) => { state.status = 'failed'; state.error = action.payload; };

    builder
      .addCase(fetchMyCourses.pending, loading)
      .addCase(fetchMyCourses.fulfilled, loaded)
      .addCase(fetchMyCourses.rejected, failed)
      .addCase(refreshEnrollments.fulfilled, loaded)
      .addCase(refreshEnrollments.rejected, failed)

      .addCase(fetchCourseLearning.pending, (state, action) => {
        state.learning[action.meta.arg] = { data: null, status: 'loading', error: null, requestId: action.meta.requestId };
      })
      .addCase(fetchCourseLearning.fulfilled, (state, action) => {
        const entry = state.learning[action.meta.arg];
        if (entry?.requestId === action.meta.requestId) { entry.data = action.payload; entry.status = 'succeeded'; }
      })
      .addCase(fetchCourseLearning.rejected, (state, action) => {
        const entry = state.learning[action.meta.arg];
        if (entry?.requestId === action.meta.requestId) { entry.status = 'failed'; entry.error = action.payload || action.error; }
      })
      .addCase(completeCourseLesson.fulfilled, (state, action) => {
        const { courseId, lessonId } = action.meta.arg;
        const result = action.payload;
        const data = state.learning[courseId]?.data;
        if (data) {
          data.lessons.forEach((lesson) => { if (lesson.id === Number(lessonId)) lesson.is_completed = true; });
          data.enrollment.progress = result.progress;
          data.enrollment.status = result.enrollment_status;
        }
        const card = state.items.find((item) => item.course_id === Number(courseId));
        if (card) { card.progress = result.progress; card.status = result.enrollment_status; }
      })

      .addCase(enrollInCourse.pending, (state, action) => { state.enrollingId = action.meta.arg; state.enrollError = null; })
      .addCase(enrollInCourse.fulfilled, (state, action) => {
        state.enrollingId = null;
        state.items = [action.payload, ...state.items.filter((e) => e.course_id !== action.payload.course_id)];
      })
      .addCase(enrollInCourse.rejected, (state, action) => { state.enrollingId = null; state.enrollError = action.payload; })

      // Private data: cleared when the user signs out or another account signs in.
      .addCase(logout.fulfilled, () => initialState)
      .addCase(sessionExpired, () => initialState)
      .addCase(login.fulfilled, () => initialState)
      .addCase(register.fulfilled, () => initialState);
  },
});

// Selectors
export const selectEnrollments = (state) => state.enrollments;
export const selectIsEnrolled = (courseId) => (state) =>
  state.enrollments.items.some((e) => e.course_id === Number(courseId) && e.status !== 'cancelled');

export default enrollmentsSlice.reducer;
