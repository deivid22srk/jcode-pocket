# PocketCode — Crítica de design, rodada 4

Escopo: somente as 23 capturas da rodada 4 (17 light, 6 dark), sem leitura de código. O selo “Simulação” foi ignorado quanto à veracidade; avaliado quando ocupa, oculta ou trunca. Conferência contra os 59 problemas das rodadas 1–3 (média rodada 3: 6,50): **33 resolvidos, 20 parciais, 6 pendentes**.

## 1. Conferência item a item (problemas 1–59)

| Nº | Status | Evidência visível na rodada 4 |
|---|---|---|
| 1 | **Parcial** | Banner no fluxo e texto inteiro em Light 04/04b/06 e Dark 03. Residual: em Light 07 (menu “/” aberto) a 1ª linha “Pronto: o composer…” volta a ter o topo das letras cortado sob o banner. |
| 2 | **Resolvido** | Diff do chat quebra completo dentro do card (Light 04b). A cobertura residual é do composer (problema 52), não do diff. |
| 3 | **Resolvido** | Visualizador com wrap ligado, linha 2 inteira em 2 linhas visuais e bloco justo ao conteúdo (Light 05). |
| 4 | **Parcial** | Home termina com respiro acima da nav (Light 03b) e Ajustes idem. Restam: cabeçalho do card “lyra” cortado pela nav em Light 10 (só o topo de “lyra/coordenador/Atual” aparece) e a 2ª fileira do Cap de contexto cortada pela nav em Modelos (problema 60). Gravidade residual: grave. |
| 5 | **Resolvido** | Pareamento em 2 passos estável (Light 02/02b). |
| 6 | **Parcial** | Placeholders seguem cinza-claro sobre cinza-claro (“Buscar sessões…”, “100.x.x.x…”, “sk-…”) e “TS” é cinza pequeno sobre preto; “Copiar” e rótulos estão legíveis. |
| 7 | **Parcial** | Título da sessão resolvido: agora quebra em 2 linhas completas no cabeçalho (“Menu / e diffs no / composer”, Light 04/04b/06/07, Dark 03). Persiste o nome do modelo truncado no composer (“claude-sonnet-4…”) nas 5 telas de chat. |
| 8 | **Resolvido** | “Recolher ^” e botão “Abrir Composer.tsx” presentes (Light 04b). |
| 9 | **Parcial** | Descrições do slash estão completas e agora em 1 linha (Light 07). Persiste a coluna dupla consumindo ~40% da largura antes da descrição. |
| 10 | **Parcial** | Ajuda tem grab handle, busca e lista legível; mas o próximo item (“Voltar conversa”) nasce cortado pela metade na base da folha (problema 60). |
| 11 | **Resolvido** | Nav rotulada em todas as capturas com nav. |
| 12 | **Resolvido** | Dot cinza como badge no canto do ícone do monitor + chevron restaurado na linha do computador (Light 03, Dark 02). |
| 13 | **Parcial** | PT resolvido em agentes (“agente/coordenador”), ferramenta (“editar”) e cabeçalhos de streaming (sem “writing/thinking” no subtítulo). Persiste EN em “Esforço de reasoning” (Light 11/Dark 04). |
| 14 | **Parcial** | “Mensagem” primário preto e “Parar” destrutivo vermelho preenchido; topo em 2 linhas de largura total com alturas iguais. Persiste a densidade: 6 botões visíveis no card do agente. |
| 15 | **Pendente** | “Nova sessão” continua exigindo digitar o caminho absoluto no campo pill; nenhum seletor/botão de pasta apareceu (Light 09; em Light 14 o campo traz o placeholder “/home/voce/projeto”). |
| 16 | **Parcial** | Título completo com o badge “Atual” movido para a linha do subtítulo (“demo ●Atual”) e lápis agora dentro de botão circular de ~56dp (Light 09). Persistem chevrons nus nas demais linhas, ausência de data relativa e subtítulos “demo/alpha/beta” sem significado. |
| 17 | **Parcial** | Grade de atalhos completa e CTA fixo “Salvar e aplicar” visível. Residual inalterado: a barra cobre a metade inferior do campo “Variável da chave” (problema 55). |
| 18 | **Resolvido** | Seleção/valores dark corretos (Dark 05). |
| 19 | **Parcial** | Vazio/offline reais com retry em Light 14 e streaming limpo em Light 04b. Mas Light 06 (“chat-keyboard”) continua sem teclado visível pela 4ª rodada e não há captura de carregamento. |
| 20 | **Parcial** | Lápis agora é botão circular; “Abrir”/“Parar” rotulados ≥48dp. “Ver tudo” continua texto solto de ~24dp e chevrons de linha continuam glifos nus. |
| 21 | **Parcial** | Blobs agora inteiros dentro das margens, sem tocar título/parágrafo/botões. Restam o ícone de cadeado do rodapé sobre a borda do blob rosa (problema 63) e ~20% de viewport vazia abaixo do microtexto. |
| 22 | **Resolvido** | Banner curto, completo e idêntico em todas as telas/temas. |
| 23 | **Pendente** | Tudo segue pill do mesmo raio (campos, botões, chips, segmented esticados); código de pareamento segue campo único espaçado. |
| 24 | **Resolvido** | Bloco “Exemplo” agora cabe em 1 linha mono rotulada, com altura reduzida (Light 02/02b). |
| 25 | **Parcial** | Placeholder do código distinto e com contorno de erro no estado 02b; persistem campo único (sem 6 caixas) e chave de API sem mostrar/ocultar. |
| 26 | **Parcial** | Chip único em PT, segmented de fonte e nota de trecho (Light 05). Faltam modo “Lado a lado” e linhas de contexto além das 2 do trecho. |
| 27 | **Resolvido** | Slash e Ajuda com descrições completas na mesma regra (Light 07/08). |
| 28 | **Parcial** | Reasoning restaurado em horizontal com os 6 chips inteiros em 2 fileiras; “∞” agora é pill igual aos demais; tokens formatados. Persistem a 2ª fileira do Cap cortada pela nav (problema 60) e a ausência de barra de uso. |
| 29 | **Resolvido** | Sem títulos duplicados em Provedores nem em Ajustes. |
| 30 | **Resolvido** | Subtexto completo e switch rotulado “Desligado”. |
| 31 | **Resolvido** | Home com marca, busca e CTA “Nova conversa”. |
| 32 | **Resolvido** | Botão voltar do Parear agora é círculo como os demais (Light 02/02b) e o “∞” virou pill no segmented de contexto. |
| 33 | **Parcial** | Blobs inteiros e sem colisões (exceto o cadeado sobre o rosa, problema 63); “orion” dark com contorno e status com rótulo textual. |
| 34 | **Pendente** | Vãos entre seções continuam grandes/irregulares (Modelos, Ajustes), “Verificar uso” segue botão dentro de cartão e não há escala 8/16/24/32 evidenciável. |
| 35 | **Pendente** | Cubo (modelo), velocímetro (tokens), banco de dados (provedores/salvar), martelo+chave-de-boca (ferramenta) e frasco (banner) inalterados e sem rótulo novo. |
| 36 | **Resolvido** | Nenhum blob toca marca, subtítulo, botões ou parágrafo nos dois temas. |
| 37 | **Resolvido** | Banner completo em 1 linha em todas as telas, inclusive Provedores. |
| 38 | **Resolvido** | Placeholder da Ajuda agora é “Buscar comandos…” (Light 08). |
| 39 | **Parcial** | Cabeçalho sem EN de estado (“claude-sonnet-4-5” limpo), “Parar” rotulado e seta de envio distinta no slash. Persistem 2 indicadores simultâneos no streaming (fileira “●●●” sozinha + aviso “O agente está trabalhando…”). |
| 40 | **Resolvido** | Segmented [A− | 100% | A+] + “Aa Quebrar linhas” rotulado em fileira única (Light 05). |
| 41 | **Resolvido** | Reasoning em 2 fileiras horizontais com “max” inteiro visível (Light 11, Dark 04). |
| 42 | **Resolvido** | Sem linha “Atual:” duplicada sob o campo da pasta. |
| 43 | **Resolvido** | Erro específico com contorno no campo, texto “Código expirado…” e “Tentar de novo” em largura total; o cartão genérico sumiu (Light 02b). |
| 44 | **Resolvido** | Sem claim “protegida (wss://)”: estado vazio usa linha neutra informativa e o erro usa o aviso âmbar coerente de ws:// em rede privada. |
| 45 | **Parcial** | “+” do cabeçalho removido e chevron da linha do computador restaurado. Persiste “+ Nova conversa” como primário estando “nenhum computador pareado”. |
| 46 | **Parcial** | Topo com “{…} Mais” rotulado e ações do card visíveis. Persistem o conteúdo oculto do “Mais” e os 6 botões do card. |
| 47 | **Resolvido** | Bloco de código do chat não parte mais literais: “‘Compactar contexto’” cabe inteiro em 1 linha (Light 04, Dark 03). |
| 48 | **Resolvido** | Menu “/” termina limpo após clicável visível, sem cabeçalho “SKILLS” órfão nem linha cortada (Light 07). |
| 49 | **Resolvido** | Coluna vertical de Modelos desfeita: reasoning voltou a fileiras horizontais alinhadas à esquerda (Light 11, Dark 04). O corte residual migrou para o Cap (problema 60). |
| 50 | **Resolvido** | Erro de pareamento com mensagem única específica, retry em largura total e “Parear” inteiro na viewport (Light 02b). |
| 51 | **Resolvido** | Light 14 agora mostra UI real do app: banner “Offline · Reconectando…”, estado vazio “Nenhuma sessão por aqui” com ícone, texto e CTA “Tentar de novo”. A página 404 sumiu. |
| 52 | **Pendente** | O composer continua cobrindo o fim do diff (“[text]);” cortado pela metade) e o botão “Abrir”” em Light 04 e Dark 03, sem padding inferior/fade evidenciável. Em Light 04b, outra posição de rolagem, ambos aparecem. |
| 53 | **Resolvido** | Nenhuma linha de skill cortada: o menu termina em “/resume” com a base do card limpa (Light 07). |
| 54 | **Resolvido** | Ações do topo empilhadas em largura total, 1 linha cada, alturas iguais (Light 10). |
| 55 | **Pendente** | A barra “Salvar e aplicar” continua sobrepondo a metade inferior do campo “Variável da chave no servidor” nos dois temas (Light 12, Dark 05). |
| 56 | **Resolvido** | Chevron restaurado à direita e dot cinza como badge sobre o ícone do monitor, não mais solto na margem (Light 03, Dark 02). |
| 57 | **Resolvido** | Blobs inteiros dentro da tela nos dois temas (Light 01, Dark 01), sem corte de borda. O cadeado sobre o rosa é resíduo novo (problema 63). |
| 58 | **Resolvido** | Com host vazio, a linha virou neutra: “Host na sua rede privada/Tailscale (100.x.x.x) ou https:// do servidor.” (Light 02). |
| 59 | **Resolvido** | Nota “Mostrando só o trecho editado — o arquivo completo abre pelo botão Abrir, no chat.” abaixo do bloco (Light 05). |

