# Matriz de recursos — CLI/TUI do jcode × gateway × app

Inventário feito a partir do código (não da documentação):
`crates/jcode-protocol/src/wire.rs` (todas as `Request`), `wire/events.rs`
(todos os `ServerEvent`), `crates/jcode-base/src/gateway.rs` + `gateway/*`,
`src/cli/args.rs` (subcomandos do CLI) e o cliente `jphone`.
Legenda: ✅ gateway suporta e o app implementa · 🟡 parcial · ⏳ pendente no
gateway (sem botão na UI) · 🚫 fora do escopo mobile por enquanto.

## Chat e turno

| Recurso | Gateway? | Tela | Status |
|---|---|---|---|
| Enviar mensagem | ✅ `message` | Chat | ✅ (turno real validado fim-a-fim, Etapa 6) |
| Streaming de texto | ✅ `text_delta`/`text_replace`/`text_suffix_replace` | Chat | ✅ |
| Reasoning ao vivo | ✅ `reasoning_delta/done` | Chat (card recolhível) | ✅ |
| Markdown + código c/ destaque + copiar | renderização local dos eventos | Chat | ✅ |
| Ferramentas (cartões, entrada, saída, duração) | ✅ `tool_start/input/exec/done` | Chat + Detalhe | ✅ (duração medida no aparelho) |
| Diffs de arquivos | derivado dos inputs `edit/write/apply_patch` | Chat (chip “N arquivos”) + Detalhe | 🟡 ver PROTOCOL.md §7 |
| Parar turno | ✅ `cancel` | Chat | ✅ |
| Redirecionar durante o turno | ✅ `soft_interrupt` | Chat | ✅ |
| Enfileirar follow-ups | ✅ fila do servidor + `cancel_soft_interrupts` | Chat | ✅ |
| Colar/enviar fotos e screenshots | ✅ `message.images: [mediaType, base64][]` | Chat (anexo) | ✅ (≤6 imgs, máx. ~3,5 MB cada) |
| `!cmd` shell (`input_shell`) | ✅ request existe | — | ⏳ sem UI nesta versão |
| Responder `stdin_request` (senha etc.) | ✅ `stdin_response` | — | ⏳ ignorado de propósito (timeout ~1,5s no servidor) |
| Voz (`transcript`, `voice_activity`) | ✅ | — | 🚫 TUI/desktop |

## Sessões e projetos

| Recurso | Gateway? | Tela | Status |
|---|---|---|---|
| Sessões abertas (lista) | ✅ `history.all_sessions` | Sessões/Início | ✅ |
| Criar nova sessão | ✅ `subscribe` sem `target_session_id` | Sessões/Chat | ✅ |
| Buscar sessões | filtro local sobre `all_sessions` | Sessões | ✅ |
| Renomear | ✅ `rename_session` | Sessões/Chat | ✅ |
| Retomar/trocar sessão | ✅ `subscribe`+takeover (socket novo) | Sessões | ✅ |
| Salvar sessão (`set_session_saved`) | ✅ request existe | — | ⏳ sem UI |
| Clonar sessão (`split`) | ✅ `split` → `split_response` | Chat (menu) | ✅ |
| Apagar sessão | ❌ nenhuma request observada (`clear` limpa a conversa, não apaga) | — | ⏳ sem botão falso |
| Projetos recentes | `working_dir` do `/health` + recentes locais do aparelho | Sessões (nova) | 🟡 seletor = caminho absoluto colado/digitado; não há API de listar pastas do host |
| Compactar contexto | ✅ `compact` | Chat (`/compact`) | ✅ |
| Limpar conversa | ✅ `clear` | Chat (`/clear`, confirma) | ✅ |
| Rewind (`rewind`/`rewind_undo`) | ✅ requests existem | — | ⏳ sem UI |

## Agentes / swarm

