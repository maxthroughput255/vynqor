export const FONT_FAMILIES = {
  AlbertSans: 'Albert Sans',
  Inter: 'Inter',
  Roboto: 'Roboto',
  Teachers: 'Teachers',
  Ubuntu: 'Ubuntu',
  Urbanist: 'Urbanist',
  Pacifico: 'Pacifico',
  Manrope: 'Manrope',
  SpaceGrotesk: 'Space Grotesk',
  Questrial: 'Questrial',
  Orbitron: 'Orbitron',
  Honk: 'Honk',
  Mulish: 'Mulish',
  Outfit: 'Outfit',
  GoogleSansFlex: 'Google Sans Flex',
} as const;

export type FontFamilyKey = keyof typeof FONT_FAMILIES;
export type FontCategory = 'Sans-Serif' | 'Geometric' | 'Display' | 'Script';

export interface FontMeta {
  key: FontFamilyKey;
  name: (typeof FONT_FAMILIES)[FontFamilyKey];
  category: FontCategory;
  googleQuery: string;
  note: string;
}

export const FONT_CATALOG: FontMeta[] = [
  {
    key: 'Inter',
    name: FONT_FAMILIES.Inter,
    category: 'Sans-Serif',
    googleQuery: 'Inter:wght@300;400;500;600;700;800',
    note: 'Default SaaS UI & reading standard',
  },
  {
    key: 'AlbertSans',
    name: FONT_FAMILIES.AlbertSans,
    category: 'Geometric',
    googleQuery: 'Albert+Sans:wght@300;400;500;600;700;800',
    note: 'Modern Nordic geometric sans',
  },
  {
    key: 'Roboto',
    name: FONT_FAMILIES.Roboto,
    category: 'Sans-Serif',
    googleQuery: 'Roboto:wght@300;400;500;700',
    note: 'Clean, neutral neo-grotesque',
  },
  {
    key: 'Teachers',
    name: FONT_FAMILIES.Teachers,
    category: 'Geometric',
    googleQuery: 'Teachers:wght@400..800',
    note: 'Friendly, highly legible geometric',
  },
  {
    key: 'Ubuntu',
    name: FONT_FAMILIES.Ubuntu,
    category: 'Sans-Serif',
    googleQuery: 'Ubuntu:wght@300;400;500;700',
    note: 'Distinctive humanist technical sans',
  },
  {
    key: 'Urbanist',
    name: FONT_FAMILIES.Urbanist,
    category: 'Geometric',
    googleQuery: 'Urbanist:wght@300;400;500;600;700;800',
    note: 'Low-contrast modern geometric',
  },
  {
    key: 'Pacifico',
    name: FONT_FAMILIES.Pacifico,
    category: 'Script',
    googleQuery: 'Pacifico',
    note: 'Expressive brush script accent',
  },
  {
    key: 'Manrope',
    name: FONT_FAMILIES.Manrope,
    category: 'Geometric',
    googleQuery: 'Manrope:wght@300;400;500;600;700;800',
    note: 'Warm semi-geometric enterprise sans',
  },
  {
    key: 'SpaceGrotesk',
    name: FONT_FAMILIES.SpaceGrotesk,
    category: 'Display',
    googleQuery: 'Space+Grotesk:wght@300;400;500;600;700',
    note: 'Tech-forward proportional grotesk',
  },
  {
    key: 'Questrial',
    name: FONT_FAMILIES.Questrial,
    category: 'Geometric',
    googleQuery: 'Questrial',
    note: 'Full-circle minimalist geometric',
  },
  {
    key: 'Orbitron',
    name: FONT_FAMILIES.Orbitron,
    category: 'Display',
    googleQuery: 'Orbitron:wght@400;500;600;700;800',
    note: 'Futuristic geometric display',
  },
  {
    key: 'Honk',
    name: FONT_FAMILIES.Honk,
    category: 'Display',
    googleQuery: 'Honk',
    note: 'Vibrant COLRv1 display color font',
  },
  {
    key: 'Mulish',
    name: FONT_FAMILIES.Mulish,
    category: 'Sans-Serif',
    googleQuery: 'Mulish:wght@300;400;500;600;700;800',
    note: 'Minimalist, airy UI & body sans',
  },
  {
    key: 'Outfit',
    name: FONT_FAMILIES.Outfit,
    category: 'Geometric',
    googleQuery: 'Outfit:wght@300;400;500;600;700;800',
    note: 'Crisp contemporary brand sans',
  },
  {
    key: 'GoogleSansFlex',
    name: FONT_FAMILIES.GoogleSansFlex,
    category: 'Sans-Serif',
    googleQuery: 'Google+Sans+Flex:opsz,wght@6..144,100..1000',
    note: 'Multi-axis variable Google Sans',
  },
];

const FALLBACK_STACK =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export function getFontCssStack(key: FontFamilyKey): string {
  const name = FONT_FAMILIES[key];
  return `'${name}', ${FALLBACK_STACK}`;
}

export function loadFontFamily(key: FontFamilyKey): void {
  if (typeof document === 'undefined') return;
  // Inter is bundled locally via @fontsource/inter
  if (key === 'Inter') return;

  const meta = FONT_CATALOG.find((f) => f.key === key);
  if (!meta) return;

  const linkId = `ds-google-font-${key}`;
  if (document.getElementById(linkId)) return;

  const link = document.createElement('link');
  link.id = linkId;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${meta.googleQuery}&display=swap`;
  document.head.appendChild(link);
}

export function loadAllCatalogFonts(): void {
  for (const font of FONT_CATALOG) {
    loadFontFamily(font.key);
  }
}

export function applyGlobalFont(key: FontFamilyKey): string {
  loadFontFamily(key);
  const stack = getFontCssStack(key);
  if (typeof document !== 'undefined') {
    document.documentElement.style.setProperty('--body-font-family', stack);
    document.documentElement.style.setProperty('--heading-font-family', stack);
  }
  return stack;
}
