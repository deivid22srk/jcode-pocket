import { useColorScheme } from 'react-native';
import { useStore } from '../store/useStore';
import { darkPalette, lightPalette, type Palette, type Scheme } from './tokens';

export function useTheme(): { colors: Palette; scheme: Scheme; isDark: boolean } {
  const mode = useStore((s) => s.themeMode);
  const system = useColorScheme();
  const scheme: Scheme = mode === 'system' ? (system === 'light' ? 'light' : 'dark') : mode;
  return { colors: scheme === 'dark' ? darkPalette : lightPalette, scheme, isDark: scheme === 'dark' };
}
{}