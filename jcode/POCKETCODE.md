# Fork PocketCode do jcode

Este diretório contém o **código-fonte completo do jcode** com modificações
próprias do PocketCode para dar suporte de primeira classe à interface
mobile. O upstream é [1jehuang/jcode](https://github.com/1jehuang/jcode)
(commit `67932a8`), licenciado sob MIT (ver `LICENSE` neste diretório —
créditos a Jeremy Huang e colaboradores mantidos).

## Modificações PocketCode (sobre o upstream)

### 1. `provider_configure` — provedores gerenciados pela interface

Novo request do gateway para **criar/atualizar um perfil de provedor
OpenAI-compatível** e, opcionalmente, torná-lo padrão. Antes, isso só era
possível editando `config.toml` no host ou via CLI interativa.

| Peça | Onde |
|---|---|
| `Request::ProviderConfigure { id, name, base_url, model, api_key_env?, api_key?, context_window?, supports_reasoning_effort?, model_catalog?, make_default? }` | `crates/jcode-protocol/src/wire.rs` |
| `ServerEvent::ProviderConfigured { id, name, message }` | `crates/jcode-protocol/src/wire/events.rs` |
| Match exaustivo do novo variant | `crates/jcode-protocol/src/lib.rs` (`request_id`) |
| Validação + construção do perfil (`NamedProviderConfig`) | `crates/jcode-app-core/src/server/provider_configure.rs` (novo, com testes) |
| Handler no server | `crates/jcode-app-core/src/server/client_lifecycle.rs` |
| Persistência (`Config::set_named_provider`: insere em `[providers.<name>]` e opcionalmente ajusta `[provider].default_provider/default_model`, via `load_for_update` + `save`) | `crates/jcode-base/src/config/config_file.rs` |

Regras de validação (testadas):
- `name`: slug `[a-z0-9][a-z0-9_-]{0,63}`
- `base_url`: `http://`/`https://` com host, sem espaços/aspas
- `model`: id não-vazio, sem espaços
- `api_key_env`: `UPPER_SNAKE_CASE` opcional — a chave pode viver só na
  variável do servidor (ex.: Railway Variables, `~/.jcode/*.env`)
- `api_key`: opcional — chave digitada pelo usuário na interface; trafega
  apenas dentro da conexão pareada, é persistida no `config.toml` do
  servidor (`api_key =`, como em qualquer perfil nomeado) e **nunca** é
  devolvida em eventos/logs; o app nem pré-visualiza o valor (só `•••`)
- `context_window`: ausente ou inteiro positivo

Fluxo no app: tela **Provedores** (presets NVIDIA/OpenAI/OpenRouter/DeepSeek/
Groq/Ollama ou formulário livre) → `provider_configure` → evento
`provider_configured` → botão “Usar este modelo” (`set_route`) → conversa
com o modelo novo. Validado ponta a ponta contra a API real da NVIDIA
(screenshots em `../docs/screenshots/etapa-7-fork-providers/`).

### 2. Credenciais OAuth embutidas removidas (Gemini/Antigravity)

As constantes públicas de OAuth client do upstream (`gemini.rs`,
`antigravity.rs`) foram esvaziadas neste fork para o repositório poder ser
publicado sem violar a proteção de push do GitHub. Os fluxos continuam
funcionando definindo no ambiente do servidor:

- Gemini: `GEMINI_CLIENT_ID` / `GEMINI_CLIENT_SECRET`
- Antigravity: `JCODE_ANTIGRAVITY_CLIENT_ID` / `JCODE_ANTIGRAVITY_CLIENT_SECRET`

(os helpers `*_client_id()`/`*_client_secret()` do upstream já leem essas
variáveis antes do fallback.)

### Fora do upstream por design

- Nenhuma alteração de protocolo além dos dois variants acima.
- Os artefatos de build (`target/`) não são versionados.

## Build

```bash
cd jcode
cargo build --release --bin jcode
# binário: target/release/jcode
./target/release/jcode server start   # gateway na porta do config (7643)
./target/release/jcode pair           # código/QR para o PocketCode
```

## Deploy (ex.: Railway)

Aponte o serviço para buildar a partir desta pasta `jcode/` (Dockerfile do
serviço deve rodar `cargo build --release --bin jcode` e executar
`jcode serve`/entrypoint equivalente ao do deploy atual), defina as env
vars dos provedores que for usar (ex.: `NVIDIA_API_KEY`) e mantenha
`JCODE_HOME` num volume persistente (`/data/.jcode`). O `config.toml`
inicial só precisa do gateway:

```toml
[gateway]
enabled = true
port = 7643
bind_addr = "0.0.0.0"
```

Depois é só parear pelo PocketCode e adicionar provedores pela interface.
