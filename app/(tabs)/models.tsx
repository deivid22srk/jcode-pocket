import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Banner, Chip, EmptyState, GhostButton, SectionTitle } from '../../src/components/ui';
import { useTheme } from '../../src/theme/useTheme';
import { radius, spacing, typography } from '../../src/theme/tokens';
import { useT } from '../../src/i18n/useT';
import { useStore } from '../../src/store/useStore';

const EFFORTS = ['none', 'low', 'medium', 'high', 'xhigh', 'max'];

function usageSummary(raw: unknown): string | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const count = (v: unknown) => (Array.isArray(v) ? v.length : 0);
  const a = count(o.anthropic);
  const b = count(o.openai);
  if (!a && !b) return null;
  return `Anthropic: ${a} · OpenAI: ${b}`;
}

export default function ModelsScreen() {
  const { colors } = useTheme();
  const t = useT();
  const chat = useStore((s) => s.chat);
  const demo = useStore((s) => s.demo);
  const lang = useStore((s) => s.lang);
  const setModel = useStore((s) => s.setModel);
  const setRoute = useStore((s) => s.setRoute);
  const setContextCap = useStore((s) => s.setContextCap);
  const setEffort = useStore((s) => s.setEffort);
  const checkUsage = useStore((s) => s.checkUsage);
  const router = useRouter();

  const routes = chat.modelRoutes;
  const list = routes.length
    ? routes.map((r) => ({ model: r.model, provider: r.provider, available: r.available, detail: r.detail, apiMethod: r.api_method }))
    : chat.models.map((m) => ({ model: m, provider: chat.provider ?? '', available: true, detail: undefined as string | undefined, apiMethod: undefined as string | undefined }));
  const usage = usageSummary(chat.accountUsage);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={[typography.title, { color: colors.text }]}>{t('models')}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t('providers')} hitSlop={8} onPress={() => router.push('/providers')} style={[styles.providersBtn, { backgroundColor: colors.surface2 }]}>
            <Ionicons name="server-outline" size={17} color={colors.text} />
            <Text style={[typography.caption, { color: colors.text, fontWeight: '700' }]}>{t('providers')}</Text>
          </Pressable>
        </View>
        {demo ? <Banner icon="flask-outline" tone="info" compact text={t('demoBanner')} /> : null}

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[typography.overline, { color: colors.textFaint }]}>{t('currentModel')}</Text>
          <Text style={[typography.heading, { color: colors.text, fontFamily: 'monospace' }]}>{chat.model ?? '—'}</Text>
          <View style={styles.row}>
            {chat.provider ? <Chip label={`${t('provider')}: ${chat.provider}`} icon="cloud-outline" colors={colors} /> : null}
            <Chip label={`${(chat.tokens.input + chat.tokens.output).toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US')} ${t('tokensUsed')}`} icon="speedometer-outline" colors={colors} />
          </View>
        </View>

        <SectionTitle>{t('loginState')}</SectionTitle>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.loginRow}>
            <Ionicons name="person-circle-outline" size={24} color={colors.accent} />
            <Text style={[typography.body, { color: colors.text, flex: 1 }]}>{chat.oauthLabel ?? '—'}</Text>
          </View>
          {usage ? <Text style={[typography.bodySmall, { color: colors.textMuted }]}>{usage}</Text> : null}
          <GhostButton title={t('checkUsage')} icon="refresh-outline" onPress={checkUsage} />
        </View>

        <SectionTitle>{t('reasoningEffort')}</SectionTitle>
        {[EFFORTS.slice(0, 3), EFFORTS.slice(3)].map((row, ri) => (
          <View key={ri} style={styles.chipRow}>
            {row.map((e) => (
              <Chip key={e} label={e} selected={chat.effort === e} colors={colors} onPress={() => setEffort(e)} style={{ justifyContent: 'center', minWidth: 72, paddingHorizontal: 14, minHeight: 48 }} />
            ))}
          </View>
        ))}

        <SectionTitle>{t('contextCap')}</SectionTitle>
        {[([null, 100000, 200000] as (number | null)[]), ([400000, 1000000] as (number | null)[])].map((row, ri) => (
          <View key={ri} style={styles.chipRow}>
            {row.map((v) => (
              <Chip
                key={String(v)} label={v == null ? '∞' : v >= 1000000 ? '1M' : `${v / 1000}k`}
                selected={chat.contextCap === v} colors={colors} onPress={() => setContextCap(v)}
                style={{ justifyContent: 'center', minWidth: 72, paddingHorizontal: 14, minHeight: 48 }}
              />
            ))}
          </View>
        ))}

        <SectionTitle>{t('available')}</SectionTitle>
        {list.length ? list.map((m) => {
          const active = m.model === chat.model;
          return (
            <Pressable
              key={`${m.provider}/${m.model}`} accessibilityRole="button" accessibilityLabel={m.model}
              accessibilityState={{ selected: active, disabled: !m.available }}
              disabled={!m.available} onPress={() => (m.apiMethod ? setRoute({ model: m.model, provider: m.provider, api_method: m.apiMethod, available: m.available, detail: m.detail }) : setModel(m.model))}
              style={[styles.modelRow, { backgroundColor: colors.surface, borderColor: active ? colors.accent : colors.border, opacity: m.available ? 1 : 0.55 }]}
            >
              <View style={[styles.modelIcon, { backgroundColor: colors.surface2 }]}>
                <Ionicons name={active ? 'cube' : 'cube-outline'} size={20} color={active ? colors.accent : colors.text} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={[typography.body, { color: colors.text, fontWeight: '600', fontFamily: 'monospace', fontSize: 15 }]}>{m.model}</Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {[m.provider, m.detail, !m.available ? t('unavailable') : null].filter(Boolean).join(' · ')}
                </Text>
              </View>
              {active ? <Ionicons name="checkmark-circle" size={22} color={colors.accent} /> : null}
            </Pressable>
          );
        }) : (
          <EmptyState icon="cube-outline" title={t('noModels')} hint={t('noModelsHint')} />
        )}

        {chat.skills.length ? (
          <>
            <SectionTitle>{t('skills')}</SectionTitle>
            <View style={styles.row}>{chat.skills.map((s) => <Chip key={s} label={s} icon="checkmark" selected colors={colors} />)}</View>
          </>
        ) : null}

        {chat.mcpServers.length ? (
          <>
            <SectionTitle>{t('mcpServers')}</SectionTitle>
            <View style={styles.row}>
              {chat.mcpServers.map((s) => <Chip key={s} label={chat.mcpToolCount != null && chat.mcpServers.length === 1 ? `${s} · ${chat.mcpToolCount}` : s} icon="extension-puzzle-outline" colors={colors} />)}
            </View>
          </>
        ) : null}
        <View style={{ height: 112 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: 110, gap: spacing.md },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  chipRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  loginRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  providersBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 12, minHeight: 38 },
  modelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, minHeight: 64 },
  modelIcon: { width: 48, height: 48, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
