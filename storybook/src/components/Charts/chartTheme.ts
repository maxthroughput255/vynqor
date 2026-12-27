/**
 * Ocean Slate Chart Palette
 * Ordered for high visual contrast across both Light and Dark (#1B262C) modes.
 */
export const chartColors = [
  '#0F4C75', // Primary Ocean
  '#3282B8', // Secondary Azure
  '#7AC1ED', // Sky Tint (mid-tone between #3282B8 and #BBE1FA)
  '#BBE1FA', // Ice Mist
  '#1B262C', // Deep Ink (automatically paired with light stroke in dark mode)
  '#2E7D6B', // Complementary Teal (for multi-series differentiation)
  '#D9822B', // Warm Amber (for alerts/attrition series)
] as const;

export function getSeriesColor(index: number, customColor?: string): string {
  if (customColor) return customColor;
  return chartColors[index % chartColors.length];
}
