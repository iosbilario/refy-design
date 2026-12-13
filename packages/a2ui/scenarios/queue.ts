import type { Step } from "./types.js";

/** Passo na fila do agente gravado. `origin` é a ação que o pediu; sem ela, é do roteiro inicial. */
export interface QueuedStep extends Step {
  origin?: string;
}

/**
 * Põe na fila a resposta a uma ação, na ordem em que um agente responderia.
 *
 * - Resposta marcada `replaces` (busca refeita) apaga tudo o que estava para sair.
 * - Resposta pendente à mesma ação sai: a ação nova leva o estado mais recente da tela, e a antiga
 *   chegaria depois dela com valor velho (total de 1 caneca depois do de 2, visita às 10h depois da das 14h).
 * - Respostas pendentes a outras ações continuam e saem antes, na ordem dos cliques.
 * - O roteiro inicial que falta sai depois das respostas: "Ver" no meio da busca responde e a busca termina.
 */
export function enqueueReply(queue: readonly QueuedStep[], name: string, reply: readonly Step[]): QueuedStep[] {
  const tagged = reply.map((step) => ({ ...step, origin: name }));
  if (tagged[0]?.replaces) return tagged;
  const kept = queue.filter((step) => step.origin !== name);
  return [...kept.filter((step) => step.origin), ...tagged, ...kept.filter((step) => !step.origin)];
}
