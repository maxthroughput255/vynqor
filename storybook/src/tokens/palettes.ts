export const COLOR_PALETTE_NAMES = {
  OceanSlate: 'Ocean Slate',
  NeutralFrost: 'Neutral Frost',
  NavyTealPeach: 'Navy, Teal & Peach',
  DeepTechMint: 'Deep Tech & Mint',
  CorporateAzure: 'Corporate Azure',
  NordicEmerald: 'Nordic Emerald',
} as const;

export type ColorPaletteKey = keyof typeof COLOR_PALETTE_NAMES;
export type PaletteCategory =
  | 'Enterprise SaaS'
  | 'Classic Blue'
  | 'Warm & Vibrant'
  | 'Modern Dark & Calm';

export interface PaletteSurfaceMode {
  bgBody: string;
  bg1: string;
  bg2: string;
  bg3: string;
  bg4: string;
  fgBody: string;
  fg1: string;
  fg2: string;
  fg3: string;
  fg4: string;
  borderBody: string;
  borderMuted: string;
  borderSubtle: string;
  borderEmphasized: string;
  gridOddRow: string;
  gridRowHover: string;
  gridSelectedRow: string;
}

export interface ColorPaletteMeta {
  key: ColorPaletteKey;
  name: (typeof COLOR_PALETTE_NAMES)[ColorPaletteKey];
  category: PaletteCategory;
  note: string;
  /** 4 curated Color Hunt swatches shown on the palette card */
  swatches: readonly [string, string, string, string];
  ink: string;
  primary: string;
  secondary: string;
  accent: string;
  ice: string;
  chartColors: readonly [string, string, string, string, string];
  light: PaletteSurfaceMode;
  dark: PaletteSurfaceMode;
}

