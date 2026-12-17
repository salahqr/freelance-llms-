import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import adminInstructorsReducer from './slices/adminInstructorsSlice';

export const store = configureStore({
  reducer: { auth: authReducer, adminInstructors: adminInstructorsReducer },
});
