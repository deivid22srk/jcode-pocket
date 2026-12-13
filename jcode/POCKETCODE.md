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

### 3. `jcode serve` de um comando só + `JCODE_PASSWORD` como código de pareamento

Objetivo: instalar/rodar/parear sem editar `config.toml` na mão —
o equivalente ao `JCODE_PASSWORD=123456 opencode serve --port 4097`.

```bash
JCODE_PASSWORD='uma-senha-forte' jcode serve --port 7643
```

| Peça | Onde |
|---|---|
| Opções `--port`/`--bind`/`--password` no `Serve` existente (sem nova variante — spawns internos `--temporary-server` não passam as opções e ficam intactos) | `src/cli/args.rs` |
| `apply_pocketcode_serve_options`: define `JCODE_PASSWORD` no processo e persiste `[gateway]` (só quando alguma opção PocketCode é passada); imprime `ws://host:porta/ws` + como parear, **sem** exibir a senha | `src/cli/dispatch.rs` |
| `Config::set_gateway_config(port, bind)` — read-modify-write via `load_for_update` + `save`, retorna (porta, bind) efetivos | `crates/jcode-base/src/config/config_file.rs` |
| `validate_code` aceita `JCODE_PASSWORD` (trim) como código persistente, sem consumir códigos únicos nem expirar; teste unitário em `gateway::registry::tests` | `crates/jcode-base/src/gateway/registry.rs` |

No app, o campo de código de pareamento aceita a senha como digitada (texto
livre até 64 caracteres, enviado sem remover não-dígitos em
`src/lib/connection.ts`; validação ≥6 caracteres em `app/pair.tsx`).
Sem `JCODE_PASSWORD`, `jcode pair` (6 dígitos, 5 min) continua funcionando
exatamente como no upstream.

### 4. `list_dir` — seletor de pastas no servidor

Request `ListDir { id, path }` → evento `DirListing { id, path, entries, error? }`
com **subpastas** do host (sem arquivos, sem ocultos, ordem alfabética, máx. 200;
`~` expande para `$HOME`, vazio/relativo resolve contra o cwd do servidor).
Handler em `crates/jcode-app-core/src/server/dir_listing.rs` (com testes);
o app usa na tela **Sessões → Escolher pasta** (folha com navegação e
“Usar esta pasta”), eliminando a digitação do caminho absoluto. Como todo
request stateful, exige o `Subscribe` da sessão (fluxo normal do app).

### Fora do upstream por design

- Nenhuma alteração de protocolo além dos dois variants de `provider_configure`.
- Os artefatos de build (`target/`) não são versionados.

## Build

```bash
cd jcode
cargo build --release --bin jcode
# binário: target/release/jcode

# Um comando só (foreground, Ctrl+C para) — persiste [gateway] no config:
JCODE_PASSWORD='uma-senha-forte' ./target/release/jcode serve --port 7643

# Alternativas do upstream (daemon em background / código de 6 dígitos):
./target/release/jcode server start   # gateway na porta do config (7643)
./target/release/jcode pair           # código/QR para o PocketCode
```

## Instalação rápida (Linux / Termux) e deploy (Railway)

- **Linux:** `scripts/install-jcode.sh` na raiz do repo PocketCode baixa o
  tarball `jcode-linux-<arch>.tar.gz` da Release mais recente (workflow
  `build-jcode.yml`, tags `jcode-v*`) para `~/.local/bin` e cai para build
  do fonte se a release ainda não existir.
- **Termux:** o binário glibc não roda direto — o instalador imprime o
  caminho via `proot-distro` (recomendado) ou `--source` (compila no Termux).
- **Railway:** Root Directory `jcode` + Builder **Dockerfile** com
  `Dockerfile.pocketcode` (build multi-stage; `CMD` usa `${PORT:-7643}`).
  Defina `JCODE_PASSWORD` e as env vars dos provedores (ex.:
  `NVIDIA_API_KEY`) no serviço e monte um volume em `/data`
  (`JCODE_HOME=/data/.jcode` já vem na imagem). No app: host = domínio
  público do serviço, porta `443`, código = valor de `JCODE_PASSWORD`.

Depois é só parear pelo PocketCode e adicionar provedores pela interface.
