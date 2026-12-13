# PocketCode — o jcode no seu bolso

App Android (React Native + Expo, TypeScript strict) para controlar o agente
**jcode** que roda no seu computador — chat com streaming, cartões de
ferramenta, diffs, sessões, vários agentes/swarm, modelos, skills e MCP —
sem terminal.

> **Nome escolhido** a partir de três propostas: *PocketCode* ✅ · *jcode pocket* ·
> *Lume mobile*. Identidade própria (gradiente aurora + prompt geométrico),
> **sem** copiar código, ícones ou identidade do OpenBot (PolyForm Noncommercial);
> ele foi apenas referência de UX, como o visual de apps estilo “chat com agente”.

## Como usar

1. No computador, ative o gateway em `~/.jcode/config.toml`:

   ```toml
   [gateway]
   enabled = true
   port = 7643
   bind_addr = "IP_DO_TAILSCALE"
   ```

   Reinicie o jcode e rode `jcode pair` (mostra QR `jcode://pair?host=…&port=7643&code=######`, código válido por 5 min).
2. No app: **Começar → Parear computador** → escaneie o QR ou digite
   host/porta/código. O token fica no SecureStore do aparelho.
3. Converse. `Parar` cancela, digitar durante o turno redireciona
   (`soft_interrupt`), `/` abre o cardápio de comandos reais do gateway.

**Segurança:** `ws://` sem TLS só na sua rede privada/Tailscale — nunca exponha
a 7643 à internet. Com `tailscale serve` use `https://…` (vira `wss://`).
Detalhes em [docs/PROTOCOL.md](docs/PROTOCOL.md).

## Desenvolver

```bash
npm ci
npm run check          # typecheck + lint + testes (Jest)
npm start              # Expo (Android/iOS/web)
npm run mock           # gateway simulado em http://127.0.0.1:7643 (código 123456)
```

Sem computador pareado, use **“Explorar com dados simulados”** na tela inicial:
a UI roda sobre o mesmo reducer do modo real, com banner “Simulação” visível.
Para testar contra o mock: pareie manualmente com host `127.0.0.1`, código
`123456` (no emulador Android, `10.0.2.2` aponta para o host).

## APK (GitHub Actions)

Push na `main`, tag `v*` ou disparo manual rodam
[`.github/workflows/build-apk.yml`](.github/workflows/build-apk.yml):
lint/typecheck/testes → `expo prebuild` → Gradle. Gera sempre
**`assembleRelease` arm64-v8a** (bundle JS embutido — APK debug exigiria o
Metro rodando e abre com “Unable to load script” no aparelho). Com os secrets
`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`,
`ANDROID_STORE_PASSWORD` usa a sua keystore; sem eles, assina com uma
**keystore efêmera gerada no CI** (instalável, mas a assinatura muda a cada
build — desinstale a anterior antes de instalar a próxima). Artefato
`pocketcode-apk`; em tags, anexa à Release.

## Documentação

- [docs/PROTOCOL.md](docs/PROTOCOL.md) — protocolo extraído do Rust (tipos, gotchas, limitações)
- [docs/FEATURES.md](docs/FEATURES.md) — matriz recurso × gateway × tela × status (nada de botão falso)
- [docs/screenshots/](docs/screenshots/) — capturas da UI web (dados simulados), rotuladas

## Estado honesto (Etapas)

- [x] 1. Análise: `docs/PROTOCOL.md` + `docs/FEATURES.md`
- [x] 2. Design system + telas com dados simulados (`docs/screenshots/etapa-2/`)
- [x] 3. Pareamento/conexão (QR/código, SecureStore, reconexão com backoff)
- [x] 4. Chat streaming + ferramentas + diffs + fila/redirecionar/parar
- [x] 5. Sessões, agentes/swarm e modelos
- [x] 6. Extras (fotos, notificações locais, PT/EN, temas) + workflow de APK
- [x] Conversa completa com um **jcode real** (v1.7.0) + modelo real via NVIDIA
      (`minimax-m3.1-flash`) — pelo protocolo e pela UI web ([detalhes](docs/screenshots/etapa-6-e2e-real/README.md))
- [ ] Teste em emulador/aparelho Android com o APK do Actions
      (este ambiente não tem Android SDK/emulador; ver pendências na matriz)

## Créditos e licença

- Motor/protocolo: [jcode](https://github.com/1jehuang/jcode) — MIT, © Jeremy Huang.
- Cliente web de referência do protocolo: [jphone](https://github.com/frenki1004/jphone) — MIT, © Frane Andrić.
- Referência de UX (só inspiração, sem código/identidade): [OpenBot](https://github.com/nightly-labs/openbot) — PolyForm Noncommercial.

Este app é MIT (ver [LICENSE](LICENSE)). Nenhum segredo fica no repositório:
tokens de pareamento vivem só no SecureStore do aparelho.
