import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import adminDashboardReducer from './slices/adminDashboardSlice';
import adminReviewsReducer from './slices/adminReviewsSlice';
import adminInstructorsReducer from './slices/adminInstructorsSlice';
import instructorCoursesReducer from './slices/instructorCoursesSlice';
import enrollmentsReducer from './slices/enrollmentsSlice';
import coursesReducer from './slices/coursesSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    adminDashboard: adminDashboardReducer,
    adminReviews: adminReviewsReducer,
    adminInstructors: adminInstructorsReducer,
    instructorCourses: instructorCoursesReducer,
    enrollments: enrollmentsReducer,
    courses: coursesReducer,
  },
});
