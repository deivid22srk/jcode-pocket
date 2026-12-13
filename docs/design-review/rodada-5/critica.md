# PocketCode — Crítica de design, rodada 5

Escopo: somente as 27 capturas da rodada 5 (21 light, 6 dark), sem leitura de código. O selo “Simulação” foi ignorado quanto à veracidade; avaliado quando ocupa, oculta ou trunca. Sobre a captura “chat-keyboard”: por ser build web headless, avaliei o que a imagem mostra (composer ancorado, foco/caret, sobreposições), sem presumir teclado invisível. Conferência contra os 64 problemas das rodadas 1–4 (média rodada 4: 7,00): **41 resolvidos, 19 parciais, 4 pendentes**.

## 1. Conferência item a item (problemas 1–64)

| Nº | Status | Evidência visível na rodada 5 |
|---|---|---|
| 1 | **Resolvido** | Banner no fluxo, sem cobrir texto, em Light 04/04b/06/07 e Dark 03; em Light 07, “Pronto: o composer…” aparece inteiro sob o banner. |
| 2 | **Resolvido** | Diff do chat quebra completo dentro do card (Light 04b). |
| 3 | **Resolvido** | Visualizador com wrap, linha 2 inteira e bloco justo (Light 05). |
| 4 | **Resolvido** | Fins de lista provados com respiro acima da nav/barras: home (Light 03b), agentes com “Novo agente” + texto de segurança inteiros (Light 10b), modelos com Skills/MCP e vazio acima da nav (Light 11b) e provedores com a barra “Salvar” separada do conteúdo (Light 12b). Cortes restantes são de meio de rolagem, cobertos pelos problemas 52/60/68. |
| 5 | **Resolvido** | Pareamento em 2 passos estável (Light 02/02b). |
| 6 | **Parcial** | Placeholders seguem cinza-claro sobre cinza-claro (“Buscar sessões…”, “100.x.x.x…”, “sk-…”), “TS” é cinza pequeno sobre preto e o microtexto dark do onboarding segue apagado; rótulos e “Copiar” estão legíveis. |
| 7 | **Resolvido** | Título em 2 linhas completas e nome do modelo inteiro no composer (“claude-sonnet-4-5”) em Light 04/04b/06/07 e Dark 03. |
| 8 | **Resolvido** | “Recolher ^” e botão “Abrir Composer.tsx” presentes (Light 04b). |
| 9 | **Parcial** | Descrições do slash completas (agora em 1 linha, Light 07); persiste a coluna dupla consumindo ~40% da largura antes da descrição. |
| 10 | **Parcial** | Ajuda com grab handle e busca corretas; a descrição de “/rewind” nasce com a 2ª linha cortada na base da folha (problema 60). |
| 11 | **Resolvido** | Nav rotulada em todas as capturas com nav. |
| 12 | **Resolvido** | Dot cinza como badge no ícone do monitor + chevron na linha do computador. |
| 13 | **Resolvido** | UI em PT consistente: status de agentes, roles (“agente/coordenador”), “editar”, cabeçalhos de streaming sem EN e “Esforço de raciocínio” traduzido (Light 11). Restam apenas nomes próprios/abreviações (“tokens”, “OAuth”, “Cap”). |
| 14 | **Parcial** | Hierarquia clara no card (“Mensagem” preto, “Parar” vermelho preenchido — Light 10/10b), mas persistem 6 botões visíveis por agente. |
| 15 | **Resolvido** | Botão “Escolher pasta” na tela de Sessões (Light 09/14) e seletor em folha com navegação (“Pasta acima”, listagem, “Usar esta pasta”, “Fechar”) em Light 09b. |
| 16 | **Parcial** | Título completo, badge “Atual” na linha do subtítulo e lápis em botão circular; persistem chevrons nus nas demais linhas, ausência de data relativa, subtítulos “demo/alpha/beta” e preview truncado na home (“…lig…”). |
| 17 | **Parcial** | Grade de atalhos completa e CTA fixo visível; em Light 12b o fim do formulário termina inteiro acima da barra. Residual médio: em meio de rolagem (Light 12), a barra cobre a metade do campo “Variável” — comportamento de barra fixa, hoje com padding de fim provado. |
| 18 | **Resolvido** | Seleção/valores dark corretos (Dark 05). |
| 19 | **Parcial** | Pelo escopo web: Light 06 mostra composer ancorado na base, com caret de foco visível no placeholder e “Parar” rotulado — a ancoragem/foco passam. Restam sem evidência: skeleton de carregamento (nenhuma captura). Demais estados (streaming, erro específico, vazio/offline) existem. Severidade residual: média. |
| 20 | **Parcial** | “Ver tudo” virou pill de ~56dp (Light 03/03b), lápis virou botão circular; persistem chevrons nus de ~24dp nas linhas de sessão (a linha inteira é a área, mas o glifo segue sem fronteira). |
| 21 | **Parcial** | Blobs inteiros dentro das margens, sem tocar tipografia; persistem o blob rosa atrás da quina do botão “Explorar”/cadeado sobre ele (problema 63) e ~15–20% de viewport vazia abaixo do microtexto. |
| 22 | **Resolvido** | Banner curto, completo e uniforme em todas as telas/temas. |
| 23 | **Pendente** | Linguagem segue pill-em-tudo (campos, botões, cards, chips); código de pareamento continua campo único espaçado, não 6 caixas. |
| 24 | **Resolvido** | “Exemplo” mono rotulado em 1 linha (Light 02/02b). |
| 25 | **Parcial** | Placeholder do código distinto e com contorno de erro; persistem campo único e chave de API sem mostrar/ocultar. |
| 26 | **Parcial** | Chip único em PT, controles de fonte e nota de trecho; faltam modo “Lado a lado” e linhas de contexto ao redor do trecho. |
| 27 | **Resolvido** | Slash e Ajuda com descrições completas na mesma regra. |
| 28 | **Parcial** | Reasoning em PT, em 2 fileiras horizontais de chips com largura de conteúdo, todos inteiros; “∞” em pill; tokens formatados (“61.140”). Persistem a 2ª fileira do Cap abaixo da dobra na captura do topo (Light 11) e a ausência de barra de uso de contexto. |
| 29 | **Resolvido** | Sem títulos duplicados. |
| 30 | **Resolvido** | Subtexto completo e switch rotulado “Desligado”. |
| 31 | **Resolvido** | Home com marca, busca e CTA. |
| 32 | **Resolvido** | Voltar circular também no Parear; “∞” em pill. |
| 33 | **Parcial** | Blobs inteiros e status com rótulo; persiste o cadeado sobre o blob rosa (problema 63). |
| 34 | **Pendente** | Vãos entre seções continuam grandes/irregulares (Modelos/Ajustes), “Verificar uso” segue botão dentro de cartão; nenhuma escala 8/16/24/32 evidenciável. |
| 35 | **Pendente** | Ícones opacos inalterados: cubo (modelo/composer/lista), velocímetro (tokens), banco de dados, martelo+chave-de-boca+lápis como 3 ícones de ferramenta e frasco do banner — nenhum rótulo novo. |
| 36 | **Resolvido** | Nenhum blob sobre marca, subtítulo ou parágrafo nos dois temas. |
| 37 | **Resolvido** | Banner completo em 1 linha em todas as telas/temas. |
| 38 | **Resolvido** | Placeholder “Buscar comandos…” na Ajuda (Light 08). |
| 39 | **Resolvido** | Indicador único no streaming: aviso “O agente está trabalhando…” (Light 04b/06), sem fileira “●●●”, sem EN no cabeçalho; “Parar” rotulado e seta de envio distinta no slash. |
| 40 | **Resolvido** | Segmented [A− | 100% | A+] + “Aa Quebrar linhas” em fileira única (Light 05). |
| 41 | **Resolvido** | “max” inteiro visível na 2ª fileira de reasoning (Light 11, Dark 04). |
| 42 | **Resolvido** | Sem linha “Atual:” duplicada. |
| 43 | **Resolvido** | Erro específico no campo (contorno + texto) com retry único (Light 02b). |
| 44 | **Resolvido** | Sem afirmação falsa de proteção: linha neutra com host vazio e aviso âmbar coerente com ws:// no erro. |
| 45 | **Parcial** | Chevron/dot corrigidos e “+” do topo removido; persiste “+ Nova conversa” como primário havendo “nenhum computador pareado”. |
| 46 | **Parcial** | “Mais” rotulado no topo e ações do card visíveis; o conteúdo do “Mais” segue oculto e o card mantém 6 botões. |
| 47 | **Resolvido** | Literais do código do chat inteiros em 1 linha (“‘Compactar contexto’”, Light 04, Dark 03). |
| 48 | **Resolvido** | Menu “/” termina limpo, sem cabeçalho órfão nem linha cortada (Light 07). |
| 49 | **Resolvido** | Nada de coluna vertical: reasoning voltou a fileiras horizontais (Light 11, Dark 04). |
| 50 | **Resolvido** | Erro único, “Tentar de novo” em largura total e “Parear” inteiro na viewport (Light 02b). |
| 51 | **Resolvido** | Light 14 mostra UI real de vazio/offline com CTA, não mais a página 404. |
| 52 | **Parcial** | Agora há fade de desvanecimento sob o composer (Light 04/Dark 03: o diff some em gradiente antes do composer), mas na posição de leitura o fim do diff continua ilegível pelo fade e “Abrir” só aparece ao rolar (Light 04b). |
| 53 | **Resolvido** | Menu “/” sem linha de skill cortada (Light 07). |
| 54 | **Resolvido** | Ações do topo empilhadas, largura total, alturas iguais (Light 10). |
| 55 | **Parcial** | Fim do formulário provado acima da barra em Light 12b; em meio de rolagem (Light 12) a barra ainda cobre metade do campo “Variável” — residual médio de sobreposição de barra fixa. |
| 56 | **Resolvido** | Chevron restaurado e dot como badge junto ao ícone do monitor (Light 03, Dark 02). |
| 57 | **Resolvido** | Blobs inteiros dentro da tela, sem corte de borda. |
| 58 | **Resolvido** | Linha neutra com host vazio: “Host na sua rede privada/Tailscale (100.x.x.x) ou https:// do servidor.” |
| 59 | **Resolvido** | Nota “Mostrando só o trecho editado — o arquivo completo abre pelo botão Abrir, no chat.” (Light 05). |
| 60 | **Parcial** | O caso do pareamento sumiu (link “Explorar” inteiro em Light 02b) e os fins de lista foram provados (capturas “b”). Persiste o corte na Ajuda: a descrição de “/rewind” termina com a 2ª linha cortada na base da folha (Light 08), sem fade. |
| 61 | **Parcial** | O estado existe e é real (Light 14), mas continua misturando offline + vazio: banner “Offline · Reconectando…”, corpo “Comece uma conversa nova…” e CTA “Tentar de novo”, com “Nova sessão” logo acima e busca habilitada sobre zero sessões. |
| 62 | **Resolvido** | Chips de Modelos com largura de conteúdo, alinhados à esquerda (Light 11, Dark 04). |
| 63 | **Pendente** | O cadeado do microtexto segue desenhado sobre a borda do blob rosa (cinza sobre rosa, parcialmente oculto), nos dois temas. |
| 64 | **Resolvido** | Subtítulo do cabeçalho do chat sem “· Simulação” duplicado (só modelo, Light 04/Dark 03). |

