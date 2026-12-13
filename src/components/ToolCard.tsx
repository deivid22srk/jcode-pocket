import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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

const TOOL_LABELS_PT: Record<string, string> = {
  edit: 'editar', write: 'escrever', read: 'ler', multiedit: 'multi-edição',
  apply_patch: 'patch', grep: 'buscar', agentgrep: 'buscar', web_search: 'busca web', todo: 'tarefas',
};

function toolLabel(name: string, lang: string): string {
  return lang === 'pt' ? (TOOL_LABELS_PT[name] ?? name) : name;
}

export function DiffLines({ lines, maxLines }: { lines: { t: string; s: string }[]; maxLines?: number }) {
  const { colors } = useTheme();
  const shown = maxLines ? lines.slice(0, maxLines) : lines;
  return (
    <View style={[styles.diffBox, { backgroundColor: colors.codeBg, borderColor: colors.border }]}>
      {shown.map((l, i) => (
        <Text key={i} style={[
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
  const lang = useStore((st) => st.lang);
  const setSelectedTool = useStore((s) => s.setSelectedTool);
  const switchSession = useStore((s) => s.switchSession);
  const agents = useStore((s) => s.chat.agents);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const summary = toolSummary(tool) || tool.intent || '';
  const duration = fmtDuration(tool.startedAt && tool.endedAt ? tool.endedAt - tool.startedAt : null);
  const changes = fileChanges([tool]);
  const statusIcon = tool.status === 'done' ? 'checkmark-circle' : tool.status === 'failed' ? 'close-circle' : tool.status === 'cancelled' ? 'remove-circle-outline' : 'hourglass-outline';
  const statusColor = tool.status === 'failed' ? colors.danger : tool.status === 'done' ? colors.success : tool.status === 'cancelled' ? colors.textFaint : colors.warn;
  const isSubagent = ['agent', 'task', 'task_runner', 'subagent'].includes(tool.name.toLowerCase());
  const subInput = (tool.input ?? {}) as Record<string, unknown>;
  const subTypeRaw = typeof subInput.subagent_type === 'string' ? subInput.subagent_type : typeof subInput.type === 'string' ? subInput.type : '';
  const subTitle = (typeof subInput.description === 'string' && subInput.description) || (typeof subInput.label === 'string' && subInput.label) || (subTypeRaw ? subTypeRaw.charAt(0).toUpperCase() + subTypeRaw.slice(1) : toolLabel(tool.name, lang));
  const subPrompt = typeof subInput.prompt === 'string' ? subInput.prompt : typeof subInput.task === 'string' ? subInput.task : summary;
  const openSubagent = () => {
    const ids: string[] = tool.output.match(/session_[A-Za-z0-9_-]+/g) ?? [];
    const byId = agents.find((a) => ids.includes(a.session_id))?.session_id;
    const needle = String(subTitle).toLowerCase().slice(0, 24);
    const byName = agents.find((a) => a.friendly_name && (a.friendly_name.toLowerCase().includes(needle) || needle.includes(a.friendly_name.toLowerCase())))?.session_id;
    const target = byId ?? byName ?? ids[0];
    if (target) { switchSession(target); router.push('/chat'); }
    else router.push('/agents');
  };

  return (
    <Animated.View entering={FadeIn.duration(220)} style={[styles.card, { backgroundColor: colors.bgElevated, borderColor: colors.border }]}>
      {isSubagent ? (
        <View style={styles.head}>
          <Pressable accessibilityRole="button" accessibilityLabel={subTitle} onPress={openSubagent} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <View style={[styles.iconBox, { backgroundColor: colors.surface2 }]}>
              <Ionicons name="grid-outline" size={17} color={colors.text} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={[styles.toolName, { color: colors.text }]}>{subTitle}</Text>
              <Text numberOfLines={1} style={[styles.summary, { color: colors.textMuted }]}>{subPrompt}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`${toolLabel(tool.name, lang)} ${summary}`} accessibilityState={{ expanded: open }} onPress={() => setOpen((v) => !v)} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textFaint} />
          </Pressable>
        </View>
      ) : (
      <Pressable
        accessibilityRole="button" accessibilityLabel={`${toolLabel(tool.name, lang)} ${summary}`} accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)} style={styles.head}
      >
        <View style={[styles.iconBox, { backgroundColor: colors.surface2 }]}>
          <Ionicons name={ICONS[tool.name] ?? 'hammer-outline'} size={17} color={colors.text} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={styles.titleRow}>
            <Text style={[styles.toolName, { color: colors.text }]}>{toolLabel(tool.name, lang)}</Text>
            <Ionicons name={statusIcon} size={16} color={statusColor} />
            {duration ? <Text style={[styles.meta, { color: colors.textFaint }]}>{duration}</Text> : null}
            {tool.status === 'running' || tool.status === 'pending' ? <Text style={[styles.meta, { color: colors.warn }]}>{t('toolRunning')}</Text> : null}
          </View>
          {summary ? <Text numberOfLines={1} style={[styles.summary, { color: colors.textMuted }]}>{summary}</Text> : null}
          {tool.intent && tool.intent !== summary ? <Text numberOfLines={1} style={[styles.intent, { color: colors.textFaint }]}>{tool.intent}</Text> : null}
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textFaint} />

      </Pressable>
      )}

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

const basename = (path: string) => path.split('/').filter(Boolean).pop() ?? path;

/** Grupo recolhível de ferramentas de um turno ("Usou N ferramentas"),
 *  com prévia dos arquivos alterados e botão Abrir (visualizador completo). */
export function ToolGroup({ tools }: { tools: ToolEntry[] }) {
  const { colors } = useTheme();
  const t = useT();
  const lang = useStore((st) => st.lang);
  const setSelectedFile = useStore((st) => st.setSelectedFile);
  const router = useRouter();
  const changes = useMemo(() => fileChanges(tools), [tools]);
  const [override, setOverride] = useState<boolean | null>(null);
  const open = override ?? changes.length > 0;
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const running = tools.some((tl) => tl.status === 'running' || tl.status === 'pending');
  const label = lang === 'pt'
    ? (tools.length === 1 ? 'Usou 1 ferramenta' : `Usou ${tools.length} ferramentas`)
    : (tools.length === 1 ? 'Used 1 tool' : `Used ${tools.length} tools`);

  const openFile = (change: (typeof changes)[number]) => {
    const toolName = tools.find((tl) => fileChanges([tl]).some((c) => c.path === change.path))?.name ?? 'tool';
    setSelectedFile({ ...change, toolName });
    router.push('/file');
  };

  return (
    <Animated.View entering={FadeIn.duration(220)} style={[styles.groupCard, { backgroundColor: colors.bgElevated, borderColor: colors.border }]}>
      <Pressable
        accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: open }}
        onPress={() => setOverride(!open)} style={styles.groupHead}
      >
        <View style={[styles.iconBox, { backgroundColor: colors.surface2 }]}>
          <Ionicons name="hammer-outline" size={17} color={colors.text} />
        </View>
        <Text style={[styles.groupTitle, { color: colors.text }]}>{label}</Text>
        <Text style={[styles.meta, { color: colors.textFaint }]}>{open ? t('collapse') : t('expand')}</Text>
        {running ? <ActivityIndicator size="small" color={colors.warn} /> : null}
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textFaint} />
      </Pressable>

      {open ? (
        <View style={{ gap: spacing.md }}>
          {tools.map((tool) => {
            const summary = toolSummary(tool) || tool.intent || '';
            const duration = fmtDuration(tool.startedAt && tool.endedAt ? tool.endedAt - tool.startedAt : null);
            const statusColor = tool.status === 'failed' ? colors.danger : tool.status === 'done' ? colors.success : tool.status === 'cancelled' ? colors.textFaint : colors.warn;
            const detailOpen = !!expanded[tool.id];
            const hasDetail = !!(tool.input || tool.output || tool.error);
            return (
              <View key={tool.id} style={{ gap: spacing.sm }}>
                <Pressable
                  accessibilityRole="button" accessibilityLabel={`${toolLabel(tool.name, lang)} ${summary}`}
                  accessibilityState={{ expanded: detailOpen }} disabled={!hasDetail}
                  onPress={() => setExpanded((m) => ({ ...m, [tool.id]: !m[tool.id] }))}
                  style={styles.head}
                >
                  <View style={[styles.iconBox, { backgroundColor: colors.surface2 }]}>
                    <Ionicons name={ICONS[tool.name] ?? 'hammer-outline'} size={17} color={colors.text} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={styles.titleRow}>
                      <Text style={[styles.toolName, { color: colors.text }]}>{toolLabel(tool.name, lang)}</Text>
                      <View style={[styles.statusDotSm, { backgroundColor: statusColor }]} />
                      {duration ? <Text style={[styles.meta, { color: colors.textFaint }]}>{duration}</Text> : null}
                    </View>
                    {summary ? <Text numberOfLines={1} style={[styles.summary, { color: colors.textMuted }]}>{summary}</Text> : null}
                  </View>
                  {hasDetail ? <Ionicons name={detailOpen ? 'chevron-up' : 'chevron-down'} size={17} color={colors.textFaint} /> : null}
                </Pressable>
                {detailOpen && hasDetail ? (
                  <View style={{ gap: spacing.sm }}>
                    {tool.intent ? <Text style={[styles.intent, { color: colors.textFaint }]}>{tool.intent}</Text> : null}
                    {tool.input ? (
                      <View>
                        <Text style={[styles.label, { color: colors.textFaint }]}>{t('input')}</Text>
                        <Text style={[styles.mono, { color: colors.textMuted, backgroundColor: colors.codeBg }]} numberOfLines={8}>
                          {JSON.stringify(tool.input, null, 2)}
                        </Text>
                      </View>
                    ) : null}
                    {tool.output ? (
                      <View>
                        <Text style={[styles.label, { color: colors.textFaint }]}>{t('output')}</Text>
                        <ScrollView style={{ maxHeight: 170 }} nestedScrollEnabled>
                          <Text style={[styles.mono, { color: tool.error ? colors.danger : colors.textMuted, backgroundColor: colors.codeBg }]}>{tool.output}</Text>
                        </ScrollView>
                      </View>
                    ) : null}
                    {tool.error ? <Text style={[styles.mono, { color: colors.danger }]}>{tool.error}</Text> : null}
                  </View>
                ) : null}
              </View>
            );
          })}

          {changes.map((change) => (
            <View key={change.path} style={{ gap: spacing.sm }}>
              <View style={{ gap: 4 }}>
                <View style={styles.filePreviewHead}>
                  <Ionicons
                    name={change.status === 'added' || change.status === 'written' ? 'create-outline' : change.status === 'deleted' ? 'trash-outline' : change.status === 'moved' ? 'git-branch-outline' : 'pencil-outline'}
                    size={16} color={colors.textMuted}
                  />
                  <Text numberOfLines={1} style={[styles.summary, { color: colors.text, flex: 1, minWidth: 0, fontWeight: '700' }]}>{change.path}</Text>
                </View>
                <View style={[styles.filePreviewHead, { paddingLeft: 23 }]}>
                  <Text style={{ color: colors.success, fontWeight: '700', fontSize: 12.5 }}>+{change.added}</Text>
                  <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 12.5 }}>−{change.removed}</Text>
                </View>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`${t('openFile')} ${basename(change.path)}`} onPress={() => openFile(change)}>
                <DiffLines lines={change.diff} maxLines={7} />
              </Pressable>
              {change.diff.length > 7 ? (
                <Text style={[styles.meta, { color: colors.textFaint }]}>{t('showAllLines')} ({change.diff.length})</Text>
              ) : null}
              <Pressable
                accessibilityRole="button" accessibilityLabel={`${t('openFile')} ${basename(change.path)}`}
                onPress={() => openFile(change)}
                style={({ pressed }) => [styles.openFileRow, { borderTopColor: colors.border, backgroundColor: colors.surface2, opacity: pressed ? 0.65 : 1 }]}
              >
                <Ionicons name="code-slash-outline" size={17} color={colors.text} />
                <Text style={{ color: colors.text, fontWeight: '600', fontSize: 14.5, flex: 1 }}>{t('openFile')} {basename(change.path)}</Text>
                <Ionicons name="chevron-forward" size={17} color={colors.textFaint} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  groupCard: { borderRadius: 20, borderWidth: 1, padding: spacing.md, gap: spacing.md },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  groupTitle: { flex: 1, fontSize: 15.5, fontWeight: '600' },
  statusDotSm: { width: 8, height: 8, borderRadius: 4 },
  filePreviewHead: { flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' },
  openFileRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 },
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
  diffLine: { fontFamily: monoFont, fontSize: 12, lineHeight: 17, paddingHorizontal: spacing.sm, flexShrink: 1, flexWrap: 'wrap' },
});
