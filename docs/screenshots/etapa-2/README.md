# Screenshots — Etapa 2 (simulação)

Capturas **reais da UI rodando** (build web do Expo via `npx expo export --platform web`,
Chromium headless, viewport 412×915 @2x), navegando no **modo demonstração**
(dados simulados locais, com banner “Simulação”).

Direção visual: branco/preto/cinza, blobs coloridos originais para agentes,
barra inferior flutuante e bolhas de conversa — inspirado em Grok Bot/Cue/OpenBot.

Não são mockups nem screenshots de Android: este ambiente não tem SDK/emulador
Android. O APK Android é gerado pelo GitHub Actions
(`.github/workflows/build-apk.yml`) e ainda precisa ser instalado/testado num
aparelho ou emulador. Nenhuma destas imagens veio de um `jcode` real.

| Arquivo | Tela |
|---|---|
| `00-pair.png` | Pareamento (QR/código) |
| `01-onboarding.png` | Onboarding |
| `02-home-demo.png` | Início (agentes) |
| `03-chat-demo.png` | Chat (streaming simulado, cartão de ferramenta, chip de diff) |
| `04-tool-diff.png` | Detalhe da ferramenta + diff |
| `05-sessions-demo.png` | Sessões |
| `06-agents-demo.png` | Agentes / swarm |
| `07-models-demo.png` | Modelos |
| `08-settings-demo.png` | Ajustes |
| `09-home-dark-demo.png` | Início no tema escuro |