**Resumo da conferência (64 itens):** resolvidos 41 (nº 1, 2, 3, 4, 5, 7, 8, 11, 12, 13, 15, 18, 22, 24, 27, 29, 30, 31, 32, 36, 37, 38, 39, 40, 41, 42, 43, 44, 47, 48, 49, 50, 51, 53, 54, 56, 57, 58, 59, 62, 64); parciais 19 (nº 6, 9, 10, 14, 16, 17, 19, 20, 21, 25, 26, 28, 33, 45, 46, 52, 55, 60, 61); pendentes 4 (nº 23, 34, 35, 63).

## 2. Problemas novos / regressões (65 em diante)

65. **[médio] Light 07-slash-menu** — a folha do menu “/” sobrepõe a linha “Raciocínio · 1.2s” posicionada logo acima dela: entre a bolha do usuário e o card “COMANDOS” só se veem fantasmas cortados da linha de raciocínio (topo das letras), sem fade — o indicador recolhível fica ilegível exatamente quando o menu abre → correção: o menu deve empurrar o conteúdo (layout em fluxo, sem sobreposição) ou dispensar/ocultar a linha de raciocínio enquanto aberto; nenhum elemento pode terminar cortado ao meio sob uma folha.
66. **[médio] Light 12b-providers-bottom** — o cartão do provedor em uso trunca a lista de modelos no meio do nome (“claude-sonnet-4-5, claude-o…”), enquanto o cartão “openai” usa o formato “2 modelos” à direita → dois formatos de informação na mesma lista e um nome de modelo cortado sem expansão → correção: mesmo formato nos dois cartões — subtítulo com provedor/autenticação e contagem à direita (“2 modelos”), ou quebra em 2 linhas mono de 13sp sem reticências; nome de modelo nunca cortado no meio.
67. **[médio] Light 09b-folder-picker** — o seletor não marca seleção: nenhuma linha (api-server/jcode-pocket/ml-tools) aparece destacada/checkada nem indicada como pasta atual, o caminho corrente é só um texto mono cinza no topo e o botão preto “Usar esta pasta” não diz qual pasta será usada → ao abrir, não se sabe o que “Usar” confirma sem tocar numa linha por tentativa → correção: linha selecionada/atual com fundo distinto + check de 24dp à direita, e o botão primário nomeando a pasta (“Usar projetos” / “Usar jcode-pocket” conforme navegação), com altura de 56dp.
68. **[médio] Light 06-chat-keyboard** — o aviso em fluxo “O agente está trabalhando…” é desenhado sobre o fim do card de ferramenta: o diff inteiro fica sob o pill do aviso (só se vê o filete preto do diff acima do pill) e o botão “Abrir” some sob ele/abaixo → em pleno turno, concluir a leitura do diff exige rolar para longe do ponto de trabalho → correção: aviso como item em fluxo entre mensagens (margens de 12dp, nunca sobreposto a cards), com sombra/fade apenas na transição para o composer; o card aberto termina ≥16dp acima do aviso.
69. **[leve] Light 12b-providers-bottom** — a prévia do config.toml quebra a atribuição longa no meio: “base_url =” termina a linha e o valor “https://…” cai flush-left na linha seguinte, sem indentação → lê-se como chave separada → correção: preview em mono com rolagem horizontal própria (linhas nunca quebradas) ou, se quebrar, indentação pendente de 16dp e quebra apenas antes do valor.

