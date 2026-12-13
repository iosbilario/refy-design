// Cenários gravados do playground A2UI do site: conversas inteiras em mensagens A2UI 1.0 reais.
// São dados, sem tela: o site, a prova Playwright e o teste de node tocam os mesmos arquivos.
export type Locale = "pt" | "en" | "es";
export type Message = Record<string, unknown>;

/** Um passo da conversa: fala de alguém, mensagens do agente para o app, ou as duas coisas. */
export interface Step {
  from: "user" | "agent";
  text?: string;
  messages?: Message[];
  /** Espera antes do passo, em ms, para a conversa ter o ritmo de um agente respondendo. */
  wait?: number;
  /**
   * Num passo de resposta a uma ação: o que o agente ainda ia mandar sai da fila. Serve para uma
   * busca refeita, que torna velho o resto da busca anterior. Sem ele, a resposta entra na frente
   * e o resto continua, como num agente que responde sem parar o que estava fazendo.
   */
  replaces?: boolean;
}

export interface Scenario {
  id: string;
  title: string;
  summary: string;
  surfaceId: string;
  /** A conversa até a pessoa precisar agir na tela. */
  steps: Step[];
  /** O que o agente gravado responde a cada ação da tela. Ação desconhecida não tem resposta. */
  reply(name: string, context: Record<string, unknown>): Step[];
}

/** `photo` devolve o endereço de uma foto de src/blocks/photos (o site serve em /demo/<arquivo>). */
export type ScenarioFactory = (locale: Locale, photo: (file: string) => string) => Scenario;

export const v = (body: Message): Message => ({ version: "1.0", ...body });
export const text = (id: string, value: unknown, variant?: string): Message =>
  variant ? { id, component: "Text", text: value, variant } : { id, component: "Text", text: value };
export const button = (id: string, variant: string, label: string, event: Message): Message[] => [
  { id, component: "Button", variant, child: `${id}_label`, action: { event } },
  text(`${id}_label`, label),
];
export const first = (value: unknown) => (Array.isArray(value) ? String(value[0] ?? "") : String(value ?? ""));
