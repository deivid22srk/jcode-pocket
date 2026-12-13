import React, { useMemo } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { parseInline, parseMarkdown, tokenizeCode, type Inline } from '../lib/markdown';
import { useTheme } from '../theme/useTheme';
import { monoFont, radius, spacing } from '../theme/tokens';
import { useT } from '../i18n/useT';

function InlineText({ nodes, baseStyle }: { nodes: Inline[]; baseStyle?: object }) {
  const { colors } = useTheme();
  const render = (nodes: Inline[], keyPrefix: string): React.ReactNode[] =>
    nodes.map((n, i) => {
      const key = `${keyPrefix}-${i}`;
      if (n.kind === 'text') return <Text key={key}>{n.text}</Text>;
      if (n.kind === 'code') return <Text key={key} style={[styles.inlineCode, { color: colors.accent, backgroundColor: colors.surface2 }]}>{n.text}</Text>;
      if (n.kind === 'bold') return <Text key={key} style={{ fontWeight: '700' }}>{render(n.children, key)}</Text>;
      if (n.kind === 'italic') return <Text key={key} style={{ fontStyle: 'italic' }}>{render(n.children, key)}</Text>;
      return (
        <Text key={key} style={{ color: colors.accent, textDecorationLine: 'underline' }}
          onPress={() => { void Linking.openURL(n.href).catch(() => undefined); }} accessibilityRole="link">{n.text}</Text>
      );
    });
  return <Text style={[{ color: colors.text }, baseStyle ?? {}]}>{render(nodes, 'r')}</Text>;
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const { colors } = useTheme();
  const t = useT();
  const [copied, setCopied] = React.useState(false);
  const tokens = useMemo(() => tokenizeCode(code), [code]);
  const colorFor = (kind: string) =>
    kind === 'keyword' ? '#C792EA' : kind === 'string' ? '#7EE2B0' : kind === 'number' ? '#FFB84D' : kind === 'comment' ? '#66727F' : '#DCE4EC';
  return (
    <View style={[styles.codeBox, { backgroundColor: colors.codeBg, borderColor: colors.border }]}>
      <View style={styles.codeHead}>
        <Text style={[styles.lang, { color: '#C3CCD8' }]}>{lang || 'code'}</Text>
        <Pressable
          accessibilityRole="button" accessibilityLabel={t('copy')} style={styles.copyBtn}
          onPress={() => { void Clipboard.setStringAsync(code); setCopied(true); setTimeout(() => setCopied(false), 1400); }}
        >
          <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={15} color="#B8BDC7" />
          <Text style={[styles.copyTxt, { color: '#B8BDC7' }]}>{copied ? t('copied') : t('copy')}</Text>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Text style={styles.codeText}>
          {tokens.map((tok, j) => (
            <Text key={j} style={{ color: colorFor(tok.kind) }}>{tok.text}</Text>
          ))}
        </Text>
      </ScrollView>
    </View>
  );
}

function MarkdownViewInner({ text, compact }: { text: string; compact?: boolean }) {
  const { colors } = useTheme();
  const blocks = useMemo(() => parseMarkdown(text), [text]);
  return (
    <View style={{ gap: compact ? 6 : 10 }}>
      {blocks.map((b, i) => {
        if (b.kind === 'code') return <CodeBlock key={i} lang={b.lang} code={b.code} />;
        if (b.kind === 'hr') return <View key={i} style={[styles.hr, { backgroundColor: colors.borderStrong }]} />;
        if (b.kind === 'heading') {
          const size = b.level <= 1 ? 20 : b.level === 2 ? 18 : 16;
          return <InlineText key={i} nodes={b.children} baseStyle={{ fontSize: size, lineHeight: size + 6, fontWeight: '700' }} />;
        }
        if (b.kind === 'quote') return (
          <View key={i} style={[styles.quote, { borderColor: colors.accent }]}>
            <InlineText nodes={b.children} baseStyle={{ color: colors.textMuted, fontStyle: 'italic', fontSize: 15, lineHeight: 22 }} />
          </View>
        );
        if (b.kind === 'listItem') return (
          <View key={i} style={styles.listRow}>
            <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 15, lineHeight: 23 }}>{b.ordered ? `${b.index}.` : '•'}</Text>
            <InlineText nodes={b.children} baseStyle={{ fontSize: 15.5, lineHeight: 23, flex: 1 }} />
          </View>
        );
        if (b.kind === 'table') return (
          <ScrollView key={i} horizontal showsHorizontalScrollIndicator={false}>
            <View style={[styles.table, { borderColor: colors.border }]}>
              <View style={[styles.tr, { backgroundColor: colors.surface2 }]}>
                {b.headers.map((h, j) => <Text key={j} style={[styles.th, { color: colors.text }]}>{h}</Text>)}
              </View>
              {b.rows.map((row, r) => (
                <View key={r} style={[styles.tr, { borderColor: colors.border }]}>
                  {row.map((c, j) => <InlineText key={j} nodes={parseInline(c)} baseStyle={[styles.td, { color: colors.textMuted }]} />)}
                </View>
              ))}
            </View>
          </ScrollView>
        );
        return <InlineText key={i} nodes={b.children} baseStyle={{ fontSize: 15.5, lineHeight: 23.5 }} />;
      })}
    </View>
  );
}

export const MarkdownView = React.memo(MarkdownViewInner);

const styles = StyleSheet.create({
  inlineCode: { fontFamily: monoFont, fontSize: 13.5, paddingHorizontal: 4, borderRadius: 5, overflow: 'hidden' },
  codeBox: { borderRadius: radius.md, borderWidth: 1, overflow: 'hidden' },
  codeHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  lang: { fontFamily: monoFont, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  copyBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: 10 },
  copyTxt: { fontSize: 12.5, fontWeight: '600' },
  codeText: { fontFamily: monoFont, fontSize: 13, lineHeight: 19, padding: spacing.md, paddingTop: spacing.sm, flexShrink: 0, flexWrap: 'nowrap' },
  hr: { height: 1, marginVertical: 4 },
  quote: { borderLeftWidth: 3, paddingLeft: spacing.md },
  listRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  table: { borderWidth: 1, borderRadius: radius.sm, overflow: 'hidden' },
  tr: { flexDirection: 'row', borderBottomWidth: 1 },
  th: { fontSize: 13, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 7, minWidth: 110 },
  td: { fontSize: 13, paddingHorizontal: 10, paddingVertical: 7, minWidth: 110 },
});
