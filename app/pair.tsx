import React, { useState } from 'react';
import { Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGlobalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Clipboard from 'expo-clipboard';
import { Banner, GhostButton, LabeledField, PrimaryButton } from '../src/components/ui';
import { useTheme } from '../src/theme/useTheme';
import { radius, spacing, typography } from '../src/theme/tokens';
import { useT } from '../src/i18n/useT';
import { useStore } from '../src/store/useStore';
import { checkHealth, newDeviceId, pairDevice } from '../src/lib/connection';
import { gatewayBase, isPrivateOrTailnetHost, parsePairUri } from '../src/lib/protocol';

function PairForm({ initialHost, initialPort, initialCode }: { initialHost: string; initialPort: string; initialCode: string }) {
  const { colors } = useTheme();
  const t = useT();
  const router = useRouter();
  const deviceId = useStore((s) => s.deviceId);
  const setOnboarded = useStore((s) => s.setOnboarded);
  const addComputer = useStore((s) => s.addComputer);
  const enterDemo = useStore((s) => s.enterDemo);

  const [host, setHost] = useState(initialHost);
  const [port, setPort] = useState(initialPort);
  const [code, setCode] = useState(initialCode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  const secure = host.trim().toLowerCase().startsWith('https://');
  const cleanHost = host.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const portNum = Number(port) || 7643;
  const privateNet = secure || isPrivateOrTailnetHost(cleanHost.split(':')[0]);

  const applyTarget = (h: string, p: number, c: string) => { setHost(h); setPort(String(p)); setCode(c); setError(false); };

  const pasteLink = async () => {
    const clip = await Clipboard.getStringAsync();
    const parsed = clip ? parsePairUri(clip) : null;
    if (parsed) applyTarget(parsed.host, parsed.port, parsed.code);
    else Alert.alert(t('pastePairLink'), t('pairFailed'));
  };

  const startScan = async () => {
    if (Platform.OS === 'web') { Alert.alert(t('scanQr'), t('cameraPermission')); return; }
    if (!permission?.granted) {
      const r = await requestPermission();
      if (!r.granted) { Alert.alert(t('scanQr'), t('cameraPermission')); return; }
    }
    setScanning(true);
  };

  const onScanned = (raw: string) => {
    const parsed = parsePairUri(raw);
    setScanning(false);
    if (parsed) applyTarget(parsed.host, parsed.port, parsed.code);
    else setError(true);
  };

  const doPair = async () => {
    const digits = code.replace(/\D/g, '');
    if (!cleanHost || digits.length !== 6) { setError(true); return; }
    setBusy(true); setError(false);
    try {
      const base = gatewayBase(cleanHost, portNum, secure);
      const health = await checkHealth(base);
      const res = await pairDevice(base, digits, deviceId, `PocketCode · ${Platform.OS === 'android' ? 'Android' : Platform.OS}`);
      setOnboarded(true);
      await addComputer({
        id: newDeviceId(), name: res.server_name || cleanHost, host: cleanHost, port: portNum, secure,
        workingDir: res.working_dir ?? health.health?.working_dir, serverVersion: res.server_version,
      }, res.token);
      router.replace('/(tabs)');
    } catch {
      setError(true);
    } finally { setBusy(false); }
  };

  const demo = () => { setOnboarded(true); enterDemo(); router.replace('/(tabs)'); };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
      <View style={styles.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('back')} hitSlop={10} onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[typography.title, { color: colors.text }]}>{t('pairComputer')}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={[typography.body, { color: colors.textMuted }]}>{t('pairHint')}</Text>

        <View style={[styles.codeBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="qr-code-outline" size={20} color={colors.accent} />
          <Text style={[typography.bodySmall, { color: colors.textMuted, flex: 1 }]}>jcode://pair?host=…&amp;port=7643&amp;code=######</Text>
        </View>

        <LabeledField label={t('host')} value={host} onChangeText={setHost} autoCapitalize="none" autoCorrect={false} placeholder="100.x.x.x ou nome.ts.net" keyboardType="url" />
        <View style={styles.row}>
          <View style={{ width: 120 }}>
            <LabeledField label={t('port')} value={port} onChangeText={(v) => setPort(v.replace(/\D/g, '').slice(0, 5))} keyboardType="numeric" />
          </View>
          <View style={{ flex: 1 }}>
            <LabeledField label={t('code6')} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="numeric" placeholder="123456" />
          </View>
        </View>

        {error ? <Banner icon="alert-circle-outline" tone="danger" text={t('pairFailed')} /> : null}
        <Banner icon={privateNet ? 'lock-closed-outline' : 'warning-outline'} tone={privateNet ? 'success' : 'warn'} text={privateNet ? t('secureWarning') : t('insecureWarning')} />

        <GhostButton title={t('scanQr')} icon="camera-outline" onPress={() => void startScan()} />
        <GhostButton title={t('pastePairLink')} icon="clipboard-outline" onPress={() => void pasteLink()} />
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton title={t('pair')} icon="link-outline" loading={busy} disabled={busy} onPress={() => void doPair()} />
        <GhostButton title={t('demoExplore')} icon="sparkles-outline" onPress={demo} />
      </View>

      <Modal visible={scanning} animationType="slide" onRequestClose={() => setScanning(false)}>
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          <CameraView
            style={{ flex: 1 }} barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={({ data }) => onScanned(data)}
          />
          <View style={styles.scanOverlay}>
            <Text style={[typography.body, { color: '#fff', textAlign: 'center' }]}>{t('scanHint')}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={t('close')} onPress={() => setScanning(false)} style={styles.scanClose}>
              <Ionicons name="close" size={26} color="#fff" />
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, paddingBottom: spacing.sm },
  backBtn: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, gap: spacing.md },
  codeBox: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', borderWidth: 1, borderRadius: radius.md, padding: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  footer: { padding: spacing.lg, gap: spacing.sm },
  scanOverlay: { position: 'absolute', top: 56, left: 20, right: 20, alignItems: 'center', gap: spacing.md },
  scanClose: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
});

export default function PairScreen() {
  const params = useGlobalSearchParams<{ host?: string; port?: string; code?: string }>();
  const key = `${params.host ?? ''}|${params.port ?? ''}|${params.code ?? ''}`;
  return (
    <PairForm
      key={key}
      initialHost={params.host ?? ''}
      initialPort={params.port ?? '7643'}
      initialCode={params.code ?? ''}
    />
  );
}