**Resumo da conferência (59 itens):** resolvidos 33 (nº 2, 3, 5, 8, 11, 12, 18, 22, 24, 27, 29, 30, 31, 32, 36, 37, 38, 40, 41, 42, 43, 44, 47, 48, 49, 50, 51, 53, 54, 56, 57, 58, 59); parciais 20 (nº 1, 4, 6, 7, 9, 10, 13, 14, 16, 17, 19, 20, 21, 25, 26, 28, 33, 39, 45, 46); pendentes 6 (nº 15, 23, 34, 35, 52, 55).

## 2. Problemas novos / regressões (60 em diante)

60. **[médio] Light 11-models/Dark 04-models, Light 08-commands-sheet e Light 02b-pair-error** — padrão repetido de “último elemento cortado pela borda, sem fade”: a 2ª fileira do Cap de contexto (“400k/1M”) termina com a metade inferior cortada pela nav inferior; a folha de Ajuda termina com o próximo item (“Voltar conversa”) cortado pela metade na base da folha; e o link “Explorar com dados simulados” nasce com só o topo das letras na base da viewport do erro de pareamento → em 3 telas o fim do conteúdo parece erro, não continuação rolável → correção: regra única de fim de área rolável — última linha/elemento sempre inteiro com padding inferior de 24dp (16dp acima de nav/barras fixas) ou totalmente fora da viewport com fade de 24dp sinalizando a rolagem; zero glifos cortados ao meio em qualquer captura.
61. **[médio] Light 14-empty-sessions** — o novo estado mistura vazio com offline de forma incoerente: o banner diz “Offline · Reconectando…”, o corpo diz “Comece uma conversa nova para ver as sessões do servidor” e o CTA preto central é “Tentar de novo” (retry), enquanto logo acima já existe o botão “+ Nova sessão nesta pasta”; o campo de busca segue editável procurando em zero sessões offline → o usuário não sabe se deve criar, reconectar ou buscar → correção: um estado por vez — offline: banner + “Tentar de novo”; vazio online: ícone + “Nenhuma sessão ainda” + CTA primário “Nova conversa”; busca desabilitada (ou oculta) nos dois estados, com o campo de pasta indicando placeholder como placeholder (“/home/voce/projeto” em cinza mais claro que valor digitado).
62. **[leve] Light 11-models e Dark 04-models** — os segmented de reasoning e de Cap agora esticam cada chip para ocupar terços iguais da largura (cada pill ≈105dp, com “none” e “∞” tão largos quanto “medium/100k”), desproporcionais ao comprimento do rótulo e diferentes da fileira de atalhos de Provedores, onde os chips têm a largura do conteúdo → ritmo visual irregular entre segmented controls → correção: chips com largura do conteúdo (mínimo de 72dp, padding horizontal de 16dp, gap de 8dp), no máximo 2 fileiras alinhadas à esquerda, mantendo altura de 48dp.
63. **[leve] Light 01-onboarding e Dark 01-onboarding** — o ícone de cadeado do microtexto de segurança ficou desenhado sobre a borda superior do blob rosa (cinza sobre rosa, parcialmente sobreposto ao blob), quase ilegível e visualmente “colado” na decoração → o único selo de segurança da primeira tela perde contraste e parece acidente → correção: cadeado dentro da caixa de texto, a ≥16dp de qualquer blob, em cor com contraste ≥4,5:1 sobre o fundo; nenhum elemento funcional sobre decoração.
64. **[leve] Light 04-chat e Dark 03-chat** — o cabeçalho de 2 linhas do título criou um pill de ~96dp de altura muito mais alto que os botões laterais (voltar/“…” de ~56dp, alinhados ao topo), e o subtítulo ocioso adiciona “· Simulação” duplicando o banner imediatamente abaixo (“Simulação — nenhum computador conectado”) → cabeçalho pesado e status repetido em 2 linhas adjacentes → correção: subtítulo apenas com modelo/estado real (sem “Simulação” quando o banner já o anuncia) e botões laterais centrados verticalmente no pill; altura total do cabeçalho ≤80dp.

