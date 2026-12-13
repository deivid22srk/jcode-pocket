import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useStore } from '../src/store/useStore';
import { useTheme } from '../src/theme/useTheme';

export default function RootLayout() {
  const hydrate = useStore((s) => s.hydrate);
  const { isDark, colors } = useTheme();
  useEffect(() => { void hydrate(); }, [hydrate]);
  // Web: remove o outline padrao do navegador nos campos (o pill do composer
  // ja desenha a borda); nativo nao precisa.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const style = document.createElement('style');
    style.textContent = 'textarea:focus,input:focus,[tabindex]:focus{outline:none !important;box-shadow:none !important}';
    document.head.appendChild(style);
    return () => { style.remove(); };
  }, []);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: colors.bg } }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="onboarding" />
            <Stack.Screen name="pair" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="chat" />
            <Stack.Screen name="tool" />
          </Stack>
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
