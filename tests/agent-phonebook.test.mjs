import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Listagem do MCP no Agent Phonebook: o diretório só aceita endpoint no host que publica o
// arquivo, e o texto tem de ser o mesmo do registro oficial (server.json).
test('agent-phonebook.json lista o MCP remoto com o texto do server.json', () => {
  const file = JSON.parse(readFileSync('site/well-known/agent-phonebook.json', 'utf8'));
  const server = JSON.parse(readFileSync('server.json', 'utf8'));
  assert.deepEqual(Object.keys(file), ['agents']);
  assert.equal(file.agents.length, 1);
  const [agent] = file.agents;
  assert.deepEqual(agent, {
    name: 'Refy',
    description: server.description,
    endpoint: server.remotes[0].url,
    protocol: 'mcp',
    homepage: 'https://refy.design/para-ias/plugin',
  });
  assert.equal(new URL(agent.endpoint).host, 'refy.design');
  assert.equal(new URL(agent.homepage).host, 'refy.design');
});

test('site-seo publica o arquivo em /.well-known com Content-Type JSON', () => {
  const seo = readFileSync('scripts/site-seo.mjs', 'utf8');
  assert.match(seo, /copyFileSync\("site\/well-known\/agent-phonebook\.json", join\(out, "\.well-known", "agent-phonebook\.json"\)\)/);
  assert.match(seo, /\/\.well-known\/agent-phonebook\.json\\n  Content-Type: application\/json/);
});
