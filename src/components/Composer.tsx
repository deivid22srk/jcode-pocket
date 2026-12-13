import React, { useMemo, useRef, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../theme/useTheme';
import { radius, spacing } from '../theme/tokens';
import { useT } from '../i18n/useT';
import { tap } from './ui';
import { useStore, type Attachment } from '../store/useStore';
import { searchSlashCommands } from '../lib/slash';
import { SlashRow } from './SlashRow';

interface Props {
  processing: boolean;
  skills: string[];
  agentName?: string;
  onSend: (text: string, attachments: Attachment[], activeSkill: string | null) => void;
  onStop: () => void;
  onSlashCommand: (commandId: string) => void;
  onShellCommand?: (command: string) => void;
  modelName?: string | null;
  onModelPress?: () => void;
  onSlashOpenChange?: (open: boolean) => void;
  externalRedirectHint?: boolean;
  disabled?: boolean;
}

// Composer flutuante estilo Grok Bot/Cue: botão "+" em círculo separado à
// esquerda, campo pill branco com sombra e botão circular à direita
// (preto com seta quando há texto; quadrado quando está trabalhando).
export function Composer({ processing, skills, agentName, onSend, onStop, onSlashCommand, onShellCommand, modelName, onModelPress, onSlashOpenChange, externalRedirectHint, disabled }: Props) {
  const { colors } = useTheme();
  const t = useT();
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [activeSkill, setActiveSkill] = useState<string | null>(null);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const lang = useStore((st) => st.lang);
  const slashQuery = text.startsWith('/') ? text.slice(1) : null;
  React.useEffect(() => { onSlashOpenChange?.(slashQuery != null); }, [slashQuery]);
  const slashItems = useMemo(
    () => (slashQuery == null ? [] : searchSlashCommands(slashQuery, lang).slice(0, 7)),
    [slashQuery, lang],
  );
  const slashSkills = useMemo(() => {
    if (slashQuery == null) return [];
    const q = slashQuery.toLowerCase();
    return skills.filter((sk) => !q || sk.toLowerCase().includes(q)).slice(0, 4);
  }, [slashQuery, skills]);

  const applyAssets = (assets: ImagePicker.ImagePickerAsset[]) => {
    const wasFull = attachments.length >= 6;
    const next: Attachment[] = [];
    for (const asset of assets) {
      if (!asset.base64) continue;
      // ~3/4 do base64 é o tamanho real; teto espelha o jphone (3,5 MB).
      if (asset.base64.length * 0.75 > 3.5 * 1024 * 1024) { Alert.alert(t('attachPhoto'), t('photoTooLarge')); continue; }
      next.push({ uri: asset.uri, mediaType: asset.mimeType ?? 'image/jpeg', base64: asset.base64 });
    }
    setAttachments((prev) => [...prev, ...next].slice(0, 6));
    if (wasFull || attachments.length + next.length > 6) Alert.alert(t('attachPhoto'), t('maxAttachments'));
  };

  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert(t('attachPhoto'), t('cameraPermission')); return; }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85, base64: true, allowsMultipleSelection: true, selectionLimit: 6 });
    if (!res.canceled) applyAssets(res.assets);
  };

  const pickCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { Alert.alert(t('attachPhoto'), t('cameraPermission')); return; }
    const res = await ImagePicker.launchCameraAsync({ quality: 0.85, base64: true });
    if (!res.canceled) applyAssets(res.assets);
  };

  const pickAttach = () => {
    Alert.alert(t('attachPhoto'), undefined, [
      { text: t('photoLibrary'), onPress: () => void pickPhoto() },
      { text: t('camera'), onPress: () => void pickCamera() },
      { text: t('cancel'), style: 'cancel' },
    ]);
  };

  const canSend = !disabled && (text.trim().length > 0 || attachments.length > 0);
  const send = () => {
    if (!canSend) return;
    tap();
    // Prefixo `!` = shell direto na sessão (input_shell), igual a TUI.
    const trimmed = text.trim();
    if (trimmed.startsWith('!') && trimmed.length > 1 && onShellCommand) {
      onShellCommand(trimmed.slice(1).trim());
      setText(''); setAttachments([]);
      return;
    }
    let body = text.trim();
    if (!body) body = attachments.length > 1 ? 'Veja as imagens anexadas.' : 'Veja a imagem anexada.';
    onSend(body, attachments, activeSkill);
    setText(''); setAttachments([]); setActiveSkill(null);
  };

  const placeholder = disabled ? `${t('offline')} — ${t('reconnecting').replace(/[.\u2026]+$/, '')}…` : agentName ? `${t('messageToAgent')} ${agentName}…` : t('messagePlaceholder');
  const shadow = { shadowColor: colors.shadow, shadowOffset: { width: 0, height: 4 }, shadowOpacity: colors.bg === '#FFFFFF' ? 0.12 : 0.35, shadowRadius: 14, elevation: 6 };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} pointerEvents="box-none">
      {slashQuery != null && (slashItems.length || slashSkills.length) ? (
        <View style={[styles.slashBox, { backgroundColor: colors.bgElevated, borderColor: colors.border }, shadow]}>
          <Text style={[styles.slashHead, { color: colors.textFaint }]}>{t('slashCommands')}</Text>
          <ScrollView style={{ maxHeight: 348 }} contentContainerStyle={{ paddingBottom: spacing.sm }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {slashItems.map((item) => (
            <SlashRow
              key={item.id} def={item} lang={lang}
              onPress={() => {
                tap();
                if (item.id === 'attach') void pickPhoto();
                else onSlashCommand(item.id);
                setText('');
                inputRef.current?.focus();
              }}
            />
          ))}
          {slashSkills.length ? (
            <>
              {slashSkills.map((sk) => (
                <Pressable
                  key={sk} accessibilityRole="button" accessibilityLabel={sk} style={styles.slashItem}
                  onPress={() => { tap(); setActiveSkill(sk); setText(''); inputRef.current?.focus(); }}
                >
                  <Text style={[styles.slashName, { color: colors.text }]}>/{sk}</Text>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={{ color: colors.text, fontSize: 14.5, fontWeight: '600' }}>{t('skills')}</Text>
                    <Text numberOfLines={1} style={{ color: colors.textMuted, fontSize: 12.5 }}>{lang === 'pt' ? 'Ativa esta skill ao enviar' : 'Activates this skill on send'}</Text>
                  </View>
                </Pressable>
              ))}
            </>
          ) : null}
          </ScrollView>
        </View>
      ) : null}

      {processing && !externalRedirectHint ? (
        <View style={[styles.redirectHint, { backgroundColor: colors.surface2 }]}>
          <Ionicons name="information-circle-outline" size={15} color={colors.textMuted} />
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

      <View style={[styles.card, { backgroundColor: colors.bgElevated, borderColor: colors.border }, shadow]}>
        <TextInput editable={!disabled}
          ref={inputRef} value={text} onChangeText={setText} multiline accessibilityLabel={t('messagePlaceholder')}
          placeholder={placeholder} placeholderTextColor={colors.textFaint}
          style={[styles.input, { color: colors.text }]}
          onSubmitEditing={send} blurOnSubmit={false}
        />
        <View style={styles.cardRow}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('attachPhoto')} onPress={pickAttach} style={styles.plusBtn}>
            <Ionicons name="add" size={26} color={colors.text} />
          </Pressable>
          {modelName ? (
            <Pressable
              accessibilityRole="button" accessibilityLabel={modelName.replace(/^[^/]+\//, '')} onPress={onModelPress}
              style={[styles.modelChip, { backgroundColor: colors.surface2 }]}
            >
              <Ionicons name="cube-outline" size={14} color={colors.textMuted} />
              <Text numberOfLines={1} style={[styles.modelChipText, { color: colors.text }]}>{modelName.replace(/^[^/]+\//, '')}</Text>
              <Ionicons name="chevron-down" size={13} color={colors.textMuted} />
            </Pressable>
          ) : null}
          <View style={{ flex: 1 }} />
          {processing && slashQuery == null ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t('stop')} onPress={() => { tap(); onStop(); }} style={[styles.stopBtn, { backgroundColor: colors.text }]}>
              <Ionicons name="square" size={13} color={colors.bg} />
              <Text style={{ color: colors.bg, fontWeight: '700', fontSize: 13.5 }}>{t('stop')}</Text>
            </Pressable>
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel={t('send')} disabled={!canSend} onPress={send}
              style={[styles.sendBtn, { backgroundColor: canSend ? colors.text : colors.surface2, opacity: disabled ? 0.4 : 1 }]}>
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
  slashItem: { flexDirection: 'row', gap: spacing.md, alignItems: 'center', minHeight: 50, paddingHorizontal: spacing.sm, borderRadius: radius.md },
  slashName: { fontFamily: 'monospace', fontWeight: '700', fontSize: 13.5, minWidth: 92 },
  redirectHint: { flexDirection: 'row', gap: 7, alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: 9, marginHorizontal: spacing.lg, marginBottom: spacing.sm, borderRadius: radius.pill },
  attachRow: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, flexWrap: 'wrap' },
  thumbWrap: { position: 'relative' },
  thumb: { width: 56, height: 56, borderRadius: 14 },
  thumbX: { position: 'absolute', top: -6, right: -6, width: 21, height: 21, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  skillRow: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  skillChip: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 12, minHeight: 32 },
  card: { marginHorizontal: spacing.lg, borderWidth: 1, borderRadius: 26, paddingHorizontal: 14, paddingTop: 4, paddingBottom: 8 },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48 },
  plusBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  modelChip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: radius.pill, paddingHorizontal: 11, minHeight: 36, maxWidth: 208 },
  modelChipText: { fontSize: 11.5, fontWeight: '600', fontFamily: 'monospace' },
  input: { fontSize: 16, lineHeight: 22, maxHeight: 118, paddingTop: 10, paddingBottom: 4, outlineWidth: 0 },
  sendBtn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  stopBtn: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 48, borderRadius: 24, paddingHorizontal: 16 },
});
