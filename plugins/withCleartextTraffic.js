// PocketCode precisa falar ws:// (sem TLS) com o gateway do jcode na LAN /
// Tailscale do usuário — caso de uso central do app, com aviso explícito na
// tela de pareamento para hosts públicos. Sem isto, o Android (targetSdk
// 28+) bloqueia fetch/WebSocket em claro e o pareamento em rede local falha
// silenciosamente (o erro chegava como "código expirado").
const { withAndroidManifest } = require('@expo/config-plugins');

module.exports = function withCleartextTraffic(config) {
  return withAndroidManifest(config, (cfg) => {
    const application = cfg.modResults.manifest.application?.[0];
    if (application) {
      application.$['android:usesCleartextTraffic'] = 'true';
    }
    return cfg;
  });
};
