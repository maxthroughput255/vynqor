import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  isValidTextSizeKey,
  type ColorPaletteKey,
  type FontFamilyKey,
  type TextSizeKey,
} from '@oceanslate/ui';

export type HrmsSectionId =
  | 'tenants'
  | 'my-workspace'
  | 'overview'
  | 'employees'
  | 'org'
  | 'departments'
  | 'projects'
  | 'lifecycle'
  | 'assets'
  | 'recruitment'
  | 'performance'
  | 'documents'
  | 'attendance'
  | 'shifts'
  | 'leaves'
  | 'expenses'
  | 'holidays'
  | 'payroll'
  | 'benefits'
  | 'budgets'
  | 'training'
  | 'engagement'
  | 'helpdesk'
  | 'users'
  | 'roles'
  | 'audit'
  | 'webhooks'
  | 'settings'
  | 'appearance';

export interface ToastNotification {
  title: string;
  body: string;
  tone: 'success' | 'danger' | 'primary';
}

interface UiState {
  section: HrmsSectionId;
  theme: 'light' | 'dark';
  fontKey: FontFamilyKey;
  textSize: TextSizeKey;
  paletteKey: ColorPaletteKey;
  sidebarCollapsed: boolean;
  inspectedEmployeeId: string | null;
  toast: ToastNotification | null;
}

const THEME_STORAGE_KEY = 'oceanhr.ui.theme';
const FONT_STORAGE_KEY = 'oceanhr.ui.font';
const TEXT_SIZE_STORAGE_KEY = 'oceanhr.ui.textSize';
const PALETTE_STORAGE_KEY = 'oceanhr.ui.palette';
const SIDEBAR_COLLAPSED_STORAGE_KEY = 'oceanhr.ui.sidebarCollapsed';

function readStored<T extends string>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  return (window.localStorage.getItem(key) as T | null) ?? fallback;
}

function readStoredTextSize(): TextSizeKey {
  if (typeof window === 'undefined') return 'standard';
  const stored = window.localStorage.getItem(TEXT_SIZE_STORAGE_KEY);
  return isValidTextSizeKey(stored) ? stored : 'standard';
}

const initialState: UiState = {
  section: 'overview',
  theme: readStored<'light' | 'dark'>(THEME_STORAGE_KEY, 'light'),
  fontKey: readStored<FontFamilyKey>(FONT_STORAGE_KEY, 'Inter'),
  textSize: readStoredTextSize(),
  paletteKey: readStored<ColorPaletteKey>(PALETTE_STORAGE_KEY, 'OceanSlate'),
  sidebarCollapsed: readStored<'true' | 'false'>(SIDEBAR_COLLAPSED_STORAGE_KEY, 'false') === 'true',
  inspectedEmployeeId: null,
  toast: null,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setSection(state, action: PayloadAction<HrmsSectionId>) {
      state.section = action.payload;
    },
    toggleTheme(state) {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(THEME_STORAGE_KEY, state.theme);
      }
    },
    setFontKey(state, action: PayloadAction<FontFamilyKey>) {
      state.fontKey = action.payload;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(FONT_STORAGE_KEY, action.payload);
      }
    },
    setTextSize(state, action: PayloadAction<TextSizeKey>) {
      if (!isValidTextSizeKey(action.payload)) return;
      state.textSize = action.payload;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(TEXT_SIZE_STORAGE_KEY, action.payload);
      }
    },
    setPaletteKey(state, action: PayloadAction<ColorPaletteKey>) {
      state.paletteKey = action.payload;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(PALETTE_STORAGE_KEY, action.payload);
      }
    },
    setSidebarCollapsed(state, action: PayloadAction<boolean>) {
      state.sidebarCollapsed = action.payload;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(action.payload));
      }
    },
    toggleSidebarCollapsed(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(
          SIDEBAR_COLLAPSED_STORAGE_KEY,
          String(state.sidebarCollapsed)
        );
      }
    },
    setInspectedEmployeeId(state, action: PayloadAction<string | null>) {
      state.inspectedEmployeeId = action.payload;
    },
    showToast(state, action: PayloadAction<ToastNotification>) {
      state.toast = action.payload;
    },
    clearToast(state) {
      state.toast = null;
    },
  },
});

export const {
  setSection,
  toggleTheme,
  setFontKey,
  setTextSize,
  setPaletteKey,
  setSidebarCollapsed,
  toggleSidebarCollapsed,
  setInspectedEmployeeId,
  showToast,
  clearToast,
} = uiSlice.actions;

export default uiSlice.reducer;