## 3. Nota por critério, média ponderada e notas por tela

| Critério | Peso | Rod.4 | Rod.5 | Contribuição | Justificativa curta |
|---|---:|---:|---:|---:|---|
| Hierarquia visual e layout | 20% | 7,5 | 8,0 | 1,60 | Título/modelo completos, fins de lista provados em 4 telas, seletor de pastas integrado; persistem fade do composer sobre o diff, menu sobre a linha de raciocínio e corte na base da Ajuda. |
| Usabilidade e fluxo | 20% | 7,5 | 8,0 | 1,60 | Criar sessão sem digitar caminho, pareamento limpo, streaming com um indicador; persistem seleção ambígua no picker, “Nova conversa” sem pareamento e campo sob a barra em meio de rolagem. |
| Consistência do design system | 15% | 7,0 | 7,5 | 1,125 | PT completo (inclusive “raciocínio”), chips com largura de conteúdo, “∞” em pill, voltar circular único; persistem pill-em-tudo, ícones opacos e chevrons nus. |
| Legibilidade do chat, código, diffs e ferramentas | 15% | 7,0 | 7,5 | 1,125 | Nome do modelo inteiro, literais intactos, diff com fade sinalizado, TOML legível; persistem “Abrir” sob o fade na posição principal e placeholder do provedor truncado (66). |
| Estados: vazio, carregando, erro, offline, teclado, textos longos | 10% | 6,5 | 7,5 | 0,75 | Vazio/offline reais com retry, streaming/erro específicos e composer ancorado com foco (escopo web); falta apenas o estado de carregamento, sem nenhuma evidência. |
| Acessibilidade: contraste AA, alvos 48dp, fonte ampliada, TalkBack | 10% | 6,5 | 7,0 | 0,70 | “Ver tudo” em pill, lápis circular, título em 2 linhas e modelo completo ajudam leitura ampliada; persistem placeholders claros, chevrons nus e cadeado sobre blob. |
| Identidade, acabamento e animações | 10% | 6,0 | 6,5 | 0,65 | Blobs inteiros, Modelos/Agentes/Provedores terminando limpos; persistem o cadeado sobre o rosa, a linha de raciocínio sob o menu e descrições cortadas em bordas. |

