import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Stack, router } from 'expo-router';
import * as Linking from 'expo-linking';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useStore } from '../src/store/useStore';
import { useTheme } from '../src/theme/useTheme';
import { parsePairUri } from '../src/lib/protocol';

export default function RootLayout() {
  const hydrate = useStore((s) => s.hydrate);
  const { isDark, colors } = useTheme();
  useEffect(() => { void hydrate(); }, [hydrate]);
  // Deep link de pareamento: jcode://pair?host=..&port=..&code=.. (QR do
  // `jcode pair`) abre a tela de pareamento ja preenchida.
  useEffect(() => {
    const handle = (url: string | null) => {
      if (!url) return;
      const parsed = parsePairUri(url);
      if (parsed) {
        router.push(`/pair?host=${encodeURIComponent(parsed.host)}&port=${parsed.port}&code=${parsed.code}` as never);
      }
    };
    void Linking.getInitialURL().then(handle);
    const sub = Linking.addEventListener('url', ({ url }) => handle(url));
    return () => sub.remove();
  }, []);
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
            <Stack.Screen name="file" />
            <Stack.Screen name="providers" />
          </Stack>
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
