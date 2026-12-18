# Admin de métricas do site

Uma página privada em `admin.refy.design` com os acessos do refy.design:
quantas páginas foram vistas, quais páginas recebem mais visita, de onde
vem o tráfego e, se você ligar a etapa opcional, o que a borda da
Cloudflare enxerga. Só você entra, com o seu login do GitHub.

Custo: zero. GoatCounter, Worker e KV usados aqui cabem nos planos
gratuitos, e nenhum passo pede cartão.

## Como funciona, em resumo

1. Um código pequeno no site (o snippet do GoatCounter, no passo 1) avisa
   o GoatCounter a cada página vista. O GoatCounter não usa cookie e não
   guarda dado pessoal de quem visita.
2. Um coletor (`workers/admin-metricas/coleta.mjs`) lê os números do
   GoatCounter e grava um resumo num armazenamento privado da Cloudflare
   (o KV). Nenhum número de tráfego fica neste repositório nem no site.
3. A página da admin é um Worker da Cloudflare
   (`workers/admin-metricas/`), no mesmo modelo do Worker do MCP que já
   roda na sua conta. Ele só mostra os números depois do seu login.

## Passo 1. Criar a conta no GoatCounter e ligar a medição no site

1. Abra https://www.goatcounter.com e crie a conta gratuita.
2. Ao criar o site lá dentro, escolha o código `refy`. O endereço do seu
   painel fica `refy.goatcounter.com`. Se o código `refy` já estiver
   ocupado e você escolher outro, anote o código: ele aparece de novo no
   passo 3 e no snippet abaixo.
3. Neste repositório, o arquivo `site/index.html` já ganhou a linha da
   medição, logo antes do fechamento do `</body>`:

```html
<script data-goatcounter="https://refy.goatcounter.com/count"
        async src="//gc.zgo.at/count.js"></script>
```

   Se o seu código for outro, troque `refy` nesse endereço pelo código
   escolhido. A medição começa quando esta versão do site for publicada,
   do jeito que você já publica hoje.

Atenção: medir acessos muda uma frase do `PRIVACY.md`, que dizia que o
refy não coleta nada. Este mesmo PR já traz o `PRIVACY.md` atualizado,
explicando que o site conta páginas vistas com o GoatCounter, sem cookie
e sem dado pessoal, e que os números ficam numa página privada. Confira o
texto na aba Files changed do PR antes de aceitar.

## Passo 2. Criar o token da API do GoatCounter

1. Entre no seu painel (`refy.goatcounter.com`), abra Settings e depois
   API tokens.
2. Crie um token novo e copie o valor. Esse valor é um segredo: ele só
   aparece de novo no passo 6, digitado por você no seu terminal. Não
   cole o token em chat, e-mail nem arquivo deste repositório.

## Passo 3. Criar o armazenamento privado (KV) na Cloudflare

1. Abra o painel da Cloudflare (a mesma conta do Worker do MCP), menu
   Storage & Databases, depois KV, e crie um namespace chamado
   `refy-admin-metricas`.
2. Copie o id que a Cloudflare mostra para esse namespace.
3. Neste repositório, abra `workers/admin-metricas/wrangler.toml` e
   troque `PREENCHER_ID_DO_KV` por esse id, na seção `[[kv_namespaces]]`.
4. No mesmo arquivo, confira `GOATCOUNTER_CODE`: se o código do passo 1
   não for `refy`, troque pelo seu.

## Passo 4. Criar o aplicativo de login no GitHub

1. No GitHub, abra Settings, depois Developer settings, depois OAuth
   Apps, e clique em New OAuth App.
2. Preencha:
   - Application name: `refy admin metricas`
   - Homepage URL: `https://admin.refy.design`
   - Authorization callback URL: `https://admin.refy.design/auth/callback`
3. Crie o aplicativo. Na tela dele, copie o Client ID (esse não é
   segredo) e cole no `wrangler.toml`, no lugar de
   `PREENCHER_CLIENT_ID`.
