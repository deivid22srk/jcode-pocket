import { PROVIDER_PRESETS, providerTomlPreview, validateProviderForm, type ProviderForm } from '../providers';

const base: ProviderForm = {
  name: 'nvidia', baseUrl: 'https://integrate.api.nvidia.com/v1', model: 'minimaxai/minimax-m3.1-flash',
  apiKey: '', apiKeyEnv: 'NVIDIA_API_KEY', contextWindow: '', supportsReasoning: false, modelCatalog: true, makeDefault: true,
};

describe('validateProviderForm', () => {
  it('aceita formulario valido (pt e en)', () => {
    expect(validateProviderForm(base, 'pt')).toEqual({});
    expect(validateProviderForm(base, 'en')).toEqual({});
  });
  it('rejeita slug invalido', () => {
    expect(validateProviderForm({ ...base, name: '../etc' }, 'pt').name).toBeTruthy();
    expect(validateProviderForm({ ...base, name: 'Com Espaco' }, 'pt').name).toBeTruthy();
    expect(validateProviderForm({ ...base, name: '' }, 'pt').name).toBeTruthy();
  });
  it('rejeita URL sem http(s) ou host', () => {
    expect(validateProviderForm({ ...base, baseUrl: 'ftp://x.com/v1' }, 'pt').baseUrl).toBeTruthy();
    expect(validateProviderForm({ ...base, baseUrl: 'https://' }, 'pt').baseUrl).toBeTruthy();
    expect(validateProviderForm({ ...base, baseUrl: 'api.nvidia.com/v1' }, 'pt').baseUrl).toBeTruthy();
  });
  it('rejeita modelo vazio/com espaco, env invalida e janela invalida', () => {
    expect(validateProviderForm({ ...base, model: '' }, 'pt').model).toBeTruthy();
    expect(validateProviderForm({ ...base, model: 'a b' }, 'pt').model).toBeTruthy();
    expect(validateProviderForm({ ...base, apiKeyEnv: 'nvidia-key' }, 'pt').apiKeyEnv).toBeTruthy();
    expect(validateProviderForm({ ...base, contextWindow: '0' }, 'pt').contextWindow).toBeTruthy();
    expect(validateProviderForm({ ...base, contextWindow: 'abc' }, 'pt').contextWindow).toBeTruthy();
    expect(validateProviderForm({ ...base, apiKeyEnv: '' }, 'pt')).toEqual({});
  });
});

describe('providerTomlPreview', () => {
  it('monta TOML do perfil + defaults quando makeDefault', () => {
    const toml = providerTomlPreview(base);
    expect(toml).toContain('[provider]');
    expect(toml).toContain('default_provider = "nvidia"');
    expect(toml).toContain('[providers.nvidia]');
    expect(toml).toContain('api_key_env = "NVIDIA_API_KEY"');
    expect(toml).toContain('id = "minimaxai/minimax-m3.1-flash"');
  });
  it('sem makeDefault omite a secao [provider]; janela vira campo do modelo', () => {
    const toml = providerTomlPreview({ ...base, makeDefault: false, contextWindow: '204800' });
    expect(toml.startsWith('[provider]')).toBe(false);
    expect(toml).toContain('context_window = 204800');
  });
});

describe('PROVIDER_PRESETS', () => {
  it('todo preset passa na validacao', () => {
    for (const p of PROVIDER_PRESETS) {
      const errs = validateProviderForm({ name: p.name, baseUrl: p.baseUrl, model: p.model, apiKey: '', apiKeyEnv: p.apiKeyEnv, contextWindow: '', supportsReasoning: false, modelCatalog: true, makeDefault: false }, 'pt');
      expect(errs).toEqual({});
    }
  });
});

describe('chave de API digitada', () => {
  it('aceita chave valida e rejeita curta/com espaco', () => {
    expect(validateProviderForm({ ...base, apiKey: 'nvapi-1234567890' }, 'pt').apiKey).toBeUndefined();
    expect(validateProviderForm({ ...base, apiKey: 'curta' }, 'pt').apiKey).toBeTruthy();
    expect(validateProviderForm({ ...base, apiKey: 'com espaco aqui' }, 'pt').apiKey).toBeTruthy();
  });
  it('previa nunca expoe a chave digitada', () => {
    const toml = providerTomlPreview({ ...base, apiKey: 'nvapi-SUPERSECRETA123' });
    expect(toml).not.toContain('SUPERSECRETA');
    expect(toml).toContain('api_key = "•••"');
  });
  it('preset OpenCode Zen presente e valido', () => {
    const zen = PROVIDER_PRESETS.find((p) => p.id === 'opencode-zen');
    expect(zen?.baseUrl).toBe('https://opencode.ai/zen/v1');
    expect(zen?.apiKeyEnv).toBe('OPENCODE_API_KEY');
  });
});
