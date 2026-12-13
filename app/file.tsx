import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chip, EmptyState } from '../src/components/ui';
import { useTheme } from '../src/theme/useTheme';
import { monoFont, radius, spacing, typography } from '../src/theme/tokens';
import { useT } from '../src/i18n/useT';
import { useStore } from '../src/store/useStore';
import { fileContentText, viewerLines } from '../src/lib/diff';
import { tokenizeCode } from '../src/lib/markdown';

const LINE_H = 21;

const STATUS_LABELS_PT: Record<string, string> = {
  modified: 'modificado', written: 'criado', added: 'adicionado', deleted: 'excluído', moved: 'movido',
};

const TOOL_LABELS_PT: Record<string, string> = {
  edit: 'editar', write: 'escrever', read: 'ler', bash: 'bash',
};

export default function FileViewerScreen() {
  const { colors } = useTheme();
  const t = useT();
  const router = useRouter();
  const file = useStore((s) => s.selectedFile);
  const [copied, setCopied] = useState(false);
  const [wrap, setWrap] = useState(true);
  const FONT_SIZES = [12, 13, 15, 17];
  const [fontIdx, setFontIdx] = useState(1);
  const fontSize = FONT_SIZES[fontIdx];
  const lang = useStore((st) => st.lang);

  const lines = useMemo(() => (file ? viewerLines(file) : []), [file]);
  // Arquivo criado/reescrito: o diff é o conteúdo integral — mostrar o código
  // puro, sem o prefixo '+' de cada linha.
  const allAdded = file ? file.diff.every((l) => l.t === '+' || l.t === '@') : false;
  const content = useMemo(() => (file ? fileContentText(file) : ''), [file]);
  const { width: winW } = useWindowDimensions();
  // Linhas visuais por linha lógica (modo quebrado): guiam a altura do bloco
  // e as linhas em branco da coluna de números, para o gutter não derivar.
  const visualCounts = useMemo(() => {
    const chars = Math.max(12, Math.floor((winW - 132) / (fontSize * 0.6)));
    return lines.map((l) => (!wrap || l.t === '@' ? 1 : Math.max(1, Math.ceil((l.s.length + 1) / chars))));
  }, [lines, wrap, winW, fontSize]);
  const totalVisual = visualCounts.reduce((a, b) => a + b, 0);
  const gutterRows = useMemo(
    () => lines.flatMap((l, i) => Array.from({ length: visualCounts[i] ?? 1 }, (_, k) => (k === 0 ? (l.no ?? '···') : ' '))),
    [lines, visualCounts],
  );
  const codeHeight = Math.min(560, Math.max(120, 32 + totalVisual * (fontSize + 8)));
  const tokenColor = (kind: string) =>
    kind === 'keyword' ? '#C792EA' : kind === 'string' ? '#7EE2B0' : kind === 'number' ? '#FFB84D' : kind === 'comment' ? '#66727F' : '#DCE4EC';

  if (!file) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
        <EmptyState icon="document-outline" title={t('errorGeneric')} hint={t('openFile')} />
      </SafeAreaView>
    );
  }

  const name = file.path.split('/').filter(Boolean).pop() ?? file.path;
  const copy = () => {
    void Clipboard.setStringAsync(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };
  const share = () => { void Share.share({ message: content, title: name }).catch(() => undefined); };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top']}>
      <View style={styles.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('back')} hitSlop={8} onPress={() => router.back()} style={[styles.circleBtn, { backgroundColor: colors.surface2 }]}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={[typography.heading, { color: colors.text, fontSize: 17 }]}>{name}</Text>
          <Text numberOfLines={1} style={[styles.pathText, { color: colors.textMuted }]}>{file.path}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={copied ? t('copied') : t('copy')} hitSlop={8} onPress={copy} style={[styles.circleBtn, { backgroundColor: colors.surface2 }]}>
          <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={19} color={colors.text} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={t('share')} hitSlop={8} onPress={share} style={[styles.circleBtn, { backgroundColor: colors.surface2 }]}>
          <Ionicons name="share-outline" size={19} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.metaRow}>
        <Chip
          label={`${lang === 'pt' ? (STATUS_LABELS_PT[file.status] ?? file.status) : file.status} · ${lang === 'pt' ? (TOOL_LABELS_PT[file.toolName] ?? file.toolName) : file.toolName} · +${file.added} −${file.removed}`}
          icon="document-text-outline" colors={colors}
        />
      </View>

      <View style={styles.controlsRow}>
        <View style={[styles.segmented, { backgroundColor: colors.surface2 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="A-" onPress={() => setFontIdx((i) => Math.max(0, i - 1))} style={styles.segBtn}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>A−</Text>
          </Pressable>
          <Text style={[styles.segValue, { color: colors.text }]}>{Math.round((fontSize / 13) * 100)}%</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="A+" onPress={() => setFontIdx((i) => Math.min(FONT_SIZES.length - 1, i + 1))} style={styles.segBtn}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>A+</Text>
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={lang === 'pt' ? 'Quebrar linhas' : 'Wrap lines'} accessibilityState={{ selected: wrap }} onPress={() => setWrap((v) => !v)} style={[styles.wrapPill, { backgroundColor: wrap ? colors.accent : colors.surface2 }]}>
          <Ionicons name="text-outline" size={18} color={wrap ? colors.onAccent : colors.text} />
          <Text style={{ color: wrap ? colors.onAccent : colors.text, fontWeight: '700', fontSize: 13.5 }}>{lang === 'pt' ? 'Quebrar linhas' : 'Wrap lines'}</Text>
        </Pressable>
      </View>

      <View style={[styles.codeBox, { backgroundColor: colors.codeBg, borderColor: colors.border, height: codeHeight }]}>
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={[styles.codeRow, wrap ? { width: winW - 32 } : null]}>
            <View style={[styles.gutter, { borderRightColor: colors.border }]}>
              {gutterRows.map((no, i) => (
                <Text key={i} style={[styles.gutterNo, { color: '#9AA3B2', lineHeight: fontSize + 8, fontSize: fontSize - 1 }]}>{no}</Text>
              ))}
            </View>
            <View style={styles.codeLines}>
              {lines.map((l, i) => {
                if (l.t === '@') {
                  return (
                    <Text key={i} numberOfLines={1} style={[styles.codeLine, styles.separatorLine, { color: '#9AA3B2', backgroundColor: colors.surface2, fontSize, lineHeight: fontSize + 8 }]}>···</Text>
                  );
                }
                const bg = l.t === '+' ? colors.diffAddBg : l.t === '-' ? colors.diffDelBg : undefined;
                const fg = l.t === '+' ? colors.diffAddText : l.t === '-' ? colors.diffDelText : undefined;
                return (
                  <Text key={i} numberOfLines={wrap ? undefined : 1} style={[styles.codeLine, bg ? { backgroundColor: bg } : null, { fontSize, lineHeight: fontSize + 8 }]}>
                    {!allAdded ? <Text style={{ color: fg ?? '#8A94A6' }}>{l.t === ' ' ? ' ' : l.t}</Text> : null}
                    {tokenizeCode(l.s).map((tok, j) => (
                      <Text key={j} style={{ color: fg ?? tokenColor(tok.kind) }}>{tok.text}</Text>
                    ))}
                  </Text>
                );
              })}
            </View>
          </View>
        </ScrollView>
      </ScrollView>
      </View>

      <View style={[styles.previewNote, { backgroundColor: colors.surface2 }]}>
        <Ionicons name="information-circle-outline" size={16} color={colors.textMuted} />
        <Text style={[typography.caption, { color: colors.textMuted, flex: 1 }]}>{t('filePreviewNote')}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  circleBtn: { width: 48, height: 48, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  pathText: { fontFamily: monoFont, fontSize: 12 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  controlsRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  segmented: { flexDirection: 'row', alignItems: 'center', height: 48, borderRadius: 24, paddingHorizontal: 4 },
  segBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  segValue: { minWidth: 46, textAlign: 'center', fontWeight: '700', fontSize: 13.5 },
  wrapPill: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 48, borderRadius: 24, paddingHorizontal: 16 },
  codeBox: { marginHorizontal: spacing.lg, marginBottom: spacing.md, borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  previewNote: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginHorizontal: spacing.lg, borderRadius: radius.xl, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  codeRow: { flexDirection: 'row' },
  gutter: { width: 52, borderRightWidth: 1, paddingTop: spacing.md, paddingBottom: spacing.md, backgroundColor: 'transparent' },
  gutterNo: { fontFamily: monoFont, fontSize: 12, lineHeight: LINE_H, textAlign: 'right', paddingRight: 10 },
  codeLines: { paddingTop: spacing.md, paddingBottom: spacing.md, paddingRight: spacing.lg, flex: 1 },
  codeLine: { fontFamily: monoFont, fontSize: 13, lineHeight: LINE_H, paddingLeft: spacing.md },
  separatorLine: { textAlign: 'center' },
});
