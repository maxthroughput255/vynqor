import type React from 'react';

export type NavbarThemeCategory = 'Seasonal' | 'Festival' | 'Nature' | 'Minimal';

export type NavbarThemeKey =
  | 'default'
  | 'christmas'
  | 'diwali'
  | 'newyear'
  | 'autumn'
  | 'spring'
  | 'aurora'
  | 'geometric';

export interface NavbarThemeMeta {
  key: NavbarThemeKey;
  name: string;
  category: NavbarThemeCategory;
  description: string;
  accentHex: string;
  gradientCss: string;
  svgPatternUrl?: string;
}

function encodeSvg(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}")`;
}

const CHRISTMAS_SVG = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" width="480" height="72" viewBox="0 0 480 72" fill="none">
  <circle cx="42" cy="18" r="2.2" fill="#FFFFFF" fill-opacity="0.45"/>
  <circle cx="118" cy="54" r="1.8" fill="#FFFFFF" fill-opacity="0.35"/>
  <circle cx="195" cy="14" r="2.5" fill="#FFFFFF" fill-opacity="0.5"/>
  <circle cx="272" cy="48" r="1.5" fill="#FFFFFF" fill-opacity="0.4"/>
  <circle cx="348" cy="20" r="2.8" fill="#BBE1FA" fill-opacity="0.55"/>
  <circle cx="412" cy="16" r="2.2" fill="#FFFFFF" fill-opacity="0.5"/>
  <circle cx="456" cy="42" r="2" fill="#FFFFFF" fill-opacity="0.4"/>
  <path d="M88 18V32M81 25H95M83 20L93 30M93 20L83 30" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M312 36V52M304 44H320M306.5 38.5L317.5 49.5M317.5 38.5L306.5 49.5" stroke="#E0F4FF" stroke-opacity="0.36" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M430 68L442 36L454 68H430Z" fill="#0B2E26" fill-opacity="0.48"/>
  <path d="M446 68L460 28L474 68H446Z" fill="#134E4A" fill-opacity="0.55"/>
  <path d="M398 68L409 44L420 68H398Z" fill="#0F3D35" fill-opacity="0.42"/>
  <path d="M242 64Q280 56 322 65T415 62T480 66V72H242Z" fill="#FFFFFF" fill-opacity="0.1"/>
</svg>
`);

const DIWALI_SVG = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" width="440" height="72" viewBox="0 0 440 72" fill="none">
  <circle cx="380" cy="36" r="28" stroke="#FCD34D" stroke-opacity="0.22" stroke-width="1.4" stroke-dasharray="4 4"/>
  <circle cx="380" cy="36" r="18" stroke="#FBBF24" stroke-opacity="0.28" stroke-width="1.2"/>
  <circle cx="96" cy="22" r="2.2" fill="#FDE68A" fill-opacity="0.55"/>
  <circle cx="164" cy="48" r="1.8" fill="#FCD34D" fill-opacity="0.45"/>
  <circle cx="248" cy="18" r="2.5" fill="#FDE68A" fill-opacity="0.5"/>
  <circle cx="322" cy="54" r="2" fill="#FBBF24" fill-opacity="0.45"/>
  <path d="M312 6C312 6 318 14 318 18C318 21.3 315.3 24 312 24C308.7 24 306 21.3 306 18C306 14 312 6 312 6Z" fill="#FBBF24" fill-opacity="0.42"/>
  <path d="M298 30H326C324 38 318.5 42 312 42C305.5 42 300 38 298 30Z" fill="#F59E0B" fill-opacity="0.32"/>
  <path d="M416 14C416 14 420 20 420 23C420 25.2 418.2 27 416 27C413.8 27 412 25.2 412 23C412 20 416 14 416 14Z" fill="#FDE68A" fill-opacity="0.48"/>
  <path d="M406 31H426C424.5 36.5 420.5 39.5 416 39.5C411.5 39.5 407.5 36.5 406 31Z" fill="#FBBF24" fill-opacity="0.34"/>
</svg>
`);

