// Catálogo de comandos `/` do app, mapeado do registro real do jcode
// (REGISTERED_COMMANDS em jcode-tui + RuntimeCommand do harness-api).
// Cada entrada funcional tem um caminho REAL de execução no gateway
// (runtime_command/request) ou no app (navegação/UI/prompt ao agente);
// as indisponíveis aparecem só na folha de ajuda, com o motivo — sem botão falso.

export type SlashKind = 'runtime' | 'request' | 'navigate' | 'ui' | 'prompt' | 'shell' | 'unavailable';

export interface SlashDef {
  id: string;
  /** nome principal sem a barra, ex.: "compact" */
  name: string;
  aliases?: string[];
  label: { pt: string; en: string };
  desc: { pt: string; en: string };
  kind: SlashKind;
  /** nome em snake_case do RuntimeCommand, quando kind=runtime/ui com picker */
  runtimeCommand?: string;
  route?: string;
  template?: string;
  unavailableReason?: { pt: string; en: string };
}

const L = (pt: string, en: string) => ({ pt, en });
const rt = (name: string, label: string, desc: string, enLabel: string, enDesc: string, cmd: string, aliases?: string[]): SlashDef =>
  ({ id: name, name, aliases, label: L(label, enLabel), desc: L(desc, enDesc), kind: 'runtime', runtimeCommand: cmd });
const ui = (name: string, label: string, desc: string, enLabel: string, enDesc: string, aliases?: string[]): SlashDef =>
  ({ id: name, name, aliases, label: L(label, enLabel), desc: L(desc, enDesc), kind: 'ui' });
const nav = (name: string, label: string, desc: string, enLabel: string, enDesc: string, route: string, aliases?: string[]): SlashDef =>
  ({ id: name, name, aliases, label: L(label, enLabel), desc: L(desc, enDesc), kind: 'navigate', route });
const req = (name: string, label: string, desc: string, enLabel: string, enDesc: string, aliases?: string[]): SlashDef =>
  ({ id: name, name, aliases, label: L(label, enLabel), desc: L(desc, enDesc), kind: 'request' });
const prompt = (name: string, label: string, desc: string, enLabel: string, enDesc: string, template: string, aliases?: string[]): SlashDef =>
  ({ id: name, name, aliases, label: L(label, enLabel), desc: L(desc, enDesc), kind: 'prompt', template });
const un = (name: string, label: string, reasonPt: string, reasonEn: string, enLabel?: string, aliases?: string[]): SlashDef =>
  ({ id: name, name, aliases, label: L(label, enLabel ?? label), desc: L(reasonPt, reasonEn), kind: 'unavailable', unavailableReason: L(reasonPt, reasonEn) });

