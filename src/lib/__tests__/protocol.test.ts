import { gatewayBase, isPrivateOrTailnetHost, parsePairUri, routeSelectionFor, wsUrlFromBase } from '../protocol';

describe('parsePairUri', () => {
  it('aceita o QR real do jcode pair', () => {
    expect(parsePairUri('jcode://pair?host=macbook.tailnet&port=7643&code=082641')).toEqual({
      host: 'macbook.tailnet', port: 7643, code: '082641',
    });
  });
  it('aceita HOST:PORT:CODE colado (formato jphone)', () => {
    expect(parsePairUri('100.101.102.103:7643:123456')).toEqual({ host: '100.101.102.103', port: 7643, code: '123456' });
  });
  it('aceita IPv6 entre colchetes e código com espaço', () => {
    expect(parsePairUri('[fd7a:115c::1]:7643:123 456')).toEqual({ host: '[fd7a:115c::1]', port: 7643, code: '123456' });
  });
  it('rejeita lixo', () => {
    expect(parsePairUri('olá mundo')).toBeNull();
    expect(parsePairUri('jcode://pair?host=x&port=99999&code=12')).toBeNull();
    expect(parsePairUri('')).toBeNull();
  });
});

describe('gatewayBase / wsUrl', () => {
  it('monta http e https', () => {
    expect(gatewayBase('100.64.1.5', 7643, false)).toBe('http://100.64.1.5:7643');
    expect(gatewayBase('https://host.ts.net/', 7643, true)).toBe('https://host.ts.net:7643');
    expect(gatewayBase('host:9000', 7643, false)).toBe('http://host:9000');
  });
  it('deriva a URL do socket', () => {
    expect(wsUrlFromBase('http://h:7643', 'tok en')).toBe('ws://h:7643/ws?token=tok%20en');
  });
});

describe('isPrivateOrTailnetHost', () => {
  it('reconhece tailnet/LAN CGNAT', () => {
    expect(isPrivateOrTailnetHost('100.101.102.103')).toBe(true);
    expect(isPrivateOrTailnetHost('192.168.0.10')).toBe(true);
    expect(isPrivateOrTailnetHost('meu-mac.ts.net')).toBe(true);
    expect(isPrivateOrTailnetHost('example.com')).toBe(false);
    expect(isPrivateOrTailnetHost('8.8.8.8')).toBe(false);
  });
});

describe('routeSelectionFor', () => {
  it('perfil openai-compatible vira kind open-ai-compatible com profile_id', () => {
    const sel = routeSelectionFor({ model: 'minimaxai/minimax-m3.1-flash', provider: 'NVIDIA NIM', api_method: 'openai-compatible:nvidia', available: true, detail: '' });
    expect(sel.runtime_key).toEqual({ kind: 'open-ai-compatible', profile_id: 'nvidia' });
    expect(sel.api_method).toBe('openai-compatible:nvidia');
    expect(sel.provider_label).toBe('NVIDIA NIM');
  });
  it('oauth com conta (@email) vira o kind base claude-o-auth', () => {
    const sel = routeSelectionFor({ model: 'claude-sonnet-4-5', provider: 'anthropic', api_method: 'claude-oauth@dev@exemplo.com', available: true });
    expect(sel.runtime_key).toEqual({ kind: 'claude-o-auth' });
  });
  it('api key anthropic vira anthropic-api-key', () => {
    const sel = routeSelectionFor({ model: 'claude-sonnet-4-5', provider: 'anthropic', api_method: 'anthropic-api-key', available: true });
    expect(sel.runtime_key).toEqual({ kind: 'anthropic-api-key' });
  });
});
