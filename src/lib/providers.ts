// Helpers puros da tela de provedores: presets públicos, validação do
// formulário e prévia do TOML que o servidor vai persistir via
// `provider_configure` (fork PocketCode do jcode). A chave digitada vai
// apenas para o servidor pareado (fica no config dele) e nunca é exibida
// de volta nem gravada no cliente.

export interface ProviderForm {
  name: string;
  baseUrl: string;
  model: string;
  apiKey: string;
  apiKeyEnv: string;
  contextWindow: string;
  supportsReasoning: boolean;
  modelCatalog: boolean;
  makeDefault: boolean;
}

export type ProviderFormErrors = Partial<Record<'name' | 'baseUrl' | 'model' | 'apiKey' | 'apiKeyEnv' | 'contextWindow', string>>;

export const SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;
export const ENV_RE = /^[A-Z_][A-Z0-9_]*$/;

export function validateProviderForm(f: ProviderForm, lang: 'pt' | 'en'): ProviderFormErrors {
  const e: ProviderFormErrors = {};
  const name = f.name.trim();
  if (!SLUG_RE.test(name)) {
    e.name = lang === 'pt'
      ? 'Use 1–64 caracteres: letras minúsculas, números, hífen ou underscore, começando com letra/número.'
      : 'Use 1–64 chars: lowercase letters, numbers, hyphen or underscore, starting alphanumeric.';
  }
  const urlText = f.baseUrl.trim();
  let urlOk = false;
  try {
    const u = new URL(urlText);
    urlOk = (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.length > 0 && !/\s/.test(urlText);
  } catch { urlOk = false; }
  if (!urlOk) {
    e.baseUrl = lang === 'pt' ? 'URL inválida (comece com https:// ou http://).' : 'Invalid URL (start with https:// or http://).';
  }
  const model = f.model.trim();
  if (!model || /\s/.test(model)) {
    e.model = lang === 'pt' ? 'Informe o id do modelo, sem espaços.' : 'Enter the model id, no spaces.';
  }
  const key = f.apiKey.trim();
  if (key && (key.length < 8 || key.length > 512 || /\s/.test(key))) {
    e.apiKey = lang === 'pt' ? 'Chave inválida: sem espaços, entre 8 e 512 caracteres.' : 'Invalid key: no spaces, 8–512 characters.';
  }
  const env = f.apiKeyEnv.trim();
  if (env && !ENV_RE.test(env)) {
    e.apiKeyEnv = lang === 'pt' ? 'Nome de variável inválido (ex.: NVIDIA_API_KEY).' : 'Invalid variable name (e.g. NVIDIA_API_KEY).';
  }
  const cw = f.contextWindow.trim();
  if (cw && (!/^\d+$/.test(cw) || Number(cw) <= 0)) {
    e.contextWindow = lang === 'pt' ? 'Número positivo de tokens ou vazio.' : 'Positive token count or empty.';
  }
  return e;
}

export function providerTomlPreview(f: ProviderForm): string {
  const name = f.name.trim() || 'meu-provedor';
  const base = f.baseUrl.trim().replace(/\/+$/, '') || 'https://…/v1';
  const model = f.model.trim() || 'modelo';
  const lines: string[] = [];
  if (f.makeDefault) {
    lines.push('[provider]', `default_provider = "${name}"`, `default_model = "${model}"`, '');
  }
  lines.push(
    `[providers.${name}]`,
    'type = "open-ai-compatible"',
    `base_url = "${base}"`,
  );
  const env = f.apiKeyEnv.trim();
  const apiKey = f.apiKey.trim();
  if (apiKey) lines.push('api_key = "•••"', 'requires_api_key = true');
  else if (env) lines.push(`api_key_env = "${env}"`, 'requires_api_key = true');
  lines.push(`default_model = "${model}"`);
  if (f.contextWindow.trim()) lines.push('', '[[providers.' + name + '.models]]', `id = "${model}"`, `context_window = ${Number(f.contextWindow.trim())}`);
  else lines.push('', '[[providers.' + name + '.models]]', `id = "${model}"`);
  if (f.supportsReasoning) lines.push('supports_reasoning_effort = true');
  if (f.modelCatalog) lines.push('model_catalog = true');
  return lines.join('\n');
}

export interface ProviderPreset {
  id: string;
  label: string;
  name: string;
  baseUrl: string;
  model: string;
  apiKeyEnv: string;
  hint: string;
}

export const PROVIDER_PRESETS: ProviderPreset[] = [
  { id: 'opencode-zen', label: 'OpenCode Zen', name: 'opencode-zen', baseUrl: 'https://opencode.ai/zen/v1', model: 'muse-ember-1.1-free', apiKeyEnv: 'OPENCODE_API_KEY', hint: 'Modelos free com limite diário; chave grátis em opencode.ai/auth se atingir o limite' },
  { id: 'nvidia', label: 'NVIDIA NIM', name: 'nvidia', baseUrl: 'https://integrate.api.nvidia.com/v1', model: 'minimaxai/minimax-m3.1-flash', apiKeyEnv: 'NVIDIA_API_KEY', hint: 'Catálogo NVIDIA (MiniMax, Llama, DeepSeek…)' },
  { id: 'openai', label: 'OpenAI', name: 'openai-api', baseUrl: 'https://api.openai.com/v1', model: 'gpt-5', apiKeyEnv: 'OPENAI_API_KEY', hint: 'API oficial OpenAI' },
  { id: 'openrouter', label: 'OpenRouter', name: 'openrouter', baseUrl: 'https://openrouter.ai/api/v1', model: 'openai/gpt-5', apiKeyEnv: 'OPENROUTER_API_KEY', hint: 'Gateway multi-modelo' },
  { id: 'deepseek', label: 'DeepSeek', name: 'deepseek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat', apiKeyEnv: 'DEEPSEEK_API_KEY', hint: 'API oficial DeepSeek' },
  { id: 'groq', label: 'Groq', name: 'groq', baseUrl: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile', apiKeyEnv: 'GROQ_API_KEY', hint: 'Inferência rápida' },
  { id: 'ollama', label: 'Ollama (local)', name: 'ollama', baseUrl: 'http://localhost:11434/v1', model: 'llama3.1', apiKeyEnv: '', hint: 'Modelo local no computador' },
];
