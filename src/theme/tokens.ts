import { Platform } from 'react-native';

export type Scheme = 'dark' | 'light';

export interface Palette {
  bg: string;
  bgElevated: string;
  surface: string;
  surface2: string;
  surface3: string;
  border: string;
  borderStrong: string;
  text: string;
  textMuted: string;
  textFaint: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  success: string;
  warn: string;
  danger: string;
  diffAddBg: string;
  diffAddText: string;
  diffDelBg: string;
  diffDelText: string;
  codeBg: string;
  bubbleUser: string;
  onBubbleUser: string;
  bubbleAssistant: string;
  overlay: string;
  tabBar: string;
  shadow: string;
}

// Direção visual (refs Grok Bot / Cue): monocromático preto+branco+cinzas,
// cor só nos blobs dos agentes e nos estados (diff/erro/sucesso).
export const darkPalette: Palette = {
  bg: '#0A0A0B',
  bgElevated: '#17171A',
  surface: '#1E1E22',
  surface2: '#2A2A2F',
  surface3: '#3A3A40',
  border: 'rgba(255,255,255,0.09)',
  borderStrong: 'rgba(255,255,255,0.17)',
  text: '#F5F5F7',
  textMuted: '#A1A1AB',
  textFaint: '#8E8E96',
  accent: '#F5F5F7',
  accentSoft: 'rgba(255,255,255,0.12)',
  onAccent: '#0A0A0B',
  success: '#3ECF8E',
  warn: '#FFB84D',
  danger: '#FF6B6B',
  diffAddBg: 'rgba(62,207,142,0.14)',
  diffAddText: '#7EE2B0',
  diffDelBg: 'rgba(255,107,107,0.14)',
  diffDelText: '#FF9C9C',
  codeBg: '#101013',
  bubbleUser: '#F5F5F7',
  onBubbleUser: '#101013',
  bubbleAssistant: '#1E1E22',
  overlay: 'rgba(0,0,0,0.62)',
  tabBar: '#17171A',
  shadow: '#000000',
};

export const lightPalette: Palette = {
  bg: '#FFFFFF',
  bgElevated: '#FFFFFF',
  surface: '#F3F3F5',
  surface2: '#ECECEE',
  surface3: '#DBDBDF',
  border: 'rgba(17,17,20,0.07)',
  borderStrong: 'rgba(17,17,20,0.13)',
  text: '#101012',
  textMuted: '#4B4B53',
  textFaint: '#6E6E76',
  accent: '#101012',
  accentSoft: 'rgba(17,17,20,0.07)',
  onAccent: '#FFFFFF',
  success: '#0E9F6E',
  warn: '#B25E09',
  danger: '#E02424',
  diffAddBg: 'rgba(14,159,110,0.10)',
  diffAddText: '#067647',
  diffDelBg: 'rgba(224,36,36,0.08)',
  diffDelText: '#B42318',
  codeBg: '#141416',
  bubbleUser: '#101012',
  onBubbleUser: '#FFFFFF',
  bubbleAssistant: '#F3F3F5',
  overlay: 'rgba(10,10,12,0.45)',
  tabBar: '#FFFFFF',
  shadow: '#101012',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 26, pill: 999 } as const;

export const typography = {
  display: { fontSize: 34, lineHeight: 40, fontWeight: '700' as const, letterSpacing: -0.6 },
  title: { fontSize: 26, lineHeight: 32, fontWeight: '700' as const, letterSpacing: -0.4 },
  heading: { fontSize: 17, lineHeight: 23, fontWeight: '700' as const },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' as const },
  bodySmall: { fontSize: 14, lineHeight: 20, fontWeight: '400' as const },
  caption: { fontSize: 12.5, lineHeight: 17, fontWeight: '500' as const },
  overline: { fontSize: 11, lineHeight: 15, fontWeight: '700' as const, letterSpacing: 0.8, textTransform: 'uppercase' as const },
};

export const monoFont = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'ui-monospace, Menlo, Consolas, monospace' }) ?? 'monospace';

/** Cor por agente/sessão (identidade dos blobs, determinística pelo nome). */
export const blobColors = ['#12B981', '#FF8A00', '#2E7CF6', '#FF3B7A', '#7C5CFF', '#00B8D9', '#FF5C5C', '#101012'] as const;

export function blobColorFor(name: string): string {
  const hash = [...name].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  return blobColors[hash % blobColors.length];
}

export const brand = { gradient: ['#3ED6B5', '#7C6CFF'] as const, name: 'PocketCode' };
