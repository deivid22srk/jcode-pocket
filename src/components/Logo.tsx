import React from 'react';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { brand } from '../theme/tokens';

/** Logo própria do PocketCode: quadrado arredondado aurora + prompt `>_` geométrico. */
export function Logo({ size = 56 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityRole="image" accessibilityLabel="PocketCode">
      <Defs>
        <LinearGradient id="pc-grad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={brand.gradient[0]} />
          <Stop offset="1" stopColor={brand.gradient[1]} />
        </LinearGradient>
      </Defs>
      <Rect x="2" y="2" width="60" height="60" rx="17" fill="url(#pc-grad)" />
      <Path d="M20 24 L33 32 L20 40" stroke="#0B0F14" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d="M36 43 L46 43" stroke="#0B0F14" strokeWidth="5" strokeLinecap="round" fill="none" />
    </Svg>
  );
}
