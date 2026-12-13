import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useStore } from '../src/store/useStore';
import { useTheme } from '../src/theme/useTheme';
import { Logo } from '../src/components/Logo';

export default function Index() {
  const hydrated = useStore((s) => s.hydrated);
  const onboarded = useStore((s) => s.onboarded);
  const computers = useStore((s) => s.computers);
  const demo = useStore((s) => s.demo);
  const { colors } = useTheme();

  if (!hydrated) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', gap: 20 }}>
        <Logo size={72} />
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  if (demo) return <Redirect href="/(tabs)" />;
  if (!onboarded) return <Redirect href="/onboarding" />;
  if (!computers.length) return <Redirect href="/pair" />;
  return <Redirect href="/(tabs)" />;
}
