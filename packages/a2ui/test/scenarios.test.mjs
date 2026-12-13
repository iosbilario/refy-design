// Toca cada cenário gravado, em cada língua, no validador do catálogo: nenhuma mensagem pode ser
// recusada, e cada ação da tela tem resposta válida. Cenários e validador saem do código-fonte, empacotados pelo esbuild.
import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { rmSync } from "node:fs";

const pkg = fileURLToPath(new URL("..", import.meta.url));
// O arquivo temporário fica dentro do pacote para os imports nus (@a2ui/web_core) resolverem.
const outfile = fileURLToPath(new URL("./.scenarios.tmp.mjs", import.meta.url));
await build({
  stdin: { contents: 'export * from "./scenarios/index.ts"; export { createRefyValidator } from "./src/definition.ts";', resolveDir: pkg, loader: "ts" },
  bundle: true, format: "esm", platform: "node", outfile, packages: "external", logLevel: "error" });
const mod = await import(outfile);
rmSync(outfile);
const { createRefyValidator } = mod;

const actions = {
  busca: [["buscar", { preco: 8000, metro: false }], ["buscar", { preco: 2000, metro: true }], ["ver_imovel", { id: "studio" }]],
  visita: [["agendar_visita", { dia: [], hora: [], nome: "" }], ["agendar_visita", { dia: ["sexta"], hora: ["14h"], nome: "Ana", lembrete: true }], ["remarcar", {}], ["depois", {}]],
  loja: [["ver_total", { cor: [], qtd: 1, cep: "" }], ["ver_total", { cor: ["areia"], qtd: 2, presente: true, cep: "01310100" }], ["mudar", {}], ["fechar_pedido", { cor: ["areia"], qtd: 2, presente: true, cep: "01310-100" }]],
};

for (const locale of ["pt", "en", "es"]) {
  for (const factory of mod.scenarios) {
    const scenario = factory(locale, (file) => `https://refy.design/demo/${file}`);
    test(`${scenario.id} (${locale}) passa no validador do refy`, () => {
      const processor = createRefyValidator();
      const play = (steps) => { for (const step of steps) if (step.messages) processor.processMessages(step.messages); };
      play(scenario.steps);
      assert.ok(processor.model.surfacesMap.get(scenario.surfaceId), "superfície criada");
      for (const [name, context] of actions[scenario.id]) {
        const steps = scenario.reply(name, context);
        assert.ok(steps.length > 0, `${name} tem resposta`);
        play(steps);
      }
    });
  }
}

test("busca refeita tira da fila o resto da anterior; ver um imóvel não para a busca", () => {
  const busca = mod.scenarios[0]("pt", (file) => file);
  assert.equal(busca.reply("buscar", { preco: 2000, metro: true })[0].replaces, true);
  assert.ok(!busca.reply("ver_imovel", { id: "studio" })[0].replaces);
});

// Duas ações seguidas antes de o agente responder: a fila tem que terminar com o estado da última.
const drain = (queue) => queue.flatMap((step) => step.messages ?? []);
test("ação repetida antes da resposta: vale a última (loja e visita)", () => {
  const loja = mod.scenarios[2]("pt", (file) => file);
  const ctx = (qtd) => ({ cor: ["areia"], qtd, presente: true, cep: "01310100" });
  let queue = mod.enqueueReply([], "ver_total", loja.reply("ver_total", ctx(1)));
  queue = mod.enqueueReply(queue, "ver_total", loja.reply("ver_total", ctx(2)));
  const avisos = drain(queue).filter((m) => m.updateDataModel?.path === "/aviso").map((m) => m.updateDataModel.value);
  assert.match(avisos.at(-1), /R\$ 190/);
  assert.ok(!avisos.some((value) => /R\$ 101/.test(value)), "total velho não sai");

  const visita = mod.scenarios[1]("pt", (file) => file);
  const agenda = (hora) => ({ dia: ["sexta"], hora: [hora], nome: "Ana", lembrete: true });
  queue = mod.enqueueReply([...visita.steps.slice(-2)], "agendar_visita", visita.reply("agendar_visita", agenda("10h")));
  queue = mod.enqueueReply(queue, "agendar_visita", visita.reply("agendar_visita", agenda("14h")));
  const detalhes = drain(queue).flatMap((m) => m.updateComponents?.components ?? []).filter((c) => c.id === "detalhe").map((c) => c.text);
  assert.deepEqual(detalhes.length, 1);
  assert.match(detalhes[0], /às 14h/);
  assert.equal(queue.at(-1).origin, undefined, "o roteiro que faltava sai depois das respostas");
});

test("Mudar clicado durante o fechamento reabre o formulário", () => {
  const loja = mod.scenarios[2]("pt", (file) => file);
  const ctx = { cor: ["areia"], qtd: 1, presente: true, cep: "01310100" };
  let queue = mod.enqueueReply([], "fechar_pedido", loja.reply("fechar_pedido", ctx));
  queue = mod.enqueueReply(queue, "mudar", loja.reply("mudar", {}));
  const cols = drain(queue).flatMap((m) => m.updateComponents?.components ?? []).filter((c) => c.id === "col");
  assert.ok(cols.at(-1).children.includes("cor"), "a última coluna é o formulário");
  const processor = createRefyValidator();
  for (const step of [...loja.steps, ...queue]) if (step.messages) processor.processMessages(step.messages);
});

test("respostas a ações diferentes saem na ordem dos cliques", () => {
  const loja = mod.scenarios[2]("pt", (file) => file);
  const ctx = { cor: ["areia"], qtd: 1, presente: true, cep: "01310100" };
  let queue = mod.enqueueReply([], "ver_total", loja.reply("ver_total", ctx));
  queue = mod.enqueueReply(queue, "fechar_pedido", loja.reply("fechar_pedido", ctx));
  assert.deepEqual(queue.map((step) => step.origin), ["ver_total", "fechar_pedido"]);
});

test("a instrução leva o catálogo e o exemplo, e a resposta colada volta como mensagens", () => {
  const scenario = mod.scenarios[1]("pt", (file) => `https://refy.design/demo/${file}`);
  const example = scenario.steps.flatMap((step) => step.messages ?? []).slice(0, 1);
  const prompt = mod.buildAgentPrompt("pt", example);
  assert.match(prompt, /https:\/\/refy\.design\/a2ui\/v1/);
  assert.match(prompt, /"ChoicePicker"/);
  assert.match(prompt, /Brazilian Portuguese/);
  const answer = `Claro.\n<a2ui-json>\n${JSON.stringify(example)}\n</a2ui-json>\nQualquer coisa me fala.`;
  assert.deepEqual(mod.extractMessages(answer), example);
  assert.deepEqual(mod.extractMessages("```json\n" + JSON.stringify(example[0]) + "\n```"), example);
  assert.deepEqual(mod.extractMessages(example.map((m) => JSON.stringify(m)).join("\n")), example);
  assert.deepEqual(mod.extractMessages("   "), []);
  assert.throws(() => mod.extractMessages("<a2ui-json></a2ui-json>"), /No A2UI message/);
  assert.throws(() => mod.extractMessages("Não consigo montar essa tela."));
  const processor = createRefyValidator();
  processor.processMessages(mod.extractMessages(answer));
  assert.ok(processor.model.surfacesMap.get("visita"));
});
