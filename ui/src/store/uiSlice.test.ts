import { beforeEach, describe, expect, it } from 'vitest';
import uiReducer, {
  setFontKey,
  setNavbarImageUrl,
  setNavbarTheme,
  setPaletteKey,
  setSection,
  setSidebarCollapsed,
  setTextSize,
  toggleSidebarCollapsed,
  toggleTheme,
} from './uiSlice';

describe('uiSlice', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists theme and sidebarCollapsed toggles', () => {
    const initial = uiReducer(undefined, { type: '@@INIT' });
    expect(initial.theme).toBe('light');
    expect(initial.sidebarCollapsed).toBe(false);

    const darkened = uiReducer(initial, toggleTheme());
    expect(darkened.theme).toBe('dark');
    expect(window.localStorage.getItem('oceanhr.ui.theme')).toBe('dark');

    const collapsed = uiReducer(darkened, toggleSidebarCollapsed());
    expect(collapsed.sidebarCollapsed).toBe(true);
    expect(window.localStorage.getItem('oceanhr.ui.sidebarCollapsed')).toBe('true');

    const expanded = uiReducer(collapsed, setSidebarCollapsed(false));
    expect(expanded.sidebarCollapsed).toBe(false);
    expect(window.localStorage.getItem('oceanhr.ui.sidebarCollapsed')).toBe('false');
  });

  it('updates section, font, text size, and palette keys cleanly', () => {
    const initial = uiReducer(undefined, { type: '@@INIT' });
    const next = uiReducer(initial, setSection('assets'));
    const withFont = uiReducer(next, setFontKey('Manrope'));
    const withTextSize = uiReducer(withFont, setTextSize('comfortable'));
    const withPalette = uiReducer(withTextSize, setPaletteKey('CorporateAzure'));
    const withNavbarTheme = uiReducer(withPalette, setNavbarTheme('christmas'));
    const withNavbarImg = uiReducer(withNavbarTheme, setNavbarImageUrl('https://example.com/holiday.jpg'));

    expect(withPalette.section).toBe('assets');
    expect(withPalette.fontKey).toBe('Manrope');
    expect(withPalette.textSize).toBe('comfortable');
    expect(window.localStorage.getItem('oceanhr.ui.textSize')).toBe('comfortable');
    expect(withPalette.paletteKey).toBe('CorporateAzure');
    expect(withNavbarTheme.navbarTheme).toBe('christmas');
    expect(window.localStorage.getItem('oceanhr.ui.navbarTheme')).toBe('christmas');
    expect(withNavbarImg.navbarImageUrl).toBe('https://example.com/holiday.jpg');
    expect(window.localStorage.getItem('oceanhr.ui.navbarImageUrl')).toBe('https://example.com/holiday.jpg');
  });
});