**Média ponderada rodada 5:** (8,0×0,20) + (8,0×0,20) + (7,5×0,15) + (7,5×0,15) + (7,5×0,10) + (7,0×0,10) + (6,5×0,10) = 1,60 + 1,60 + 1,125 + 1,125 + 0,75 + 0,70 + 0,65 = **7,55** (rodada 4: 7,00; evolução +0,55).

Limite aplicado: bloqueador ≤6; grave ≤8. Sem bloqueadores; telas com graves residuais ficam ≤8.

| Tela | Nota | Motivo principal |
|---|---:|---|
| Light 01 onboarding | 7,5 | Blobs inteiros e sem colisões de tipografia; cadeado sobre o rosa (63) e vazio inferior. |
| Light 02 pair | 8,0 | Fluxo estável e limpo; teto pelo contraste de placeholders (6). |
| Light 02b pair-error | 8,0 | Erro único/localizado com retry e links inteiros na viewport; teto pelo campo único de código (25). |
| Light 03 home | 8,0 | “Ver tudo” em pill, chevron/badge corretos; teto por “Nova conversa” sem pareamento (45) e preview truncado (16). |
| Light 03b home-bottom | 8,0 | Fim de lista limpo com respiro acima da nav; preview truncado nas linhas. |
| Light 04 chat | 7,5 | Modelo completo no composer e cabeçalho sem duplicar status; fade do composer ainda esconde “Abrir” nesta posição (52). |
| Light 04b chat-streaming | 8,0 | Um único indicador de trabalho, “Parar” rotulado e modelo completo; “Raciocínio” com chevron sem rótulo. |
| Light 05 file-viewer | 8,0 | Wrap/controles/nota corretos; teto pela ausência de contexto e modo lado a lado (26). |
| Light 06 chat-keyboard | 7,0 | Composer ancorado na base com caret de foco visível (escopo web); aviso cobre o diff do card (68). |
| Light 07 slash-menu | 7,5 | Banner fora do texto e menu limpo; o menu cobre a linha “Raciocínio” (65). |
| Light 08 commands-sheet | 7,5 | Busca correta e lista legível; descrição de “/rewind” cortada na base da folha (60). |
| Light 09 sessions | 8,0 | Seletor de pastas integrado, título completo e lápis circular; teto pela ausência de datas (16). |
| Light 09b folder-picker | 7,5 | Folha limpa com navegação e ações claras; nenhuma linha marcada como atual/selecionada (67). |
| Light 10 agents | 7,5 | Fileiras iguais no topo e PT completo; 6 botões por card (14). |
| Light 10b agents-bottom | 8,0 | Fim provado: “Novo agente” e texto de segurança inteiros acima da nav; densidade de botões permanece. |
| Light 11 models | 7,5 | “Esforço de raciocínio” em PT, chips com largura de conteúdo; 2ª fileira do Cap abaixo da dobra nesta captura. |
| Light 11b models-bottom | 8,0 | Lista de modelos com estado desabilitado rotulado (“Sem login · Indisponível”), Skills/MCP e fim acima da nav. |
| Light 12 providers | 7,5 | Grade + CTA fixo; em meio de rolagem a barra cobre o campo “Variável” (55 residual). |
| Light 12b providers-bottom | 7,5 | Prévia do TOML e fim de formulário limpos acima da barra; subtítulo do provedor em uso truncado (66). |
| Light 13 settings | 7,5 | Idêntica às rodadas anteriores: limpa, com vãos de seção grandes. |
| Light 14 empty-sessions | 7,5 | Vazio/offline reais com retry e seletor de pastas; mistura os dois estados e mantém busca habilitada (61). |
| Dark 01 onboarding | 7,0 | Igual ao light, com microtexto/cadeado menos legíveis sobre preto e o cadeado sobre o rosa (63). |
| Dark 02 home | 8,0 | “Ver tudo” em pill e linha do computador corretas no dark; preview truncado permanece. |
| Dark 03 chat | 7,5 | Modelo completo e diff com fade sinalizado; “Abrir” sob o fade nesta posição (52). |
| Dark 04 models | 7,5 | Heading em PT e chips com largura de conteúdo no dark; Cap abaixo da dobra nesta captura. |
| Dark 05 providers | 7,5 | Idêntico ao light em grade/seleção; barra sobre o campo em meio de rolagem (55). |
| Dark 06 settings | 7,5 | Idêntico ao light. |

