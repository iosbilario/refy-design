// Pedido na loja: escolha, quantidade, opção e campo; o agente calcula o total, troca os botões e
// fecha o pedido com um resumo em lista.
import { REFY_CATALOG_ID } from "../src/ids.js";
import { button, first, text, v } from "./types.js";
import type { Message, ScenarioFactory } from "./types.js";

const PRICE = 89;
const WRAP = 12;

const copy = {
  pt: {
    title: "Fazer um pedido", summary: "Escolha, quantidade e campo. O agente calcula, troca os botões e fecha o pedido.",
    ask: "Quero dar uma caneca de presente.", intro: "Essa é a mais pedida. Escolhe a cor e a quantidade:",
    name: "## Caneca de cerâmica", meta: "Feita à mão · 350 ml · vai ao micro-ondas", photo: "Caneca de cerâmica sobre a mesa",
    color: "Cor", colors: [["Areia", "areia"], ["Grafite", "grafite"], ["Terracota", "terracota"]], qty: "Quantidade",
    wrap: `Embrulhar para presente (+ R$ ${WRAP})`, zip: "CEP de entrega", zipHint: "Só números",
    total: "Ver total", close: "Fechar pedido", edit: "Mudar",
    badZip: "O CEP tem 8 números.", noColor: "Escolha uma cor.",
    sum: (n: number) => `Total com frete grátis: R$ ${n.toLocaleString("pt-BR")}`,
    done: "### Pedido feito", lines: (q: number, c: string, w: boolean, z: string, n: number) => [`${q} × caneca ${c}`, w ? "Embrulhada para presente" : "Sem embrulho", `Entrega no CEP ${z}`, `R$ ${n.toLocaleString("pt-BR")}`],
    thanks: "Pedido feito. Te mando o código de rastreio assim que sair.",
  },
  en: {
    title: "Place an order", summary: "A choice, a quantity and a field. The agent adds up, swaps the buttons and closes the order.",
    ask: "I want to give a mug as a gift.", intro: "This is the best seller. Pick the color and how many:",
    name: "## Ceramic mug", meta: "Handmade · 350 ml · microwave safe", photo: "Ceramic mug on a table",
    color: "Color", colors: [["Sand", "sand"], ["Graphite", "graphite"], ["Terracotta", "terracotta"]], qty: "Quantity",
    wrap: `Gift wrap (+ R$ ${WRAP})`, zip: "Delivery ZIP code", zipHint: "Numbers only",
    total: "See total", close: "Place order", edit: "Change",
    badZip: "The ZIP code has 8 digits.", noColor: "Pick a color.",
    sum: (n: number) => `Total with free shipping: R$ ${n.toLocaleString("en-US")}`,
    done: "### Order placed", lines: (q: number, c: string, w: boolean, z: string, n: number) => [`${q} × ${c} mug`, w ? "Gift wrapped" : "No gift wrap", `Delivery to ZIP ${z}`, `R$ ${n.toLocaleString("en-US")}`],
    thanks: "Order placed. I'll send the tracking code as soon as it ships.",
  },
  es: {
    title: "Hacer un pedido", summary: "Elección, cantidad y campo. El agente calcula, cambia los botones y cierra el pedido.",
    ask: "Quiero regalar una taza.", intro: "Es la más pedida. Elige el color y la cantidad:",
    name: "## Taza de cerámica", meta: "Hecha a mano · 350 ml · apta para microondas", photo: "Taza de cerámica sobre la mesa",
    color: "Color", colors: [["Arena", "arena"], ["Grafito", "grafito"], ["Terracota", "terracota"]], qty: "Cantidad",
    wrap: `Envolver para regalo (+ R$ ${WRAP})`, zip: "Código postal de entrega", zipHint: "Solo números",
    total: "Ver total", close: "Confirmar pedido", edit: "Cambiar",
    badZip: "El código postal tiene 8 números.", noColor: "Elige un color.",
    sum: (n: number) => `Total con envío gratis: R$ ${n.toLocaleString("es-ES")}`,
    done: "### Pedido hecho", lines: (q: number, c: string, w: boolean, z: string, n: number) => [`${q} × taza ${c}`, w ? "Envuelta para regalo" : "Sin envoltorio", `Entrega en el código ${z}`, `R$ ${n.toLocaleString("es-ES")}`],
    thanks: "Pedido hecho. Te mando el código de seguimiento cuando salga.",
  },
};

