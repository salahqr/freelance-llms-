import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authService } from '../../services/authService';

export const login = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try { return await authService.login(credentials); } catch (e) { return rejectWithValue(e); }
});
export const fetchMe = createAsyncThunk('auth/me', async (_, { rejectWithValue }) => {
  try { return await authService.me(); } catch (e) { return rejectWithValue(e); }
});
export const logout = createAsyncThunk('auth/logout', async () => {
  await authService.logout().catch(() => null);
});

const authSlice = createSlice({
  name: 'auth',

  initialState: { user: null, initialized: false },
  reducers: {
    userUpdated(state, action) { state.user = action.payload; },
    sessionExpired(state) { state.user = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.fulfilled, (state, action) => { state.user = action.payload.user; state.initialized = true; })
      .addCase(fetchMe.fulfilled, (state, action) => { state.user = action.payload; state.initialized = true; })
      .addCase(fetchMe.rejected, (state) => { state.user = null; state.initialized = true; })
      .addCase(logout.fulfilled, (state) => { state.user = null; });
  },
});

export const { userUpdated, sessionExpired } = authSlice.actions;
export const selectUser = (state) => state.auth.user;
export default authSlice.reducer;
