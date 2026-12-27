import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthUserDto } from './hrmsApi';

const TOKEN_STORAGE_KEY = 'oceanhr.auth.token';
const USER_STORAGE_KEY = 'oceanhr.auth.user';
const PLATFORM_RETURN_KEY = 'oceanhr.auth.platformReturn';

interface SavedSession {
  accessToken: string;
  user: AuthUserDto;
}

interface AuthState {
  accessToken: string | null;
  user: AuthUserDto | null;
  platformReturnSession: SavedSession | null;
}

function readStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return (
    window.localStorage.getItem(TOKEN_STORAGE_KEY) ??
    window.sessionStorage.getItem(TOKEN_STORAGE_KEY)
  );
}

function readStoredUser(): AuthUserDto | null {
  if (typeof window === 'undefined') return null;
  const raw =
    window.localStorage.getItem(USER_STORAGE_KEY) ??
    window.sessionStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUserDto;
  } catch {
    return null;
  }
}

function readPlatformReturn(): SavedSession | null {
  if (typeof window === 'undefined') return null;
  const raw = window.sessionStorage.getItem(PLATFORM_RETURN_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SavedSession;
  } catch {
    return null;
  }
}

function writeAuthStorage(token: string, user: AuthUserDto, rememberMe: boolean) {
  if (typeof window === 'undefined') return;
  const primary = rememberMe ? window.localStorage : window.sessionStorage;
  const secondary = rememberMe ? window.sessionStorage : window.localStorage;
  secondary.removeItem(TOKEN_STORAGE_KEY);
  secondary.removeItem(USER_STORAGE_KEY);
  primary.setItem(TOKEN_STORAGE_KEY, token);
  primary.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

function clearAuthStorage() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(USER_STORAGE_KEY);
  window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  window.sessionStorage.removeItem(USER_STORAGE_KEY);
  window.sessionStorage.removeItem(PLATFORM_RETURN_KEY);
}

const initialState: AuthState = {
  accessToken: readStoredToken(),
  user: readStoredUser(),
  platformReturnSession: readPlatformReturn(),
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(
      state,
      action: PayloadAction<{ accessToken: string; user: AuthUserDto; rememberMe?: boolean }>
    ) {
      state.accessToken = action.payload.accessToken;
      state.user = action.payload.user;
      writeAuthStorage(
        action.payload.accessToken,
        action.payload.user,
        Boolean(action.payload.rememberMe)
      );
    },
    setCurrentUser(state, action: PayloadAction<AuthUserDto>) {
      state.user = action.payload;
      if (typeof window !== 'undefined' && state.accessToken) {
        const useLocal = Boolean(window.localStorage.getItem(TOKEN_STORAGE_KEY));
        writeAuthStorage(state.accessToken, action.payload, useLocal);
      }
    },
    enterImpersonatedSession(
      state,
      action: PayloadAction<{ accessToken: string; user: AuthUserDto }>
    ) {
      if (state.accessToken && state.user && state.user.isPlatformAdmin && !state.platformReturnSession) {
        const saved = { accessToken: state.accessToken, user: state.user };
        state.platformReturnSession = saved;
        if (typeof window !== 'undefined') {
          window.sessionStorage.setItem(PLATFORM_RETURN_KEY, JSON.stringify(saved));
        }
      }
      state.accessToken = action.payload.accessToken;
      state.user = action.payload.user;
      writeAuthStorage(action.payload.accessToken, action.payload.user, false);
    },
    returnToPlatformSession(state) {
      if (!state.platformReturnSession) return;
      state.accessToken = state.platformReturnSession.accessToken;
      state.user = state.platformReturnSession.user;
      writeAuthStorage(state.platformReturnSession.accessToken, state.platformReturnSession.user, true);
      state.platformReturnSession = null;
      if (typeof window !== 'undefined') {
        window.sessionStorage.removeItem(PLATFORM_RETURN_KEY);
      }
    },
    clearAuth(state) {
      state.accessToken = null;
      state.user = null;
      state.platformReturnSession = null;
      clearAuthStorage();
    },
  },
});

export const {
  setCredentials,
  setCurrentUser,
  enterImpersonatedSession,
  returnToPlatformSession,
  clearAuth,
} = authSlice.actions;
export default authSlice.reducer;