## 3. Nota por critério, média ponderada e notas por tela

| Critério | Peso | Rod.3 | Rod.4 | Contribuição | Justificativa curta |
|---|---:|---:|---:|---:|---|
| Hierarquia visual e layout | 20% | 7,0 | 7,5 | 1,50 | Título do chat completo, Modelos horizontal de novo, Agentes com fileiras iguais e erro em coluna única; persistem cortes nas bordas (Cap, Ajuda, “lyra”) e composer sobre o card. |
| Usabilidade e fluxo | 20% | 7,0 | 7,5 | 1,50 | Pareamento, Streaming, Sessions (“Atual” + lápis circular) e Provedores fluem; persistem path manual, nome do modelo truncado, barra sobre o campo e teclado não evidenciado. |
| Consistência do design system | 15% | 6,5 | 7,0 | 1,05 | Voltar circular em tudo, “∞” em pill, roles e “editar” em PT, banner único; persistem “reasoning” em EN, pill em tudo, ícones opacos e chips esticados de Modelos. |
| Legibilidade do chat, código, diffs e ferramentas | 15% | 6,5 | 7,0 | 1,05 | Título inteiro, literais de código intactos, diff/arquivo quebrando completos e nota de trecho; persistem modelo truncado no composer, “Abrir” sob o composer e placeholders de baixo contraste. |
| Estados: vazio, carregando, erro, offline, teclado, textos longos | 10% | 6,0 | 6,5 | 0,65 | Vazio/offline com retry virou UI real e o erro ficou específico; a captura de teclado segue sem teclado pela 4ª rodada e carregamento continua sem evidência. |
| Acessibilidade: contraste AA, alvos 48dp, fonte ampliada, TalkBack | 10% | 6,0 | 6,5 | 0,65 | Título em 2 linhas ajuda fonte ampliada, lápis virou botão circular, “Parar/Quebrar linhas” rotulados; persistem placeholders claros, “Ver tudo”/chevrones sem 48dp visível e cadeado sobre blob. |
| Identidade, acabamento e animações | 10% | 5,5 | 6,0 | 0,60 | Blobs inteiros e sem colisões, banner limpo, Modelos restaurado; persistem cortes de borda em 3 telas, chips esticados, cabeçalho alto no chat e cadeado sobre decoração. |

