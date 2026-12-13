import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, Chip, EmptyState, SectionTitle } from '../src/components/ui';
import { DiffLines } from '../src/components/ToolCard';
import { useTheme } from '../src/theme/useTheme';
import { spacing, typography } from '../src/theme/tokens';
import { useT } from '../src/i18n/useT';
import { useStore } from '../src/store/useStore';
import { fmtDuration, toolSummary } from '../src/lib/reducer';
import { fileChanges } from '../src/lib/diff';

export default function ToolDetailScreen() {
  const { colors } = useTheme();
  const t = useT();
  const router = useRouter();
  const tool = useStore((s) => s.selectedTool);

  if (!tool) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
        <EmptyState icon="hammer-outline" title={t('toolDetail')} hint={t('errorGeneric')}
          action={<Chip label={t('goHome')} icon="home-outline" colors={colors} onPress={() => router.replace('/(tabs)')} />} />
      </SafeAreaView>
    );
  }

  const changes = fileChanges([tool]);
  const duration = fmtDuration(tool.startedAt && tool.endedAt ? tool.endedAt - tool.startedAt : null);
  const summary = toolSummary(tool);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top']}>
      <View style={styles.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('back')} hitSlop={8} onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={[typography.title, { color: colors.text, fontSize: 19 }]}>{tool.name}</Text>
          {summary ? <Text numberOfLines={1} style={[typography.caption, { color: colors.textMuted, fontFamily: 'monospace' }]}>{summary}</Text> : null}
        </View>
        <Chip label={tool.status} selected={tool.status === 'done'} colors={colors} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.metaRow}>
          {duration ? <Chip label={`${t('duration')}: ${duration}`} icon="time-outline" colors={colors} /> : null}
          {tool.intent ? <Chip label={tool.intent} icon="compass-outline" colors={colors} /> : null}
          <Chip label={tool.id} icon="finger-print-outline" colors={colors} />
        </View>

        {changes.length ? (
          <>
            <SectionTitle>{t('diff')} · {changes.length} {changes.length === 1 ? t('fileChanged') : t('filesChanged')}</SectionTitle>
            {changes.map((c) => (
              <Card key={c.path} style={{ gap: spacing.sm }}>
                <View style={styles.fileHead}>
                  <Text numberOfLines={2} style={[typography.bodySmall, { color: colors.text, fontWeight: '700' }]}>{c.to ? `${c.path} → ${c.to}` : c.path}</Text>
                  <View style={styles.fileMeta}>
                    <Text style={{ color: colors.success, fontWeight: '700', fontSize: 12.5 }}>+{c.added}</Text>
                    <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 12.5 }}>−{c.removed}</Text>
                    <Chip label={c.status} colors={colors} />
                  </View>
                </View>
                <DiffLines lines={c.diff} />
              </Card>
            ))}
          </>
        ) : null}

        {tool.input ? (
          <>
            <SectionTitle>{t('input')}</SectionTitle>
            <Text style={[styles.mono, { color: colors.textMuted, backgroundColor: colors.codeBg, borderColor: colors.border }]}>
              {JSON.stringify(tool.input, null, 2)}
            </Text>
          </>
        ) : null}

        {tool.output || tool.error ? (
          <>
            <SectionTitle>{t('output')}</SectionTitle>
            <Text style={[styles.mono, { color: tool.error ? colors.danger : colors.textMuted, backgroundColor: colors.codeBg, borderColor: colors.border }]}>
              {tool.error ?? tool.output}
            </Text>
          </>
        ) : null}
        <View style={{ height: spacing.xl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, paddingBottom: spacing.sm },
  backBtn: { width: 48, height: 48, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, gap: spacing.md },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  fileHead: { gap: 6 },
  fileMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  mono: { fontFamily: 'monospace', fontSize: 12.5, lineHeight: 18, borderRadius: 12, borderWidth: 1, padding: spacing.md, overflow: 'hidden' },
});
