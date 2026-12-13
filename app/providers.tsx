import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, Chip, GhostButton, LabeledField, PrimaryButton, SectionTitle, SwitchRow } from '../src/components/ui';
import { useTheme } from '../src/theme/useTheme';
import { monoFont, radius, spacing, typography } from '../src/theme/tokens';
import { useT } from '../src/i18n/useT';
import { useStore } from '../src/store/useStore';
import { PROVIDER_PRESETS, providerTomlPreview, validateProviderForm, type ProviderForm, type ProviderFormErrors } from '../src/lib/providers';

// Tela de provedores do fork PocketCode do jcode: adiciona um perfil
// OpenAI-compatível no servidor via request `provider_configure` (validado
// e persistido no config.toml pelo próprio jcode). A chave em si nunca
// trafega — só o nome da variável de ambiente que a contém no servidor.
function FieldError({ msg }: { msg?: string }) {
  const { colors } = useTheme();
  if (!msg) return null;
  return <Text style={[typography.caption, { color: colors.danger, marginTop: 4 }]}>{msg}</Text>;
}

export default function ProvidersScreen() {
  const { colors } = useTheme();
  const t = useT();
  const router = useRouter();
  const lang = useStore((s) => s.lang);
  const demo = useStore((s) => s.demo);
  const chat = useStore((s) => s.chat);
  const providerResult = useStore((s) => s.providerResult);
  const configureProvider = useStore((s) => s.configureProvider);
  const setRoute = useStore((s) => s.setRoute);
  const switchSession = useStore((s) => s.switchSession);
  const clearProviderResult = useStore((s) => s.clearProviderResult);

  const [form, setForm] = useState<ProviderForm>({
    name: '', baseUrl: '', model: '', apiKey: '', apiKeyEnv: '', contextWindow: '',
    supportsReasoning: false, modelCatalog: true, makeDefault: true,
  });
  const [errors, setErrors] = useState<ProviderFormErrors>({});
  const [presetId, setPresetId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<ProviderForm | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (patch: Partial<ProviderForm>) => setForm((f) => ({ ...f, ...patch }));

  const applyPreset = (id: string) => {
    const preset = PROVIDER_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setPresetId(id);
    set({ name: preset.name, baseUrl: preset.baseUrl, model: preset.model, apiKeyEnv: preset.apiKeyEnv, apiKey: '' });
  };

  const submit = () => {
    const errs = validateProviderForm(form, lang);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    clearProviderResult();
    setSubmitted(form);
    setSubmitting(true);
    configureProvider(form);
    set({ apiKey: '' }); // a chave sai do estado da tela assim que é enviada
    setTimeout(() => setSubmitting(false), 20000);
  };

  const useSubmittedModel = () => {
    if (!submitted) return;
    const name = submitted.name.trim();
    setRoute({
      model: submitted.model.trim(),
      provider: name,
      api_method: `openai-compatible:${name}`,
      available: true,
      detail: '',
    });
    router.push('/chat');
  };

  const configuredGroups = useMemo(() => {
    const map = new Map<string, { provider: string; apiMethod: string; models: string[] }>();
    for (const r of chat.modelRoutes) {
      const key = `${r.provider}|${r.api_method ?? ''}`;
      const g = map.get(key) ?? { provider: r.provider, apiMethod: r.api_method ?? '', models: [] };
      g.models.push(r.model);
      map.set(key, g);
    }
    return [...map.values()];
  }, [chat.modelRoutes]);


  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top']}>
      <View style={styles.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('back')} hitSlop={8} onPress={() => router.back()} style={[styles.circleBtn, { backgroundColor: colors.surface2 }]}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[typography.title, { color: colors.text, fontSize: 23 }]}>{t('providers')}</Text>
          <Text numberOfLines={1} style={[typography.caption, { color: colors.textMuted }]}>{t('providersSubtitle')}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {demo ? <Banner icon="flask-outline" tone="info" compact text={t('demoBanner')} /> : null}

        {providerResult ? (
          <View style={[styles.successCard, { backgroundColor: colors.surface2 }]}>
            <Ionicons name="checkmark-circle" size={22} color={colors.success} />
            <View style={{ flex: 1, gap: spacing.sm }}>
              <Text style={[typography.body, { color: colors.text, fontWeight: '700', fontSize: 15.5 }]}>{t('providerSaved')}: {providerResult.name}</Text>
              <Text style={[typography.bodySmall, { color: colors.textMuted }]}>{providerResult.message}</Text>
              <View style={styles.successActions}>
                <PrimaryButton title={t('useThisProvider')} icon="chatbubble-outline" onPress={useSubmittedModel} style={{ minHeight: 48 }} />
                <GhostButton title={t('newChat')} icon="add" onPress={() => { switchSession(null); router.push('/chat'); }} style={{ minHeight: 48 }} />
              </View>
            </View>
          </View>
        ) : null}

        <SectionTitle>{t('presets')}</SectionTitle>
        <View style={styles.presetRow}>
          {PROVIDER_PRESETS.map((p) => (
            <Chip key={p.id} label={p.label} selected={presetId === p.id} colors={colors} onPress={() => applyPreset(p.id)} />
          ))}
        </View>
        {presetId ? (
          <Text style={[typography.caption, { color: colors.textFaint }]}>
            {PROVIDER_PRESETS.find((p) => p.id === presetId)?.hint}
          </Text>
        ) : null}

        <SectionTitle>{t('addProvider')}</SectionTitle>
        <View style={{ gap: spacing.md }}>
          <View>
            <LabeledField label={t('providerName')} value={form.name} onChangeText={(v) => set({ name: v })} autoCapitalize="none" autoCorrect={false} placeholder="nvidia" />
            <FieldError msg={errors.name} />
          </View>
          <View>
            <LabeledField label={t('baseUrl')} value={form.baseUrl} onChangeText={(v) => set({ baseUrl: v })} autoCapitalize="none" autoCorrect={false} placeholder="https://integrate.api.nvidia.com/v1" keyboardType="url" />
            <FieldError msg={errors.baseUrl} />
          </View>
          <View>
            <LabeledField label={t('defaultModel')} value={form.model} onChangeText={(v) => set({ model: v })} autoCapitalize="none" autoCorrect={false} placeholder="minimaxai/minimax-m3.1-flash" />
            <FieldError msg={errors.model} />
          </View>
          <View>
            <LabeledField label={t('apiKey')} value={form.apiKey} onChangeText={(v) => set({ apiKey: v })} autoCapitalize="none" autoCorrect={false} secureTextEntry placeholder="sk-…" />
            <FieldError msg={errors.apiKey} />
          </View>
          <View>
            <LabeledField label={t('apiKeyEnv')} value={form.apiKeyEnv} onChangeText={(v) => set({ apiKeyEnv: v })} autoCapitalize="characters" autoCorrect={false} placeholder="NVIDIA_API_KEY" />
            <FieldError msg={errors.apiKeyEnv} />
          </View>
          <View>
            <LabeledField label={t('contextWindowOpt')} value={form.contextWindow} onChangeText={(v) => set({ contextWindow: v.replace(/\D/g, '') })} keyboardType="numeric" placeholder="204800" />
            <FieldError msg={errors.contextWindow} />
          </View>
        </View>

        <View style={[styles.toggles, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <SwitchRow icon="bulb-outline" title={t('supportsReasoning')} value={form.supportsReasoning} onValueChange={(v) => set({ supportsReasoning: v })} />
          <SwitchRow icon="list-outline" title={t('modelCatalog')} value={form.modelCatalog} onValueChange={(v) => set({ modelCatalog: v })} />
          <SwitchRow icon="star-outline" title={t('makeDefault')} value={form.makeDefault} onValueChange={(v) => set({ makeDefault: v })} />
        </View>

        <Banner icon="key-outline" tone="info" text={t('providerKeyHint')} />

        <SectionTitle>{t('previewToml')}</SectionTitle>
        <View style={[styles.previewBox, { backgroundColor: colors.codeBg }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Text style={[styles.preview, { color: '#DCE4EC' }]}>{providerTomlPreview(form)}</Text>
          </ScrollView>
        </View>

        <SectionTitle>{t('currentProviders')}</SectionTitle>
        {configuredGroups.length ? configuredGroups.map((g) => {
          const inUse = g.models.includes(chat.model ?? '');
          return (
            <View key={`${g.provider}|${g.apiMethod}`} style={[styles.rowCard, { backgroundColor: colors.surface }]}>
              <View style={[styles.rowIcon, { backgroundColor: colors.surface2 }]}>
                <Ionicons name="server-outline" size={20} color={colors.text} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={[typography.body, { color: colors.text, fontWeight: '600', fontSize: 15.5 }]}>{g.provider}</Text>
                <Text numberOfLines={1} style={[styles.monoMuted, { color: colors.textFaint }]}>{[g.apiMethod, `${g.models.length} ${g.models.length === 1 ? (lang === 'pt' ? 'modelo' : 'model') : (lang === 'pt' ? 'modelos' : 'models')}`].filter(Boolean).join(' · ')}</Text>
              </View>
              {inUse ? <Chip label={t('inUse')} selected colors={colors} /> : null}
            </View>
          );
        }) : (
          <Text style={[typography.bodySmall, { color: colors.textMuted }]}>—</Text>
        )}
        <View style={{ height: spacing.xl }} />
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: colors.border, backgroundColor: colors.bg }]}>
        <PrimaryButton
          title={t('saveProvider')} icon="server-outline" loading={submitting && !providerResult}
          disabled={submitting && !providerResult} onPress={submit} style={{ minHeight: 52 }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  circleBtn: { width: 48, height: 48, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: spacing.lg, paddingBottom: 104, gap: spacing.md },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  toggles: { borderWidth: 1, borderRadius: radius.xl, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, marginTop: spacing.md },
  previewBox: { borderRadius: radius.lg, overflow: 'hidden' },
  preview: { fontFamily: monoFont, fontSize: 12.5, lineHeight: 18, padding: spacing.lg, flexShrink: 0 },
  successCard: { flexDirection: 'row', gap: spacing.md, borderRadius: radius.xl, padding: spacing.lg },
  successActions: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  rowCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radius.lg, padding: spacing.md, minHeight: 64 },
  rowIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  monoMuted: { fontFamily: monoFont, fontSize: 12 },
});
