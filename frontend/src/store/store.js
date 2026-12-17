import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import adminDashboardReducer from './slices/adminDashboardSlice';

export const store = configureStore({
  reducer: { auth: authReducer, adminDashboard: adminDashboardReducer },
});
