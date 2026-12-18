// Página da admin de métricas: lê /api/stats e /api/borda atrás do login.
// Busca sempre sem cache e com parâmetro único, para nunca mostrar cópia
// velha guardada pelo navegador.
const FONTES = { stats: "/api/stats", borda: "/api/borda" };

async function lerJson(fonte) {
  const sep = fonte.includes("?") ? "&" : "?";
  const r = await fetch(`${fonte}${sep}t=${Date.now()}`, { cache: "no-store" });
  if (!r.ok) throw new Error(`${fonte}: ${r.status}`);
  return r.json();
}
const fmt = (n) => new Intl.NumberFormat("pt-BR").format(Number(n) || 0);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]));

function cartao(rotulo, valor, nota = "") {
  return `<div class="card"><div class="rotulo">${esc(rotulo)}</div>` +
    `<div class="valor">${esc(valor)}</div>` +
    (nota ? `<div class="nota">${esc(nota)}</div>` : "") + "</div>";
}

async function carregarStats() {
  const stats = await lerJson(FONTES.stats);
  const paginas = Array.isArray(stats.paginas) ? stats.paginas : [];
  const origens = Array.isArray(stats.origens) ? stats.origens : [];
  const serie = Array.isArray(stats.serie) ? stats.serie : [];
  const quando = stats.gerado_em
    ? new Date(stats.gerado_em).toLocaleString("pt-BR") : "sem data";
  document.getElementById("atualizado").textContent =
    `Última coleta: ${quando}. Fonte: GoatCounter.`;

  document.getElementById("cards").innerHTML =
    cartao("Páginas vistas", fmt(stats.total), "desde o começo da medição") +
    cartao("Páginas com visita", fmt(paginas.length)) +
    cartao("Origens conhecidas", fmt(origens.length));

  const maxSerie = Math.max(1, ...serie.map((d) => Number(d.total) || 0));
  document.getElementById("serie").innerHTML = serie.length
    ? serie.map((d) => `<div class="col" title="${esc(d.dia)}: ${fmt(d.total)}" ` +
      `style="height:${Math.max(2, Math.round(100 * (Number(d.total) || 0) / maxSerie))}%"></div>`).join("")
    : '<p class="erro">Sem série ainda.</p>';

  const maxPagina = Math.max(1, ...paginas.map((p) => Number(p.count) || 0));
  document.getElementById("paginas").innerHTML = paginas.length
    ? paginas.map((p) => `<tr><td>${esc(p.path)}</td>` +
      `<td class="num">${fmt(p.count)}</td>` +
      `<td><div class="barra"><div style="width:${Math.round(100 * (Number(p.count) || 0) / maxPagina)}%"></div></div></td></tr>`).join("")
    : '<tr><td colspan="3">Nenhuma página registrada ainda.</td></tr>';

  document.getElementById("origens").innerHTML = origens.length
    ? origens.map((o) => `<tr><td>${esc(o.ref)}</td><td class="num">${fmt(o.count)}</td></tr>`).join("")
    : '<tr><td colspan="2">Nenhuma origem registrada ainda.</td></tr>';
}

async function carregarBorda() {
  const alvo = document.getElementById("borda");
  try {
    const borda = await lerJson(FONTES.borda);
    if (!borda.disponivel) {
      alvo.innerHTML = `<div class="aviso">Estatística da borda ainda não ligada. ` +
        `${esc(borda.motivo || "")} É a etapa opcional do guia.</div>`;
      return;
    }
    alvo.innerHTML = '<div class="cards" style="margin-top:0">' +
      cartao("Pedidos", fmt(borda.pedidos), "tudo que chegou ao domínio") +
      cartao("Visitas", fmt(borda.visitas), "sessões estimadas pela borda") +
      cartao("Em cache", `${fmt(borda.percentual_cache)}%`, `${fmt(borda.pedidos_em_cache)} pedidos`) +
      cartao("Erros 5xx", fmt(borda.erros_5xx)) + "</div>";
  } catch {
    alvo.innerHTML = '<div class="aviso">Estatística da borda ainda não ligada.</div>';
  }
}

carregarStats().catch(() => {
  document.getElementById("atualizado").textContent =
    "Ainda sem coleta. Rode a coleta (guia, passo 6) para os números aparecerem aqui.";
});
carregarBorda();