Maior nota de tela: 8,0 (Light 02, 02b, 03, 03b, 04b, 05, 09, 10b, 11b; Dark 02). Menor: 7,0 (Light 06, Dark 01). Nenhuma tela ≥9.

## 4. Top 3 problemas atuais

1. **Sobreposições em fluxo ainda comem conteúdo nas bordas (problemas 65, 68, 60 residual e 52 parcial).** O menu “/” cobre a linha de raciocínio, o aviso de trabalho cobre o diff, o composer (agora com fade) ainda esconde “Abrir” na posição principal de leitura e a descrição de “/rewind” termina cortada na folha. É o mesmo defeito de acabamento em 4 telas diferentes.
2. **Contraste de placeholders/secundários persiste há 5 rodadas (problema 6).** “Buscar sessões…”, “100.x.x.x…”, “sk-…”, “TS” e o microtexto escuro seguem cinza-claro; é o único grave de acessibilidade ainda aberto e aparece em onboarding, pareamento, sessões, provedores e código.
3. **Densidade e truncamento de listas (problemas 14 e 16).** Cada agente ainda expõe 6 botões (mesmo com hierarquia), o preview da sessão atual trunca em “…lig…” na home, nenhuma sessão mostra data e o provedor em uso trunca “claude-o…” (problema 66). São as fricções que separam um 8,0 limpo de um 9+ profissional.