4. Na mesma tela, clique em Generate a new client secret. Esse valor é
   segredo e só entra no passo 5, pelo terminal. Não cole em chat,
   e-mail nem arquivo.

## Passo 5. Cadastrar os segredos e publicar

No seu Mac, na pasta do repositório (o wrangler já está logado na sua
conta por causa do Worker do MCP):

```sh
cd workers/admin-metricas
npx wrangler secret put GITHUB_CLIENT_SECRET
npx wrangler secret put SESSION_SECRET
npx wrangler deploy
```

- Em `GITHUB_CLIENT_SECRET`, cole o segredo gerado no passo 4 quando o
  terminal pedir.
- Em `SESSION_SECRET`, digite uma frase longa e inventada por você, com
  pelo menos 32 caracteres. É a chave que assina a sua sessão. Guarde
  num gerenciador de senhas; se trocar esse valor, as sessões abertas
  caem e você entra de novo.
- O `wrangler deploy` publica o Worker e cria o endereço
  `admin.refy.design` na sua zona, que já é gerenciada na Cloudflare.

## Passo 6. Conferir e rodar a primeira coleta

1. Deslogado, abra `https://admin.refy.design`: a página tem que mandar
   você para o login do GitHub, e
   `https://admin.refy.design/api/stats` tem que responder erro de não
   autenticado.
2. Entre com o seu GitHub: a página da admin abre. Sem coleta, ela avisa
   que ainda não há números.
3. Rode a coleta, com o token do passo 2:

```sh
GOATCOUNTER_TOKEN=<o token> node workers/admin-metricas/coleta.mjs
```

4. Recarregue a admin: os números aparecem. Daí em diante, rode a coleta
   quando quiser atualizar (uma vez por dia já basta). Se um dia quiser
   automatizar, o mesmo comando roda em qualquer agendador, com o token
   guardado como segredo do agendador.

## Etapa opcional. Ligar a estatística da borda da Cloudflare

A borda conta todo pedido que chega ao domínio, inclusive robôs e
arquivos, e mostra pedidos, visitas estimadas, quanto foi servido do
cache e erros 5xx nas últimas 24 horas. Sem esta etapa, o card da borda
na admin mostra "ainda não ligado" e o resto funciona normal.

1. No painel da Cloudflare, abra My Profile, depois API Tokens, e crie
   um token com a permissão Zone Analytics Read, limitado à zona
   refy.design.
2. Na página da zona refy.design, copie o Zone ID (fica na coluna da
   direita da tela Overview).
3. No terminal, dentro de `workers/admin-metricas`:

```sh
npx wrangler secret put CLOUDFLARE_ANALYTICS_TOKEN
```

   Cole o token quando o terminal pedir. Nunca cole esse token em chat,
   e-mail nem arquivo.

4. Cadastre o Zone ID como variável do Worker: no painel da Cloudflare,
   abra Workers & Pages, o Worker `refy-admin-metricas`, Settings,
   Variables and Secrets, e adicione a variável `CLOUDFLARE_ZONE_ID` com
   o id copiado. Como o `wrangler.toml` usa `keep_vars`, um deploy futuro
   não apaga essa variável.

## Problemas comuns

- Login volta com "Login falhou (incorrect_client_credentials)": o
  segredo cadastrado no passo 5 não é o do aplicativo do passo 4. Gere
  um segredo novo no aplicativo e repita o `wrangler secret put
  GITHUB_CLIENT_SECRET`.
- Login de outra conta do GitHub recebe "Acesso negado": é o esperado.
  Só o usuário `viniciuscoimbra` entra, pelo valor
  `ALLOWED_GITHUB_LOGIN` no `wrangler.toml`.
- A coleta responde que a admin recusou: confira se o token é o deste
  site no GoatCounter e se o `GOATCOUNTER_CODE` bate com o código do
  passo 1.
- Página abre deslogada direto nos números: não deveria acontecer, o
  `run_worker_first` do `wrangler.toml` faz o Worker conferir o login
  antes de servir qualquer arquivo. Se acontecer, abra uma issue com a
  data e a hora.
