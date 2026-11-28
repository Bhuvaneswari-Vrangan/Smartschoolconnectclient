import { configureStore, createAsyncThunk, createSlice, isAnyOf, type PayloadAction } from '@reduxjs/toolkit';
import { useDispatch, useSelector, type TypedUseSelectorHook } from 'react-redux';
import { authApi, errorMessage, tokenStore } from '../services/api';
import type { RegisterInput, User } from '../types';

interface AuthState {
  user: User | null;
  status: 'idle' | 'loading';
  error: string | null;
  booting: boolean; // true while restoring a saved session
}

const initial: AuthState = { user: null, status: 'idle', error: null, booting: Boolean(tokenStore.get()) };

export const restoreSession = createAsyncThunk('auth/restore', async (_, { rejectWithValue }) => {
  try {
    return await authApi.me();
  } catch {
    tokenStore.clear();
    return rejectWithValue('expired');
  }
});

export const login = createAsyncThunk<User, { email: string; password: string }, { rejectValue: string }>(
  'auth/login',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const { token, user } = await authApi.login(email, password);
      tokenStore.set(token);
      return user;
    } catch (e) {
      return rejectWithValue(errorMessage(e));
    }
  }
);

export const register = createAsyncThunk<User, RegisterInput, { rejectValue: string }>(
  'auth/register',
  async (input, { rejectWithValue }) => {
    try {
      const { token, user } = await authApi.register(input);
      tokenStore.set(token);
      return user;
    } catch (e) {
      return rejectWithValue(errorMessage(e));
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState: initial,
  reducers: {
    logout(state) {
      tokenStore.clear();
      state.user = null;
    },
    clearError(state) {
      state.error = null;
    },
    setError(state, a: PayloadAction<string>) {
      state.error = a.payload;
    },
  },
  extraReducers: (b) => {
    b.addCase(restoreSession.fulfilled, (s, a) => {
      s.user = a.payload;
      s.booting = false;
    });
    b.addCase(restoreSession.rejected, (s) => {
      s.booting = false;
    });
    b.addMatcher(isAnyOf(login.pending, register.pending), (s) => {
      s.status = 'loading';
      s.error = null;
    });
    b.addMatcher(isAnyOf(login.fulfilled, register.fulfilled), (s, a) => {
      s.status = 'idle';
      s.user = a.payload;
    });
    b.addMatcher(isAnyOf(login.rejected, register.rejected), (s, a) => {
      s.status = 'idle';
      s.error = (a.payload as string | undefined) ?? 'Something went wrong.';
    });
  },
});

export const { logout, clearError, setError } = authSlice.actions;

export const store = configureStore({ reducer: { auth: authSlice.reducer } });
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