const NEWYEAR_SVG = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" width="460" height="72" viewBox="0 0 460 72" fill="none">
  <path d="M372 10V28M363 19H381M365.5 12.5L378.5 25.5M378.5 12.5L365.5 25.5" stroke="#93C5FD" stroke-opacity="0.45" stroke-width="1.3" stroke-linecap="round"/>
  <path d="M424 30V52M413 41H435M416.2 33.2L431.8 48.8M431.8 33.2L416.2 48.8" stroke="#FDE68A" stroke-opacity="0.42" stroke-width="1.3" stroke-linecap="round"/>
  <path d="M294 26V40M287 33H301M289 28L299 38M299 28L289 38" stroke="#E0F2FE" stroke-opacity="0.34" stroke-width="1.2" stroke-linecap="round"/>
  <circle cx="80" cy="48" r="2.2" fill="#FDE68A" fill-opacity="0.4"/>
  <circle cx="152" cy="18" r="1.8" fill="#BAE6FD" fill-opacity="0.45"/>
  <circle cx="228" cy="52" r="2" fill="#FFFFFF" fill-opacity="0.38"/>
  <circle cx="332" cy="15" r="2.4" fill="#FCD34D" fill-opacity="0.48"/>
</svg>
`);

const AUTUMN_SVG = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" width="420" height="72" viewBox="0 0 420 72" fill="none">
  <path d="M342 18C354 14 362 24 358 34C348 38 338 30 342 18Z" fill="#FDBA74" fill-opacity="0.32"/>
  <path d="M388 32C402 26 410 38 404 48C392 52 384 42 388 32Z" fill="#FB923C" fill-opacity="0.35"/>
  <path d="M286 40C296 36 304 44 300 54C290 56 284 48 286 40Z" fill="#FED7AA" fill-opacity="0.28"/>
  <path d="M126 16C136 14 142 22 138 30C128 32 124 24 126 16Z" fill="#FDBA74" fill-opacity="0.2"/>
  <circle cx="215" cy="22" r="2" fill="#FED7AA" fill-opacity="0.35"/>
  <circle cx="364" cy="54" r="2.2" fill="#FDBA74" fill-opacity="0.4"/>
</svg>
`);

const SPRING_SVG = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" width="420" height="72" viewBox="0 0 420 72" fill="none">
  <circle cx="360" cy="26" r="10" fill="#FBCFE8" fill-opacity="0.22"/>
  <circle cx="360" cy="26" r="4" fill="#F472B6" fill-opacity="0.38"/>
  <circle cx="394" cy="46" r="7" fill="#FBCFE8" fill-opacity="0.24"/>
  <circle cx="394" cy="46" r="2.8" fill="#F472B6" fill-opacity="0.38"/>
  <circle cx="308" cy="42" r="6" fill="#FCE7F3" fill-opacity="0.22"/>
  <circle cx="144" cy="22" r="4" fill="#FBCFE8" fill-opacity="0.22"/>
  <path d="M270 12Q335 28 420 8" stroke="#F9A8D4" stroke-opacity="0.28" stroke-width="1.6" stroke-linecap="round"/>
</svg>
`);

const AURORA_SVG = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" width="480" height="72" viewBox="0 0 480 72" fill="none">
  <path d="M0 44C95 14 190 66 285 28C365 -2 425 48 480 24V72H0V44Z" fill="#5EEAD4" fill-opacity="0.14"/>
  <path d="M0 54C120 30 220 12 340 46C405 64 445 36 480 44V72H0V54Z" fill="#38BDF8" fill-opacity="0.12"/>
  <circle cx="120" cy="18" r="1.6" fill="#FFFFFF" fill-opacity="0.45"/>
  <circle cx="268" cy="14" r="2" fill="#CCFBF1" fill-opacity="0.5"/>
  <circle cx="404" cy="16" r="1.6" fill="#FFFFFF" fill-opacity="0.4"/>
</svg>
`);

const GEOMETRIC_SVG = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" width="120" height="72" viewBox="0 0 120 72" fill="none">
  <path d="M0 36L60 0L120 36L60 72L0 36Z" stroke="#FFFFFF" stroke-opacity="0.1" stroke-width="1"/>
  <path d="M30 18L90 54M90 18L30 54" stroke="#BBE1FA" stroke-opacity="0.08" stroke-width="1"/>
