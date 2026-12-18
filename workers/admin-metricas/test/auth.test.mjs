import test from "node:test";
import assert from "node:assert";
import worker, { criarSessao, sessaoValida, estatisticaBorda, limparCacheAdmin } from "../src/index.js";
import { readFileSync } from "node:fs";

const env = { SESSION_SECRET: "segredo-de-teste", ALLOWED_GITHUB_LOGIN: "viniciuscoimbra",
  ASSETS: { fetch: async () => new Response("pagina") },
  ADMIN_KV: { get: async () => '{"ok":true}' } };

test("sessão válida só para viniciuscoimbra", async () => {
  assert.equal(await sessaoValida(env, await criarSessao(env, "viniciuscoimbra")), "viniciuscoimbra");
  assert.equal(await sessaoValida(env, await criarSessao(env, "outro")), null);
});

test("sessão expirada não vale", async () => {
  const agora = Math.floor(Date.now() / 1000);
  const sessao = await criarSessao(env, "viniciuscoimbra", agora - 8 * 24 * 3600);
  assert.equal(await sessaoValida(env, sessao, agora), null);
});

test("assinatura adulterada não vale", async () => {
  const sessao = await criarSessao(env, "viniciuscoimbra");
  const [corpo] = sessao.split(".");
  assert.equal(await sessaoValida(env, `${corpo}.assinaturaqualquer`), null);
  assert.equal(await sessaoValida(env, "adulterado.x"), null);
  assert.equal(await sessaoValida(env, ""), null);
});

test("sem sessão, página redireciona e API nega", async () => {
  const pagina = await worker.fetch(new Request("https://admin.exemplo/"), env);
  assert.equal(pagina.status, 302);
  assert.match(pagina.headers.get("location"), /\/login$/);
  const api = await worker.fetch(new Request("https://admin.exemplo/api/stats"), env);
  assert.equal(api.status, 401);
});

test("com sessão, API responde do KV", async () => {
  const sessao = await criarSessao(env, "viniciuscoimbra");
  const api = await worker.fetch(new Request("https://admin.exemplo/api/stats",
    { headers: { Cookie: `refy_admin_sessao=${sessao}` } }), env);
  assert.equal(api.status, 200);
});

test("login gera state em cookie seguro", async () => {
  const r = await worker.fetch(new Request("https://admin.exemplo/login"),
    { ...env, GITHUB_CLIENT_ID: "id-publico" });
  assert.match(r.headers.get("location"), /github\.com\/login\/oauth\/authorize/);
  assert.match(r.headers.get("set-cookie"), /HttpOnly; Secure; SameSite=Lax/);
});

test("arquivos não respondem antes da autenticação", async () => {
  let chamou = false;
  const envEspiao = { ...env, ASSETS: { fetch: async () => { chamou = true; return new Response("pagina"); } } };
  const r = await worker.fetch(new Request("https://admin.exemplo/"), envEspiao);
  assert.equal(r.status, 302);
  assert.equal(chamou, false);
  const toml = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");
  assert.match(toml, /run_worker_first\s*=\s*true/);
});

test("coleta grava no KV só com token válido na fonte", async () => {
  const gravados = {};
  const envColeta = { ...env, ADMIN_KV: {
    get: async (k) => gravados[k] || null,
    put: async (k, v) => { gravados[k] = v; } } };
  const fetchOriginal = globalThis.fetch;
  globalThis.fetch = async () => new Response("{}", { status: 200 });
  try {
    const ok = await worker.fetch(new Request("https://admin.exemplo/api/coleta/stats",
      { method: "POST", body: "{\"a\":1}",
        headers: { "X-Coleta-Token": "t" } }), envColeta);
    assert.equal(ok.status, 200);
    assert.equal(gravados.stats, "{\"a\":1}");
    const semToken = await worker.fetch(new Request("https://admin.exemplo/api/coleta/stats",
      { method: "POST", body: "{}" }), envColeta);
    assert.equal(semToken.status, 401);
  } finally { globalThis.fetch = fetchOriginal; }
});

test("coleta com token recusado na fonte não grava", async () => {
  const envColeta = { ...env, ADMIN_KV: {
    get: async () => null, put: async () => { throw new Error("não devia gravar"); } } };
  const fetchOriginal = globalThis.fetch;
  globalThis.fetch = async () => new Response("{}", { status: 403 });
  try {
    const r = await worker.fetch(new Request("https://admin.exemplo/api/coleta/stats",
      { method: "POST", body: "{}",
        headers: { "X-Coleta-Token": "t" } }), envColeta);
    assert.equal(r.status, 401);
  } finally { globalThis.fetch = fetchOriginal; }
});

test("borda sem token responde indisponível e exige sessão", async () => {
  limparCacheAdmin();
  const semSessao = await worker.fetch(
    new Request("https://admin.exemplo/api/borda"), env);
  assert.equal(semSessao.status, 401);
  const sessao = await criarSessao(env, "viniciuscoimbra");
  const r = await worker.fetch(new Request("https://admin.exemplo/api/borda",
    { headers: { Cookie: `refy_admin_sessao=${sessao}` } }), env);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).disponivel, false);
});

test("borda soma pedidos, cache, erros e hosts", async () => {
  let consultaEnviada = "";
  const buscar = async (url, opcoes) => {
    consultaEnviada = JSON.parse(opcoes.body).query;
    return Response.json({ data: { viewer: { zones: [{
    httpRequestsAdaptiveGroups: [
      { count: 10, sum: { visits: 4, edgeResponseBytes: 100 },
        dimensions: { clientRequestHTTPHost: "refy.design",
          cacheStatus: "hit", edgeResponseStatus: 200 } },
      { count: 5, sum: { visits: 1, edgeResponseBytes: 50 },
        dimensions: { clientRequestHTTPHost: "admin.refy.design",
          cacheStatus: "miss", edgeResponseStatus: 502 } },
    ] }] } } }); };
  const borda = await estatisticaBorda(
    { CLOUDFLARE_ANALYTICS_TOKEN: "t", CLOUDFLARE_ZONE_ID: "z" },
    buscar, new Date("2026-12-18T10:00:00Z"));
  assert.equal(borda.disponivel, true);
  assert.equal(borda.pedidos, 15);
  assert.equal(borda.visitas, 5);
  assert.equal(borda.pedidos_em_cache, 10);
  assert.equal(borda.percentual_cache, 66.7);
  assert.equal(borda.erros_5xx, 5);
  assert.equal(borda.hosts[0].host, "refy.design");
  assert.ok(!consultaEnviada.includes("\n"), "consulta GraphQL em uma linha");
});

test("página e APIs nunca reaproveitam cache do navegador", async () => {
  const sessao = await criarSessao(env, "viniciuscoimbra");
  const cab = { Cookie: `refy_admin_sessao=${sessao}` };
  for (const caminho of ["/", "/admin.js", "/api/stats", "/api/borda"]) {
    const r = await worker.fetch(
      new Request(`https://admin.exemplo${caminho}`, { headers: cab }), env);
    assert.match(r.headers.get("cache-control") || "",
      /no-store.*no-cache.*must-revalidate.*max-age=0/, caminho);
    assert.equal(r.headers.get("etag"), null, caminho);
  }
  const js = readFileSync(new URL("../public/admin.js", import.meta.url), "utf8");
  assert.match(js, /cache: "no-store"/);
  const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
  assert.match(html, /admin\.js\?v=/);
});
