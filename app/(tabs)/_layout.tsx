import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/useTheme';
import { tap } from '../../src/components/ui';

const ICONS: Record<string, { on: keyof typeof Ionicons.glyphMap; off: keyof typeof Ionicons.glyphMap }> = {
  index: { on: 'chatbubble', off: 'chatbubble-outline' },
  sessions: { on: 'albums', off: 'albums-outline' },
  agents: { on: 'people', off: 'people-outline' },
  models: { on: 'sparkles', off: 'sparkles-outline' },
  settings: { on: 'person', off: 'person-outline' },
};

interface TabBarLike {
  state: { index: number; routes: { key: string; name: string }[] };
  descriptors: Record<string, { options?: { title?: string } }>;
  navigateToTab: (routeKey: string) => void;
  insets: { bottom: number };
}

/** Barra inferior flutuante estilo Cue/Grok Bot: pill branca com sombra,
 *  item selecionado vira pílula preta com ícone branco. */
function FloatingTabBar({ state, descriptors, navigateToTab, insets }: TabBarLike) {
  const { colors } = useTheme();
  return (
    <View style={[styles.barWrap, { paddingBottom: Math.max(insets.bottom, 8) + 10 }]}>
      <View style={[styles.pill, { backgroundColor: colors.tabBar, borderColor: colors.border, shadowColor: colors.shadow }]}>
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const icon = ICONS[route.name] ?? ICONS.index;
          const label = descriptors[route.key]?.options?.title ?? route.name;
          return (
            <Pressable
              key={route.key} accessibilityRole="button" accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={() => { tap(); if (!focused) navigateToTab(route.key); }}
              style={[styles.item, focused && { backgroundColor: colors.text }]}
            >
              <Ionicons name={focused ? icon.on : icon.off} size={21} color={focused ? colors.bg : colors.textMuted} />
              <Text style={[styles.itemLabel, { color: focused ? colors.bg : colors.textMuted, fontWeight: focused ? '700' : '500' }]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <FloatingTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Início' }} />
      <Tabs.Screen name="sessions" options={{ title: 'Sessões' }} />
      <Tabs.Screen name="agents" options={{ title: 'Agentes' }} />
      <Tabs.Screen name="models" options={{ title: 'Modelos' }} />
      <Tabs.Screen name="settings" options={{ title: 'Ajustes' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  barWrap: { paddingHorizontal: 22, paddingTop: 8 },
  pill: {
    height: 66, borderRadius: 999, borderWidth: 1,
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, gap: 4,
    shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.14, shadowRadius: 20, elevation: 8,
  },
  item: { flex: 1, height: 54, borderRadius: 999, alignItems: 'center', justifyContent: 'center', gap: 1 },
  itemLabel: { fontSize: 10.5, lineHeight: 13 },
});
