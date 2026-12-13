// Buscar apartamentos: filtros ligados ao modelo de dados e resultados que chegam um por vez, como
// um agente que vai achando e mandando (updateComponents em partes, sem recriar a tela).
import { REFY_CATALOG_ID } from "../src/ids.js";
import { button, text, v } from "./types.js";
import type { Message, ScenarioFactory, Step } from "./types.js";

interface Listing { id: string; photo: string; rent: number; subway: boolean; name: Record<"pt" | "en" | "es", string>; meta: Record<"pt" | "en" | "es", string> }
const LISTINGS: Listing[] = [
  { id: "studio", photo: "ape-studio.webp", rent: 2900, subway: true, name: { pt: "Studio na Bela Vista", en: "Studio in Bela Vista", es: "Estudio en Bela Vista" }, meta: { pt: "1 quarto · 32 m² · 4 min do metrô", en: "1 bedroom · 32 m² · 4 min to the subway", es: "1 habitación · 32 m² · 4 min del metro" } },
  { id: "silencioso", photo: "ape-silencioso.webp", rent: 3800, subway: false, name: { pt: "Apartamento silencioso em Pinheiros", en: "Quiet apartment in Pinheiros", es: "Departamento tranquilo en Pinheiros" }, meta: { pt: "2 quartos · 70 m² · rua sem saída", en: "2 bedrooms · 70 m² · dead-end street", es: "2 habitaciones · 70 m² · calle sin salida" } },
  { id: "varanda", photo: "ape-varanda.webp", rent: 4500, subway: true, name: { pt: "Apartamento na Rua Augusta", en: "Apartment on Augusta Street", es: "Departamento en la calle Augusta" }, meta: { pt: "2 quartos · 68 m² · 6 min do metrô", en: "2 bedrooms · 68 m² · 6 min to the subway", es: "2 habitaciones · 68 m² · 6 min del metro" } },
  { id: "cobertura", photo: "ape-cobertura.webp", rent: 7200, subway: true, name: { pt: "Cobertura na Consolação", en: "Penthouse in Consolação", es: "Ático en Consolação" }, meta: { pt: "3 quartos · 120 m² · 8 min do metrô", en: "3 bedrooms · 120 m² · 8 min to the subway", es: "3 habitaciones · 120 m² · 8 min del metro" } },
];

const copy = {
  pt: {
    title: "Buscar apartamentos", summary: "Filtros ligados aos dados e resultados chegando um por vez.",
    ask: "Procuro apartamento pra alugar até R$ 5.000, perto do metrô.", intro: "Montei a busca com o que você pediu. Os resultados vão chegando:",
    rent: "Aluguel até (R$)", subway: "Só perto do metrô", search: "Buscar de novo", see: "Ver",
    searching: "Procurando…", found: (n: number) => (n === 1 ? "1 apartamento" : `${n} apartamentos`), none: "Nada com esses filtros. Aumente o valor ou tire o metrô.",
    money: (n: number) => `R$ ${n.toLocaleString("pt-BR")}/mês`, pick: (name: string) => `Boa escolha: ${name}. Quer que eu marque uma visita?`,
  },
  en: {
    title: "Find apartments", summary: "Filters bound to data, and results arriving one at a time.",
    ask: "I'm looking for an apartment to rent up to R$ 5,000, close to the subway.", intro: "I set up the search with what you asked. Results are coming in:",
    rent: "Rent up to (R$)", subway: "Close to the subway only", search: "Search again", see: "View",
    searching: "Searching…", found: (n: number) => (n === 1 ? "1 apartment" : `${n} apartments`), none: "Nothing with these filters. Raise the rent or drop the subway.",
    money: (n: number) => `R$ ${n.toLocaleString("en-US")}/month`, pick: (name: string) => `Good pick: ${name}. Want me to book a visit?`,
  },
  es: {
    title: "Buscar departamentos", summary: "Filtros ligados a los datos y resultados que llegan de a uno.",
    ask: "Busco departamento para alquilar hasta R$ 5.000, cerca del metro.", intro: "Armé la búsqueda con lo que pediste. Los resultados van llegando:",
    rent: "Alquiler hasta (R$)", subway: "Solo cerca del metro", search: "Buscar de nuevo", see: "Ver",
    searching: "Buscando…", found: (n: number) => (n === 1 ? "1 departamento" : `${n} departamentos`), none: "Nada con esos filtros. Sube el valor o quita el metro.",
    money: (n: number) => `R$ ${n.toLocaleString("es-ES")}/mes`, pick: (name: string) => `Buena elección: ${name}. ¿Agendo una visita?`,
  },
};