export const SLASH_COMMANDS: SlashDef[] = [
  // ---- núcleo / sessão ----
  ui('help', 'Ajuda', 'Todos os comandos do jcode neste app', 'Help', 'All jcode commands in this app', ['?', 'commands']),
  req('compact', 'Compactar contexto', 'Compacta o contexto da sessão', 'Compact context', 'Compact the session context'),
  req('clear', 'Limpar conversa', 'Limpa o histórico da conversa', 'Clear conversation', 'Clear the conversation history'),
  ui('cancel', 'Parar turno', 'Cancela a resposta atual', 'Stop turn', 'Cancels the current reply', ['stop']),
  ui('new', 'Nova sessão', 'Começa uma sessão nova neste projeto', 'New session', 'Start a new session in this project'),
  nav('resume', 'Sessões', 'Abre o seletor de sessões', 'Sessions', 'Open the session picker', '/sessions', ['sessions', 'session', 'active', 'catchup']),
  ui('rename', 'Renomear sessão', 'Muda o nome da sessão atual', 'Rename session', 'Rename the current session'),
  req('fork', 'Clonar sessão', 'Fork: clona esta sessão numa nova', 'Clone session', 'Fork this session into a new one', ['split']),
  req('transfer', 'Transferir sessão', 'Compacta e move para uma sessão nova de handoff', 'Transfer session', 'Compact into a fresh handoff session'),
  ui('save', 'Salvar sessão', 'Marca esta sessão como salva', 'Save session', 'Bookmark this session for easy access'),
  ui('unsave', 'Remover salvar', 'Remove a marca de salva', 'Unsave session', 'Remove the bookmark'),
  ui('rewind', 'Voltar conversa', 'Volta até uma mensagem anterior', 'Rewind conversation', 'Rewind to an earlier message'),
  req('rewind-undo', 'Desfazer volta', 'Desfaz o último rewind', 'Undo rewind', 'Undo the most recent rewind'),
  rt('continue', 'Continuar sessões', 'Retoma sessões interrompidas que auto-continuariam', 'Continue sessions', 'Resume interrupted auto-continue sessions', 'continue', ['resumeall', 'resume-all']),
  // ---- modelo / provedor ----
  nav('model', 'Modelo', 'Lista e troca o modelo atual', 'Model', 'List or switch models', '/models', ['models']),
  ui('effort', 'Esforço de reasoning', 'Muda o esforço (none…max)', 'Reasoning effort', 'Change reasoning effort (none…max)'),
  rt('refresh-model-list', 'Atualizar modelos', 'Recarrega o catálogo de modelos do provedor', 'Refresh model list', 'Refresh provider model catalogs', 'refresh_model_list'),
  rt('usage', 'Uso dos provedores', 'Mostra limites/uso das contas conectadas', 'Provider usage', 'Show connected provider usage limits', 'usage'),
  rt('subscription', 'Assinatura', 'Status da assinatura jcode', 'Subscription', 'Show jcode subscription status', 'subscription'),
  rt('auth', 'Autenticação', 'Status de login de todos os provedores', 'Authentication', 'Show authentication status for all providers', 'auth'),
  ui('logout', 'Sair do provedor', 'Remove credenciais no computador (pede provedor + confirmação)', 'Log out', 'Remove provider credentials on the computer (provider + confirmation)'),
  rt('provider-test-coverage', 'Cobertura de testes', 'Evidência de testes ao vivo do provedor/modelo', 'Test coverage', 'Live-test evidence for the current provider/model', 'provider_test_coverage', ['model-status']),
  // ---- agentes / swarm ----
  rt('agents', 'Agentes', 'Modelos por papel (swarm, review, judge…) e overrides', 'Agents', 'Models per role (swarm, review, judge…) and overrides', 'agents'),
  ui('subagent-model', 'Modelo do subagente', 'Fixa o modelo dos subagentes desta sessão', 'Subagent model', 'Pin the subagent model for this session'),
  ui('subagent', 'Novo subagente', 'Lança um subagente com uma tarefa', 'New subagent', 'Launch a subagent with a task'),
  ui('swarm', 'Swarm', 'Status/ligar/desligar o swarm', 'Swarm', 'Swarm status / on / off'),
  ui('remote', 'Acesso remoto', 'Status, parear, ligar/desligar o gateway', 'Remote access', 'Gateway status, pair, on/off, revoke'),
  // ---- sessão / diagnóstico ----
  rt('info', 'Informações', 'ID, pasta, modelo, tokens e flags da sessão', 'Info', 'Session info and tokens', 'info'),
  rt('context', 'Contexto', 'Snapshot completo do contexto da sessão', 'Context', 'Full session context snapshot', 'context'),
  rt('cache', 'Cache', 'Estatísticas de cache do provedor', 'Cache', 'Show cache stats', 'cache'),
  ui('todos', 'Plano', 'Mostra o todo card desta sessão', 'Plan', 'Show the session todo list card', ['todo']),
  rt('skills', 'Skills', 'Recarrega e lista as skills carregadas', 'Skills', 'Reload and show loaded skills', 'skills'),
  rt('productivity', 'Produtividade', 'Relatório de uso compartilhável', 'Productivity', 'Generate a shareable usage report', 'productivity', ['wrapped']),
  rt('initiatives', 'Iniciativas', 'Visão geral (legado aposentado pelo servidor)', 'Initiatives', 'Overview (retired legacy upstream)', 'initiatives', ['goals']),
  ui('memory', 'Memória', 'Status, ligar/desligar ou extrair memória', 'Memory', 'Status, toggle, or extract memory'),
  ui('autoreview', 'Auto-review', 'Revisão automática no fim do turno', 'Auto-review', 'Automatic end-of-turn review'),
  ui('autojudge', 'Auto-judge', 'Julgamento automático no fim do turno', 'Auto-judge', 'Automatic end-of-turn judging'),
  ui('transport', 'Transporte', 'Auto/https/websocket da conexão do provedor', 'Transport', 'Provider connection transport'),
  rt('fast', 'Modo rápido', 'Alterna o service tier rápido', 'Fast mode', 'Toggle fast service tier', 'fast'),
  ui('premium', 'Premium (Copilot)', 'Modo normal/uma por sessão/zero (só Copilot)', 'Premium (Copilot)', 'Normal/one-per-session/zero (Copilot only)', ['z', 'zz', 'zzz']),
  rt('zstatus', 'Premium: status', 'Status do modo premium do Copilot', 'Premium: status', 'Copilot premium mode status', 'premium'),
  rt('telemetry', 'Telemetria', 'O que o jcode envia (status)', 'Telemetry', 'What jcode sends (status)', 'telemetry'),
  ui('overnight', 'Overnight', 'Coordenador supervisionado: status/log/revisão/iniciar', 'Overnight', 'Supervised overnight coordinator: status/log/review/start'),
  ui('review', 'Revisar mudanças', 'Sessão one-shot de revisão do diff atual', 'Review changes', 'One-shot review session of current changes'),
  ui('judge', 'Julgar implementação', 'Sessão one-shot de julgamento da entrega', 'Judge implementation', 'One-shot judging session of the implementation'),
  // ---- shell / git ----
  { id: 'git', name: 'git', label: L('Git status', 'Git status'), desc: L('Roda `git status` no projeto via shell do servidor', 'Runs `git status` in the project via server shell'), kind: 'shell' },
  ui('shell', 'Shell', 'Roda um comando no projeto (input_shell)', 'Shell', 'Run a command in the project (input_shell)'),
  ui('attach', 'Anexar foto', 'Escolhe fotos para acompanhar a mensagem', 'Attach photo', 'Pick photos to attach to your message'),
  // ---- reload / sistema ----
  ui('reload', 'Recarregar servidor', 'Upgrade preservando estado se houver binário novo', 'Reload server', 'State-preserving upgrade if a newer binary exists'),
  ui('restart', 'Reiniciar servidor', 'Recarrega verificando binário mais novo', 'Restart server', 'Reload checking for a newer binary'),
  // ---- navegação do app ----
  nav('theme', 'Tema do app', 'Tema claro/escuro do PocketCode', 'App theme', 'PocketCode light/dark theme', '/settings'),
  nav('pair', 'Parear computador', 'Pareia um computador via QR/código', 'Pair computer', 'Pair a computer via QR/code', '/pair'),
  nav('account', 'Conta', 'Login/uso dos provedores', 'Account', 'Provider login/usage', '/models', ['accounts']),
  ui('home', 'Início', 'Volta à tela inicial', 'Home', 'Go back to the home screen'),
  ui('quit', 'Sair da conversa', 'Volta à tela inicial', 'Leave conversation', 'Back to the home screen'),
  // ---- workflows do agente (prompts reais executados com ferramentas) ----
  prompt('plan', 'Plano', 'Pedir um plano (plan card) sem executar', 'Plan', 'Ask for a plan-only response as a plan card',
    'Crie um plano detalhado para a próxima tarefa (ainda não implemente nada): registre no todo/plano do servidor e termine mostrando o plano resumido em tópicos.'),
  prompt('poke', 'Continuar', 'Empurra o modelo a seguir com os todos pendentes', 'Poke', 'Push the model to continue with incomplete todos',
    'Verifique os todos pendentes desta sessão e continue executando a parte que falta, sem pedir confirmação.'),
  prompt('fix', 'Corrigir / recuperar', 'Recupera quando o modelo não consegue continuar', 'Fix', 'Recover when the model cannot continue',
    'Pare e recupere: revise o estado atual do projeto e da conversa, identifique onde travou ou errou, corrija a rota com o menor risco possível e continue a tarefa, resumindo o que foi corrigido.'),
  prompt('test', 'Testar', 'Verifica a alteração atual com testes em camadas', 'Test', 'Verify current changes with layered tests',
    'Verifique as mudanças atuais com testes em camadas proporcionais ao risco: rode pelo menos a suíte relevante (e lint/typecheck se aplicável), corrija falhas causadas pela mudança e resuma evidências e o que não foi testado.'),
  prompt('improve', 'Melhorar', 'Melhoria autônoma e segura no repositório', 'Improve', 'Autonomously improve the repository',
    'Faça uma melhoria autônoma, pequena e segura neste repositório: escolha o maior problema óbvio (bug, risco ou fricção), corrija com diff mínimo, rode os testes relevantes e resuma o impacto. Se não houver nada seguro, explique.'),
  prompt('refactor', 'Refatorar', 'Loop de refatoração segura', 'Refactor', 'Run a safe refactor loop',
    'Faça um loop de refatoração segura: identifique uma duplicação ou trecho frágil, refatore com diff mínimo mantendo comportamento, rode os testes relevantes e resuma. Não mude comportamento público.'),
  prompt('commit', 'Commitar', 'Commits lógicos do trabalho atual (sem push)', 'Commit', 'Make logical commits from current changes (no push)',
    'Faça commits lógicos e pequenos do trabalho atual não commitado, agrupando por intenção, com mensagens claras em português. Não faça push. Ao final, liste os commits criados e o que ficou de fora.'),
  prompt('commit-push', 'Commitar e enviar', 'Commits lógicos + push', 'Commit and push', 'Logical commits, then push', 
    'Faça commits lógicos e pequenos do trabalho atual não commitado, agrupando por intenção, com mensagens claras em português, e depois faça push da branch atual. Ao final, liste os commits e o estado do push.', ['commit-and-push']),
  prompt('merge', 'Merge para main', 'Merge da branch atual para main/master (sem push)', 'Merge to main', 'Merge current branch into main/master (no push)',
    'Faça merge da branch atual para main/master localmente (sem push): verifique estado limpo/seguro, resolva conflitos triviais se houver, rode os testes relevantes e volte para a branch original se fizer sentido. Resuma o resultado.'),
  // ---- indisponíveis no app/gateway (folha de ajuda, sem ação) ----
  un('login', 'Login', 'Login OAuth acontece no computador (jcode login), não pelo gateway.', 'OAuth login happens on the computer (jcode login), not via the gateway.', 'Log in'),
  un('config', 'Configuração', 'Editar config é no arquivo do host/TUI.', 'Editing config happens in the host file/TUI.', 'Configuration'),
  un('keys', 'Atalhos', 'Atalhos são da TUI/terminal.', 'Shortcuts belong to the TUI/terminal.', 'Shortcuts', ['keybindings', 'hotkeys']),
  un('colors', 'Cores', 'Tema de cores é da TUI.', 'TUI color theme only.', 'Colors', ['color']),
  un('latex', 'LaTeX', 'Renderização LaTeX é da TUI.', 'LaTeX rendering is TUI-only.', 'LaTeX'),
  un('alignment', 'Alinhamento', 'Preferência de exibição da TUI.', 'TUI display preference.', 'Alignment'),
  un('thinking-display', 'Exibir raciocínio', 'Preferência de exibição da TUI (aqui o raciocínio é sempre recolhível).', 'TUI display preference (here reasoning is always collapsible).', 'Thinking display', ['thinking', 'reasoning']),
  un('tool-call-details', 'Detalhes de ferramenta', 'Preferência de exibição da TUI.', 'TUI display preference.', 'Tool call details'),
  un('show-agentgrep-output', 'Saída do agentgrep', 'Preferência de exibição da TUI.', 'TUI display preference.', 'Show agentgrep output'),
  un('compact-notifications', 'Notificações compactas', 'Preferência de exibição da TUI.', 'TUI display preference.', 'Compact notifications'),
  un('terminal-setup', 'Terminal', 'Setup de terminal (Shift+Enter) não se aplica ao app.', 'Terminal setup does not apply to the app.', 'Terminal setup'),
  un('voice', 'Voz', 'Entrada de voz/ditado é da TUI.', 'Voice/dictation input is TUI-only.', 'Voice', ['dictate', 'dictation']),
  un('observe', 'Observar', 'Painel lateral da TUI.', 'TUI side panel.', 'Observe'),
  un('splitview', 'Split view', 'Painel lateral da TUI.', 'TUI side panel.', 'Split view', ['split-view']),
  un('btw', 'Pergunta lateral', 'Painel lateral da TUI, sem equivalente no gateway.', 'TUI side panel; no gateway equivalent.', 'Side question'),
  un('ssh', 'SSH', 'Conectar via SSH de sistema é da TUI.', 'System SSH connect is TUI-only.', 'SSH'),
  un('swarm-prompt', 'Prompt do swarm', 'Abre editor no host.', 'Opens an editor on the host.', 'Swarm prompt'),
  un('transcript', 'Transcrição', 'Arquivo de transcrição fica no host (a conversa já está aqui).', 'Transcript file stays on the host (the conversation is already here).', 'Transcript'),
  un('open', 'Abrir arquivo', 'Sem acesso a arquivos locais pelo gateway.', 'No local file access via the gateway.', 'Open file', ['file']),
  un('desktop', 'Desktop', 'Abrir no Jcode Desktop é ação do cliente desktop.', 'Opening in Jcode Desktop is a desktop-client action.', 'Desktop'),
  un('cloud', 'Cloud', 'Migração para o Jcode Cloud usa o fluxo nativo de conta/cloud.', 'Cloud migration uses the native account/cloud flow.', 'Cloud', ['local', 'mobile']),
  un('workspace', 'Workspace', 'Workspaces estilo Niri são da TUI/desktop.', 'Niri-style workspaces are TUI/desktop.', 'Workspace'),
  un('selfdev', 'Self-dev', 'Sessão canary/self-dev é do host.', 'Self-dev canary session is host-side.', 'Self-dev'),
  un('update', 'Atualizar jcode', 'Update de binário exige o caminho do candidato no host (upgrade_runtime).', 'Binary update requires the host-side candidate path.', 'Update jcode', ['rebuild']),
  un('client-reload', 'Recarregar cliente', 'Recarrega o binário do cliente TUI; atualize o PocketCode pela loja.', 'Reloads the TUI client binary; update PocketCode via the store.', 'Reload client'),
  un('subscribe', 'Assinar', 'Pitch comercial no cliente, sem request no gateway.', 'Commercial pitch in the client; no gateway request.', 'Subscribe'),
  un('feedback', 'Feedback', 'Envio externo (email/suporte) não passa pelo gateway.', 'External submission does not go through the gateway.', 'Feedback', ['support']),
  un('log', 'Log', 'Marcar ponto no log do host não tem request no gateway.', 'Marking host logs has no gateway request.', 'Log'),
  un('reset', 'Reset de uso', 'Reset de limite não tem request no gateway.', 'Usage reset has no gateway request.', 'Reset'),
  un('loop', 'Loop', 'Repetição de tarefa não tem request no gateway.', 'Task looping has no gateway request.', 'Loop'),
  un('triage', 'Triagem', 'Workflow autônomo do host (GitHub), sem request equivalente.', 'Host-side autonomous workflow; no equivalent request.', 'Triage'),
  un('release', 'Releases', 'Publicar/release do jcode é operação do host/CI do projeto.', 'jcode publishing/releasing is a host/project-CI operation.', 'Releases', ['fast-release', 'fast-macos-release', 'remote-release', 'merge-remote-release', 'cut-release', 'commit-push-release']),
  un('debug-visual', 'Debug visual', 'Overlay de debug da TUI.', 'TUI debug overlay.', 'Visual debug', ['screenshot-mode', 'screenshot', 'record']),
  un('onboarding-preview', 'Preview onboarding', 'Telas de desenvolvimento da TUI.', 'TUI development screens.', 'Onboarding preview', ['onboarding-sim', 'update-sim', 'update-rehearsal']),
  un('back', 'Voltar (catch-up)', 'Não há sessão anterior de Catch Up no app.', 'No previous Catch Up session in the app.', 'Back'),
];

export function slashById(id: string): SlashDef | undefined {
  return SLASH_COMMANDS.find((d) => d.id === id);
}

function normalize(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Comandos funcionais que casam com a query (nome, alias, rótulo ou descrição). */
export function searchSlashCommands(query: string, lang: 'pt' | 'en'): SlashDef[] {
  const q = normalize(query.trim()).replace(/^\//, '');
  const functional = SLASH_COMMANDS.filter((d) => d.kind !== 'unavailable');
  if (!q) return functional;
  return functional.filter((d) => {
    const hay = [d.name, ...(d.aliases ?? []), d.label.pt, d.label.en, d.desc.pt, d.desc.en];
    return hay.some((h) => normalize(h).includes(q));
  });
}
