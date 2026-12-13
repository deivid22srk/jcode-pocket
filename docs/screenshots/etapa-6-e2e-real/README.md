# Etapa 6 — Teste de ponta a ponta REAL (sem simulação)

Capturas da interface do PocketCode **pareada num jcode real** respondendo com
um modelo de verdade. Não é mock nem modo demonstração (sem selo “Simulação”).

## Ambiente do teste

| Item | Valor |
|---|---|
| Binário | jcode oficial **v1.7.0** (`jcode-linux-x86_64`, SHA256 do release conferido) |
| Gateway | `http://127.0.0.1:7643` (`GET /health` → `gateway:true`, `working_dir` do projeto de teste) |
| Provedor | perfil `openai-compatible` → `https://integrate.api.nvidia.com/v1` |
| Modelo | `minimaxai/minimax-m3.1-flash` (confirmado no catálogo da conta via `GET /v1/models`) |
| Chave | apenas via variável de ambiente `NVIDIA_API_KEY` (`api_key_env` no config; nenhum segredo no repo) |
| Config essencial | `default_provider = "nvidia"` + `[providers.nvidia]` com `base_url`, `api_key_env`, `default_model` |
| App | build web do Expo em Chromium headless (412×915), pareado com código de 6 dígitos do `jcode pair` |

## O que foi validado

1. **API direta:** `POST /v1/chat/completions` respondeu `NVIDIA_OK` (com reasoning tokens).
2. **Protocolo (sem UI):** `POST /pair` → WS `/ws` → `subscribe` (com `working_dir`) →
   `history` já na rota **NVIDIA NIM / minimaxai/minimax-m3.1-flash** →
   `message` → streaming (`reasoning_delta`/`text_delta`) → ferramenta
   `write` (`tool_start`→`tool_done`, sem erro) → `done` correlacionado por id →
   resposta `POCKETCODE_E2E_OK` e `saudacao.txt` criado no disco com o marcador. ✅ 4/4 checks
3. **Pela interface:** pareamento digitando host/porta/código → Home já mostra o
   computador **Conectado** com o modelo e as sessões reais do servidor →
   envio pelo composer → cartão da ferramenta `write` com duração, resposta do
   modelo e chip “1 arquivo alterado” → `ui-saudacao.txt` criado no projeto. ✅

## Arquivos

| Arquivo | O que mostra |
|---|---|
| `00-home-pareado-real.png` | Home pareada: computador conectado ao modelo real, agente/sessões reais do servidor |
| `01-chat-real.png` | Chat real: prompt do usuário, reasoning, `write` executado (✓ 66ms), resposta do modelo e chip de diff |

> Lição do teste: com `default_provider = "openai-compatible:nvidia"` o jcode
> ignora a rota e cai no fallback (Copilot, sem acesso). O valor correto nessa
> versão é o **id do perfil**: `default_provider = "nvidia"` — registrado em
> `docs/PROTOCOL.md` via `docs/FEATURES.md` (matriz atualizada no código de teste).
