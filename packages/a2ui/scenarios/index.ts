import { busca } from "./busca.js";
import { loja } from "./loja.js";
import { visita } from "./visita.js";
import type { ScenarioFactory } from "./types.js";

export * from "./types.js";
export { buildAgentPrompt, extractMessages } from "./prompt.js";
export { enqueueReply, type QueuedStep } from "./queue.js";
/** Na ordem em que o site mostra. */
export const scenarios: ScenarioFactory[] = [busca, visita, loja];
