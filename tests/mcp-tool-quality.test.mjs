// Gate de qualidade das definições de ferramenta do MCP, local e remoto. Os diretórios (Glama e
// outros) dão nota às definições pelo TDQS (tdqs.dev): finalidade, quando usar e quando não,
// comportamento, parâmetros, concisão e completude. O TDQS é julgado por modelo; este teste cobra
// a parte verificável por regra, para nenhuma ferramenta voltar a cair abaixo de A
// (refy_collections chegou a C com descrição de uma linha e parâmetro sem descrição).
import { test } from "node:test";
import assert from "node:assert/strict";
import { handle } from "../tools/refy-agent/mcp-server.mjs";
import { REMOTE } from "../tools/refy-agent/remote.mjs";

const list = async (mode) => (await handle({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }, mode)).tools;
const NOT_ENGLISH = /[ãõçáéíóúâêô]|\b(você|para|quando|não|uma|tela)\b/i;

for (const [label, mode] of [["local", undefined], ["remoto", REMOTE]]) {
  test(`definições das ferramentas (${label}) cumprem o piso do TDQS`, async () => {
    const tools = await list(mode);
    const names = tools.map((t) => t.name);
    assert.ok(tools.length >= 3 && tools.length <= 15, "entre 3 e 15 ferramentas");
    for (const t of tools) {
      assert.match(t.name, /^refy_[a-z]+(_[a-z]+)*$/, `${t.name}: nome refy_<recurso>[_<verbo>]`);
      assert.ok(t.title && t.title.toLowerCase() !== t.name && t.title.toLowerCase() !== t.description.toLowerCase(), `${t.name}: título próprio`);
      const d = t.description;
      assert.ok(d.length >= 300 && d.length <= 1200, `${t.name}: descrição entre 300 e 1200 caracteres (tem ${d.length})`);
      assert.doesNotMatch(d, NOT_ENGLISH, `${t.name}: descrição em inglês`);
      assert.match(d, /\bUse it\b|\bCall it\b/, `${t.name}: diz quando usar`);
      const others = names.filter((n) => n !== t.name && d.includes(n));
      assert.ok(others.length >= 1, `${t.name}: aponta a ferramenta irmã para o caso em que não serve`);
      assert.match(d, /\b(instead|use refy_\w+)\b/, `${t.name}: diz quando usar outra`);
      assert.match(d, /Read-only|writes|Reads files/, `${t.name}: diz o que muda (ou que não muda)`);
      assert.match(d, /\bReturns?\b|\breturns\b/, `${t.name}: diz o que devolve`);
      assert.deepEqual(Object.keys(t.annotations ?? {}).sort(), ["destructiveHint", "idempotentHint", "openWorldHint", "readOnlyHint", "title"], `${t.name}: anotações`);
      for (const [param, schema] of Object.entries(t.inputSchema.properties ?? {})) {
        assert.ok(schema.description && schema.description.length >= 15, `${t.name}.${param}: parâmetro descrito`);
        assert.doesNotMatch(schema.description, NOT_ENGLISH, `${t.name}.${param}: descrição em inglês`);
      }
    }
  });
}

test("instruções do servidor em inglês e com o fluxo", async () => {
  const init = await handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } } });
  const text = init.instructions;
  assert.doesNotMatch(text, NOT_ENGLISH);
  for (const name of ["refy_search", "refy_component", "refy_validate"]) assert.ok(text.includes(name), name);
});
