// Admin de métricas do refy (Cloudflare Worker + KV).
// Login pelo GitHub (OAuth, escopo mínimo), liberado só para o usuário em
// ALLOWED_GITHUB_LOGIN. Sem sessão válida, página e APIs ficam fechadas.
// Os dados vêm do GoatCounter e ficam só no KV privado: nenhum número de
// tráfego entra no repositório nem no site público.
// Segredos só como secrets do Worker: GITHUB_CLIENT_SECRET e SESSION_SECRET.
// Guia completo de instalação: docs/ADMIN-METRICAS.md.
const HEADERS = {
  "Content-Security-Policy":
    "default-src 'self'; base-uri 'self'; object-src 'none'; form-action 'self'; " +
    "img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; " +
    "connect-src 'self'; frame-ancestors 'none'",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  // Página e APIs da admin nunca reaproveitam cache do navegador:
  // dado privado não pode voltar velho de uma cópia guardada.
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  "Pragma": "no-cache",
  "Expires": "0",
  "X-Robots-Tag": "noindex, nofollow",
};
const SESSAO = "refy_admin_sessao";
const STATE = "refy_admin_state";
const DURACAO = 7 * 24 * 3600;
const LOGIN_PADRAO = "viniciuscoimbra";

function comHeaders(resp) {
  const r = new Response(resp.body, resp);
  for (const [k, v] of Object.entries(HEADERS)) r.headers.set(k, v);
  r.headers.delete("ETag");
  r.headers.delete("Last-Modified");
  return r;
}
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)))
  .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const deB64url = (s) => Uint8Array.from(
  atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function assinar(env, texto) {
  const chave = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(env.SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign(
    "HMAC", chave, new TextEncoder().encode(texto)));
}
export async function criarSessao(env, login, agora = Math.floor(Date.now() / 1000)) {
  const corpo = b64url(new TextEncoder().encode(
    JSON.stringify({ login, exp: agora + DURACAO })));
  return `${corpo}.${await assinar(env, corpo)}`;
}
export async function sessaoValida(env, valor, agora = Math.floor(Date.now() / 1000)) {
  if (!valor || !env.SESSION_SECRET) return null;
  const [corpo, assinatura] = valor.split(".");
  if (!corpo || !assinatura) return null;
  if (await assinar(env, corpo) !== assinatura) return null;
  try {
    const dados = JSON.parse(new TextDecoder().decode(deB64url(corpo)));
    if (dados.exp < agora) return null;
    if (dados.login !== (env.ALLOWED_GITHUB_LOGIN || LOGIN_PADRAO)) return null;
    return dados.login;
  } catch { return null; }
}
function cookie(request, nome) {
  for (const parte of (request.headers.get("Cookie") || "").split(";")) {
    const [k, ...v] = parte.trim().split("=");
    if (k === nome) return v.join("=");
  }
  return null;
}
const cookieSeguro = (nome, valor, maxAge) =>
  `${nome}=${valor}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

// Coleta: o coletor (workers/admin-metricas/coleta.mjs) grava no KV sem
// token do Cloudflare. Ele apresenta o token da API do GoatCounter e o
// Worker valida esse token na fonte antes de aceitar. O valor do token
// nunca é guardado nem registrado em log.
async function coletaAutorizada(request, env) {
  const token = request.headers.get("X-Coleta-Token") || "";
  if (!token) return false;
  try {
    const codigo = env.GOATCOUNTER_CODE || "refy";
    const r = await fetch(`https://${codigo}.goatcounter.com/api/v0/stats/total`,
      { headers: { Authorization: `Bearer ${token}` } });
    return r.ok;
  } catch { return false; }
}

// Cache curto só dentro deste Worker e só depois do login: as estatísticas
// mudam devagar, então 60 segundos evitam reler o KV a cada recarregada.
// A resposta continua no-store para o navegador.
const CACHE_ADMIN_MS = 60_000;
const cacheAdmin = new Map();
async function comCacheAdmin(chave, produzir) {
  const agora = Date.now();
  const guardado = cacheAdmin.get(chave);
  if (guardado && guardado.expira > agora) return guardado.valor;
  const valor = await produzir();
  if (valor != null && valor.disponivel !== false) {
    cacheAdmin.set(chave, { valor, expira: agora + CACHE_ADMIN_MS });
  }
  return valor;
}
export function limparCacheAdmin(chave) {
  if (chave) cacheAdmin.delete(chave); else cacheAdmin.clear();
}