</svg>
`);

export const NAVBAR_THEME_CATALOG: readonly NavbarThemeMeta[] = [
  {
    key: 'default',
    name: 'Brand Solid',
    category: 'Minimal',
    description: 'Clean palette color with crisp zero-distraction contrast',
    accentHex: '#0F4C75',
    gradientCss: 'var(--ds-primary, #0F4C75)',
  },
  {
    key: 'christmas',
    name: 'Winter Holiday',
    category: 'Seasonal',
    description: 'Pine twilight backdrop with subtle snowflakes and evergreen horizon',
    accentHex: '#124E57',
    gradientCss: 'linear-gradient(110deg, #092C2B 0%, #124E57 52%, #1B3A4B 100%)',
    svgPatternUrl: CHRISTMAS_SVG,
  },
  {
    key: 'diwali',
    name: 'Festival of Lights',
    category: 'Festival',
    description: 'Royal plum night sky with delicate golden diya & mandala motif',
    accentHex: '#511F52',
    gradientCss: 'linear-gradient(110deg, #271038 0%, #4E1D50 55%, #732747 100%)',
    svgPatternUrl: DIWALI_SVG,
  },
  {
    key: 'newyear',
    name: 'Midnight Celebration',
    category: 'Festival',
    description: 'Deep sapphire horizon accented with celebratory starburst shimmer',
    accentHex: '#162E63',
    gradientCss: 'linear-gradient(110deg, #0D1B3E 0%, #162E63 55%, #1E4068 100%)',
    svgPatternUrl: NEWYEAR_SVG,
  },
  {
    key: 'aurora',
    name: 'Northern Aurora',
    category: 'Nature',
    description: 'Arctic teal and oceanic cyan ribbons across calm midnight slate',
    accentHex: '#0E4D5C',
    gradientCss: 'linear-gradient(110deg, #0A2535 0%, #0E4D5C 52%, #136B69 100%)',
    svgPatternUrl: AURORA_SVG,
  },
  {
    key: 'autumn',
    name: 'Autumn Canopy',
    category: 'Seasonal',
    description: 'Warm twilight amber and cedar hues with drifting botanical leaves',
    accentHex: '#6E3423',
    gradientCss: 'linear-gradient(110deg, #3A221B 0%, #6E3423 55%, #84482A 100%)',
    svgPatternUrl: AUTUMN_SVG,
  },
  {
    key: 'spring',
    name: 'Spring Blossom',
    category: 'Seasonal',
    description: 'Evening indigo softened with subtle cherry blossom petals',
    accentHex: '#4B2E66',
    gradientCss: 'linear-gradient(110deg, #282042 0%, #4B2E66 55%, #673964 100%)',
    svgPatternUrl: SPRING_SVG,
  },
  {
    key: 'geometric',
    name: 'Geometric Blueprint',
    category: 'Minimal',
    description: 'Subtle architectural lattice across ocean navy',
    accentHex: '#0F4C75',
    gradientCss: 'linear-gradient(110deg, #12314A 0%, #0F4C75 55%, #1E5D88 100%)',
    svgPatternUrl: GEOMETRIC_SVG,
  },
] as const;

export const NAVBAR_THEME_KEYS: readonly NavbarThemeKey[] = NAVBAR_THEME_CATALOG.map((t) => t.key);

export function isValidNavbarThemeKey(val: unknown): val is NavbarThemeKey {
  return typeof val === 'string' && NAVBAR_THEME_KEYS.includes(val as NavbarThemeKey);
}

export function getNavbarThemeMeta(key: NavbarThemeKey): NavbarThemeMeta {
  return NAVBAR_THEME_CATALOG.find((t) => t.key === key) ?? NAVBAR_THEME_CATALOG[0];
}

export function buildNavbarHeaderStyle(
  themeKey: NavbarThemeKey = 'default',
  customImageUrl?: string | null
): React.CSSProperties | null {
  const cleanImg = customImageUrl?.trim();
  if (cleanImg) {
    const safeUrl = cleanImg.replace(/"/g, '%22');
    return {
      backgroundColor: '#0F2537',
      backgroundImage: `linear-gradient(90deg, rgba(9, 21, 34, 0.78) 0%, rgba(9, 21, 34, 0.56) 55%, rgba(9, 21, 34, 0.68) 100%), url("${safeUrl}")`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
    };
  }

  if (themeKey === 'default') return null;

  const meta = getNavbarThemeMeta(themeKey);
  return {
    backgroundColor: meta.accentHex,
    backgroundImage: meta.svgPatternUrl
      ? `${meta.svgPatternUrl}, ${meta.gradientCss}`
      : meta.gradientCss,
    backgroundRepeat: meta.key === 'geometric' ? 'repeat, no-repeat' : 'repeat-x, no-repeat',
    backgroundPosition: 'right center, center',
    backgroundSize: meta.key === 'geometric' ? '120px 72px, cover' : 'auto 100%, cover',
  };
}
