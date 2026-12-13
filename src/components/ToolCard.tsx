import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';
import { fmtDuration, toolSummary, type ToolEntry } from '../lib/reducer';
import { fileChanges } from '../lib/diff';
import { useTheme } from '../theme/useTheme';
import { monoFont, radius, spacing } from '../theme/tokens';
import { useT } from '../i18n/useT';
import { useStore } from '../store/useStore';
import { useRouter } from 'expo-router';

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  bash: 'terminal-outline', read: 'document-text-outline', write: 'create-outline', edit: 'construct-outline',
  multiedit: 'construct-outline', apply_patch: 'git-branch-outline', grep: 'search-outline', agentgrep: 'search-outline',
  webfetch: 'globe-outline', web_search: 'globe-outline', websearch: 'globe-outline', todo: 'list-outline',
};

export function DiffLines({ lines, maxLines }: { lines: { t: string; s: string }[]; maxLines?: number }) {
  const { colors } = useTheme();
  const shown = maxLines ? lines.slice(0, maxLines) : lines;
  return (
    <View style={[styles.diffBox, { backgroundColor: colors.codeBg, borderColor: colors.border }]}>
      {shown.map((l, i) => (
        <Text key={i} numberOfLines={1} style={[
          styles.diffLine,
          l.t === '+' && { backgroundColor: colors.diffAddBg, color: colors.diffAddText },
          l.t === '-' && { backgroundColor: colors.diffDelBg, color: colors.diffDelText },
          l.t === ' ' && { color: colors.textMuted },
          l.t === '@' && { color: colors.textFaint },
        ]}>{l.t === '@' ? '···' : `${l.t}${l.s}`}</Text>
      ))}
      {maxLines && lines.length > maxLines ? <Text style={[styles.diffLine, { color: colors.textFaint }]}>··· +{lines.length - maxLines}</Text> : null}
    </View>
  );
}

function ToolCardInner({ tool, onOpen }: { tool: ToolEntry; onOpen?: (t: ToolEntry) => void }) {
  const { colors } = useTheme();
  const t = useT();
  const setSelectedTool = useStore((s) => s.setSelectedTool);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const summary = toolSummary(tool) || tool.intent || '';
  const duration = fmtDuration(tool.startedAt && tool.endedAt ? tool.endedAt - tool.startedAt : null);
  const changes = fileChanges([tool]);
  const statusIcon = tool.status === 'done' ? 'checkmark-circle' : tool.status === 'failed' ? 'close-circle' : tool.status === 'cancelled' ? 'remove-circle-outline' : 'hourglass-outline';
  const statusColor = tool.status === 'failed' ? colors.danger : tool.status === 'done' ? colors.success : tool.status === 'cancelled' ? colors.textFaint : colors.warn;

  return (
    <Animated.View entering={FadeIn.duration(220)} style={[styles.card, { backgroundColor: colors.bgElevated, borderColor: colors.border }]}>
      <Pressable
        accessibilityRole="button" accessibilityLabel={`${tool.name} ${summary}`} accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)} style={styles.head}
      >
        <View style={[styles.iconBox, { backgroundColor: colors.surface2 }]}>
          <Ionicons name={ICONS[tool.name] ?? 'hammer-outline'} size={17} color={colors.text} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={styles.titleRow}>
            <Text style={[styles.toolName, { color: colors.text }]}>{tool.name}</Text>
            <Ionicons name={statusIcon} size={16} color={statusColor} />
            {duration ? <Text style={[styles.meta, { color: colors.textFaint }]}>{duration}</Text> : null}
            {tool.status === 'running' || tool.status === 'pending' ? <Text style={[styles.meta, { color: colors.warn }]}>{t('toolRunning')}</Text> : null}
          </View>
          {summary ? <Text numberOfLines={1} style={[styles.summary, { color: colors.textMuted }]}>{summary}</Text> : null}
          {tool.intent && tool.intent !== summary ? <Text numberOfLines={1} style={[styles.intent, { color: colors.textFaint }]}>{tool.intent}</Text> : null}
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textFaint} />
      </Pressable>

      {open ? (
        <View style={{ gap: spacing.sm }}>
          {tool.input ? (
            <View>
              <Text style={[styles.label, { color: colors.textFaint }]}>{t('input')}</Text>
              <Text style={[styles.mono, { color: colors.textMuted, backgroundColor: colors.codeBg }]} numberOfLines={8}>
                {JSON.stringify(tool.input, null, 2)}
              </Text>
            </View>
          ) : null}
          {changes.length ? (
            <Pressable
              accessibilityRole="button" accessibilityLabel={t('viewDiff')}
              onPress={() => { setSelectedTool(tool); if (onOpen) onOpen(tool); else router.push('/tool'); }}
              style={[styles.diffChip, { borderColor: colors.border, backgroundColor: colors.surface2 }]}
            >
              <Ionicons name="git-branch-outline" size={15} color={colors.accent} />
              <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 13 }}>{t('viewDiff')}</Text>
              <Text style={{ color: colors.textMuted, fontSize: 12.5 }}>{changes.map((c) => `${c.path} +${c.added}/−${c.removed}`).join(' · ')}</Text>
            </Pressable>
          ) : null}
          {tool.output ? (
            <View>
              <Text style={[styles.label, { color: colors.textFaint }]}>{t('output')}</Text>
              <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled>
                <Text style={[styles.mono, { color: tool.error ? colors.danger : colors.textMuted, backgroundColor: colors.codeBg }]}>{tool.output}</Text>
              </ScrollView>
            </View>
          ) : null}
          {tool.error ? <Text style={[styles.mono, { color: colors.danger }]}>{tool.error}</Text> : null}
        </View>
      ) : null}
    </Animated.View>
  );
}

export const ToolCard = React.memo(ToolCardInner);

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, padding: spacing.md, gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  iconBox: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  toolName: { fontSize: 14.5, fontWeight: '700', fontFamily: monoFont },
  meta: { fontSize: 12, fontWeight: '600' },
  summary: { fontSize: 13, fontFamily: monoFont },
  intent: { fontSize: 12.5 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.7, textTransform: 'uppercase', marginBottom: 4 },
  mono: { fontFamily: monoFont, fontSize: 12, lineHeight: 17, borderRadius: 8, padding: 8, overflow: 'hidden' },
  diffChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: radius.sm, padding: spacing.sm, minHeight: 40, flexWrap: 'wrap' },
  diffBox: { borderRadius: radius.sm, borderWidth: 1, overflow: 'hidden', paddingVertical: 4 },
  diffLine: { fontFamily: monoFont, fontSize: 12, lineHeight: 17, paddingHorizontal: spacing.sm },
});
