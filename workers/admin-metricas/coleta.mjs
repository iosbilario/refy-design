// Coleta das métricas do refy: lê a API do GoatCounter e grava o resumo
// no KV privado da admin, pelo endpoint do Worker. Nenhum número de
// tráfego fica no repositório nem no site público.
//
// Uso (guia completo em docs/ADMIN-METRICAS.md):
//   GOATCOUNTER_TOKEN=<token da API> node workers/admin-metricas/coleta.mjs
//
// Variáveis que ele lê:
//   GOATCOUNTER_TOKEN  token da API do GoatCounter (obrigatória, é segredo:
//                      nunca grave o valor em arquivo do repositório)
//   GOATCOUNTER_CODE   código do site no GoatCounter (padrão: refy)
//   ADMIN_URL          endereço da admin (padrão: https://admin.refy.design)

const codigo = process.env.GOATCOUNTER_CODE || "refy";
const token = process.env.GOATCOUNTER_TOKEN || "";
const adminUrl = (process.env.ADMIN_URL || "https://admin.refy.design").replace(/\/$/, "");

if (!token) {
  console.error("Falta GOATCOUNTER_TOKEN. Crie o token no GoatCounter (guia, passo 2) e rode de novo.");
  process.exit(1);
}

async function lerGoatCounter(caminho) {
  const r = await fetch(`https://${codigo}.goatcounter.com/api/v0${caminho}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!r.ok) throw new Error(`GoatCounter ${caminho}: HTTP ${r.status}`);
  return r.json();
}

// A API devolve as páginas em "hits" (com a série por dia em "stats") e as
// origens em "refs". A leitura é defensiva: campo que mudar de nome vira
// lista vazia na tela, não coleta quebrada.
function normalizar(total, hits) {
  const paginas = (Array.isArray(hits?.hits) ? hits.hits : [])
    .map((h) => ({ path: String(h.path || ""), count: Number(h.count) || 0 }))
    .filter((p) => p.path)
    .sort((a, b) => b.count - a.count);
  const porDia = new Map();
  for (const h of Array.isArray(hits?.hits) ? hits.hits : []) {
    for (const s of Array.isArray(h.stats) ? h.stats : []) {
      const dia = String(s.day || "").slice(0, 10);
      if (!dia) continue;
      porDia.set(dia, (porDia.get(dia) || 0) + (Number(s.daily) || 0));
    }
  }
  const serie = [...porDia.entries()]
    .map(([dia, totalDia]) => ({ dia, total: totalDia }))
    .sort((a, b) => a.dia.localeCompare(b.dia))
    .slice(-90);
  const origens = (Array.isArray(hits?.refs) ? hits.refs : [])
    .map((r) => ({ ref: String(r.path || r.ref || ""), count: Number(r.count) || 0 }))
    .filter((o) => o.ref)
    .sort((a, b) => b.count - a.count)
    .slice(0, 50);
  return {
    gerado_em: new Date().toISOString(),
    total: Number(total?.total) || 0,
    paginas, origens, serie,
  };
}

const total = await lerGoatCounter("/stats/total");
const hits = await lerGoatCounter("/stats/hits");
const resumo = normalizar(total, hits);

const resposta = await fetch(`${adminUrl}/api/coleta/stats`, {
  method: "POST",
  headers: { "Content-Type": "application/json", "X-Coleta-Token": token },
  body: JSON.stringify(resumo),
});
if (!resposta.ok) {
  console.error(`A admin recusou a coleta: HTTP ${resposta.status}. ` +
    "Confira se o Worker está publicado e se o token é o deste site no GoatCounter.");
  process.exit(1);
}
console.log(`Coleta gravada: ${resumo.total} páginas vistas, ` +
  `${resumo.paginas.length} páginas, ${resumo.origens.length} origens.`);