**Média ponderada rodada 4:** (7,5×0,20) + (7,5×0,20) + (7,0×0,15) + (7,0×0,15) + (6,5×0,10) + (6,5×0,10) + (6,0×0,10) = 1,50 + 1,50 + 1,05 + 1,05 + 0,65 + 0,65 + 0,60 = **7,00** (rodada 3: 6,50; evolução +0,50).

Limite aplicado: bloqueador ≤6; grave ≤8. Sem bloqueadores abertos; telas com graves residuais ficam ≤8.

| Tela | Nota | Motivo principal |
|---|---:|---|
| Light 01 onboarding | 7,5 | Blobs inteiros sem colisões; cadeado sobre o blob rosa (63), rodapé inferior vazio e contraste do microtexto. |
| Light 02 pair | 8,0 | Padronizado: voltar circular, exemplo em 1 linha, linha informativa neutra; teto pelos placeholders de baixo contraste (6). |
| Light 02b pair-error | 7,5 | Erro único e localizado com retry em largura total e “Parear” inteiro; link “Explorar” cortado na base (60). |
| Light 03 home | 7,5 | Chevron restaurado e dot como badge; “Nova conversa” primário sem pareamento (45), preview truncado e “Ver tudo” sem alvo. |
| Light 03b home-bottom | 8,0 | Fim de lista limpo acima da nav; teto pelo preview truncado das sessões (16). |
| Light 04 chat | 7,0 | Título completo em 2 linhas e código intacto; composer cobre diff/“Abrir” (52), modelo truncado (7) e “Simulação” duplicado no cabeçalho (64). |
| Light 04b chat-streaming | 7,5 | Cabeçalho limpo, “Parar” rotulado, “editar” em PT; fileira “●●●” redundante com o aviso (39) e modelo truncado. |
| Light 05 file-viewer | 8,0 | Wrap, controles rotulados, chip em PT e nota de trecho; teto pela ausência de contexto/lado a lado (26) e vazio abaixo da nota. |
| Light 06 chat-keyboard | 6,5 | Sem teclado pela 4ª rodada; diff oculto sob o aviso de trabalho nesta posição e modelo truncado — o composer ao menos está ancorado na base. |
| Light 07 slash-menu | 7,0 | Menu termina limpo e descrições completas; banner corta o topo da 1ª linha do chat atrás (1 residual) e modelo truncado. |
| Light 08 commands-sheet | 7,5 | Placeholder correto (“Buscar comandos…”); próximo item cortado na base da folha (60). |
| Light 09 sessions | 7,5 | Título completo, badge abaixo do título e lápis em botão circular; path absoluto manual (15) e chevrons nus nas outras linhas. |
| Light 10 agents | 7,0 | Topo em fileiras iguais e roles em PT; 6 botões no card (14) e cabeçalho do “lyra” cortado pela nav (4). |
| Light 11 models | 7,0 | Reasoning horizontal restaurado com os 6 chips inteiros; 2ª fileira do Cap cortada pela nav (60) e chips esticados (62). |
| Light 12 providers | 7,5 | Grade e CTA fixo corretos; barra sobre o campo “Variável” (55). |
| Light 13 settings | 7,5 | Idêntica à rodada 3: limpa, com vãos de seção grandes. |
| Light 14 empty-sessions | 7,5 | Estado vazio/offline real com retry (51 resolvido); mistura vazio+offline e busca habilitada sem sessões (61). |
| Dark 01 onboarding | 7,0 | Igual ao light, com microtexto/cadeado ainda menos legíveis sobre preto e o cadeado sobre o rosa (63). |
| Dark 02 home | 7,5 | Correções da home aplicadas no dark (chevron, badge, banner); preview truncado e “Ver tudo” persistem. |
| Dark 03 chat | 7,0 | Título completo e código intacto; composer cobre o diff (52) e modelo truncado. |
| Dark 04 models | 7,0 | Horizontal restaurado no dark; Cap cortado pela nav (60) e chips esticados (62). |
| Dark 05 providers | 7,5 | Grade/seleção/valores corretos; barra sobre o campo “Variável” (55). |
| Dark 06 settings | 7,5 | Idêntica à rodada 3 no dark. |