export const loja: ScenarioFactory = (locale, photo) => {
  const t = copy[locale];
  const S = "pedido";
  const FORM = ["foto", "nome", "meta", "div", "cor", "qtd", "presente", "cep", "aviso", "acoes"];
  const ctx = { cor: { "@path": "/cor" }, qtd: { "@path": "/qtd" }, presente: { "@path": "/presente" }, cep: { "@path": "/cep" } };
  const askTotal: Message[] = [
    { id: "acoes", component: "Row", justify: "end", children: ["ver_total"] },
    ...button("ver_total", "primary", t.total, { name: "ver_total", context: ctx }),
  ];
  const components: Message[] = [
    { id: "root", component: "Card", child: "col" },
    { id: "col", component: "Column", children: FORM },
    { id: "foto", component: "Image", url: photo("loja-caneca.webp"), description: t.photo, variant: "header", fit: "cover" },
    text("nome", t.name),
    text("meta", t.meta, "caption"),
    { id: "div", component: "Divider" },
    { id: "cor", component: "ChoicePicker", label: t.color, displayStyle: "chips", variant: "mutuallyExclusive", options: t.colors.map(([label, value]) => ({ label, value })), value: { "@path": "/cor" } },
    { id: "qtd", component: "Slider", label: t.qty, min: 1, max: 6, steps: 5, value: { "@path": "/qtd" } },
    { id: "presente", component: "CheckBox", label: t.wrap, value: { "@path": "/presente" } },
    { id: "cep", component: "TextField", label: t.zip, placeholder: t.zipHint, variant: "number", value: { "@path": "/cep" } },
    text("aviso", { "@path": "/aviso" }),
    ...askTotal,
  ];
  const read = (context: Record<string, unknown>) => {
    const qtd = Math.max(1, Math.round(Number(context.qtd ?? 1)));
    const presente = Boolean(context.presente);
    const cor = first(context.cor);
    const cep = String(context.cep ?? "").replace(/\D/g, "");
    return { qtd, presente, cor, cep, total: qtd * PRICE + (presente ? WRAP : 0) };
  };
  const warn = (value: string) => [{ from: "agent" as const, wait: 300, messages: [v({ updateDataModel: { surfaceId: S, path: "/aviso", value } })] }];
  return {
    id: "loja",
    title: t.title,
    summary: t.summary,
    surfaceId: S,
    steps: [
      { from: "user", text: t.ask },
      { from: "agent", text: t.intro, wait: 900, messages: [v({ createSurface: { surfaceId: S, catalogId: REFY_CATALOG_ID, dataModel: { cor: [], qtd: 1, presente: true, cep: "", aviso: "" }, components } })] },
    ],
    reply(name, context) {
      const order = read(context);
      if (name === "ver_total" || name === "fechar_pedido") {
        if (!order.cor) return warn(t.noColor);
        if (order.cep.length !== 8) return warn(t.badZip);
      }
      if (name === "ver_total") {
        return [{
          from: "agent", wait: 500,
          messages: [
            v({ updateDataModel: { surfaceId: S, path: "/aviso", value: t.sum(order.total) } }),
            v({ updateComponents: { surfaceId: S, components: [
              { id: "acoes", component: "Row", justify: "end", children: ["mudar", "fechar"] },
              ...button("mudar", "borderless", t.edit, { name: "mudar" }),
              ...button("fechar", "primary", t.close, { name: "fechar_pedido", context: ctx }),
            ] } }),
          ],
        }];
      }
      if (name === "mudar") {
        // Manda o formulário inteiro: "Mudar" pode chegar depois do pedido fechado, e aí a coluna já é o resumo.
        return [{ from: "agent", wait: 300, messages: [v({ updateComponents: { surfaceId: S, components } }), v({ updateDataModel: { surfaceId: S, path: "/aviso", value: "" } })] }];
      }
      if (name === "fechar_pedido") {
        const color = t.colors.find(([, value]) => value === order.cor)?.[0].toLowerCase() ?? order.cor;
        const lines = t.lines(order.qtd, color, order.presente, order.cep, order.total);
        return [{
          from: "agent", wait: 700, text: t.thanks,
          messages: [v({ updateComponents: { surfaceId: S, components: [
            { id: "col", component: "Column", children: ["foto", "feito", "resumo"] },
            text("feito", t.done),
            { id: "resumo", component: "List", children: lines.map((_, index) => `linha${index}`) },
            ...lines.map((line, index) => text(`linha${index}`, line)),
          ] } })],
        }];
      }
      return [];
    },
  };
};
