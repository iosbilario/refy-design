// Agendar a visita a um apartamento: formulário com escolha, campo e confirmação, e um dado ao vivo
// (quantas pessoas estão vendo o imóvel) que o agente atualiza sem redesenhar a tela.
import { REFY_CATALOG_ID } from "../src/ids.js";
import { button, first, text, v } from "./types.js";
import type { Message, ScenarioFactory } from "./types.js";

const copy = {
  pt: {
    title: "Agendar visita", summary: "Formulário com escolhas, campo e confirmação. O agente atualiza um dado ao vivo.",
    ask: "Quero visitar o apartamento da Rua Augusta essa semana.", intro: "Separei os horários livres do corretor. Escolhe um:",
    name: "Apartamento na Rua Augusta", meta: "2 quartos · 68 m² · Consolação, São Paulo", photo: "Prédio com varandas e plantas",
    watching: (n: number) => `${n} pessoas estão vendo este imóvel agora`,
    day: "Dia", days: [["Qui", "quinta"], ["Sex", "sexta"], ["Sáb", "sábado"]], time: "Horário",
    you: "Seu nome", youHint: "Como o corretor te chama", remind: "Me avise 1 hora antes",
    later: "Agora não", book: "Agendar visita", again: "Remarcar", missing: "Falta escolher o dia, o horário ou dizer seu nome.",
    done: "### Visita marcada", detail: (n: string, d: string, h: string, r: boolean) => `${n}, sua visita é ${d}, às ${h}. ${r ? "Te aviso 1 hora antes." : "Sem lembrete."}`,
    sent: (n: string) => `Pronto, ${n}. Mandei o convite pro corretor.`, bye: "Tudo bem. Quando quiser, é só pedir de novo.",
  },
  en: {
    title: "Book a visit", summary: "Form with choices, a field and a confirmation. The agent updates live data.",
    ask: "I'd like to visit the apartment on Augusta Street this week.", intro: "Here are the agent's free slots. Pick one:",
    name: "Apartment on Augusta Street", meta: "2 bedrooms · 68 m² · Consolação, São Paulo", photo: "Building with balconies and plants",
    watching: (n: number) => `${n} people are looking at this place right now`,
    day: "Day", days: [["Thu", "Thursday"], ["Fri", "Friday"], ["Sat", "Saturday"]], time: "Time",
    you: "Your name", youHint: "What should the agent call you", remind: "Remind me 1 hour before",
    later: "Not now", book: "Book visit", again: "Reschedule", missing: "Pick a day and a time, and tell us your name.",
    done: "### Visit booked", detail: (n: string, d: string, h: string, r: boolean) => `${n}, your visit is on ${d} at ${h}. ${r ? "I'll remind you 1 hour before." : "No reminder."}`,
    sent: (n: string) => `Done, ${n}. I sent the invite to the agent.`, bye: "No problem. Just ask again whenever you want.",
  },
  es: {
    title: "Agendar visita", summary: "Formulario con opciones, campo y confirmación. El agente actualiza un dato en vivo.",
    ask: "Quiero visitar el departamento de la calle Augusta esta semana.", intro: "Estos son los horarios libres del agente. Elige uno:",
    name: "Departamento en la calle Augusta", meta: "2 habitaciones · 68 m² · Consolação, São Paulo", photo: "Edificio con balcones y plantas",
    watching: (n: number) => `${n} personas están viendo este inmueble ahora`,
    day: "Día", days: [["Jue", "jueves"], ["Vie", "viernes"], ["Sáb", "sábado"]], time: "Horario",
    you: "Tu nombre", youHint: "Cómo te llama el agente", remind: "Avísame 1 hora antes",
    later: "Ahora no", book: "Agendar visita", again: "Cambiar", missing: "Falta elegir el día, el horario o decir tu nombre.",
    done: "### Visita agendada", detail: (n: string, d: string, h: string, r: boolean) => `${n}, tu visita es el ${d} a las ${h}. ${r ? "Te aviso 1 hora antes." : "Sin recordatorio."}`,
    sent: (n: string) => `Listo, ${n}. Le mandé la invitación al agente.`, bye: "Está bien. Cuando quieras, pídelo de nuevo.",
  },
};

