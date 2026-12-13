# Protocolo do gateway do jcode — extraído do código Rust

> Fonte da verdade: `jcode` (MIT, © 2025 Jeremy Huang), refs conferidas em
> `crates/jcode-protocol/src/wire.rs` (Request), `crates/jcode-protocol/src/wire/events.rs`
> (ServerEvent), `crates/jcode-base/src/gateway.rs` (HTTP/WS), `gateway/auth.rs`,
> `gateway/control.rs` (pareamento) e `crates/jcode-gateway-types/src/lib.rs`.
> Cliente de referência do protocolo: `jphone` (MIT, © 2026 Frane Andrić).
> Nenhuma mensagem foi inventada: abaixo só entram tipos que existem no Rust.
> O que está como *pendente* não tem botão na UI.

## Transporte

| Item | Valor |
|---|---|
| Porta padrão | `7643` (`DEFAULT_PORT` em `gateway.rs`) |
| HTTP | `GET /health`, `POST /pair`, `OPTIONS` (CORS) |
| WebSocket | `/ws` — upgrade valida o token **antes** do handshake (401 se revogado) |
| Formato no WS | JSON; servidor aceita com ou sem `\n` final por mensagem; nós enviamos JSON + `\n` |
| Auth WS | `Authorization: Bearer <token>` preferencial; `?token=` aceito (legado, loga aviso no servidor). O cliente móvel usa `?token=` porque WebSocket no React Native/ browser não define headers de forma portável — ver *Limitações* |
| Token | 64 caracteres hex (`is_valid_hex_token`). Gerado pelo servidor no `/pair` |
| Keepalive | servidor manda Ping WS a cada 20s; cliente manda `{type:"ping"}` a cada 25s |

Config no computador (`~/.jcode/config.toml`):

```toml
[gateway]
enabled = true
port = 7643
bind_addr = "IP_DO_TAILSCALE"
```

### Provedor OpenAI-compatível (validado no teste real)

Para usar um endpoint compatível (ex.: NVIDIA NIM), no mesmo `config.toml`:

```toml
[provider]
default_provider = "nvidia"   # ATENÇÃO: é o ID do perfil, não "openai-compatible:nvidia"
default_model = "minimaxai/minimax-m3.1-flash"

[providers.nvidia]
type = "openai-compatible"
base_url = "https://integrate.api.nvidia.com/v1"
api_key_env = "NVIDIA_API_KEY"   # só o NOME da variável; segredo nunca no arquivo
default_model = "minimaxai/minimax-m3.1-flash"
supports_reasoning_effort = false

[[providers.nvidia.models]]
id = "minimaxai/minimax-m3.1-flash"
```

> Descoberta do e2e (jcode v1.7.0): `default_provider = "openai-compatible:nvidia"`
> é ignorado (log `Unknown default_provider ...`) e a sessão cai no fallback
> de provedores. Com o id puro (`"nvidia"`), o `history` volta como
> `provider_name: "NVIDIA NIM"` e o modelo configurado. Ver
> `docs/screenshots/etapa-6-e2e-real/`.

> **Segurança:** `ws://`/`http://` sem TLS **só** em rede privada (Tailscale/LAN).
> Nunca exponha a 7643 na internet. Com `tailscale serve` o acesso vira
> `https://…:7643` / `wss://` dentro da tailnet — o app aceita host `https://` e
> deriva `wss://`. A tela de pareamento mostra esse aviso.

## Pareamento

No computador: `jcode pair` (ou `/remote pair` no TUI) gera código de 6 dígitos
válido por 5 min e QR com o URI

```
jcode://pair?host=<host>&port=<port>&code=<6 dígitos>
```

(`PairingInvite.uri`, `gateway/control.rs`). O QR do `jphone`
(`http://…/#pair=HOST:PORT:CODE`) também é aceito na colagem manual, por
compatibilidade.

`POST /pair` — corpo e resposta reais do Rust:

```jsonc
// requisição
{ "code": "123456", "device_id": "<uuid do aparelho>", "device_name": "PocketCode · <modelo>",
  "apns_token": null /* opcional; só faz sentido com push do servidor; omitimos */ }
// resposta 200
{ "token": "<64 hex>", "server_name": "jcode", "server_version": "…", "working_dir": "/abs/path" }
// erro 401
{ "error": "Invalid or expired pairing code" }
```