Maior nota de tela: 8,0 (Light 02, Light 03b, Light 05). Nenhuma tela ≥9.

## 4. Top 3 problemas atuais

1. **Cortes nas bordas viraram o defeito-sistema da rodada (problemas 60, 4 residual, 55 e 52).** Cap de contexto meio cortado pela nav, próximo comando meio cortado na folha, “lyra” meio cortado pela nav, campo “Variável” meio coberto pela barra de Salvar e diff/“Abrir” sob o composer: em 5 telas o conteúdo termina no meio em vez de terminar inteiro ou sumir com fade. É o defeito mais visível e o mais repetido.
2. **O estado de teclado continua inexistente como evidência — e o composer segue engolindo conteúdo (problemas 19 parcial e 52 pendente).** Quarta captura “chat-keyboard” sem teclado; na captura principal do chat, o composer cobre o fim do diff e o botão Abrir. O centro do produto (conversar com o agente) ainda tem a leitura interrompida na base.
3. **Pendências antigas de identificação e entrada (problemas 7 parcial, 15 e 23/35 pendentes).** O nome do modelo trunca no composer desde a rodada 1, criar sessão ainda exige digitar caminho absoluto e a linguagem visual segue pill-em-tudo com ícones opacos (cubo, velocímetro). Nada disso é novo — é o que separa um 7,0 funcional de um 9+ profissional.