| Recurso | Gateway? | Tela | Status |
|---|---|---|---|
| Lista de agentes + status/detalhe | ✅ `comm_list` → `comm_members` (`AgentInfo`) | Agentes/Início | ✅ |
| Lista de swarms | ✅ `comm_list_swarms` → `comm_swarms` | Agentes | ✅ |
| Mensagem entre agentes | ✅ `comm_message` (`to_session`) | Agentes | ✅ |
| Criar agente (`comm_spawn`) | ✅ (coordenador) | Agentes | ✅ (prompt inicial + label) |
| Parar agente (`comm_stop`) / papéis / planos | ✅ requests existem | — | ⏳ sem UI nesta versão |
| Contexto compartilhado (`comm_share/read`) | ✅ | — | ⏳ sem UI |

## Modelo, provedor, login, memória, skills, MCP

| Recurso | Gateway? | Tela | Status |
|---|---|---|---|
| Modelo atual + disponíveis | ✅ `history.available_models/routes` | Modelos/Chat | ✅ (validado no e2e real com NVIDIA NIM/minimax-m3.1-flash) |
| Trocar modelo | ✅ `set_model` (legado) · `set_route` estruturado existe | Modelos | 🟡 usa `set_model`; `set_route` pendente (exige `RouteSelection` completo) |
| Esforço de reasoning (`set_reasoning_effort`) | ✅ | Modelos | ✅ |
| Estado de login/uso | 🟡 `provider_oauth_account_label` no history + `account_usage` | Modelos | 🟡 rótulo/uso quando o servidor envia; troca de conta (`switch_*_account`) sem UI |
| Memória | ✅ `trigger_memory_extraction`, eventos `memory_*` | Chat (menu) | 🟡 dispara extração; leitura/edição da memória é do CLI (`jcode memory`) |
| Skills | ✅ `history.skills` + `message.active_skill` | Composer (`/skill`) | ✅ |
| MCP | 🟡 `history.mcp_servers`, `mcp_ready`, `mcp_status` | Modelos (status) | 🟡 só leitura de status; gerenciar MCP é CLI/TUI |
| Comandos `/` | ✅ cardápio completo do registry da TUI classificado por caminho real (`runtime_command`, requests, navegação/UI, prompts ao agente) | Composer + folha `/help` | ✅ funcionais ligáveis de verdade; indisponíveis listados com motivo, sem botão falso |
| Todos/plano | ✅ `get_todos` → `todos` (payload serializado) | Chat (card Plano) | 🟡 exibe o snapshot como texto |

## Conexão, segurança, extras

| Recurso | Gateway? | Tela | Status |
|---|---|---|---|
| Pareamento QR (`jcode://pair?…`) | ✅ `jcode pair` | Pareamento | ✅ (câmera no Android; web usa colar/código) |
| Pareamento por código 6 dígitos | ✅ `POST /pair` | Pareamento | ✅ |
| Vários computadores | múltiplos `POST /pair` | Ajustes | ✅ (token por computador no SecureStore) |
| Reconexão automática c/ backoff | cliente | todas | ✅ (retoma via `subscribe`+`state`) |
| Aviso `ws://` sem TLS | cliente | Pareamento/Ajustes | ✅ |
| Notificação ao terminar/falhar | cliente (`done`/`error`/`turn_stopped`) | Chat | 🟡 local, só com o app conectado (sem push APNs/FCM no Android) |
| Tema claro/escuro + idioma PT/EN | cliente | Ajustes | ✅ |
| Acessibilidade (48dp, leitores de tela) | cliente | todas | 🟡 alvos/roles aplicados; auditoria com TalkBack pendente de aparelho |

## CLI (fora do gateway — não reproduzir no app)

`jcode` (TUI), `login`, `provider`, `memory`, `session`, `auth`, `usage`,
`telemetry`, `cloud`, `selfdev`, `debug`, `mcp`, `server reload` etc. são
comandos do binário no computador (`src/cli/args.rs`). O app **não** os
emula: só usa o que o gateway expõe. `jcode pair` continua sendo a forma de
gerar código/QR.
