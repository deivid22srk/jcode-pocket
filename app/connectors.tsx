import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, Chip, GhostButton, LabeledField, PrimaryButton, SectionTitle, SwitchRow } from '../src/components/ui';
import { useTheme } from '../src/theme/useTheme';
import { monoFont, radius, spacing, typography } from '../src/theme/tokens';
import { useT } from '../src/i18n/useT';
import { useStore, type ConnectorDesk, type ConnectorWire } from '../src/store/useStore';

// Conectores MCP gerenciados pela interface: o app envia a configuração para
// o servidor do jcode (mcp_configure), que persiste em ~/.jcode/mcp.json.
// Segredos digitados (token/env) trafegam só na conexão pareada, ficam só
// no arquivo do servidor e nunca voltam em eventos — a lista local guarda
// apenas nome/transporte/alvo. O estado "conectado" vem da lista real de
// servidores MCP da sessão (chat.mcpServers).

type Transport = 'http' | 'stdio';

interface Preset {
  id: string;
  label: string;
  hintKey?: 'githubHint' | 'gdriveHint';
  apply: (set: (patch: Partial<FormState>) => void) => void;
}

interface FormState {
  name: string;
  transport: Transport;
  url: string;
  token: string;
  command: string;
  args: string;
  envText: string;
  enabled: boolean;
}

const EMPTY: FormState = {
  name: '', transport: 'http', url: '', token: '', command: '', args: '', envText: '', enabled: true,
};

function FieldError({ msg }: { msg?: string }) {
  const { colors } = useTheme();
  if (!msg) return null;
  return <Text style={[typography.caption, { color: colors.danger, marginTop: 4 }]}>{msg}</Text>;
}

