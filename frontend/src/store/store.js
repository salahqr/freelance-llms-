import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import adminDashboardReducer from './slices/adminDashboardSlice';
import adminReviewsReducer from './slices/adminReviewsSlice';
import adminInstructorsReducer from './slices/adminInstructorsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    adminDashboard: adminDashboardReducer,
    adminReviews: adminReviewsReducer,
    adminInstructors: adminInstructorsReducer,
  },
});