export const COLOR_PALETTE_CATALOG: ColorPaletteMeta[] = [
  {
    key: 'OceanSlate',
    name: COLOR_PALETTE_NAMES.OceanSlate,
    category: 'Classic Blue',
    note: 'Original Color Hunt ocean blue with ice-tinted surfaces',
    swatches: ['#1B262C', '#0F4C75', '#3282B8', '#BBE1FA'],
    ink: '#1B262C',
    primary: '#0F4C75',
    secondary: '#3282B8',
    accent: '#3282B8',
    ice: '#BBE1FA',
    chartColors: ['#0F4C75', '#3282B8', '#7AC1ED', '#2E7D6B', '#D9822B'],
    light: {
      bgBody: '#FFFFFF',
      bg1: '#F4FAFE',
      bg2: '#E5F3FC',
      bg3: '#BBE1FA',
      bg4: '#8FC9F0',
      fgBody: '#1B262C',
      fg1: '#24353E',
      fg2: '#3E5360',
      fg3: '#5E7583',
      fg4: '#869BA8',
      borderBody: '#CBE2F2',
      borderMuted: '#E0EFF9',
      borderSubtle: '#EBF5FC',
      borderEmphasized: '#3282B8',
      gridOddRow: '#F9FCFF',
      gridRowHover: '#E5F3FC',
      gridSelectedRow: '#BBE1FA',
    },
    dark: {
      bgBody: '#1B262C',
      bg1: '#212E35',
      bg2: '#283840',
      bg3: '#31454F',
      bg4: '#3B5360',
      fgBody: '#EBF6FD',
      fg1: '#CFE8F9',
      fg2: '#A8D4F2',
      fg3: '#7EA7C2',
      fg4: '#5C7B8F',
      borderBody: '#2F414B',
      borderMuted: '#273740',
      borderSubtle: '#233139',
      borderEmphasized: '#539ED0',
      gridOddRow: '#1F2B32',
      gridRowHover: '#283840',
      gridSelectedRow: '#16364D',
    },
  },
  {
    key: 'NeutralFrost',
    name: COLOR_PALETTE_NAMES.NeutralFrost,
    category: 'Enterprise SaaS',
    note: 'Crisp neutral slate canvas so ocean blue actions stand out',
    swatches: ['#1B262C', '#0F4C75', '#3282B8', '#F8FAFC'],
    ink: '#1B262C',
    primary: '#0F4C75',
    secondary: '#3282B8',
    accent: '#3282B8',
    ice: '#DCEEFF',
    chartColors: ['#0F4C75', '#3282B8', '#0F9D8A', '#64748B', '#D9822B'],
    light: {
      bgBody: '#FFFFFF',
      bg1: '#F8FAFC',
      bg2: '#F1F5F9',
      bg3: '#E2E8F0',
      bg4: '#CBD5E1',
      fgBody: '#0F172A',
      fg1: '#1E293B',
      fg2: '#334155',
      fg3: '#64748B',
      fg4: '#94A3B8',
      borderBody: '#E2E8F0',
      borderMuted: '#EEF2F6',
      borderSubtle: '#F1F5F9',
      borderEmphasized: '#3282B8',
      gridOddRow: '#F8FAFC',
      gridRowHover: '#EFF6FF',
      gridSelectedRow: '#DBEAFE',
    },
    dark: {
      bgBody: '#131A20',
      bg1: '#1A232B',
      bg2: '#222E38',
      bg3: '#2C3B47',
      bg4: '#394C5A',
      fgBody: '#F1F5F9',
      fg1: '#E2E8F0',
      fg2: '#CBD5E1',
      fg3: '#94A3B8',
      fg4: '#64748B',
      borderBody: '#2A3642',
      borderMuted: '#222C36',
      borderSubtle: '#1D262E',
      borderEmphasized: '#38BDF8',
      gridOddRow: '#172028',
      gridRowHover: '#222E38',
      gridSelectedRow: '#16364D',
    },
  },
  {
    key: 'NavyTealPeach',
    name: COLOR_PALETTE_NAMES.NavyTealPeach,
    category: 'Warm & Vibrant',
    note: 'Color Hunt twin pairing deep navy with bright teal & warm peach',
    swatches: ['#1B262C', '#0F4C75', '#00B7C2', '#FDCB9E'],
    ink: '#1B262C',
    primary: '#0F4C75',
    secondary: '#00B7C2',
    accent: '#00B7C2',
    ice: '#FDCB9E',
    chartColors: ['#0F4C75', '#00B7C2', '#FDCB9E', '#3282B8', '#E07A5F'],
    light: {
      bgBody: '#FFFFFF',
      bg1: '#F7FBFB',
      bg2: '#ECF7F8',
      bg3: '#D5EFF2',
      bg4: '#FDE4CA',
      fgBody: '#1B262C',
      fg1: '#23333C',
      fg2: '#3B505C',
      fg3: '#5C7380',
      fg4: '#8499A6',
      borderBody: '#CFE7EA',
      borderMuted: '#E4F2F4',
      borderSubtle: '#EFF8F9',
      borderEmphasized: '#00B7C2',
      gridOddRow: '#F8FCFC',
      gridRowHover: '#E7F6F7',
      gridSelectedRow: '#CDEFF2',
    },
    dark: {
      bgBody: '#182328',
      bg1: '#1F2C33',
      bg2: '#273740',
      bg3: '#31444E',
      bg4: '#3F5663',
      fgBody: '#EDF7F9',
      fg1: '#D5EEF2',
      fg2: '#A8DBE2',
      fg3: '#7FB2BC',
      fg4: '#5B838C',
      borderBody: '#2D414A',
      borderMuted: '#24343C',
      borderSubtle: '#1E2C33',
      borderEmphasized: '#00B7C2',
      gridOddRow: '#1C282E',
      gridRowHover: '#26363E',
      gridSelectedRow: '#14444D',
    },
  },
  {
    key: 'DeepTechMint',
    name: COLOR_PALETTE_NAMES.DeepTechMint,
    category: 'Modern Dark & Calm',
    note: 'Color Hunt calm slate-navy with steel cyan and soft mint tint',
    swatches: ['#131B2B', '#2F4A63', '#5B91A3', '#CFEAE0'],
    ink: '#131B2B',
    primary: '#2F4A63',
    secondary: '#5B91A3',
    accent: '#5B91A3',
    ice: '#CFEAE0',
    chartColors: ['#2F4A63', '#5B91A3', '#3E8E7E', '#CFEAE0', '#D99B7F'],
    light: {
      bgBody: '#FFFFFF',
      bg1: '#F7FAFA',
      bg2: '#EDF5F4',
      bg3: '#CFEAE0',
      bg4: '#B2DAD0',
      fgBody: '#131B2B',
      fg1: '#1E2B40',
      fg2: '#354961',
      fg3: '#5A7084',
      fg4: '#8296A8',
      borderBody: '#D3E3E4',
      borderMuted: '#E5EFEF',
      borderSubtle: '#EFF6F5',
      borderEmphasized: '#5B91A3',
      gridOddRow: '#F8FBFA',
      gridRowHover: '#EBF5F2',
      gridSelectedRow: '#CFEAE0',
    },
    dark: {
      bgBody: '#131B2B',
      bg1: '#1A2438',
      bg2: '#222F47',
      bg3: '#2C3D59',
      bg4: '#374C6D',
      fgBody: '#EBF5F2',
      fg1: '#CFEAE0',
      fg2: '#A8CED6',
      fg3: '#7FA1B3',
      fg4: '#5B768B',
      borderBody: '#2B3A55',
      borderMuted: '#222E44',
      borderSubtle: '#1B2538',
      borderEmphasized: '#5B91A3',
      gridOddRow: '#172033',
      gridRowHover: '#222F47',
      gridSelectedRow: '#244559',
    },
  },
  {
    key: 'CorporateAzure',
    name: COLOR_PALETTE_NAMES.CorporateAzure,
    category: 'Classic Blue',
    note: 'Structured corporate navy & royal azure with bright sky accents',
    swatches: ['#1B365D', '#005A9C', '#60C1E5', '#A0E0EF'],
    ink: '#1B365D',
    primary: '#005A9C',
    secondary: '#60C1E5',
    accent: '#005A9C',
    ice: '#A0E0EF',
    chartColors: ['#005A9C', '#60C1E5', '#1B365D', '#2E936C', '#E09F3E'],
    light: {
      bgBody: '#FFFFFF',
      bg1: '#F6FAFD',
      bg2: '#EAF5FC',
      bg3: '#D1ECF9',
      bg4: '#A0E0EF',
      fgBody: '#132642',
      fg1: '#1B365D',
      fg2: '#365178',
      fg3: '#5C7496',
      fg4: '#889BB5',
      borderBody: '#CDE1F0',
      borderMuted: '#E2EFF8',
      borderSubtle: '#EEF6FB',
      borderEmphasized: '#005A9C',
      gridOddRow: '#F8FBFE',
      gridRowHover: '#E8F4FC',
      gridSelectedRow: '#C7EAFA',
    },
    dark: {
      bgBody: '#121E33',
      bg1: '#182741',
      bg2: '#203352',
      bg3: '#294066',
      bg4: '#334E7A',
      fgBody: '#ECF6FC',
      fg1: '#CCE7F7',
      fg2: '#9DD2F0',
      fg3: '#75A5CA',
      fg4: '#547B9E',
      borderBody: '#273B5E',
      borderMuted: '#1F304D',
      borderSubtle: '#19273F',
      borderEmphasized: '#60C1E5',
      gridOddRow: '#16233A',
      gridRowHover: '#1F3150',
      gridSelectedRow: '#124670',
    },
  },
  {
    key: 'NordicEmerald',
    name: COLOR_PALETTE_NAMES.NordicEmerald,
    category: 'Modern Dark & Calm',
    note: 'Ocean navy paired with emerald teal and clean slate neutrals',
    swatches: ['#172530', '#0F4C75', '#0F9D8A', '#E6F7F4'],
    ink: '#172530',
    primary: '#0F4C75',
    secondary: '#0F9D8A',
    accent: '#0F9D8A',
    ice: '#E6F7F4',
    chartColors: ['#0F4C75', '#0F9D8A', '#3282B8', '#52B788', '#E09F3E'],
    light: {
      bgBody: '#FFFFFF',
      bg1: '#F7FAF9',
      bg2: '#EEF6F4',
      bg3: '#D5EFEA',
      bg4: '#B2DFD6',
      fgBody: '#172530',
      fg1: '#223542',
      fg2: '#3B505E',
      fg3: '#5D7482',
      fg4: '#869AA6',
      borderBody: '#D5E5E3',
      borderMuted: '#E6F1EF',
      borderSubtle: '#F0F7F6',
      borderEmphasized: '#0F9D8A',
      gridOddRow: '#F8FBFA',
      gridRowHover: '#EBF6F4',
      gridSelectedRow: '#D2EFE9',
    },
    dark: {
      bgBody: '#142029',
      bg1: '#1A2934',
      bg2: '#213442',
      bg3: '#294050',
      bg4: '#334F62',
      fgBody: '#EDF7F6',
      fg1: '#D2ECE8',
      fg2: '#A6D6CE',
      fg3: '#7BAEAA',
      fg4: '#578283',
      borderBody: '#293E4A',
      borderMuted: '#20313B',
      borderSubtle: '#192730',
      borderEmphasized: '#20BFA9',
      gridOddRow: '#182630',
      gridRowHover: '#213442',
      gridSelectedRow: '#114A47',
    },
  },
];