## 5. Veredito

- **Bloqueadores restantes: 0** (mantido).
- **Graves restantes: 3.** Permanecem: nº 6 (contraste de placeholders/textos secundários), nº 14 (densidade de 6 botões por agente) e nº 16 (preview de sessão truncado e ausência de datas). Saíram da conta por resolução ou rebaixamento: nº 4 e nº 7 (resolvidos), nº 13 e nº 15 (resolvidos), nº 17 (residual médio de barra fixa, com fim provado), nº 19 (residual médio: só falta carregamento; teclado avaliado pelo escopo web) e nº 20 (residual médio: “Ver tudo” e lápis corrigidos restam chevrons). Nenhum grave novo (maior novidade: índice 65–68, todos médios).
- **Média ponderada: 7,55** contra 7,00 da rodada 4 (**+0,55**). Maior nota de tela: 8,0; nenhuma ≥9.
- **Critério “aprovado” (média ≥9,5, nenhuma tela <9, zero bloqueadores/graves): NÃO ATENDIDO** — bloqueadores zerados, mas média, telas e os 3 graves residuais reprovam. A rodada 5 resolveu os itens estruturais pendentes desde a rodada 1 (modelo completo, seletor de pastas, fins de lista, vazio real); o que resta é acabamento de borda e de contraste, não arquitetura.

Régua objetiva para a rodada 6: zero sobreposições de elementos em fluxo (menu sobre “Raciocínio”, aviso sobre o diff, cadeado sobre blob) e zero glifo cortado em bordas (Ajuda, Cap, folhas); placeholders e textos secundários a ≥4,5:1 nos dois temas; agente com no máximo 3 ações visíveis por card; sessões com data relativa e preview em 2 linhas sem reticência; e uma captura de carregamento (skeleton) para fechar a matriz de estados.