// Estatística da borda da Cloudflare, cruzada na tela com o GoatCounter:
// a borda conta todo pedido que chega, inclusive robô, arquivo e erro;
// o GoatCounter conta visita a página. Precisa de token só de leitura
// (Zone Analytics Read) como secret do Worker e do id da zona como
// variável. Sem eles, responde indisponível em vez de quebrar a admin.
// É a etapa opcional do guia (docs/ADMIN-METRICAS.md).
export async function estatisticaBorda(env, buscar = fetch, agora = new Date()) {
  const token = String(env.CLOUDFLARE_ANALYTICS_TOKEN || "").trim();
  const zona = String(env.CLOUDFLARE_ZONE_ID || "").trim();
  if (!token || !zona) {
    return { disponivel: false,
      motivo: "Falta cadastrar o token de leitura da Cloudflare e o id da zona no Worker da admin." };
  }
  const fim = agora.toISOString();
  const inicio = new Date(agora.getTime() - 24 * 3600 * 1000).toISOString();
  // A API GraphQL da Cloudflare exige a consulta em uma linha só
  // quando as variáveis vão no objeto variables.
  const consulta = "query ($zoneTag: string, $inicio: Time, $fim: Time) { viewer { zones(filter: { zoneTag: $zoneTag }) { httpRequestsAdaptiveGroups(limit: 1000, filter: { datetime_geq: $inicio, datetime_lt: $fim }) { count sum { visits edgeResponseBytes } dimensions { clientRequestHTTPHost cacheStatus edgeResponseStatus } } } } }";
  try {
    const r = await buscar("https://api.cloudflare.com/client/v4/graphql", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`,
        "Content-Type": "application/json" },
      body: JSON.stringify({ query: consulta, variables: {
        zoneTag: zona, inicio, fim } }),
    });
    const corpo = await r.json().catch(() => ({}));
    const grupos = corpo?.data?.viewer?.zones?.[0]?.httpRequestsAdaptiveGroups;
    if (!r.ok || !Array.isArray(grupos)) {
      console.error("borda cloudflare falhou", r.status,
        JSON.stringify(corpo?.errors || []).slice(0, 500));
      return { disponivel: false,
        motivo: "A Cloudflare não devolveu a estatística da borda agora." };
    }
    let pedidos = 0, visitas = 0, bytes = 0, emCache = 0, erros5xx = 0;
    const porHost = new Map();
    for (const g of grupos) {
      const n = Number(g.count || 0);
      pedidos += n;
      visitas += Number(g.sum?.visits || 0);
      bytes += Number(g.sum?.edgeResponseBytes || 0);
      if (String(g.dimensions?.cacheStatus || "").toLowerCase() === "hit") emCache += n;
      if (Number(g.dimensions?.edgeResponseStatus || 0) >= 500) erros5xx += n;
      const host = g.dimensions?.clientRequestHTTPHost || "(sem host)";
      porHost.set(host, (porHost.get(host) || 0) + n);
    }
    return { disponivel: true, janela_horas: 24, pedidos, visitas, bytes,
      pedidos_em_cache: emCache,
      percentual_cache: pedidos ? Math.round(1000 * emCache / pedidos) / 10 : 0,
      erros_5xx: erros5xx,
      hosts: [...porHost.entries()].map(([host, n]) => ({ host, pedidos: n }))
        .sort((a, b) => b.pedidos - a.pedidos),
      gerado_em: fim };
  } catch {
    return { disponivel: false,
      motivo: "A Cloudflare não devolveu a estatística da borda agora." };
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/login") {
      const state = b64url(crypto.getRandomValues(new Uint8Array(24)));
      const destino = new URL("https://github.com/login/oauth/authorize");
      destino.searchParams.set("client_id", env.GITHUB_CLIENT_ID || "");
      destino.searchParams.set("redirect_uri", `${url.origin}/auth/callback`);
      destino.searchParams.set("scope", "read:user");
      destino.searchParams.set("state", state);
      const r = Response.redirect(destino.toString(), 302);
      const resp = new Response(null, r);
      resp.headers.append("Set-Cookie", cookieSeguro(STATE, state, 600));
      return comHeaders(resp);
    }
    if (url.pathname === "/auth/callback") {
      const state = url.searchParams.get("state");
      if (!state || state !== cookie(request, STATE)) {
        return comHeaders(new Response("State inválido.", { status: 403 }));
      }
      const troca = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          client_id: env.GITHUB_CLIENT_ID,
          client_secret: env.GITHUB_CLIENT_SECRET,
          code: url.searchParams.get("code"),
          redirect_uri: `${url.origin}/auth/callback`,
        }),
      });
      const dadosToken = await troca.json().catch(() => ({}));
      const token = dadosToken.access_token;
      if (!token) {
        // Diagnóstico sem segredo: o código de erro do GitHub vai para o
        // log do Worker e para a tela, para distinguir secret errado de
        // redirect_uri divergente sem expor valor nenhum.
        console.error("oauth token falhou", dadosToken.error || troca.status,
          "client_id_presente", Boolean(env.GITHUB_CLIENT_ID),
          "client_secret_presente", Boolean(env.GITHUB_CLIENT_SECRET));
        return comHeaders(new Response(
          `Login falhou (${dadosToken.error || "sem token"}).`, { status: 403 }));
      }
      const eu = await fetch("https://api.github.com/user", {
        headers: { Authorization: `Bearer ${token}`, "User-Agent": "refy-admin-metricas" },
      });
      const login = (await eu.json()).login;
      if (login !== (env.ALLOWED_GITHUB_LOGIN || LOGIN_PADRAO)) {
        return comHeaders(new Response("Acesso negado.", { status: 403 }));
      }
      const resp = new Response(null, { status: 302, headers: { Location: "/" } });
      resp.headers.append("Set-Cookie",
        cookieSeguro(SESSAO, await criarSessao(env, login), DURACAO));
      resp.headers.append("Set-Cookie", cookieSeguro(STATE, "", 0));
      return comHeaders(resp);
    }
    if (url.pathname === "/logout") {
      const resp = new Response(null, { status: 302, headers: { Location: "/login" } });
      resp.headers.append("Set-Cookie", cookieSeguro(SESSAO, "", 0));
      return comHeaders(resp);
    }
    if (url.pathname === "/api/coleta/stats") {
      if (!env.ADMIN_KV) {
        return comHeaders(new Response("Não encontrado.", { status: 404 }));
      }
      if (!await coletaAutorizada(request, env)) {
        return comHeaders(Response.json({ erro: "coleta não autorizada" }, { status: 401 }));
      }
      if (request.method === "GET") {
        const valor = await env.ADMIN_KV.get("stats");
        if (!valor) return comHeaders(Response.json({ erro: "ainda sem coleta" }, { status: 404 }));
        return comHeaders(new Response(valor,
          { headers: { "Content-Type": "application/json; charset=utf-8" } }));
      }
      if (request.method === "POST") {
        const texto = await request.text();
        JSON.parse(texto);
        await env.ADMIN_KV.put("stats", texto);
        limparCacheAdmin("stats");
        return comHeaders(Response.json({ ok: true, chave: "stats" }));
      }
      return comHeaders(new Response("Método não permitido.", { status: 405 }));
    }
    const login = await sessaoValida(env, cookie(request, SESSAO));
    if (!login) {
      if (url.pathname.startsWith("/api/")) {
        return comHeaders(Response.json({ erro: "não autenticado" }, { status: 401 }));
      }
      return comHeaders(Response.redirect(`${url.origin}/login`, 302));
    }
    if (url.pathname === "/api/stats") {
      const valor = env.ADMIN_KV
        ? await comCacheAdmin("stats", () => env.ADMIN_KV.get("stats")) : null;
      if (!valor) {
        return comHeaders(Response.json(
          { erro: "ainda sem coleta privada" }, { status: 404 }));
      }
      return comHeaders(new Response(valor, {
        headers: { "Content-Type": "application/json; charset=utf-8" },
      }));
    }
    if (url.pathname === "/api/borda") {
      return comHeaders(Response.json(
        await comCacheAdmin("borda", () => estatisticaBorda(env))));
    }
    if (url.pathname.startsWith("/api/")) {
      return comHeaders(new Response("Não encontrado.", { status: 404 }));
    }
    return comHeaders(await env.ASSETS.fetch(request));
  },
};