export function getColorPaletteMeta(key?: string | null): ColorPaletteMeta {
  return COLOR_PALETTE_CATALOG.find((p) => p.key === key) ?? COLOR_PALETTE_CATALOG[0];
}

function ld(lightVal: string, darkVal: string): string {
  return `light-dark(${lightVal}, ${darkVal})`;
}

export function applyGlobalPalette(key: ColorPaletteKey): ColorPaletteMeta {
  const palette = getColorPaletteMeta(key);
  if (typeof document === 'undefined') return palette;

  const root = document.documentElement;
  root.setAttribute('data-color-palette', palette.key);

  const s = root.style;
  s.setProperty('--ds-ink', palette.ink);
  s.setProperty('--ds-primary', palette.primary);
  s.setProperty('--ds-secondary', palette.secondary);
  s.setProperty('--ds-ice', palette.ice);

  s.setProperty('--heading-color', ld(palette.light.fgBody, palette.dark.fgBody));
  s.setProperty('--link-color', ld(palette.primary, palette.ice));
  s.setProperty('--link-hover-color', ld(palette.ink, '#FFFFFF'));
  s.setProperty('--control-checked-bg', palette.primary);
  s.setProperty('--control-active-bg', palette.primary);
  s.setProperty('--shadow-color', palette.ink);
  s.setProperty(
    '--focus-ring-color',
    ld(
      `color-mix(in srgb, ${palette.secondary} 45%, transparent)`,
      `color-mix(in srgb, ${palette.ice} 55%, transparent)`
    )
  );

  s.setProperty('--border-color', ld(palette.light.borderBody, palette.dark.borderBody));
  s.setProperty('--border-body', ld(palette.light.borderBody, palette.dark.borderBody));
  s.setProperty('--border-muted', ld(palette.light.borderMuted, palette.dark.borderMuted));
  s.setProperty('--border-subtle', ld(palette.light.borderSubtle, palette.dark.borderSubtle));
  s.setProperty('--border-emphasized', ld(palette.light.borderEmphasized, palette.dark.borderEmphasized));

  s.setProperty('--bg-body', ld(palette.light.bgBody, palette.dark.bgBody));
  s.setProperty('--bg-1', ld(palette.light.bg1, palette.dark.bg1));
  s.setProperty('--bg-2', ld(palette.light.bg2, palette.dark.bg2));
  s.setProperty('--bg-3', ld(palette.light.bg3, palette.dark.bg3));
  s.setProperty('--bg-4', ld(palette.light.bg4, palette.dark.bg4));

  s.setProperty('--fg-body', ld(palette.light.fgBody, palette.dark.fgBody));
  s.setProperty('--fg-1', ld(palette.light.fg1, palette.dark.fg1));
  s.setProperty('--fg-2', ld(palette.light.fg2, palette.dark.fg2));
  s.setProperty('--fg-3', ld(palette.light.fg3, palette.dark.fg3));
  s.setProperty('--fg-4', ld(palette.light.fg4, palette.dark.fg4));

  s.setProperty('--primary-base', palette.primary);
  s.setProperty('--primary-fg', ld(palette.primary, palette.ice));
  s.setProperty('--primary-fg-emphasis', ld(palette.ink, '#FFFFFF'));
  s.setProperty('--primary-bg', ld(palette.primary, palette.secondary));
  s.setProperty(
    '--primary-bg-subtle',
    ld(palette.ice, `color-mix(in srgb, ${palette.primary} 28%, ${palette.dark.bgBody})`)
  );
  s.setProperty(
    '--primary-bg-muted',
    ld(
      `color-mix(in srgb, ${palette.ice} 72%, ${palette.secondary})`,
      `color-mix(in srgb, ${palette.primary} 45%, ${palette.dark.bgBody})`
    )
  );
  s.setProperty('--primary-border', ld(palette.secondary, palette.secondary));

  s.setProperty('--secondary-base', palette.secondary);
  s.setProperty('--secondary-fg', ld(palette.primary, palette.ice));
  s.setProperty('--secondary-fg-emphasis', ld(palette.ink, '#FFFFFF'));
  s.setProperty('--secondary-bg', palette.secondary);
  s.setProperty(
    '--secondary-bg-subtle',
    ld(palette.light.bg2, palette.dark.bg2)
  );
  s.setProperty(
    '--secondary-bg-muted',
    ld(palette.light.bg3, palette.dark.bg3)
  );
  s.setProperty(
    '--secondary-border',
    ld(`color-mix(in srgb, ${palette.secondary} 50%, #FFFFFF)`, palette.secondary)
  );

  s.setProperty('--accent-base', palette.accent);
  s.setProperty('--accent-fg', ld(palette.accent, palette.ice));
  s.setProperty('--accent-fg-emphasis', ld(palette.primary, '#FFFFFF'));
  s.setProperty('--accent-bg', palette.accent);
  s.setProperty(
    '--accent-bg-subtle',
    ld(palette.ice, `color-mix(in srgb, ${palette.accent} 25%, ${palette.dark.bgBody})`)
  );

  s.setProperty('--info-base', palette.ice);
  s.setProperty('--info-fg', ld(palette.primary, palette.ice));
  s.setProperty('--info-fg-emphasis', ld(palette.ink, '#FFFFFF'));
  s.setProperty('--info-bg', palette.ice);
  s.setProperty('--info-bg-subtle', ld(palette.light.bg2, palette.dark.bg2));
  s.setProperty('--info-border', ld(palette.secondary, palette.secondary));

  s.setProperty('--inverse-base', palette.ink);
  s.setProperty('--inverse-bg', ld(palette.ink, palette.ice));
  s.setProperty('--inverse-contrast', ld('#FFFFFF', palette.ink));

  return palette;
}
