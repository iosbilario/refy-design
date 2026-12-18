# Changelog

[English](../../CHANGELOG.md) · [Español](../es/CHANGELOG.md)

Todas as mudanças relevantes do refy ficam registradas aqui. O formato segue o [Keep a Changelog 1.1](https://keepachangelog.com/pt-BR/1.1.0/) e o refy segue o [Versionamento Semântico](https://semver.org/lang/pt-BR/). Cada versão agrupa as mudanças em Adicionado, Alterado, Obsoleto, Removido, Corrigido e Segurança. O original em inglês é a referência.

## [Não publicado][Unreleased]

## [1.14.1] - 2026-12-18

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.5.0; só na web: o link do Glama no README.

### Alterado

- O README em inglês, português e espanhol ganha a seção "Testar no Glama" com o link do refy no Glama, onde dá para ver as ferramentas do servidor MCP e testá-lo online com o MCP Inspector antes de instalar.

## [1.14.0] - 2026-12-17

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.5.0; só na web: o template `bento-01`, o `aria-current` no `Button` com `href` e a grade do `Calendar` para leitor de tela.

### Adicionado

- As Docs do refy.design ganham quatro páginas e o grupo Guias: Quando usar o refy (para que serve, quando outra biblioteca resolve melhor e a comparação com shadcn/ui, MUI e o catálogo básico do A2UI), Como funciona (um pedido do arquivo de tema à tela conferida), guias por tarefa para tela de entrada, tema da marca, Next.js e Expo, e Feito com refy, que lista só o refy.design e explica como pôr o seu no ADOPTERS.md.
- Cada página do refy.design tem uma versão em Markdown no mesmo endereço terminado em `.md` (a home é `/index.md`), anunciada no cabeçalho da página, e o llms.txt agrupa as páginas por intenção: começar, guias por tarefa, ligar a sua IA, referência, componentes e templates.
- O refy.design e os READMEs levam ao refy nas lojas oficiais: o diretório de conectores do Claude e a lista de plugins do ChatGPT (que também vale para o Codex). Os links ficam em Para IAs, na página Plugin, no guia do MCP em "Claude, ChatGPT e Gemini na web" e na doc do MCP.
- O playground A2UI no refy.design (Para IAs, Playground A2UI): três cenários gravados desenhados passo a passo com o catálogo do `@refy-design/a2ui`, com as mensagens e o modelo de dados ao lado da tela; um editor que redesenha a tela a partir do JSON A2UI e mostra o erro do validador; e uma instrução, montada do catálogo, para colar em qualquer IA e colar a resposta de volta.
- Template `bento-01` (Home de dados em bento, Painéis): a página inicial de um site de dados numa grade de 12 colunas, com menu em pílula flutuante, hero sobre foto, número grande com o período, três indicadores com sparkline e um bloco largo de análise; uma coluna só no celular. No tema Vidro, os blocos e o menu usam o material de vidro. Os números são dados de exemplo e a tela diz isso. Obrigado a @iosbilario pela sugestão (#18).

### Alterado

- O servidor MCP descreve as oito ferramentas e as instruções em inglês, cada uma com o que faz, o que devolve, quando usar, qual ferramenta irmã usar no lugar e o que muda; todo parâmetro tem descrição. Nomes, entradas e resultados das ferramentas continuam iguais.
- refy.design: Primeiros passos abre com um prompt para colar no Claude Code, Codex, Cursor ou outro agente de código, para Web e Mobile, só Web ou só Mobile; os quatro passos à mão continuam logo abaixo.
- refy.design: o hero da home mostra o comando de instalação com botão de copiar, e Docs e Para IAs dividem uma barra lateral só, com MCP, Plugin, CLI, A2UI e o Playground A2UI no grupo Para IAs.
- O produto se chama refy em todo lugar: a página Para IAs, o guia do MCP, a descrição do pacote no npm e o Storybook não dizem mais "Refy Design".
- refy.design: a home ficou mais curta e mostra o produto. Uma tela inteira viva (Painel, Conversa ou Loja) troca entre os cinco temas; Claude, ChatGPT, MCP, plugin e A2UI ganham uma linha e um link cada; seis templates vivos; e um fecho por tipo de projeto (Vite, Next.js, Expo, HTML sem bundler). O título continua e o prompt para o agente fica ao lado do comando npm. Saem os temas empilhados, a faixa de cartões e o manifesto do fim.
- refy.design: o cabeçalho fica só com o que leva a algum lugar. Menu à esquerda; à direita o campo de busca, o GitHub como ícone, um botão principal (Playground) e o modo de cor como ícone pequeno no canto. Instalar e a escolha de idioma saíram: o topo da home tem Começar e o comando npm, e o idioma vem do navegador e do endereço, com a troca no rodapé e no menu do celular.

### Corrigido

- refy.design: a primeira carga da home volta ao orçamento de JavaScript (232 kB gzip, limite de 256 kB; eram 571 kB). A home não importa mais o registro de templates, e cada tela viva começa quando a página fica ociosa.
- `Calendar` é lido como grade pelo leitor de tela: cada semana é uma linha, a grade leva o nome do mês e a doc ganha o exemplo do rótulo compacto do mês.
- `Button` com `href` passa `aria-current` ao link, e um menu feito com ele consegue marcar a página atual.

## [1.13.0] - 2026-12-10

Mobile: o `@refy-design/mobile` acompanha na 1.5.0 com o mesmo material de vidro; o vidro de verdade pede o `@shopify/react-native-skia`, opcional.

### Adicionado

- Material vidro e o tema Vidro. Um tema pode declarar `"material": "glass"`; o `src/themes/vidro.json` declara. `Button` (menos ghost e field), `Card`, `Segmented`, `Switch`, `Checkbox`, `Slider`, `Input`, `Modal`, `Menu`, `Popover`, `Toast` e `Accordion` (e as demais superfícies flutuantes) passam a desenhar vidro líquido que dobra a página atrás deles, incham no toque, levam a seleção do `Segmented` como uma lente que viaja e fazem do botão do `Switch` uma lente que se arrasta; o vidro do botão que abre um `Menu` ou um `Popover` cresce até virar o painel e volta para ele. O motor é o do Liquid Glass UI (MIT, Bilal Abdullah Gürşen), carregado só quando um tema de vidro monta um componente. Sem WebGL2 vale o CSS do tema. O `Segmented` lê `--segmented-background`, `--segmented-gap` e `--segmented-padding`. No React Native (`@refy-design/mobile`) o mesmo tema desenha vidro fosco nesses componentes; com o `@shopify/react-native-skia` instalado (opcional) e a tela dentro do `GlassBackdrop` de `@refy-design/mobile/glass`, o vidro dobra, desfoca e tinge uma foto da tela que está atrás dele com o shader de lente da web e as mesmas molas; o `Select` abre a lista numa folha de vidro.
- No material de vidro, `Select`, `Multiselect`, `Combobox`, `PhoneInput`, `Textarea` e o `Chip` de filtro desenham o mesmo vidro do `Input`; o chip selecionado tinge o vidro com o próprio fundo. Um `Menu` ou `Popover` aberto de um controle que não é vidro (botão fantasma, a amostra do `ColorField`) abre como painel de vidro em vez de crescer do nada.

### Corrigido

- Cobalto, Terracota e Fluido não mostram mais o verde do refy nos blocos de código: o destaque e a cor das tags seguem a marca de cada tema. No refy.design o painel do Playground também veste o tema escolhido.
- Com raio de campo em pílula (Vidro), a lista aberta do `Multiselect` e do `Combobox`, o `Textarea` e o título de duas linhas do `KanbanCard` não são mais recortados em oval: os cantos param no raio do cartão. No Vidro a sombra do campo é mais curta, e campos empilhados não sombreiam mais o rótulo de baixo; o campo inválido mantém o anel vermelho no vidro; o botão de perigo é texto vermelho num botão de vidro cinza; os painéis flutuantes cobrem mais da página atrás; o menu do topo marca a página atual; e o anel de foco da linha do `Item` fica dentro dos cantos dela.
- No Vidro o `Modal` cobre a página de trás, e os campos dentro dele não mostram mais essa página; os menus flutuantes têm contorno e não somem mais sobre cartões brancos; e campo ou botão de vidro de largura inteira não faz mais a página rolar de lado no celular. O rótulo do `ScoreGauge` médio cabe no anel em qualquer tema.

## [1.12.0] - 2026-12-03

Mobile: o `@refy-design/mobile` acompanha na 1.4.0 com a mesma variante do `VoiceRecorder`.

### Adicionado

- `VoiceRecorder` ganha `variant="compact"`. Gravando, ele vira uma linha de até 56 px que toma o lugar do compositor de uma conversa: descartar, uma faixa com ponto piscando, o tempo e uma onda de 16 barras que segue `level`, e enviar. Pausar só aparece quando `onPause` vem. Mesmas props e callbacks; idle, error e fallback ficam iguais. O mobile acompanha com a mesma variante.

## [1.11.0] - 2026-11-22

Mobile: `@refy-design/mobile` acompanha na 1.3.0 com as mesmas doze famílias da web.

### Adicionado

- `Rating`. Nota em estrelas que lê fração (4,5) com o número de avaliações, ou vira um grupo de rádios para escolher a nota com as setas, `Home` e `End`. `showLabel` põe o rótulo em cima das estrelas.
- `Quote`. Citação com autor e origem, como trecho no texto (`block`) ou depoimento com foto ou iniciais (`pull`).
- `KeyValueList`. Pares de rótulo e valor em linhas ou numa grade de colunas, com uma nota curta embaixo de cada valor e um `title` opcional que dá nome à lista.
- `ComparisonTable`. Opções lado a lado, um critério por linha, com marcas de sim e não lidas em voz alta, a opção recomendada em destaque e a coluna do critério parada enquanto a tabela rola.
- `Agenda`. Cartão com os compromissos agrupados por dia, com horário, local e cor; `title` encabeça o cartão, `from` e `to` mostram os dias vazios como "Nada marcado", data sem hora vale o dia todo em qualquer fuso, e `timezone` fixa os horários num lugar.
- `EntityCard`. Cartão de produto, lugar, pessoa ou anúncio: foto, categoria, selo, título, nota, preço, detalhes e até três ações, na vertical ou na horizontal. Sem foto, vira um cartão compacto.
- `ImageGallery`. Grade de fotos com legenda, ou `featured`: três colunas de fotos quadradas, a primeira em dois por dois e as legendas sobre as fotos. Cada foto abre num visualizador com anterior, próxima, contador e setas do teclado.
- `Video`. Arquivo de vídeo, YouTube ou Vimeo atrás de uma capa com botão de tocar. Nada da plataforma carrega antes do clique; o YouTube usa o domínio sem cookies e o Vimeo, não rastrear.
- `AudioPlayer`. Player de áudio com tocar, linha do tempo, tempo decorrido e total e saltos de 15 segundos; o arquivo só baixa ao tocar.
- `LinkCard`. Prévia de um endereço da web com ícone do site, domínio, título, descrição e miniatura. Nunca busca a página, e sem `favicon` mostra a primeira letra do domínio.
- `Citation`. Marcador de fonte [1] dentro de uma frase; apontar, focar ou tocar mostra o título, o trecho e o link.
- `FollowUp`. Sugestões de próxima pergunta depois de uma resposta; um toque entrega a mensagem ao app para enviar como a próxima fala da pessoa.

## [1.10.0] - 2026-11-19

Mobile: o `@refy-design/mobile` acompanha na 1.2.0: o BrandLogo ganha `symbol` e `height`, e o PlanCard ganha `ctaPosition`, como na web. Ficam só na web o `ColorField` e o `loop` e o `autoplay` do Coverflow.

### Adicionado

- `ColorField`. Campo de cor: uma amostra que abre um seletor com matiz, saturação e luminosidade, ao lado do valor hexadecimal editável. `presets` oferece as cores do tema num clique, o valor é sempre `#rrggbb` e o formulário recebe só cor aceita. O editor de tema do Playground usa o campo nos tokens de cor.
- `loop` e `autoplay` no Coverflow. `loop` deixa o carrossel circular: avançar no último item volta ao primeiro. `autoplay` avança sozinho a cada 5 s, ou `{ interval }` a partir de 2 s, e oferece um botão de pausa. O avanço automático pausa com o ponteiro em cima, com o foco dentro, durante o toque e com a aba oculta, e nunca roda com movimento reduzido.
- Template `route-01`, roteiro de visitas: cinco visitas do dia no mapa de bairros de Belo Horizonte. Escolher no mapa ou na lista destaca a parada nos dois, e cada visita feita muda a cor do bairro.
- Template `inbox-01`, caixa de atendimento: lista de conversas, conversa aberta e resposta no mesmo lugar. Responder, resolver e reabrir funcionam; no celular, lista e conversa viram duas telas.
- Página "Sem bundler" na documentação (`/docs/sem-bundler`, en `/en/docs/no-bundler`, es `/es/docs/sin-bundler`): uma página HTML solta que carrega o refy e o React do jsDelivr, o mesmo HTML que o `scripts/check-cdn.mjs` abre depois de cada release. A página agora também carrega `fonts.css` e `global.css`, e a conferência falha quando nenhuma fonte do tema carrega.
- Atalho `refy-pagina-solta` nos plugins `refy` e `refy-local`: página HTML solta com o refy pelo CDN e o tema do refy em vez de cor e fonte escritas à mão, conferida com `refy_validate` na mesma árvore escrita em JSX.

### Corrigido

- BrandLogo com `markOnly` e `height`: o quadrado do monograma tem a altura de `height`; antes tinha 1,75 vez essa altura.

## [1.9.5] - 2026-11-18

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; nenhuma família ou propriedade nova.

### Adicionado

- Página das Docs para `@refy-design/a2ui` em refy.design/docs/a2ui, em inglês, português e espanhol: instalação na web e no React Native, as 12 peças, validação no servidor com `@refy-design/a2ui/definition`, e `onError` e `openUrl` no React Native. O menu das Docs, as páginas de Para IAs, o llms.txt e o sitemap levam até ela.
- refy.design/version.json declara as versões de `@refy-design/web`, `@refy-design/mobile` e `@refy-design/a2ui` que o site documenta.

### Alterado

- A página do MCP manda procurar Refy Design no diretório de conectores do Claude, além da configuração manual com o endereço.
- O site diz que a licença é Apache 2.0 a partir da 1.9.4 e que as versões até a 1.9.3 saíram sob MIT, nas perguntas frequentes e na página de contribuição.
- O workflow de release publica o `@refy-design/mobile` no npm por Trusted Publishing, com proveniência, como o `@refy-design/web` e o `@refy-design/a2ui` ([RELEASES.md](../../RELEASES.md), passo 3).
- Uma versão só está pronta quando o npm, a documentação em inglês, português e espanhol e o refy.design mostram a mesma versão ([RELEASES.md](../../RELEASES.md), passo 5).

## [1.9.4] - 2026-11-18

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; nenhuma família ou propriedade nova.

### Adicionado

- Documentos do projeto em inglês, português e espanhol: governança, mantenedores, segurança, código de conduta, suporte, marcas, versões, roadmap e adotantes. O README, o CONTRIBUTING e este CHANGELOG também saem nos três idiomas.
- Formulários de issue para bug, pedido de recurso e documentação. Relato de segurança vai pelo aviso privado do repositório.

### Alterado

- A licença passa de MIT para Apache 2.0 em `@refy-design/web` e `@refy-design/a2ui` 0.2.1. O [NOTICE](../../NOTICE) acompanha os pacotes: quem redistribui mantém a licença e o NOTICE, e o nome refy fica fora da licença. As versões até a 1.9.3 continuam sob MIT.
- O CHANGELOG passa a ser escrito em inglês no formato Keep a Changelog, com data no formato ISO e link para comparar cada versão.
- O rodapé do site diz "Mantido por Vinícius Coimbra e contribuidores", e o link de contribuidores abre a lista no GitHub. A página de mantenedores traz o mantenedor responsável.

## [1.9.3] - 2026-11-18

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; nenhuma família ou propriedade nova.

### Adicionado

- Pacote `@refy-design/a2ui` 0.2.0 com React Native: `@refy-design/a2ui/native` desenha o mesmo JSON do agente com as mesmas 12 peças sobre o `@refy-design/mobile`, com o tema do `RefyProvider` do app. A função `openUrl` abre pelo `Linking` e os erros da superfície (função recusada, link que o sistema não abre, expressão inválida) chegam a `onError` da `A2uiNativeSurface`.

### Alterado

- No `@refy-design/a2ui`, `@a2ui/react`, `react-dom`, `@refy-design/web`, `@refy-design/mobile` e `react-native` viram peers opcionais: cada app instala só o da sua plataforma. Na web, instale `@a2ui/react@0.15.0` junto.

## [1.9.2] - 2026-11-18

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; nenhuma família ou propriedade nova.

### Alterado

- O site baixa só o que cada página usa: o GSAP fica só nas cenas de rolagem da home e chega depois da primeira pintura, os textos da documentação chegam por página e por família, e o JSON de tokens de origem saiu da primeira carga. A home em português baixa 233 KB de JavaScript gzip em vez de 287 KB, e a ficha de um componente, 330 KB em vez de 462 KB. A aparência e os pacotes publicados não mudam.

## [1.9.1] - 2026-11-15

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; nenhuma família ou propriedade nova.

### Corrigido

- A 1.9.0 não foi publicada no npm; tudo o que ela traz está na 1.9.1.

## [1.9.0] - 2026-11-15

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; nenhuma família ou propriedade nova.

### Adicionado

- Pacote novo `@refy-design/a2ui` 0.1.0: os componentes do refy como catálogo [A2UI](https://a2ui.org) 1.0, com id `https://refy.design/a2ui/v1` e 12 peças (Text, Image, Row, Column, List, Card, Divider, Button, TextField, CheckBox, ChoicePicker, Slider). Um agente manda as mensagens; o app React desenha com os componentes e o tema do refy. Só web nesta versão: a ponte para React Native ainda não existe.
- `@refy-design/a2ui/definition` traz o catálogo sem React e sem DOM, para o servidor do app validar a resposta do agente com as mesmas regras do renderizador. Peça fora do catálogo é recusada com `A2uiValidationError`.
- O release anexa o pacote `@refy-design/a2ui` e o publica no npm quando a versão dele ainda não está lá.
- `node scripts/docs-sync.mjs --check` confere README, docs, plugins, catálogo de IA, server.json e site em pt, en e es contra números e versões calculados do código (famílias, ferramentas e recursos do MCP, tipos D3, trechos, templates, idiomas) e recusa promessa de futuro para o que já existe. Roda no check, no CI e na promoção; na árvore exportada pela promoção, que não tem git, confere só os fatos e ignora `test-results*` e `playwright-report*`.

### Corrigido

- README: 524 trechos compilados, não 523.
- `docs/MCP.md`: o exemplo de `version` é a versão anterior que o servidor remoto carrega; dizia 1.2.0.
- REFY_SITE.md, THEMING.md e DESIGN.md: 122 famílias; diziam 117 e 113.
- Para IAs, em pt, en e es: a lista de recursos do MCP inclui `refy://theme-probe`.
- PLAYGROUND_CATALOGS.md: Charts tem 24 tipos, não 24 famílias.

## [1.8.0] - 2026-11-13

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; nenhuma família ou propriedade nova.

### Adicionado

- Cada família do catálogo de IA traz `mobile`: `igual`, `com-divergencia` ou `so-web`, gerado de `src/catalog/native-parity.json`. Hoje são 12, 92 e 18. `refy-agent component` e o `refy_component` do MCP devolvem o campo.
- `docs/INTERACTION_COVERAGE.md` lista as famílias com teste de clique, teclado ou digitação: 21 de 122. O check recusa que esse número caia.
- Depois de cada release, um workflow monta Button, Input e Card direto do jsDelivr, sem bundler, e confere o tema e o console.

### Alterado

- GOVERNANCE.md e CONTRIBUTING.md descrevem só as verificações que a promoção roda, e um teste confere essa lista contra o script.

## [1.7.0] - 2026-11-12

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; nenhuma família ou propriedade nova.

### Adicionado

- Cada família do catálogo de IA traz `maturity`, um dos quatro estados do QUALITY.md (`nao-avaliado`, `experimental`, `estavel`, `depreciado`), lido de `src/catalog/maturity.json`. Hoje as 122 famílias estão em `nao-avaliado`. `refy-agent catalog`, `refy-agent component` e o `refy_component` do MCP devolvem o campo (#16).
- O check recusa família promovida sem a evidência que o estado exige, com estado desconhecido, campo a mais ou nome fora do catálogo.

## [1.6.2] - 2026-11-12

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; nenhuma família ou propriedade nova.

### Corrigido

- O catálogo do site mostra a descrição de cada componente, e a busca do menu acha o componente pela descrição (#14).
- `AvatarGroup` anuncia o grupo no idioma da página e o "+N" sem botão é lido pelo leitor de tela (#15).
- **Mudança de comportamento:** tela sem `LocaleProvider` passa a ler o grupo do `AvatarGroup` em inglês ("3 people"), como o resto das mensagens. Quem passa um objeto de mensagens completo ganha a chave `avatarGroup.people`.

## [1.6.1] - 2026-11-12

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; nenhuma família ou propriedade nova.

### Corrigido

- A 1.6.0 não chegou ao npm: um teste do repositório falhava no CI público, que roda num contêiner onde o git recusa o checkout. O teste passa a ler a pasta quando o git não responde. O pacote é o mesmo da 1.6.0, com as correções das issues #6 a #13.

## [1.6.0] - 2026-11-12

Correções das issues #6 a #13, abertas por @iosbilario. Obrigado.

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; ficam só na web `Command.search`.

### Adicionado

- `Command` aceita `search(items, query)`: quem usa a paleta decide quais itens aparecem e em que ordem. Sem a propriedade, a busca continua como antes ([#7](https://github.com/viniciuscoimbra/refy-design/issues/7)).

### Corrigido

- A busca do site, do Playground e do `refy-agent catalog` acha termos em português e espanhol: "tabela" traz Table, "botao" traz Button e "senha" traz Input ([#7](https://github.com/viniciuscoimbra/refy-design/issues/7)).
- A página inicial baixa 274 KB de JavaScript comprimido em vez de 436 KB. A ficha dos componentes e os exemplos baixam quando a página precisa deles ou quando o navegador fica ocioso, e nunca com economia de dados ligada ([#6](https://github.com/viniciuscoimbra/refy-design/issues/6)).
- No celular, o título, a frase e os botões da abertura aparecem no primeiro quadro em vez de surgir depois de cerca de 2 segundos ([#9](https://github.com/viniciuscoimbra/refy-design/issues/9)).
- O editor de tema avisa no próprio campo quando a cor principal fica sem contraste com o texto e oferece usar texto preto ([#8](https://github.com/viniciuscoimbra/refy-design/issues/8)).
- O validador de tema não arredonda mais a razão de contraste antes de comparar com o mínimo e mostra a razão arredondada para baixo ([#8](https://github.com/viniciuscoimbra/refy-design/issues/8)).
- O tema escolhido na página inicial vale também no Playground, e o caminho inverso também ([#10](https://github.com/viniciuscoimbra/refy-design/issues/10)).
- `AvatarGroup` anuncia o nome de cada pessoa para leitores de tela, com ou sem foto ([#10](https://github.com/viniciuscoimbra/refy-design/issues/10)).
- A página /contribuir, o CLI, as skills e o template de issue mandam rodar `npx -p @refy-design/web refy contribute`, que não baixa um pacote `refy` de terceiros ([#11](https://github.com/viniciuscoimbra/refy-design/issues/11)).
- A label `gap`, usada pelo template "Falta no refy", passa a existir no repositório ([#12](https://github.com/viniciuscoimbra/refy-design/issues/12)).
- O CONTRIBUTING.md abre com o caminho para propor um componente: as perguntas antes de abrir, a issue "Falta no refy", a pasta `refy-extensions/` e o comando seguro ([#13](https://github.com/viniciuscoimbra/refy-design/issues/13)).

## [1.5.2] - 2026-11-12

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; nenhuma família ou propriedade nova.

### Adicionado

- Plugin `refy-local` no mesmo marketplace: roda o `refy-mcp` na sua máquina com `npx` (`@refy-design/web@1.5.2`) e traz `refy-tela`, `refy-tema-de-site` e `refy-reproduzir-tela`, que usa `refy_compare`.

### Alterado

- O plugin `refy` liga o servidor remoto `https://refy.design/mcp` em vez de rodar o `refy-mcp` com `npx`. O diretório de plugins do Claude só aceita servidor que roda na máquina de quem usa vindo de organização verificada. Sem instalar nada, o plugin traz `refy-tela` e `refy-tema-de-site`.

### Removido

- O plugin `refy` deixa de trazer `refy-reproduzir-tela`, a conferência por `files` e o Playwright do projeto em `refy_theme_extract`, que precisam do servidor na sua máquina. Para tê-los, instale `refy-local@refy` no lugar de `refy@refy`.

## [1.5.1] - 2026-11-11

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; nenhuma família ou propriedade nova.

### Adicionado

- `PRIVACY.md`: o que o pacote, o plugin e os servidores MCP local e remoto leem, enviam e guardam (nada é guardado).
- `server.json` descreve o servidor remoto para o registro oficial de servidores MCP.

### Alterado

- O plugin fixa a versão exata do pacote (`@refy-design/web@1.5.1`) em vez de `^1.5.0`. Os diretórios de plugins do Claude e do OpenAI recusam `npx` com faixa de versão; cada release sobe o plugin junto com o pacote.
- O README do plugin diz o que ele roda e o que envia, e traz privacidade e suporte. O manifesto do Codex ganha ícone, privacidade, termos e suporte.

## [1.5.0] - 2026-11-11

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; nenhuma família ou propriedade nova.

### Adicionado

- `refy search <necessidade>`: a mesma busca do `refy_search` na linha de comando, em português, inglês ou espanhol.

### Alterado

- `refy catalog` responde a necessidade além do nome: `catalog tabela` e `catalog login` voltavam vazios e agora trazem Table e GoogleButton primeiro. O nome exato de família ou de membro da API continua respondendo pelo casamento literal.
- A busca (`refy_search` e `refy catalog`) não sobe mais família que cita o termo só para recusá-lo ("no nested submenus", "instead of hiding the table"), dá peso ao nome da família e lê "data table" e "tabela de dados" como tabela.
- Cada componente leva para a tela só o próprio texto pronto. Antes, Tabs, Pagination, Callout, Table e outros 65 levavam o texto em inglês de todos os componentes: o JS gzip mediano por família cai de 6,5 KB para 1,8 KB. `LocaleProvider` continua trazendo os três idiomas.
- `tokens.css` declara uma vez o que é igual nos modos claro, escuro e editorial: de 98 KB para 54 KB (8,0 KB para 6,8 KB gzip), com os mesmos valores computados.

### Corrigido

- `Modal`: as ações do rodapé quebram linha quando não cabem lado a lado, em vez de serem cortadas num diálogo da largura de um celular.
- O README dizia 118 famílias, seis ferramentas no MCP e React Native "em breve". São 122 famílias, oito ferramentas e `@refy-design/mobile` está no npm.

## [1.4.0] - 2026-11-10

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; ficam só na web `PlanCard.ctaPosition` e `PlanCard.description`.

### Alterado

- **Mudança de comportamento:** `ThemeProvider` dentro de outro herda o que o escopo de fora calculou e aplica só o próprio tema. Ele não pinta fundo e não muda fonte, tamanho, entrelinha nem quebra de palavra. Com `mode` diferente do pai, aplica os papéis daquele modo e a cor do texto, e reaplica os temas de fora no modo novo. Antes, todo provider aninhado voltava à fundação inteira: virava uma caixa com `--bg`, voltava o texto ao tamanho do tema e apagava o que o escopo de fora tinha sobreposto. Token derivado (`--field-radius: var(--control-radius)`) resolve com o token do aninhado; se o tema de fora fixou o derivado com valor, esse valor continua valendo. Para manter o comportamento antigo numa vitrine, numa prévia de outro tema ou numa troca de identidade inteira, passe `isolate`.
- **Mudança de comportamento:** o escopo do Refy usa `overflow-wrap: normal`; antes era `anywhere`, que quebrava palavra entre letras em barra estreita. Para voltar, defina `--scope-overflow-wrap: anywhere` no tema.
- **Mudança de comportamento:** no `Hero`, a margem de baixo de `--hero-title-margin` passa a valer e `--hero-align` vale também abaixo de 720 px. Tema que declarava a margem sem querer a de baixo usa `calc(var(--hero-title-descender, 0.12em) * -1)` no terceiro valor, como os temas incluídos.
- `--site-footer-columns` passa a ser o template inteiro da grade do `SiteFooter`; a contagem de colunas que o componente escrevia virou `--site-footer-column-count`.
- `refy check` aceita hook ou token do tema declarado no CSS da tela com `var(--token)`, em qualquer seletor, media query ou pseudo-classe. Com valor literal, continua erro.
- `refy check` dá um aviso `unverified-token` por token, com a contagem de usos, e trata como verificado o que o tema do projeto declara (`--theme <arquivo>` ou `theme.json` na raiz). `refy_validate` aceita `theme`.
- Os temas Cobalto e Terracota declaram a cor primária do claro em `modes.light`, sem mudar a aparência.

### Adicionado

- `isolate` no `ThemeProvider`.
- `refy check` avisa `class-override` quando uma classe passada a componente do Refy muda cor, fundo, borda, raio, sombra ou fonte, e sugere o hook da família. O catálogo leva os hooks que o CSS de cada família lê.
- `refy_theme_validate` avisa `token-shadowed-by-mode` quando o mesmo token está em `tokens` e num modo. `docs/THEMING.md` explica a precedência, os escopos aninhados e o tema derivado.
- Hooks de medida: `--chip-padding-inline`, `--chip-gap`, `--chip-icon-size`, `--badge-height`, `--badge-padding-inline`, `--badge-radius`, `--bubble-padding`, `--bubble-max-width`, `--bubble-radius`, `--bubble-tail-radius`, `--bubble-end-border-width`, `--icon-button-icon-md`, `--icon-button-icon-lg`, `--switch-thumb-inset`, `--switch-track-off`, `--input-prefix-color`, `--field-font-family`, `--hero-lead-leading`.
- `Button`: borda por variante (`--button-primary-border-width`, `--button-secondary-border-width`, `--button-ghost-border-width`, `--button-danger-border-width`) e `--button-white-space`.
- `PlanCard`: `description`, `ctaPosition` e `--plan-card-tag-inset-inline`. `SiteFooter`: `--site-footer-heading-weight` e `--site-footer-link-gap`.

### Corrigido

- O polegar do `Switch` anda o que sobra da largura, do polegar e do recuo; antes andava 16 px fixos.

## [1.3.4] - 2026-11-10

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; nenhuma família ou propriedade nova.

### Corrigido

- A 1.3.3 ficou no repositório sem tag nem release, porque o GitHub recusou criar a tag pela API. O release cria a tag anotada pelo git e, se for recusado, publica com tag leve, e a 1.3.4 leva ao npm o conteúdo da 1.3.1 à 1.3.3.

## [1.3.3] - 2026-11-10

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; nenhuma família ou propriedade nova.

### Corrigido

- A 1.3.2 ficou no repositório sem tag nem release: a tag criada pelo release agora é anotada pelo mantenedor e conferida pelo commit para onde aponta, e a 1.3.3 leva ao npm o conteúdo da 1.3.1 e da 1.3.2.

## [1.3.2] - 2026-11-10

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; nenhuma família ou propriedade nova.

### Adicionado

- A doc de cada componente diz desde que versão a família e cada propriedade existem, e marca a propriedade obsoleta com a troca. O histórico sai das tags de release (`src/catalog/versions.json`), e a verificação recusa remover família ou propriedade dentro da mesma versão maior.

### Corrigido

- A 1.3.1 ficou só no release do GitHub e não chegou ao npm. A 1.3.2 leva o conteúdo dela ao npm.

## [1.3.1] - 2026-11-10

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; ficam só na web `ChipGroup`.

### Adicionado

- `ChipGroup`: rótulo, setas, Home e End e foco único para Chips de escolha única ou múltipla. Chip com `selectionMode="radio"` fora do grupo avisa em desenvolvimento.
- O servidor MCP informa a versão que o npm instala hoje (`publishedVersion`) e avisa quando a documentação lida é de outra. As ferramentas aceitam `version` para ler a API de uma versão anterior e declaram `annotations` (só leitura).
- `refy check` marca prop deprecada (`deprecated-prop`) com a substituta, e todo achado de cor, fonte, raio ou sombra literal traz `suggestion` com o token ou componente a usar.

### Alterado

- Rótulo do `Range` e do `Slider` usa o rótulo de campo do tema, igual ao do `Input`.
- README e `docs/THEMING.md` explicam que o esbuild leva a folha inteira pela raiz do pacote e mostram o import direto por componente.

### Corrigido

- O sufixo do valor no `ContentCard` desce inteiro quando não cabe, sem quebrar o número.

## [1.3.0] - 2026-11-09

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; ficam só na web `BrandLogo.height` e `SiteFooter.externalIcon`.

### Adicionado

- Plugin do Refy para Claude Code, app do Claude, Cowork e Codex, instalado pelo repositório (`/plugin marketplace add viniciuscoimbra/refy-design`, `codex plugin marketplace add viniciuscoimbra/refy-design`), com os atalhos `refy-tela`, `refy-tema-de-site` e `refy-reproduzir-tela`. Extensão `refy.mcpb` para o chat do Claude Desktop no release.
- `refy_theme_extract`: tema claro e escuro a partir das cores, fontes e raios de um site, com a razão de cada escolha e contraste AA conferido. Sonda `refy://theme-probe` para ler site montado por JavaScript no navegador do agente. O jeito de botão, cartão, campo e selo vira token, e o que o Refy não recebe volta como lacuna com a rota de extensão.
- `refy_compare`: compara a captura do original com a da tela do Refy e mostra onde diferem.

### Segurança

- `refy_theme_extract` com `url` só fala com endereço público: confere o IP para onde o nome aponta, cada redirecionamento e cada pedido feito pela página no navegador, e conecta no IP conferido.

## [1.2.0] - 2026-11-09

Mobile: o `@refy-design/mobile` não acompanha e segue na 1.1.0; nenhuma família ou propriedade nova.

### Adicionado

- Servidor MCP no pacote `@refy-design/web` (`npx --no-install refy-mcp`). O agente acha a família pela necessidade escrita em português, inglês ou espanhol, lê a API, confere o código contra o contrato dos componentes e gera tema claro e escuro com contraste AA a partir de uma cor. Configuração em `docs/MCP.md`.

## [1.1.0] - 2026-11-07

Mobile: estreia nesta versão, com o `@refy-design/mobile` 1.1.0.

### Adicionado

- Novo pacote `@refy-design/mobile`: os componentes do Refy em React Native, com o mesmo contrato de props da web (`npx expo install @refy-design/mobile react-native-svg`).

## [1.0.0] - 2026-11-07

Primeira versão pública.

### Adicionado

- 118 famílias de componentes React e TypeScript em átomos, moléculas e organismos, com API, exemplos e teclado documentados.
- Tema por arquivo: um JSON define cor, fonte, forma, espaço e movimento. Temas Refy, Fluido, Terracota e Cobalto incluídos.
- Kit para agentes de código (`refy-agent catalog`, `component`, `inspect`, `check`) instalado junto com o pacote.
- Pacote `@refy-design/web` no npm (`npm install @refy-design/web`), com o `.tgz` também anexado ao release `v1.0.0`.
- Site [refy.design](https://refy.design) com páginas estáticas por rota, sitemap, `llms.txt` e `llms-full.txt`.
- Testes de navegador em Chromium, Firefox e WebKit no CI público, e a publicação passa por varredura de segredos no código e no pacote.
- Código de conduta, governança e mantenedores publicados.

### Obsoleto

- `ContentCard` (e o nome antigo `PropertyCard`): `address`, `price` e `priceSuffix` continuam funcionando e podem sair a partir da 2.0.0. Use `subtitle`, `value` e `valueSuffix`.

[Unreleased]: https://github.com/viniciuscoimbra/refy-design/compare/v1.14.1...HEAD
[1.14.1]: https://github.com/viniciuscoimbra/refy-design/compare/v1.14.0...v1.14.1
[1.14.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.13.0...v1.14.0
[1.13.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.12.0...v1.13.0
[1.12.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.11.0...v1.12.0
[1.11.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.10.0...v1.11.0
[1.10.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.9.5...v1.10.0
[1.9.5]: https://github.com/viniciuscoimbra/refy-design/compare/v1.9.4...v1.9.5
[1.9.4]: https://github.com/viniciuscoimbra/refy-design/compare/v1.9.3...v1.9.4
[1.9.3]: https://github.com/viniciuscoimbra/refy-design/compare/v1.9.2...v1.9.3
[1.9.2]: https://github.com/viniciuscoimbra/refy-design/compare/v1.9.1...v1.9.2
[1.9.1]: https://github.com/viniciuscoimbra/refy-design/compare/v1.9.0...v1.9.1
[1.9.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.8.0...v1.9.0
[1.8.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.6.2...v1.7.0
[1.6.2]: https://github.com/viniciuscoimbra/refy-design/compare/v1.6.1...v1.6.2
[1.6.1]: https://github.com/viniciuscoimbra/refy-design/compare/v1.6.0...v1.6.1
[1.6.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.5.2...v1.6.0
[1.5.2]: https://github.com/viniciuscoimbra/refy-design/compare/v1.5.1...v1.5.2
[1.5.1]: https://github.com/viniciuscoimbra/refy-design/compare/v1.5.0...v1.5.1
[1.5.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.3.4...v1.4.0
[1.3.4]: https://github.com/viniciuscoimbra/refy-design/compare/v1.3.1...v1.3.4
[1.3.1]: https://github.com/viniciuscoimbra/refy-design/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/viniciuscoimbra/refy-design/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/viniciuscoimbra/refy-design/releases/tag/v1.0.0
