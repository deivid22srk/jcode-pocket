import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chip, EmptyState } from '../src/components/ui';
import { useTheme } from '../src/theme/useTheme';
import { monoFont, spacing, typography } from '../src/theme/tokens';
import { useT } from '../src/i18n/useT';
import { useStore } from '../src/store/useStore';
import { fileContentText, viewerLines } from '../src/lib/diff';
import { tokenizeCode } from '../src/lib/markdown';

const LINE_H = 21;

export default function FileViewerScreen() {
  const { colors } = useTheme();
  const t = useT();
  const router = useRouter();
  const file = useStore((s) => s.selectedFile);
  const [copied, setCopied] = useState(false);

  const lines = useMemo(() => (file ? viewerLines(file) : []), [file]);
  // Arquivo criado/reescrito: o diff é o conteúdo integral — mostrar o código
  // puro, sem o prefixo '+' de cada linha.
  const allAdded = file ? file.diff.every((l) => l.t === '+' || l.t === '@') : false;
  const content = useMemo(() => (file ? fileContentText(file) : ''), [file]);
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
        <Chip label={file.status} icon="document-text-outline" colors={colors} />
        <Chip label={`+${file.added} −${file.removed}`} icon="git-branch-outline" colors={colors} />
        <Chip label={file.toolName} icon="code-slash-outline" colors={colors} />
      </View>

      <ScrollView style={[styles.codeScroll, { backgroundColor: colors.codeBg, borderColor: colors.border }]} showsVerticalScrollIndicator={false}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.codeRow}>
            <View style={[styles.gutter, { borderRightColor: colors.border }]}>
              {lines.map((l, i) => (
                <Text key={i} style={[styles.gutterNo, { color: l.t === '@' ? colors.textFaint : colors.textFaint }]}>{l.no ?? '···'}</Text>
              ))}
            </View>
            <View style={styles.codeLines}>
              {lines.map((l, i) => {
                if (l.t === '@') {
                  return (
                    <Text key={i} numberOfLines={1} style={[styles.codeLine, styles.separatorLine, { color: colors.textFaint, backgroundColor: colors.surface2 }]}>···</Text>
                  );
                }
                const bg = l.t === '+' ? colors.diffAddBg : l.t === '-' ? colors.diffDelBg : undefined;
                const fg = l.t === '+' ? colors.diffAddText : l.t === '-' ? colors.diffDelText : undefined;
                return (
                  <Text key={i} numberOfLines={1} style={[styles.codeLine, bg ? { backgroundColor: bg } : null]}>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  circleBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  pathText: { fontFamily: monoFont, fontSize: 12 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  codeScroll: { flex: 1, marginHorizontal: spacing.lg, marginBottom: spacing.lg, borderRadius: 20, borderWidth: 1 },
  codeRow: { flexDirection: 'row', minHeight: '100%' },
  gutter: { width: 52, borderRightWidth: 1, paddingTop: spacing.md, paddingBottom: spacing.md, backgroundColor: 'transparent' },
  gutterNo: { fontFamily: monoFont, fontSize: 12, lineHeight: LINE_H, textAlign: 'right', paddingRight: 10 },
  codeLines: { paddingTop: spacing.md, paddingBottom: spacing.md, paddingRight: spacing.lg, flex: 1 },
  codeLine: { fontFamily: monoFont, fontSize: 13, lineHeight: LINE_H, paddingLeft: spacing.md },
  separatorLine: { textAlign: 'center' },
});
