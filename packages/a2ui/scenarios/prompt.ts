// Instrução para qualquer IA montar tela com o catálogo do refy, e leitura da resposta colada.
// O catálogo entra pelo próprio `toJson()`, então a instrução cresce junto quando ele ganhar peças.
// As regras seguem as do gerador de prompt oficial do A2UI (Direct JSON, tags <a2ui-json>).
import { REFY_CATALOG_ID, refyCatalogDefinition } from "../src/definition.js";
import type { Locale, Message } from "./types.js";

const language: Record<Locale, string> = { pt: "Brazilian Portuguese", en: "English", es: "Spanish" };

// common_types.json não vem no toJson() do catálogo; estes são os tipos que as peças citam.
const COMMON_TYPES = `Common types used by the catalog ($ref "common_types.json#/$defs/..."):
- DynamicString / DynamicNumber / DynamicBoolean / DynamicStringList: a literal value, or a data binding {"@path": "/some/path"} that reads (and, for inputs, writes) the surface data model.
- Child: the id (string) of one component. ChildList: an array of component ids.
- Action: {"event": {"name": "snake_case_name", "context": {"key": <literal or {"@path": "/x"}>}}}. The app sends the event name and the resolved context back to the agent.
- Checkable: optional "checks" (validation rules); leave them out unless asked.`;

export function buildAgentPrompt(locale: Locale, example: Message[]): string {
  const catalog = JSON.stringify(refyCatalogDefinition.toJson());
  return `You are an agent that answers with user interface, using the A2UI 1.0 protocol (https://a2ui.org) and the refy catalog. The app draws your messages with its own components and theme; you never send code, HTML, CSS or a theme.

The response MUST follow these rules:
- Put the A2UI messages in one or more blocks wrapped in the literal tags <a2ui-json> and </a2ui-json> (no markdown code fence around them). Text outside the blocks is shown as chat.
- Each block is a JSON array of A2UI messages. Every message has "version": "1.0".
- The first message is {"version": "1.0", "createSurface": {"surfaceId": "...", "catalogId": "${REFY_CATALOG_ID}", "dataModel": {...}, "components": [...]}}. Later changes use "updateComponents" (same surfaceId, components to add or replace by id) or "updateDataModel" ({"surfaceId", "path", "value"}).
- "components" is a flat list. Each item is {"id": "...", "component": "<Name>", ...props}. The component with id "root" MUST come first, and parents MUST come before their children.
- Component ids are identifiers made of letters, digits and underscores, not starting with a digit: "price_label" is valid, "price-label" and "1st_item" are not.
- Use ONLY the components in the catalog below, with their props. A Card has exactly one child: wrap several pieces in a Column. A Button's child is the id of a Text with its label.
- Inputs (TextField, CheckBox, ChoicePicker, Slider) bind "value" to the data model with {"@path": "/field"}, and the data model starts with a value for each path. ChoicePicker values are arrays of strings.
- Buttons send what the person filled in through action.event.context with {"@path": "/field"}.
- Text is plain text. A line that starts with "## " or "### " becomes a heading; no other markdown, links, images or HTML. Images need an https URL.
- Write all visible text in ${language[locale]}.

${COMMON_TYPES}

---BEGIN REFY CATALOG (A2UI 1.0)---
${catalog}
---END REFY CATALOG---

Example of a valid answer:
Here are the free slots.
<a2ui-json>
${JSON.stringify(example)}
</a2ui-json>

Now answer the person's request below with a screen.
Request: `;
}

/**
 * Lê o que a pessoa colou: a resposta inteira da IA (com <a2ui-json>), um bloco de código, um
 * array JSON, uma mensagem só ou uma mensagem por linha (JSONL). Devolve as mensagens em ordem.
 */
export function extractMessages(input: string): Message[] {
  const source = input.trim();
  if (!source) return [];
  const blocks = [...source.matchAll(/<a2ui-json>([\s\S]*?)(?:<\/a2ui-json>|$)/g)].map((match) => match[1]);
  const fenced = blocks.length ? [] : [...source.matchAll(/```(?:json|a2ui)?\s*\n([\s\S]*?)```/g)].map((match) => match[1]);
  const parts = blocks.length ? blocks : fenced.length ? fenced : [source];
  const messages: Message[] = [];
  for (const part of parts) {
    const text = part.trim();
    if (!text) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
      if (lines.length < 2) throw error;
      parsed = lines.map((line) => JSON.parse(line));
    }
    for (const item of Array.isArray(parsed) ? parsed : [parsed]) {
      if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("Each A2UI message must be a JSON object.");
      messages.push(item as Message);
    }
  }
  // Texto escrito sem mensagem nenhuma (bloco vazio, só prosa) é erro: a tela anterior fica.
  if (!messages.length) throw new Error("No A2UI message found in the text.");
  return messages;
}