`GET /health` → `{ status:"ok", version, gateway:true, working_dir:"/abs/path" }`.

## Requisições usadas pelo app (tag `type`, campo `id: u64` em todas)

De `Request` em `wire.rs` — subconjunto que a UI realmente envia:

| `type` | Campos além de `id` | Uso na UI |
|---|---|---|
| `subscribe` | `working_dir` (absoluto, ver gotchas), `target_session_id`, `allow_session_takeover`, `client_has_local_history`, `client_instance_id`, `continue_on_disconnect:true`, `client_name` | conectar / retomar / trocar de sessão |
| `get_history` | — | transcript + metadados (modelos, sessões, skills, MCP) |
| `state` | — | “turno ainda rodando?” após reconectar |
| `ping` | — | keepalive |
| `message` | `content`, `images?: [mediaType, base64][]`, `active_skill?` | enviar |
| `soft_interrupt` | `content`, `urgent?`, `client_id?`, `images?` | redirecionar / enfileirar durante o turno |
| `cancel_soft_interrupts` | `client_ids?` | cancelar fila |
| `cancel` | — | parar |
| `set_model` | `model` | seletor de modelo (legado, aceito pelo servidor) |
| `rename_session` | `title: string \| null` | renomear sessão |
| `get_todos` | — | card de plano |
| `compact` | — | ação de `/compact` |
| `clear` | — | ação de `/clear` (com confirmação) |
| `split` | — | clonar sessão (resposta `split_response`) |
| `trigger_memory_extraction` | — | “Extrair memória agora” |
| `account_usage` | — | estado de uso/login dos provedores |
| `comm_list` | `session_id` | lista de agentes (`comm_members`) |
| `comm_list_swarms` | `session_id` | swarms (`comm_swarms`) |
| `comm_message` | `from_session`, `message`, `to_session?`, `tldr?` | mensagem entre agentes |
| `comm_spawn` | `session_id`, `initial_message?`, `label?`, `model?`, `effort?` | novo agente no swarm |

O app também usa `runtime_command` (comandos executados pelo runtime do
servidor, nunca como prompt ao modelo — extraído de
`jcode-harness-api/src/runtime_commands.rs`):

| `command` | args | Resultado |
|---|---|---|
| `skills` / `context` / `info` / `cache` | `[]` (status) | evento `runtime_command_result` |
| `usage` / `auth` / `subscription` / `telemetry` | `[]` | idem |
| `memory` | `[]` status · `[extract]` · `[on\|off\|toggle]` | idem |
| `swarm` / `autoreview` / `autojudge` | `[]` status · `[on\|off\|toggle]` | idem |
| `transport` | `[]` · `[auto\|https\|websocket]` | idem |
| `fast` | `[]` alterna · `[on\|ultra\|off\|flex\|auto\|status]` | idem |
| `premium` | `[]` status · `[normal\|one\|zero\|toggle-*]` (só Copilot) | idem |
| `agents` | `[]` status · `[role, model\|default]` | idem |
| `subagent_model` | `[]` · `[model\|default]` | idem |
| `remote` | `[status\|pair\|on\|off\|help\|revoke <alvo>]` | idem |
| `overnight` | `[status\|log\|review\|cancel\|help]` ou `[duração, missão…]` | idem |
| `productivity` / `initiatives` / `provider_test_coverage` | `[]` | idem |
| `review` / `judge` | `[foco…]` (opcional) — spawna sessão one-shot | idem |
| `logout` | `[provedor, "confirm"]` (exige confirmação explícita) | idem |
| `refresh_model_list` / `continue` | `[]` | idem |
| `server_reload` | `[]` (preserva estado; força bruta não exposta) | idem + `reloading` |

E `input_shell {command}` (executa `!cmd` na sessão; resposta em
`input_shell_result` — mesmo timeout de ~1,5s do `stdin_request` documentado
nos gotchas para comandos interativos; comandos rápidos como `git status`
funcionam). O resultado de `runtime_command`/`input_shell` é renderizado no
chat como mensagem Markdown do sistema (`runtime_command_result.message`).

Demais variantes do enum (debug, applets, voz, `stdin_response`, troca de
conta, `set_route` estruturado…) não são enviadas por este app — ver FEATURES.md.

## Eventos recebidos (tag `type`) — subconjunto tratado

