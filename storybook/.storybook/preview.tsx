import { useEffect } from 'react';
import type { Preview } from '@storybook/react-vite';

import '@fontsource/inter/300.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '../src/styles/design-system.scss';
import {
  FONT_CATALOG,
  applyGlobalFont,
  getFontCssStack,
  type FontFamilyKey,
} from '../src/tokens/fonts';

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Bootstrap 6.0 color mode',
      toolbar: {
        title: 'Theme',
        icon: 'circlehollow',
        items: [
          { value: 'light', icon: 'sun', title: 'Light Mode' },
          { value: 'dark', icon: 'moon', title: 'Dark Mode (#1B262C)' },
        ],
        dynamicTitle: true,
      },
    },
    fontFamily: {
      description: 'Design system font family',
      toolbar: {
        title: 'Font',
        icon: 'typography',
        items: FONT_CATALOG.map((f) => ({
          value: f.key,
          title: `${f.name} (${f.category})`,
        })),
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: 'light',
    fontFamily: 'Inter',
  },
  decorators: [
    (Story, context) => {
      const theme = (context.globals.theme as 'light' | 'dark') || 'light';
      const fontKey = (context.globals.fontFamily as FontFamilyKey) || 'Inter';
      const fontStack = getFontCssStack(fontKey);

      useEffect(() => {
        document.documentElement.setAttribute('data-bs-theme', theme);
      }, [theme]);

      useEffect(() => {
        applyGlobalFont(fontKey);
      }, [fontKey]);

      return (
        <div
          data-bs-theme={theme}
          style={{
            fontFamily: fontStack,
            color: 'var(--fg-body)',
            backgroundColor: 'var(--bg-body)',
            padding: '1.25rem',
            borderRadius: '0.5rem',
          }}
        >
          <Story />
        </div>
      );
    },
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    layout: 'padded',
  },
};

export default preview;