## 5. Veredito

- **Bloqueadores restantes: 0** (mantido; nenhum novo nesta rodada).
- **Graves restantes: 11.** Origem rodada 1 (10): nº 4 (residual de nav), 6, 7 (residual: só o modelo truncado), 13, 14, 15, 16, 17 (residual: barra sobre o campo), 19 e 20. Origem rodada 2 (1): nº 39 (parcial). Resolvidos desde a rodada 3: nº 38 e nº 43; resolvidos os graves da rodada 3 (nº 49, 50, 51). Nenhum grave novo na rodada 4 (o problema 60 é médio).
- **Média ponderada: 7,00** contra 6,50 da rodada 3 (**+0,50**). Maior nota de tela: 8,0; nenhuma tela ≥9 (mínima: 6,5).
- **Critério “aprovado” (média ≥9,5, nenhuma tela <9, zero bloqueadores/graves): NÃO ATENDIDO.** A rodada 4 é a mais limpa do ciclo (33 de 59 itens resolvidos, bloqueadores zerados, vazio real), mas a distância para 9,5 segue grande: faltam o nome do modelo inteiro, um teclado evidenciado, um caminho de pasta selecionável, e o fim das sobreposições/cortes de borda em chat, modelos, agentes e provedores.

Régua objetiva para a rodada 5: zero elemento cortado pela metade em qualquer borda (nav, folha, barra fixa, viewport) nas 23 capturas; composer sem cobrir diff/“Abrir” em posição de fim de conversa; captura de teclado com teclado visível ocupando a base; nome completo do modelo no composer; seletor de pasta em “Nova sessão”; e campo “Variável da chave” inteiro acima da barra de salvar no fim da rolagem.
