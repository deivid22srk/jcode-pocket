# PocketCode — Crítica de design, rodada 3

Escopo: somente as 23 capturas da rodada 3 (17 light, 6 dark), sem leitura de código. O selo “Simulação” foi ignorado quanto à veracidade; avaliado quando ocupa, oculta ou trunca. Conferência contra os 48 problemas das rodadas 1–2 (média rodada 2: 5,93): **18 resolvidos, 23 parciais, 7 pendentes**.

## 1. Conferência item a item (problemas 1–48)

| Nº | Status | Evidência visível na rodada 3 |
|---|---|---|
| 1 | **Parcial** | Núcleo resolvido: o banner entrou no fluxo e a 1ª linha do chat está inteira em Light 04 (“Hoje” + bolha do usuário visíveis) e Dark 03. Residual médio: em Light 04b/06 sobra um filete preto (borda do card/bolha) espreitando sob a borda inferior do banner durante a rolagem. O bloqueador foi rebaixado a médio. |
| 2 | **Resolvido** | Diff do chat continua quebrando dentro do card nas 2 linhas (Light 04b: “[text]);” inteiro). Em Light 04/Dark 03 a 2ª linha é parcialmente coberta pelo composer flutuante — problema novo 52, não mais o diff. |
| 3 | **Resolvido** | Visualizador com “Quebrar linhas” ligado: a linha 2 quebra (“+const slash = useMemo(() =>” / “parseSlash(text), [text]);”) e o bloco preto agora tem a altura do conteúdo, sem os ~60% de vazio interno (Light 05). |
| 4 | **Parcial** | Light 03b prova o fim da lista da home com respiro acima da nav (3ª sessão e divisor inteiros). Restam: card “lyra” terminando sob a nav em Light 10 e o chip “max” cortado pela nav em Modelos (problema 49). Severidade residual: grave. |
| 5 | **Resolvido** | Pareamento segue em 2 passos com “Escanear QR” primário e “Parear” junto aos campos (Light 02/02b). |
| 6 | **Parcial** | “Copiar” e rótulos estão legíveis; persistem placeholders cinza-claro sobre cinza-claro (“Buscar sessões…”, “100.x.x.x…”, “sk-…”), “TS” cinza sobre preto e o microtexto do onboarding dark apagado. |
| 7 | **Pendente** | Título “Menu / e diffs no comp…” e chip “claude-sonnet-4…” truncados em todas as telas de chat, sem expansão visível. Terceira rodada idêntica. |
| 8 | **Resolvido** | “Recolher ^” e botão “Abrir Composer.tsx” com chevron presentes (Light 04b). |
| 9 | **Parcial** | Descrições do slash quebram completas em 2 linhas (Light 07). Persistem a coluna dupla desperdiçando ~40% da largura e a linha de skill cortada na base do card (problema 53). |
| 10 | **Resolvido** | Folha de Ajuda com grab handle, busca fixa e “/unsave” inteiro com respiro (Light 08). O placeholder errado é o problema 38. |
| 11 | **Resolvido** | Nav com rótulos “Início/Sessões/Agentes/Modelos/Ajustes” em todas as capturas com nav. |
| 12 | **Resolvido** | Dot cinza ao lado de “Nenhum computador pareado” (Light 03, Dark 02). O chevron sumiu da linha — ver problema 56. |
| 13 | **Parcial** | Agentes e arquivo agora em PT (“em execução/pronto/concluído”; chip “modificado · editar”). Persistem EN: “agent/coordinator” (Light 10), “edit” no card de ferramenta do chat e “writing/thinking/running edit” nos cabeçalhos de streaming (Light 04b/06/07). |
| 14 | **Parcial** | “Mensagem” preto primário e “Parar” agora vermelho preenchido com texto branco (Light 10). Mas o card voltou a mostrar 6 botões (Status e Resumo reapareceram) e os pills do topo têm alturas desiguais (problema 54). |
| 15 | **Pendente** | Sem seletor de pastas: o campo continua sendo o caminho absoluto digitável “/home/dev/projetos/jcode-pocket”. Só o rótulo encurtou para “Pasta do projeto” e a linha duplicada sumiu (problema 42 resolvido). |
| 16 | **Parcial** | Linhas uniformes e subtítulos curtos (“demo/alpha/beta”), mas o título segue cortado em “Menu / e diffs no c…” pelo badge “Atual” na mesma linha, o lápis segue exclusivo da 1ª linha e não há data relativa. |
| 17 | **Parcial** | Atalhos agora em grade de 3 linhas com todos os chips inteiros e CTA “Salvar e aplicar” fixo visível (Light 12, Dark 05). Residual: a barra fixa cobre a metade inferior do campo “Variável da chave” (problema 55). |
| 18 | **Resolvido** | Seleção e valores dark corretos (“NVIDIA NIM” branco, valores em branco) em Dark 05. |
| 19 | **Parcial** | Streaming com “Parar” rotulado, erro de pareamento específico e fim de lista da home com padding (Light 03b). Mas Light 06 (“chat-keyboard”) continua sem teclado e Light 14 (“empty-sessions”) é uma página 404 crua do servidor, não um estado do app (problema 51). Sem captura de carregamento. |
| 20 | **Parcial** | “Abrir” e “Parar” são botões rotulados de ≥48dp. “Ver tudo” continua texto solto, o lápis continua ícone nu e chevrons de linha continuam glifos de ~24dp. |
| 21 | **Parcial** | As colisões de texto sumiram: os blobs agora sangram cortados pelas bordas sem tocar título, parágrafo ou botões (Light 01, Dark 01). Persistem o corte pela metade nas 4 bordas (problema 57) e ~20–25% de viewport vazia abaixo do microtexto. |
| 22 | **Resolvido** | Banner curto e completo em 1 linha em todas as telas e temas: “Simulação — nenhum computador conectado” (inclusive Provedores). |
| 23 | **Pendente** | Tudo continua pill do mesmo raio: campos, botões, chips e cards; código de pareamento segue campo único espaçado, não 6 caixas. |
| 24 | **Parcial** | Bloco “Exemplo” mono rotulado permanece, mas pesado (~90dp pretos) logo acima do campo Host, competindo com o passo 1. |
| 25 | **Parcial** | Placeholder do código se distingue da porta e o campo ganha contorno vermelho no erro (Light 02b). Persistem campo único e chave de API sem mostrar/ocultar. |
| 26 | **Parcial** | Chip único em PT (“modificado · editar · +1 −0”) e segmented A−/100%/A+. Falta o modo “Lado a lado” e contexto além das 2 linhas (problema 59). |
| 27 | **Resolvido** | Slash e Ajuda mantêm quebra em 2 linhas idêntica (Light 07/08). |
| 28 | **Parcial** | Tokens formatados e sem chip de versão. Mas os chips de reasoning viraram coluna vertical centrada que empurra “Cap de contexto” para fora da tela (problema 49); “∞” e barra de uso seguem ausentes/distorcidos. |
| 29 | **Resolvido** | Provedores: subtítulo virou “Chaves ficam só no servidor”, sem repetir o título da seção; Ajustes já estava sem duplicidade. |
| 30 | **Resolvido** | “Salva apenas no servidor” completo e switch com “Desligado” (Light 13, Dark 06). |
| 31 | **Resolvido** | Home com marca à esquerda e “+ Nova conversa” como CTA (Light 03). A ambiguidade residual está no problema 56. |
| 32 | **Parcial** | Voltar de Provedores é círculo; o de Parear continua quadrado arredondado com borda (Light 02/02b). O “∞” de Modelos está fora da viewport na rodada 3 pelo problema 49. |
| 33 | **Parcial** | Sem colisões no onboarding e “orion” com contorno no dark; blobs saturados cortados nas bordas ainda disputam com o conteúdo (problema 57). |
| 34 | **Pendente** | Vãos de seção seguem grandes e irregulares (Modelos/Ajustes), “Verificar uso” segue botão dentro de cartão e a coluna vertical de Modelos quebra qualquer escala 8/16/24/32 evidenciável. |
| 35 | **Pendente** | Cubo do modelo, velocímetro de tokens, banco de dados, martelo+chave-de-boca e frasco do banner inalterados e sem rótulo novo. |
| 36 | **Resolvido** | Nenhum blob toca mais a marca, o subtítulo, os botões ou o microtexto (Light 01, Dark 01) — a colisão da rodada 2 sumiu. |
| 37 | **Resolvido** | Banner com a mesma frase completa em 1 linha em abas e Provedores, nos dois temas. |
| 38 | **Pendente** | A busca da Ajuda continua com o placeholder “Buscar sessões…” (Light 08), idêntico ao da rodada 2. |
| 39 | **Parcial** | “Parar” agora é pill preto com texto (Light 04b/06) e o botão do slash aberto volta a ser seta de enviar (Light 07). Persistem 3 indicadores simultâneos no streaming (subtítulo EN no cabeçalho, fileira “●●●” sozinha e aviso laranja) e os estados em EN. |
| 40 | **Resolvido** | Fileira única: segmented [A− | 100% | A+] + pill preto “Aa Quebrar linhas” rotulado, sem órfão (Light 05). |
| 41 | **Parcial** | A lasca horizontal sumiu junto com a fileira: agora “max” é o último item de uma coluna vertical e termina cortado pela nav (problema 49). O defeito de omissão do “max” permanece, com outra forma. |
| 42 | **Resolvido** | A linha “Atual: /home/dev/…” duplicada não existe mais sob o campo da pasta (Light 09). |
| 43 | **Parcial** | Erro localizado: contorno vermelho no campo de código + texto específico “Código expirado — gere um novo com `jcode pair`” + botão “Tentar de novo”. Residual: o cartão genérico de erro continua ao lado, duplicando a orientação (problema 50). |
| 44 | **Resolvido** | A falsa claim verde “protegida (wss://)” sumiu: Light 02 diz “sem criptografia (ws://) em host público” para host vazio e Light 02b diz “sem criptografia (ws://): use apenas na sua rede privada/Tailscale” para 127.0.0.1 — coerentes quanto ao esquema. A redação prematura com host vazio é o problema leve 58. |
| 45 | **Parcial** | O “+” duplicado do cabeçalho foi removido (sobrou só a busca). Persiste a ambiguidade linha-do-computador × “Nova conversa” quando nada está pareado, agravada pela remoção do chevron (problema 56). |
| 46 | **Parcial** | O overflow do topo agora tem texto (“… Mais”) e as ações do card voltaram a ser visíveis (Status/Resumo). Persistem “Mais” sem mostrar o conteúdo e a densidade de 6 botões no card. |
| 47 | **Pendente** | O bloco de código do chat continua partindo a string literal: “‘Compactar” / “contexto' },” flush-left, sem indentação nem marcador (Light 04, Dark 03). |
| 48 | **Parcial** | O cabeçalho “SKILLS” órfão sumiu, mas a linha “/pr-workflow · Skills” agora nasce cortada pela metade na borda inferior do card do menu, sem fade (problema 53). |

**Resumo da conferência:** resolvidos 18 (nº 2, 3, 5, 8, 10, 11, 12, 18, 22, 27, 29, 30, 31, 36, 37, 40, 42, 44); parciais 23 (nº 1, 4, 6, 9, 13, 14, 16, 17, 19, 20, 21, 24, 25, 26, 28, 32, 33, 39, 41, 43, 45, 46, 48); pendentes 7 (nº 7, 15, 23, 34, 35, 38, 47).

## 2. Problemas novos / regressões (49 em diante)

49. **[grave] Light 11-models e Dark 04-models** — regressão severa: os chips de “Esforço de reasoning” viraram uma coluna vertical centralizada (none/low/medium/high/xhigh empilhados, um por linha, centrados na tela), consumindo ~40% da viewport; o “max” termina cortado pela borda superior da nav inferior e “Cap de contexto”/“Disponíveis” somem abaixo da dobra → a tela de Modelos virou rolagem de 6 linhas para o que era um segmented control, a opção “max” fica meio invisível e o alinhamento destoa de toda a página alinhada à esquerda → correção: restaurar fileira(s) horizontal(is) alinhadas à esquerda, gap de 8dp, altura de 48dp, os 6 chips visíveis em no máximo 2 linhas com “max” inteiro e ≥16dp acima da nav; largura total do grupo ≤ largura útil da tela (~328dp).
50. **[grave] Light 02b-pair-error** — o estado de erro acumula 3 mensagens conflitantes e empurra o CTA para fora: texto específico de campo (correto) + cartão genérico estreito à esquerda (“Não deu para parear. Confira host, porta e se o código ainda vale…”, ~42% da largura, 6 linhas quebradas) com o botão “Tentar de novo” espremido à direita dele, + cartão de segurança, e o botão preto “Parear” nasce cortado pela base da viewport → o usuário recebe duas instruções diferentes (uma diz que o código expirou; a genérica manda conferir tudo) e precisa rolar para achar o CTA primário justamente no momento de recuperação → correção: um único resumo de erro em largura total (ícone + 1–2 linhas + “Tentar de novo” de 48dp abaixo), removendo o cartão genérico quando houver erro de campo; “Parear” e “Colar link” sempre inteiros com padding inferior de 24dp (comprimir o bloco “Exemplo” antes de cortar o CTA).
51. **[grave] Light 14-empty-sessions** — a captura destinada ao estado vazio não mostra o app: é a página crua do servidor web (“Error response / Error code: 404 / Message: File not found. / 404 - Nothing matches the given URI.”, texto pequeno em inglês no canto superior esquerdo sobre branco, ~95% da tela vazia) → como evidência, o estado vazio de sessões não existe; se uma tela assim chegasse ao usuário, seria um beco sem marca, sem voltar e sem ação → correção: estado vazio dentro do app — cabeçalho “Sessões”, ilustração/blob de 72dp centrado, título “Nenhuma sessão ainda” (24sp), corpo em 2 linhas a 16sp, CTA preto “Nova conversa” de 56dp e, se não pareado, secundário “Parear computador”; a recaptura precisa mostrar a UI do PocketCode, nunca a página do servidor.
52. **[médio] Light 04-chat e Dark 03-chat** — o composer flutuante cobre o fim do card de ferramenta na posição de leitura: a 2ª linha do diff (“[text]);”) aparece cortada pela metade sob a borda superior do composer e o botão “Abrir Composer.tsx” some sob ele (em Light 04b, com outra posição de rolagem, ambos estão visíveis) → na captura principal do chat, concluir a leitura do diff e abrir o arquivo exigem rolar sem nenhum fade indicando o composer → correção: padding inferior da lista do chat = altura do composer (~112dp) + aviso de trabalho quando presente + 16dp; na posição de fim de conversa, “Abrir” termina ≥16dp acima do composer, com sombra/fade de 16dp marcando a sobreposição.
53. **[médio] Light 07-slash-menu** — a última linha do menu (“/pr-workflow” + “Skills” em cinza) nasce cortada pela metade na borda inferior do card, sem fade nem indicação de rolagem; o item de skill também não segue o formato título+descrição dos comandos → parece item quebrado, não continuação → correção: altura máxima do menu com fade inferior de 24dp e última linha sempre inteira ou totalmente oculta; skills com título e descrição reais no mesmo componente de linha dos comandos.
54. **[médio] Light 10-agents** — os dois pills do topo têm alturas diferentes lado a lado: “Compartilhar contexto” quebra em 2 linhas (~64dp de altura) e “{…} Mais” fica em 1 linha (~48dp), alinhados pelo topo → fileira ragged que denuncia ausência de grade; o rótulo longo foi espremido em metade da largura → correção: ações do topo em linhas de largura total empilhadas (56dp cada, gap de 12dp) ou rótulo curto “Compartilhar” em 1 linha; botões da mesma fileira sempre com a mesma altura.
55. **[médio] Light 12-providers e Dark 05-providers** — a barra fixa “Salvar e aplicar” sobrepõe o conteúdo rolável: o campo “Variável da chave no servidor” tem sua metade inferior (o texto “NVIDIA_API_KEY”) cortada pela borda superior da barra → o último campo visível do formulário é ilegível exatamente onde o usuário terminaria de preencher → correção: padding inferior do conteúdo = altura da barra (~72dp) + 16dp; no fim da rolagem, o último campo termina ≥16dp acima da barra, que ganha sombra/separador no topo.
56. **[médio] Light 03-home e Dark 02-home** — a linha “Nenhum computador pareado” perdeu o chevron e ganhou um dot cinza isolado na margem direita da tela, a ~24dp da borda → o dot parece pontuação perdida e a linha não comunica se é tocável; logo abaixo, “+ Nova conversa” (primário) contradiz o estado “nenhum pareado” → correção: se a linha é tocável, chevron de 24dp em alvo de 48dp à direita com o dot junto ao texto; se é só status, remover o dot da margem (deixá-lo junto ao ícone do monitor) e trocar o CTA primário para “Parear computador” enquanto não houver pareamento.
57. **[leve] Light 01-onboarding e Dark 01-onboarding** — resolvida a colisão, os 4 blobs agora são metades cortadas pelas bordas da tela (só a metade direita do verde no canto superior esquerdo, só a esquerda do laranja/fatia do azul, olhos fora da tela) → o corte assimétrico parece erro de posicionamento, não sangria intencional, e o terço inferior segue vazio → correção: blobs inteiros dentro de margens de 16dp (56–72dp) ou sangria simétrica máxima de 25% do diâmetro nos 4 cantos; agrupar texto+CTAs com vãos ≤32dp eliminando o vazio inferior.
58. **[leve] Light 02-pair** — com o campo Host ainda vazio, o aviso vermelho já afirma “Conexão sem criptografia (ws://) em host público — use https://…”, presumindo um host público que o usuário ainda não digitou → alarme prematuro sobre um dado inexistente → correção: com host vazio, linha neutra única (“Host na sua rede privada/Tailscale ou https://”); o aviso específico ws/wss só aparece após host preenchido e validado.
59. **[médio] Light 05-file-viewer** — resolvido o corte, restou o vazio oposto: abaixo do bloco de 2 linhas (~150dp), ~55% da viewport é branco puro, sem contexto ao redor do trecho, sem indicação de que é uma prévia nem ação para o arquivo completo → a tela parece pela metade; o usuário não sabe se o arquivo tem só isso ou se falta carregar o resto → correção: card de contexto “Prévia do trecho alterado” com ±5 linhas ao redor quando disponíveis ou, no mínimo, botão “Abrir arquivo completo” de 56dp em largura total ~16dp abaixo do bloco e nota de 13sp “Mostrando só o trecho editado”; viewport sem conteúdo proposital limitado a ≤30%.

## 3. Nova nota por critério, média ponderada e notas por tela

| Critério | Peso | Rod.2 | Rod.3 | Contribuição | Justificativa curta |
|---|---:|---:|---:|---:|---|
| Hierarquia visual e layout | 20% | 6,5 | 7,0 | 1,40 | Banner no fluxo, onboarding sem colisões, grade de provedores e fim de lista com padding; persistem coluna vertical de Modelos, erro duplicado no pareamento e composer sobre o card no chat. |
| Usabilidade e fluxo | 20% | 6,5 | 7,0 | 1,40 | Erro localizado com retry, “Salvar” visível, wrap no arquivo, “Parar” rotulado; persistem path manual, título/modelo truncados, teclado ausente e vazio sem UI. |
| Consistência do design system | 15% | 6,0 | 6,5 | 0,975 | Banner único e completo nos 2 temas, atalhos em grade, “editar” em PT, “Parar” destrutivo preenchido; persistem EN residual, “∞”, voltar quadrado do pareamento e a coluna de Modelos fora do padrão. |
| Legibilidade do chat, código, diffs e ferramentas | 15% | 5,5 | 6,5 | 0,975 | Chat inteiro sem banner por cima, diff e arquivo quebrando completos, descrições sem reticências; persistem string partida no bloco de código, título/modelo truncados e “Abrir” sob o composer. |
| Estados: vazio, carregando, erro, offline, teclado, textos longos | 10% | 5,5 | 6,0 | 0,60 | Streaming e erro específicos funcionam; a captura de teclado segue sem teclado e a de vazio é um 404 do servidor — dois estados nomeados continuam sem evidência válida. |
| Acessibilidade: contraste AA, alvos 48dp, fonte ampliada, TalkBack | 10% | 5,5 | 6,0 | 0,60 | Erro com contorno+texto específico, “Parar” e “Quebrar linhas” rotulados, nav com texto; persistem placeholders de baixo contraste, “Ver tudo”/lápis sem 48dp visível e busca só com ícone. |
| Identidade, acabamento e animações | 10% | 5,0 | 5,5 | 0,55 | Onboarding sem colisões, banner limpo, controles do arquivo rotulados; persistem blobs cortados nas bordas, chips de Modelos em coluna, linha de skill cortada e cartão de erro estreito. |

**Média ponderada rodada 3:** (7,0×0,20) + (7,0×0,20) + (6,5×0,15) + (6,5×0,15) + (6,0×0,10) + (6,0×0,10) + (5,5×0,10) = 1,40 + 1,40 + 0,975 + 0,975 + 0,60 + 0,60 + 0,55 = **6,50** (rodada 2: 5,93; evolução +0,57).

Limite aplicado: bloqueador ≤6; grave ≤8. Não há bloqueadores abertos nesta rodada (ver veredito); telas com graves antigos ou novos ficam ≤8.

| Tela | Nota | Motivo principal |
|---|---:|---|
| Light 01 onboarding | 7,0 | Sem colisões blob↔texto (36 resolvido); blobs cortados nas bordas (57), vazio inferior (~20%) e contraste do rodapé. |
| Light 02 pair | 7,5 | Fluxo em passos estável; aviso “host público” prematuro com host vazio (58), bloco “Exemplo” pesado e voltar quadrado. |
| Light 02b pair-error | 7,0 | Erro de campo específico + retry (43 no núcleo); grave 50: cartão genérico duplicado e “Parear” cortado na base. |
| Light 03 home | 7,0 | Banner completo em 1 linha, “+” duplicado removido, status em PT; dot solto na margem da linha do computador (56), preview truncado e “Ver tudo” sem alvo. |
| Light 03b home-bottom | 7,5 | Fim da lista provado: 3ª sessão e divisor inteiros com respiro acima da nav (resíduo do nº 4 resolvido nesta tela); persistem preview truncado nas linhas. |
| Light 04 chat | 6,5 | Banner fora do texto e diff completo; composer cobre “Abrir” e a 2ª linha do diff (52), título/modelo truncados (7) e string partida no código (47). |
| Light 04b chat-streaming | 7,0 | “Parar” rotulado e bolha do usuário; persistem 3 indicadores simultâneos com EN (39 residual) e título/modelo truncados. |
| Light 05 file-viewer | 7,5 | Wrap funcionando, bloco justo, controles rotulados e chip em PT — bloqueador 3 resolvido; resta o vazio de ~55% sem contexto (59). |
| Light 06 chat-keyboard | 6,0 | Continua sem teclado visível (o estado nomeado não é evidenciado); filete de card sob o banner e diff/Abrir ocultos abaixo do aviso de trabalho nesta posição. |
| Light 07 slash-menu | 6,5 | Texto do chat e descrições inteiros; linha de skill cortada na base do card (53) e título/modelo truncados. |
| Light 08 commands-sheet | 7,0 | Folha completa com busca e grab handle; placeholder “Buscar sessões…” segue errado (38). |
| Light 09 sessions | 6,5 | Linha “Atual:” duplicada removida e rótulo encurtado; path absoluto manual (15), título cortado pelo badge e lápis exclusivo persistem. |
| Light 10 agents | 6,5 | “Parar” destrutivo preenchido e “Mais” rotulado no topo; 6 botões no card, pills do topo com alturas desiguais (54), roles em EN e card “lyra” sob a nav. |
| Light 11 models | 5,5 | Grave 49: reasoning em coluna vertical centrada, “max” cortado pela nav e o restante da tela abaixo da dobra. |
| Light 12 providers | 7,0 | Grade completa de atalhos e CTA fixo “Salvar e aplicar”; a barra cobre o campo “Variável da chave” (55). |
| Light 13 settings | 7,5 | Tela mais limpa: banner completo, subtexto e switch corretos; persistem vãos grandes entre seções. |
| Light 14 empty-sessions | 2,0 | Grave 51: a captura é a página 404 crua do servidor web, sem nenhuma UI do PocketCode, marca, voltar ou CTA. |
| Dark 01 onboarding | 6,5 | Sem colisões como no light; rodapé cinza sobre preto menos legível e blobs cortados nas bordas (57). |
| Dark 02 home | 7,0 | Correções iguais às do light (banner, dot cinza, status PT, nav rotulada); dot solto na margem (56) e preview truncado. |
| Dark 03 chat | 6,5 | Banner no fluxo e diff completo como no light; composer cobre o fim do card (52) e título/modelo truncados. |
| Dark 04 models | 5,5 | Mesma regressão vertical dos chips de reasoning (49), com “max” cortado pela nav. |
| Dark 05 providers | 7,0 | Grade e seleção corretas no dark; barra “Salvar e aplicar” cobre o campo “Variável” (55). |
| Dark 06 settings | 7,5 | Equivalente ao light: banner completo, subtexto e switch corretos; vãos de seção irregulares. |

Maior nota de tela: 7,5 (Light 02, Light 03b, Light 05, Light 13, Dark 06). Menor: 2,0 (Light 14). Nenhuma tela ≥9.

## 4. Top 3 problemas atuais

1. **Modelos quebrou na rodada 3 (problema 49).** A coluna vertical centrada de chips de reasoning empurra “Cap de contexto” para fora da tela e deixa o “max” cortado pela nav — uma regressão de layout na tela que na rodada 2 estava a 6,5 e caiu para 5,5. Somada ao composer cobrindo “Abrir” no chat (52), é o padrão atual: conteúdo empurrado/cortado por elementos de layout.
2. **Dois estados nomeados continuam sem evidência válida (problemas 19 parcial e 51).** A tela “chat-keyboard” segue sem teclado e a “empty-sessions” entregue é um 404 cru do servidor. Streaming e erro de pareamento existem; teclado e vazio, pelos artefatos, não.
3. **Truncamentos de 3 rodadas e conclusão de tarefas (problemas 7, 15, 17 residual, 38, 50).** Título da sessão e nome do modelo truncam desde a rodada 1; criar sessão ainda exige digitar caminho absoluto; a busca da Ajuda ainda diz “Buscar sessões…”; o erro de pareamento duplicou mensagens e cortou o “Parear”; o “Salvar” de Provedores cobre o último campo. São fricções pequenas, repetidas e exatamente nos caminhos críticos.

## 5. Veredito

- **Bloqueadores restantes: 0.** O nº 1 foi resolvido no núcleo (banner fora do texto; residual médio de filete sob a borda em rolagem), o nº 3 foi resolvido (wrap + bloco justo no visualizador), o nº 2 já estava resolvido e o nº 4 está rebaixado a grave residual (nav). Nenhum problema novo foi classificado como bloqueador.
- **Graves restantes: 16.** Origem rodada 1 (10): nº 4 (residual de nav), 6, 7, 13, 14, 15, 16, 17 (residual: barra sobre o campo), 19 e 20. Origem rodada 2 (3): nº 38 (pendente), 39 (parcial), 43 (parcial). Novos na rodada 3 (3): nº 49, 50 e 51. (Resolvidos entre os graves: nº 5, 8, 10, 11, 12, 18, 36, 37, 44; rebaixados a médios: nº 1 e nº 9.)
- **Média ponderada: 6,50** contra 5,93 da rodada 2 (**+0,57**). Maior nota de tela: 7,5; menor: 2,0 (Light 14). Nenhuma tela ≥9.
- **Critério “aprovado” (média ≥9,5, nenhuma tela <9, zero bloqueadores/graves): NÃO ATENDIDO** — falha na média, nas telas e nos graves, embora os bloqueadores tenham sido zerados. A evolução é real (18 de 48 itens resolvidos), mas a rodada 3 trocou bloqueadores antigos por regressões novas (Modelos, erro de pareamento) e manteve truncamentos de três rodadas.

Régua objetiva para a rodada 4: reasoning de Modelos em fileira(s) horizontal(is) com os 6 chips inteiros e “Cap de contexto” visível sem rolagem; composer sem cobrir “Abrir”/diff em posição de fim de conversa (padding inferior evidenciado); capturas de teclado com teclado visível e de vazio com UI do app (nunca página de servidor); título da sessão e nome do modelo completos em todas as telas de chat; placeholder da Ajuda como “Buscar comandos…”; e erro de pareamento com uma única mensagem e “Parear” inteiro na viewport.