export default function ConnectorsScreen() {
  const { colors } = useTheme();
  const t = useT();
  const router = useRouter();
  const lang = useStore((s) => s.lang);
  const demo = useStore((s) => s.demo);
  const chat = useStore((s) => s.chat);
  const connectors = useStore((s) => s.connectors);
  const connectorResult = useStore((s) => s.connectorResult);
  const saveConnector = useStore((s) => s.saveConnector);
  const removeConnector = useStore((s) => s.removeConnector);
  const toggleConnector = useStore((s) => s.toggleConnector);

  const [form, setForm] = useState<FormState>({ ...EMPTY });
  const [presetId, setPresetId] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ name?: string; target?: string }>({});

  const set = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));

  const presets: Preset[] = [
    {
      id: 'github', label: 'GitHub', hintKey: 'githubHint',
      apply: (patch) => patch({ name: 'github', transport: 'http', url: 'https://api.githubcopilot.com/mcp/', token: '', envText: '', command: '', args: '' }),
    },
    {
      id: 'gdrive', label: 'Google Drive', hintKey: 'gdriveHint',
      apply: (patch) => patch({
        name: 'gdrive', transport: 'stdio', command: 'npx',
        args: '-y @modelcontextprotocol/server-gdrive',
        envText: 'GOOGLE_CREDENTIALS=/caminho/credentials.json\nGOOGLE_TOKEN_PATH=/caminho/token.json',
        token: '', url: '',
      }),
    },
    {
      id: 'generic', label: t('genericPreset'),
      apply: (patch) => patch({ ...EMPTY, transport: 'http' }),
    },
  ];

  const envObj = useMemo(() => {
    const out: Record<string, string> = {};
    for (const line of form.envText.split('\n')) {
      const eq = line.indexOf('=');
      if (eq > 0) out[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
    }
    return out;
  }, [form.envText]);

  const argsArr = useMemo(
    () => form.args.trim().split(/\s+/).filter(Boolean),
    [form.args],
  );

  const preview = useMemo(() => {
    const name = form.name.trim().toLowerCase() || 'nome';
    const entry: Record<string, unknown> = {};
    if (form.transport === 'http') {
      entry.type = 'http';
      entry.url = form.url.trim() || 'https://…';
      if (form.token.trim()) entry.headers = { Authorization: 'Bearer •••' };
    } else {
      entry.command = form.command.trim() || '…';
      if (argsArr.length) entry.args = argsArr;
      const envKeys = Object.keys(envObj);
      if (envKeys.length) entry.env = Object.fromEntries(envKeys.map((k) => [k, '•••']));
    }
    if (!form.enabled) entry.enabled = false;
    return JSON.stringify({ [name]: entry }, null, 2);
  }, [form, envObj, argsArr]);

  const submit = () => {
    const name = form.name.trim().toLowerCase();
    const errs: { name?: string; target?: string } = {};
    if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(name)) errs.name = t('connectorNameInvalid');
    if (form.transport === 'http' && !/^https?:\/\//.test(form.url.trim())) errs.target = t('connectorTargetInvalid');
    if (form.transport === 'stdio' && !form.command.trim()) errs.target = t('connectorTargetInvalid');
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const desk: ConnectorDesk = {
      name,
      presetId: presetId ?? 'generic',
      kind: form.transport,
      target: form.transport === 'http' ? form.url.trim() : form.command.trim(),
      enabled: form.enabled,
    };
    const wire: ConnectorWire = form.transport === 'http'
      ? {
          url: form.url.trim(), transport: 'http', enabled: form.enabled,
          ...(form.token.trim() ? { headers: { Authorization: `Bearer ${form.token.trim()}` } } : {}),
        }
      : {
          command: form.command.trim(), args: argsArr,
          ...(Object.keys(envObj).length ? { env: envObj } : {}),
          enabled: form.enabled,
        };
    saveConnector(desk, wire);
    set({ token: '' });
  };

  const connectedNames = useMemo(() => new Set(chat.mcpServers), [chat.mcpServers]);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top']}>
      <View style={styles.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('back')} hitSlop={8} onPress={() => router.back()} style={[styles.circleBtn, { backgroundColor: colors.surface2 }]}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[typography.title, { color: colors.text, fontSize: 23 }]}>{t('connectors')}</Text>
          <Text numberOfLines={1} style={[typography.caption, { color: colors.textMuted }]}>{t('connectorsSubtitle')}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {demo ? <Banner icon="flask-outline" tone="info" compact text={t('demoBanner')} /> : null}
        {connectorResult ? (
          <Banner icon="checkmark-circle-outline" tone="success" text={`${connectorResult.name}: ${connectorResult.message}`} />
        ) : null}

        <SectionTitle>{t('currentConnectors')}</SectionTitle>
        {connectors.length ? connectors.map((c) => {
          const connected = connectedNames.has(c.name);
          const status = !c.enabled ? t('deactivatedStatus') : connected ? t('connectedStatus') : t('configuredStatus');
          return (
            <View key={c.name} style={[styles.rowCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.rowIcon, { backgroundColor: colors.surface2 }]}>
                <Ionicons name="extension-puzzle-outline" size={20} color={colors.text} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={[typography.body, { color: colors.text, fontWeight: '600', fontSize: 15.5 }]}>{c.name}</Text>
                <Text numberOfLines={1} style={[styles.monoMuted, { color: colors.textFaint }]}>{c.kind === 'http' ? 'HTTP' : 'stdio'} · {c.target}</Text>
                <View style={styles.statusRow}>
                  <View style={[styles.statusDot, { backgroundColor: !c.enabled ? colors.textFaint : connected ? colors.success : colors.warn }]} />
                  <Text style={[typography.caption, { color: colors.textMuted }]}>{status}</Text>
                </View>
              </View>
              <View style={styles.rowActions}>
                <GhostButton
                  title={c.enabled ? t('deactivateC') : t('activateC')}
                  icon={c.enabled ? 'pause-circle-outline' : 'play-circle-outline'}
                  onPress={() => toggleConnector(c.name, !c.enabled)}
                  style={{ minHeight: 48 }}
                />
                <Pressable
                  accessibilityRole="button" accessibilityLabel={`${t('removeConnector')} ${c.name}`}
                  hitSlop={8}
                  onPress={() => Alert.alert(t('removeConnector'), c.name, [
                    { text: t('cancel'), style: 'cancel' },
                    { text: t('removeConnector'), style: 'destructive', onPress: () => removeConnector(c.name) },
                  ])}
                  style={styles.removeBtn}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </Pressable>
              </View>
            </View>
          );
        }) : (
          <Text style={[typography.bodySmall, { color: colors.textMuted }]}>{t('noConnectors')}</Text>
        )}

        <SectionTitle>{t('addProvider')}</SectionTitle>
        <View style={styles.presetRow}>
          {presets.map((p) => (
            <Chip key={p.id} label={p.label} selected={presetId === p.id} colors={colors} onPress={() => { setPresetId(p.id); p.apply(set); }} />
          ))}
        </View>
        {presetId && presets.find((p) => p.id === presetId)?.hintKey ? (
          <Text style={[typography.caption, { color: colors.textFaint }]}>
            {t(presets.find((p) => p.id === presetId)?.hintKey as 'githubHint' | 'gdriveHint')}
          </Text>
        ) : null}

        <View style={{ gap: spacing.md }}>
          <View>
            <LabeledField label={t('connectorName')} value={form.name} onChangeText={(v) => set({ name: v })} autoCapitalize="none" autoCorrect={false} placeholder="github" />
            <FieldError msg={errors.name} />
          </View>

          <View style={styles.row}>
            <Chip label={t('remoteTransport')} selected={form.transport === 'http'} colors={colors} onPress={() => set({ transport: 'http' })} style={styles.transportChip} />
            <Chip label={t('localTransport')} selected={form.transport === 'stdio'} colors={colors} onPress={() => set({ transport: 'stdio' })} style={styles.transportChip} />
          </View>

          {form.transport === 'http' ? (
            <View style={{ gap: spacing.md }}>
              <View>
                <LabeledField label={t('commandUrl')} value={form.url} onChangeText={(v) => set({ url: v })} autoCapitalize="none" autoCorrect={false} placeholder="https://…" keyboardType="url" />
                <FieldError msg={errors.target} />
              </View>
              <LabeledField label={t('accessToken')} value={form.token} onChangeText={(v) => set({ token: v })} autoCapitalize="none" autoCorrect={false} secureTextEntry placeholder="••••••••" />
            </View>
          ) : (
            <View style={{ gap: spacing.md }}>
              <View>
                <LabeledField label={t('commandLabel')} value={form.command} onChangeText={(v) => set({ command: v })} autoCapitalize="none" autoCorrect={false} placeholder="npx" />
                <FieldError msg={errors.target} />
              </View>
              <LabeledField label={t('argsLabel')} value={form.args} onChangeText={(v) => set({ args: v })} autoCapitalize="none" autoCorrect={false} placeholder="-y @modelcontextprotocol/server-gdrive" />
              <LabeledField
                label={t('envVars')} value={form.envText} onChangeText={(v) => set({ envText: v })}
                autoCapitalize="none" autoCorrect={false} multiline textAlignVertical="top"
                placeholder={'CHAVE=valor'} style={{ minHeight: 84, textAlignVertical: 'top' }}
              />
            </View>
          )}

          <View style={[styles.toggles, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <SwitchRow icon="power-outline" title={lang === 'pt' ? 'Ativado' : 'Enabled'} value={form.enabled} onValueChange={(v) => set({ enabled: v })} />
          </View>
        </View>

        <SectionTitle>{lang === 'pt' ? 'Prévia (redigida)' : 'Preview (redacted)'}</SectionTitle>
        <View style={[styles.previewBox, { backgroundColor: colors.codeBg }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Text style={[styles.preview, { color: '#DCE4EC' }]}>{preview}</Text>
          </ScrollView>
        </View>
        <View style={{ height: spacing.xl }} />
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: colors.border, backgroundColor: colors.bg }]}>
        <PrimaryButton title={t('saveConnector')} icon="extension-puzzle-outline" onPress={submit} style={{ minHeight: 52 }} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  circleBtn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: spacing.lg, paddingBottom: 104, gap: spacing.md },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  transportChip: { minHeight: 48, justifyContent: 'center' },
  toggles: { borderWidth: 1, borderRadius: radius.xl, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  previewBox: { borderRadius: radius.lg, overflow: 'hidden' },
  preview: { fontFamily: monoFont, fontSize: 12.5, lineHeight: 18, padding: spacing.lg, flexShrink: 0 },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  rowCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderRadius: radius.xl, padding: spacing.md },
  rowIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  monoMuted: { fontFamily: monoFont, fontSize: 12 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  rowActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  removeBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
