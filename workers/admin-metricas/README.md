# Admin de métricas

Worker da Cloudflare que serve a página privada de métricas do refy em
`admin.refy.design`, com login pelo GitHub liberado só para o dono do
repositório. Os dados vêm do GoatCounter e ficam num KV privado: nada de
tráfego aparece no site público nem neste repositório.

- `src/index.js`: o Worker (login, APIs e coleta).
- `public/`: a página da admin, desenhada com os tokens do refy.
- `coleta.mjs`: o coletor que lê o GoatCounter e grava o resumo no KV.
- `test/`: os testes de autenticação e de coleta (`node --test test/auth.test.mjs`).
- `wrangler.toml`: a configuração do Worker.

Instalação e uso, passo a passo: `docs/ADMIN-METRICAS.md`.
