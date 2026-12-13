# Etapa 7 — Fork do jcode + provedores pela interface (teste real)

Validação de ponta a ponta do suporte a provedores gerenciados pelo app,
contra o **fork PocketCode do jcode** (pasta `jcode/` deste repo, upstream
`67932a8` + request `provider_configure`) e a **API real da NVIDIA**
(modelo `minimaxai/minimax-m3.1-flash`, chave só via env do servidor).

## Fluxo executado

1. Servidor do fork iniciado com `config.toml` limpo (só gateway).
2. App pareado por código de 6 dígitos.
3. Tela **Provedores** → preset **NVIDIA NIM** → formulário preenchido
   (`nvidia`, `https://integrate.api.nvidia.com/v1`,
   `minimaxai/minimax-m3.1-flash`, env `NVIDIA_API_KEY`, padrão ligado).
4. **Salvar e aplicar** → request `provider_configure` → evento
   `provider_configured` → banner “Provedor configurado: nvidia”.
   O `config.toml` do servidor passou a conter `[providers.nvidia]`
   (conferido no disco).
5. **Usar este modelo** (`set_route`) → nova conversa → modelo responde
   `FORK_PROVIDER_OK`.

## Capturas

| Arquivo | Mostra |
|---|---|
| `01-providers-form-real.png` | Formulário de provedor com preset NVIDIA preenchido |
| `02-providers-saved-real.png` | Confirmação do servidor + ações (Usar este modelo / Nova conversa) |
| `03-chat-fork-real.png` | Chat com o modelo recém-configurado respondendo pelo fork |

Testes automatizados do fork: `cargo test -p jcode-app-core provider_configure`
(3 testes de validação/construção do perfil).

## Chave digitada na interface (2026-12-13)

Segunda rodada: o formulário ganhou o campo **Chave de API** (mascarado).
A chave é enviada via `provider_configure.api_key`, persistida pelo fork no
`config.toml` do servidor (conferido: `api_key` presente, 70 chars, sem
env) e o chat respondeu com o marcador `FORK_APIKEY_OK` usando somente ela
(`04-providers-apikey-form-real.png`, `05-…-saved-real.png`,
`06-chat-apikey-real.png`).

Preset **OpenCode Zen** (`https://opencode.ai/zen/v1`, modelo
`muse-ember-1.1-free`): o catálogo responde sem chave e há modelos free,
mas o chat sem chave bateu no limite free deste IP (HTTP 429
`FreeUsageLimitError`). Com a chave grátis do console
(opencode.ai/auth) no campo de chave, o fluxo é o mesmo dos demais
provedores, dentro do limite diário free.
