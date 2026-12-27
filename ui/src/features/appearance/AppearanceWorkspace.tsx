import {
  Badge,
  Card,
  ColorPalettePicker,
  FontPicker,
  NavbarThemePicker,
  Switch,
  TextSizePicker,
} from '@oceanslate/ui';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  setFontKey,
  setNavbarImageUrl,
  setNavbarTheme,
  setPaletteKey,
  setTextSize,
  toggleTheme,
} from '../../store/uiSlice';

export function AppearanceWorkspace() {
  const dispatch = useAppDispatch();
  const { theme, fontKey, textSize, paletteKey, navbarTheme, navbarImageUrl } = useAppSelector(
    (s) => s.ui
  );

  return (
    <div className="d-flex flex-column gap-4">
      <Card
        title="Color Theme Preference"
        subtitle="Toggle dark mode from here or anytime from the bottom of the left navigation drawer"
      >
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <Switch
            label="Dark Mode"
            description="Switch workspace surfaces between light and dark contrast modes"
            checked={theme === 'dark'}
            onChange={() => dispatch(toggleTheme())}
          />
          <Badge variant="subtle" tone="primary" pill>
            Active: {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
          </Badge>
        </div>
      </Card>

      <Card
        title="Header Banner & Seasonal Vibe"
        subtitle="Give your top workspace bar a festive seasonal backdrop, nature aurora, or custom banner photo"
      >
        <NavbarThemePicker
          value={navbarTheme}
          customImageUrl={navbarImageUrl}
          onChange={(k) => dispatch(setNavbarTheme(k))}
          onCustomImageChange={(url) => dispatch(setNavbarImageUrl(url))}
        />
      </Card>

      <Card
        title="Reading & Display Text Size"
        subtitle="Choose from curated workspace scale presets designed to maintain clear visual hierarchy and table readability"
      >
        <TextSizePicker
          variant="cards"
          applyGlobally
          value={textSize}
          onChange={(k) => dispatch(setTextSize(k))}
          helperText="Only validated preset scales (13px–16px body base) are available so spacing, controls, and charts stay proportional."
        />
      </Card>

      <Card
        title="Color Palette Gallery"
        subtitle="Switch between curated blue, neutral slate, teal, and mint color themes"
      >
        <ColorPalettePicker
          variant="grid"
          showCategoryFilter
          applyGlobally
          value={paletteKey}
          onChange={(k) => dispatch(setPaletteKey(k))}
        />
      </Card>

      <Card
        title="Typography & Font Gallery"
        subtitle="Select any typeface below to apply immediately across headings, tables, charts, and forms"
      >
        <FontPicker
          variant="grid"
          showCategoryFilter
          applyGlobally
          value={fontKey}
          onChange={(k) => dispatch(setFontKey(k))}
        />
      </Card>
    </div>
  );
}
