import React from 'react';
import Svg, { Ellipse, Path } from 'react-native-svg';
import { blobColorFor } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

// Mascotes-blob originais do PocketCode: formas orgânicas variadas com dois
// olhinhos. Inspirados na linguagem dos apps de referência (Grok Bot/Cue),
// sem copiar os personagens/marca deles.

const PATHS = [
  // redondo irregular
  'M50 7 C68 6 88 22 92 42 C96 62 88 84 68 91 C48 98 24 92 13 74 C2 56 8 30 24 18 C32 11 41 8 50 7 Z',
  // gota inclinada
  'M58 4 C74 16 90 34 92 52 C94 74 80 92 58 95 C36 98 16 86 11 64 C6 42 20 24 36 14 C44 9 52 5 58 4 Z',
  // nuvem baixa
  'M28 22 C42 10 66 12 76 26 C92 30 98 48 90 64 C84 78 70 88 52 90 C30 92 10 82 8 62 C6 44 14 28 28 22 Z',
  // feijão
  'M30 12 C52 6 84 14 90 36 C96 58 82 84 56 90 C32 95 10 84 10 58 C10 36 14 17 30 12 Z',
] as const;

export function BotBlob({ name = '?', size = 48, color, variant }: {
  name?: string; size?: number; color?: string; variant?: number;
}) {
  const { isDark } = useTheme();
  const rawFill = color ?? blobColorFor(name);
  const fill = isDark && rawFill === '#101012' ? '#4A4A52' : rawFill;
  const v = variant ?? ([...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % PATHS.length);
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel={name}>
      <Path d={PATHS[v]} fill={fill} stroke={isDark ? 'rgba(255,255,255,0.28)' : 'none'} strokeWidth={isDark ? 2 : 0} />
      <Ellipse cx="38" cy="44" rx="6" ry="10" fill="#FFFFFF" transform="rotate(-18 38 44)" />
      <Ellipse cx="62" cy="42" rx="6" ry="10" fill="#FFFFFF" transform="rotate(-18 62 42)" />
    </Svg>
  );
}

/** Bblob decorativo maior para onboarding (sem olhinhos quando decorativo). */
export function DecoBlob({ size = 120, color, variant = 0, eyes = false }: {
  size?: number; color: string; variant?: number; eyes?: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d={PATHS[variant % PATHS.length]} fill={color} />
      {eyes ? (
        <>
          <Ellipse cx="38" cy="44" rx="6" ry="10" fill="#FFFFFF" transform="rotate(-18 38 44)" />
          <Ellipse cx="62" cy="42" rx="6" ry="10" fill="#FFFFFF" transform="rotate(-18 62 42)" />
        </>
      ) : null}
    </Svg>
  );
}