export const visita: ScenarioFactory = (locale, photo) => {
  const t = copy[locale];
  const S = "visita";
  const FORM = ["foto", "titulo", "endereco", "vendo", "div1", "dias", "horas", "nome", "lembrete", "erro", "acoes"];
  const DONE = ["foto", "titulo", "endereco", "div1", "ok", "detalhe", "acoes"];
  const formColumn = { id: "col", component: "Column", children: FORM };
  const formActions: Message[] = [
    { id: "acoes", component: "Row", justify: "end", children: ["depois", "agendar"] },
    ...button("depois", "borderless", t.later, { name: "depois" }),
    ...button("agendar", "primary", t.book, {
      name: "agendar_visita",
      context: { dia: { "@path": "/dia" }, hora: { "@path": "/hora" }, nome: { "@path": "/nome" }, lembrete: { "@path": "/lembrete" } },
    }),
  ];
  const components: Message[] = [
    { id: "root", component: "Card", child: "col" },
    formColumn,
    { id: "foto", component: "Image", url: photo("ape-varanda.webp"), description: t.photo, variant: "header", fit: "cover" },
    text("titulo", `## ${t.name}`),
    text("endereco", t.meta, "caption"),
    text("vendo", { "@path": "/vendo" }, "caption"),
    { id: "div1", component: "Divider" },
    {
      id: "dias", component: "ChoicePicker", label: t.day, displayStyle: "chips", variant: "mutuallyExclusive",
      options: t.days.map(([short, long]) => ({ label: short, value: long })), value: { "@path": "/dia" },
    },
    {
      id: "horas", component: "ChoicePicker", label: t.time, displayStyle: "chips", variant: "mutuallyExclusive",
      options: ["10h", "14h", "17h30"].map((h) => ({ label: h, value: h })), value: { "@path": "/hora" },
    },
    { id: "nome", component: "TextField", label: t.you, placeholder: t.youHint, value: { "@path": "/nome" } },
    { id: "lembrete", component: "CheckBox", label: t.remind, value: { "@path": "/lembrete" } },
    text("erro", { "@path": "/erro" }, "caption"),
    ...formActions,
  ];
  const watching = (n: number) => v({ updateDataModel: { surfaceId: S, path: "/vendo", value: t.watching(n) } });
  return {
    id: "visita",
    title: t.title,
    summary: t.summary,
    surfaceId: S,
    steps: [
      { from: "user", text: t.ask },
      {
        from: "agent", text: t.intro, wait: 900,
        messages: [v({ createSurface: { surfaceId: S, catalogId: REFY_CATALOG_ID, dataModel: { dia: [], hora: [], nome: "", lembrete: true, erro: "", vendo: t.watching(2) }, components } })],
      },
      { from: "agent", messages: [watching(3)], wait: 2500 },
      { from: "agent", messages: [watching(4)], wait: 2500 },
    ],
    reply(name, context) {
      if (name === "agendar_visita") {
        const dia = first(context.dia);
        const hora = first(context.hora);
        const nome = String(context.nome ?? "").trim();
        if (!dia || !hora || !nome) return [{ from: "agent", wait: 400, messages: [v({ updateDataModel: { surfaceId: S, path: "/erro", value: t.missing } })] }];
        return [{
          from: "agent", wait: 600, text: t.sent(nome),
          messages: [v({
            updateComponents: {
              surfaceId: S,
              components: [
                { id: "col", component: "Column", children: DONE },
                text("ok", t.done),
                text("detalhe", t.detail(nome, dia, hora, Boolean(context.lembrete))),
                { id: "acoes", component: "Row", justify: "end", children: ["remarcar"] },
                ...button("remarcar", "default", t.again, { name: "remarcar" }),
              ],
            },
          }), v({ updateDataModel: { surfaceId: S, path: "/erro", value: "" } })],
        }];
      }
      if (name === "remarcar") {
        return [{
          from: "agent", wait: 400,
          messages: [
            v({ updateComponents: { surfaceId: S, components: [formColumn, ...formActions] } }),
            v({ updateDataModel: { surfaceId: S, path: "/erro", value: "" } }),
          ],
        }];
      }
      if (name === "depois") return [{ from: "agent", wait: 400, text: t.bye }];
      return [];
    },
  };
};