export const busca: ScenarioFactory = (locale, photo) => {
  const t = copy[locale];
  const S = "busca";
  const card = (item: Listing): Message[] => [
    { id: `r_${item.id}`, component: "Card", child: `r_${item.id}_col` },
    { id: `r_${item.id}_col`, component: "Column", children: [`r_${item.id}_foto`, `r_${item.id}_nome`, `r_${item.id}_meta`, `r_${item.id}_linha`] },
    { id: `r_${item.id}_foto`, component: "Image", url: photo(item.photo), description: item.name[locale], variant: "header", fit: "cover" },
    text(`r_${item.id}_nome`, `### ${item.name[locale]}`),
    text(`r_${item.id}_meta`, item.meta[locale], "caption"),
    { id: `r_${item.id}_linha`, component: "Row", justify: "spaceBetween", align: "center", children: [`r_${item.id}_preco`, `r_${item.id}_ver`] },
    text(`r_${item.id}_preco`, t.money(item.rent)),
    ...button(`r_${item.id}_ver`, "default", t.see, { name: "ver_imovel", context: { id: item.id } }),
  ];
  /** Os resultados chegam um por vez: cada passo põe um cartão novo na lista. */
  const stream = (rent: number, subway: boolean): Step[] => {
    const found = LISTINGS.filter((item) => item.rent <= rent && (!subway || item.subway));
    const steps: Step[] = [
      { from: "agent", wait: 300, replaces: true, messages: [v({ updateComponents: { surfaceId: S, components: [{ id: "lista", component: "List", children: [] }] } }), v({ updateDataModel: { surfaceId: S, path: "/status", value: t.searching } })] },
    ];
    found.forEach((item, index) => {
      const shown = found.slice(0, index + 1).map((entry) => `r_${entry.id}`);
      steps.push({ from: "agent", wait: 900, messages: [v({ updateComponents: { surfaceId: S, components: [{ id: "lista", component: "List", children: shown }, ...card(item)] } })] });
    });
    steps.push({ from: "agent", wait: 400, messages: [v({ updateDataModel: { surfaceId: S, path: "/status", value: found.length ? t.found(found.length) : t.none } })] });
    return steps;
  };
  const components: Message[] = [
    { id: "root", component: "Column", children: ["filtros", "status", "lista"] },
    { id: "filtros", component: "Card", child: "filtros_col" },
    { id: "filtros_col", component: "Column", children: ["preco", "metro", "filtros_acoes"] },
    { id: "preco", component: "Slider", label: t.rent, min: 2000, max: 8000, steps: 12, value: { "@path": "/preco" } },
    { id: "metro", component: "CheckBox", label: t.subway, value: { "@path": "/metro" } },
    { id: "filtros_acoes", component: "Row", justify: "end", children: ["buscar"] },
    ...button("buscar", "primary", t.search, { name: "buscar", context: { preco: { "@path": "/preco" }, metro: { "@path": "/metro" } } }),
    text("status", { "@path": "/status" }, "caption"),
    { id: "lista", component: "List", children: [] },
  ];
  return {
    id: "busca",
    title: t.title,
    summary: t.summary,
    surfaceId: S,
    steps: [
      { from: "user", text: t.ask },
      { from: "agent", text: t.intro, wait: 900, messages: [v({ createSurface: { surfaceId: S, catalogId: REFY_CATALOG_ID, dataModel: { preco: 5000, metro: true, status: "" }, components } })] },
      ...stream(5000, true),
    ],
    reply(name, context) {
      if (name === "buscar") return stream(Number(context.preco ?? 5000), Boolean(context.metro));
      if (name === "ver_imovel") {
        const item = LISTINGS.find((entry) => entry.id === context.id);
        return item ? [{ from: "agent", wait: 400, text: t.pick(item.name[locale]) }] : [];
      }
      return [];
    },
  };
};