De `ServerEvent` em `wire/events.rs`: `session`, `history`, `state`,
`session_renamed`, `model_changed`, `available_models_updated`, `tokens`,
`connection_phase`, `status_detail`, `reasoning_delta`, `reasoning_done`,
`text_delta`, `text_replace`, `text_suffix_replace`, `text_done`, `tool_start`,
`tool_input`, `tool_exec`, `tool_done`, `message_end`, `soft_interrupt_injected`,
`soft_interrupts_cancelled`, `peer_user_message`, `compaction`,
`provider_guardrail`, `turn_stopped`, `interrupted`, `notification`,
`error`, `done`, `pong`, `todos`, `account_usage`, `mcp_ready`, `mcp_status`,
`memory_activity`, `memory_injected`, `context_message_added`,
`session_close_requested`, `comm_members`, `comm_swarms`, `split_response`,
`compact_result`, `tool_call`, `agent_models_changed`.

`history` traz (entre outros): `session_id`, `messages[]`, `provider_name`,
`provider_model`, `available_models[]`, `available_model_routes[]`,
`mcp_servers[]`, `skills[]`, `total_tokens:[in,out]`, `all_sessions[]`,
`server_name`, `server_version`, `reasoning_effort`, `display_title` (campo
extra tolerado), `provider_oauth_account_label`, `messages_base_count`,
`was_interrupted`. `messages[]` segue `HistoryMessage` (jcode-protocol):
`{role, content, tool_calls?, tool_data?{id,name,input,output,error,intent}}`.

## Gotchas confirmados no código/jphone (tratados no reducer/cliente)

1. **`subscribe` exige `working_dir` absoluto.** O gateway publica o cwd do
   servidor em `/health` e `/pair` (`default_client_working_dir`); o app ecoa
   esse valor — nunca inventa um caminho local do celular.
2. **`done` confirma qualquer requisição** (subscribe, get_history, message…).
   O cliente guarda `id → type` das requisições enviadas e só encerra o turno
   no `done` cujo id corresponde ao `message` ativo (ou a turno de outro
   cliente, sem id nosso). Idem para `error` de requisição lateral (rename,
   set_model) — não pode matar o streaming.
3. **Após reconectar**, reenviar `subscribe` (com `target_session_id` +
   takeover + `client_has_local_history`), `get_history` e `state` para saber
   se há turno em andamento em vez de presumir “terminou”.
4. **Trocar de sessão = fechar o socket e reassinar** (um socket = uma sessão
   anexada). `subscribe` em socket já anexado não troca o alvo de forma confiável.
5. **401 silencioso no browser**: fechar antes de abrir 2× rápido + `/health`
   OK ⇒ token revogado ⇒ parar de reconectar e voltar ao pareamento.
6. **`stdin_request` é ignorado de propósito**: o servidor fecha o stdin do
   comando em ~1,5s sem resposta; não dá para responder pelo celular. Pendente.
7. **Diffs não vêm do servidor**: são derivados dos inputs de
   `edit`/`write`/`apply_patch` (+ unified diff), contados pelo que o agente
   enviou (não por `git`). Um `write` que sobrescreve conta todas as linhas
   como adicionadas (o conteúdo antigo não está nos eventos).
8. **Tempo de ferramenta** não vem no evento; o app mede localmente
   (`tool_start`→`tool_done`) e mostra como duração local.

## Tipos TypeScript

`src/lib/protocol.ts` espelha os enums acima (subconjunto usado), com os nomes
de campo exatos do serde. Campos desconhecidos são tolerados (forward-compatible):
evento sem handler é ignorado.

## Limitações conhecidas (honestas)

- Auth WS via `?token=` (ver Transporte). O servidor aceita, mas prefira
  `tailscale serve` (TLS na tailnet) para o token não trafegar em claro.
- Sem Android SDK/emulador neste ambiente: os screenshots da Etapa 2 são do
  **build web** (`expo export`/Metro web) em Chromium headless — UI real
  rodando, dados simulados — rotulados como simulação. O APK sai pelo GitHub
  Actions (Etapa 6) e ainda precisa de teste em aparelho/emulador + `jcode` real.
- Push remoto (APNs/FCM) quando o app está morto **não** existe no gateway para
  Android: notificação local só funciona com o app aberto/reconectado ao WS.
