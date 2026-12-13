import React, { useMemo, useRef, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../theme/useTheme';
import { radius, spacing } from '../theme/tokens';
import { useT } from '../i18n/useT';
import { tap } from './ui';
import type { Attachment } from '../store/useStore';

export type SlashAction = 'compact' | 'clear' | 'memory' | 'clone' | 'skill';

interface Props {
  processing: boolean;
  skills: string[];
  agentName?: string;
  onSend: (text: string, attachments: Attachment[], activeSkill: string | null) => void;
  onStop: () => void;
  onSlash: (action: SlashAction, skill?: string) => void;
}

// Composer flutuante estilo Grok Bot/Cue: botão "+" em círculo separado à
// esquerda, campo pill branco com sombra e botão circular à direita
// (preto com seta quando há texto; quadrado quando está trabalhando).
export function Composer({ processing, skills, agentName, onSend, onStop, onSlash }: Props) {
  const { colors } = useTheme();
  const t = useT();
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [activeSkill, setActiveSkill] = useState<string | null>(null);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const slashQuery = text.startsWith('/') ? text.slice(1).toLowerCase() : null;
  const slashItems = useMemo(() => {
    if (slashQuery == null) return [];
    const items: { id: string; label: string; hint: string; action: SlashAction; skill?: string }[] = [
      { id: 'compact', label: t('compactContext'), hint: 'compact', action: 'compact' },
      { id: 'clear', label: t('clearConversation'), hint: 'clear', action: 'clear' },
      { id: 'memory', label: t('extractMemory'), hint: 'memória', action: 'memory' },
      { id: 'clone', label: t('cloneSession'), hint: 'split', action: 'clone' },
      ...skills.map((s) => ({ id: `skill:${s}`, label: s, hint: 'skill', action: 'skill' as const, skill: s })),
    ];
    return slashQuery ? items.filter((i) => i.label.toLowerCase().includes(slashQuery) || i.hint.includes(slashQuery)) : items;
  }, [slashQuery, skills, t]);

  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert(t('attachPhoto'), t('cameraPermission')); return; }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85, base64: true, allowsMultipleSelection: true, selectionLimit: 6 });
    if (res.canceled) return;
    const wasFull = attachments.length >= 6;
    const next: Attachment[] = [];
    for (const asset of res.assets) {
      if (!asset.base64) continue;
      // ~3/4 do base64 é o tamanho real; teto espelha o jphone (3,5 MB).
      if (asset.base64.length * 0.75 > 3.5 * 1024 * 1024) { Alert.alert(t('attachPhoto'), t('photoTooLarge')); continue; }
      next.push({ uri: asset.uri, mediaType: asset.mimeType ?? 'image/jpeg', base64: asset.base64 });
    }
    setAttachments((prev) => [...prev, ...next].slice(0, 6));
    if (wasFull || attachments.length + next.length > 6) Alert.alert(t('attachPhoto'), t('maxAttachments'));
  };

  const canSend = text.trim().length > 0 || attachments.length > 0;
  const send = () => {
    if (!canSend) return;
    tap();
    let body = text.trim();
    if (!body) body = attachments.length > 1 ? 'Veja as imagens anexadas.' : 'Veja a imagem anexada.';
    onSend(body, attachments, activeSkill);
    setText(''); setAttachments([]); setActiveSkill(null);
  };

  const placeholder = agentName ? `${t('messageToAgent')} ${agentName}…` : t('messagePlaceholder');
  const shadow = { shadowColor: colors.shadow, shadowOffset: { width: 0, height: 4 }, shadowOpacity: colors.bg === '#FFFFFF' ? 0.12 : 0.35, shadowRadius: 14, elevation: 6 };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} pointerEvents="box-none">
      {slashQuery != null && slashItems.length ? (
        <View style={[styles.slashBox, { backgroundColor: colors.bgElevated, borderColor: colors.border }, shadow]}>
          <Text style={[styles.slashHead, { color: colors.textFaint }]}>{t('slashCommands')}</Text>
          {slashItems.map((item) => (
            <Pressable
              key={item.id} accessibilityRole="button" accessibilityLabel={item.label} style={styles.slashItem}
              onPress={() => {
                tap();
                if (item.action === 'skill' && item.skill) { setActiveSkill(item.skill); setText(''); }
                else { onSlash(item.action); setText(''); }
                inputRef.current?.focus();
              }}
            >
              <Text style={{ color: colors.text, fontFamily: 'monospace', fontWeight: '700', fontSize: 13.5 }}>{item.action === 'skill' ? `/${item.skill}` : `/${item.hint}`}</Text>
              <Text style={{ color: colors.textMuted, fontSize: 14.5, fontWeight: '600' }}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {processing ? (
        <View style={[styles.redirectHint, { backgroundColor: colors.surface2 }]}>
          <Ionicons name="radio-outline" size={15} color={colors.warn} />
          <Text style={{ color: colors.textMuted, fontSize: 12.5, flex: 1 }}>{t('redirectHint')}</Text>
        </View>
      ) : null}

      {attachments.length ? (
        <View style={styles.attachRow}>
          {attachments.map((a, i) => (
            <View key={`${a.uri}-${i}`} style={styles.thumbWrap}>
              <Image source={{ uri: a.uri }} style={styles.thumb} accessibilityLabel={t('attachPhoto')} />
              <Pressable
                accessibilityRole="button" accessibilityLabel={t('removeAttachment')} hitSlop={10}
                onPress={() => setAttachments((prev) => prev.filter((_, j) => j !== i))}
                style={[styles.thumbX, { backgroundColor: colors.danger }]}
              ><Ionicons name="close" size={13} color="#fff" /></Pressable>
            </View>
          ))}
        </View>
      ) : null}

      {activeSkill ? (
        <View style={styles.skillRow}>
          <View style={[styles.skillChip, { backgroundColor: colors.surface2 }]}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>skill: {activeSkill}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={t('removeAttachment')} onPress={() => setActiveSkill(null)} hitSlop={10}>
              <Ionicons name="close" size={14} color={colors.textMuted} />
            </Pressable>
          </View>
        </View>
      ) : null}

      <View style={styles.barRow}>
        <Pressable
          accessibilityRole="button" accessibilityLabel={t('attachPhoto')} onPress={() => void pickPhoto()}
          style={[styles.plusBtn, { backgroundColor: colors.bgElevated, borderColor: colors.border }, shadow]}
        >
          <Ionicons name="add" size={26} color={colors.text} />
        </Pressable>

        <View style={[styles.pill, { backgroundColor: colors.bgElevated, borderColor: colors.border }, shadow]}>
          <TextInput
            ref={inputRef} value={text} onChangeText={setText} multiline accessibilityLabel={t('messagePlaceholder')}
            placeholder={placeholder} placeholderTextColor={colors.textFaint}
            style={[styles.input, { color: colors.text }]}
            onSubmitEditing={send} blurOnSubmit={false}
          />
          {processing ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t('stop')} onPress={() => { tap(); onStop(); }} style={[styles.sendBtn, { backgroundColor: colors.text }]}>
              <Ionicons name="square" size={15} color={colors.bg} />
            </Pressable>
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel={t('send')} disabled={!canSend} onPress={send}
              style={[styles.sendBtn, { backgroundColor: canSend ? colors.text : colors.surface2 }]}>
              <Ionicons name="arrow-up" size={20} color={canSend ? colors.bg : colors.textFaint} />
            </Pressable>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  slashBox: { borderWidth: 1, borderRadius: radius.xl, padding: spacing.sm, marginHorizontal: spacing.lg, marginBottom: spacing.sm, gap: 2 },
  slashHead: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', paddingHorizontal: spacing.sm, paddingVertical: 5 },
  slashItem: { flexDirection: 'row', gap: spacing.md, alignItems: 'center', minHeight: 46, paddingHorizontal: spacing.sm, borderRadius: radius.md },
  redirectHint: { flexDirection: 'row', gap: 7, alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: 9, marginHorizontal: spacing.lg, marginBottom: spacing.sm, borderRadius: radius.pill },
  attachRow: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, flexWrap: 'wrap' },
  thumbWrap: { position: 'relative' },
  thumb: { width: 56, height: 56, borderRadius: 14 },
  thumbX: { position: 'absolute', top: -6, right: -6, width: 21, height: 21, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  skillRow: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  skillChip: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 12, minHeight: 32 },
  barRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, paddingHorizontal: spacing.lg },
  plusBtn: { width: 50, height: 50, borderRadius: 25, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 1 },
  pill: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, borderWidth: 1, borderRadius: 27, paddingLeft: 19, paddingRight: 6, paddingVertical: 6, minHeight: 54 },
  input: { flex: 1, fontSize: 16, lineHeight: 21, maxHeight: 118, paddingTop: 10, paddingBottom: 10, outlineWidth: 0 },
  sendBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
});
