// O nome é refy. refy.design é só o domínio, e "Refy Design" ou "Design Refy" não são nome de
// nada: o conector do Claude chegou a ser cadastrado como "Refy Design" e o site mandava procurar
// por esse nome (12/12/2026). "design system" depois de refy é descrição, e passa.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

// "Design" maiúsculo depois de refy é nome; minúsculo seguido de system é descrição.
const wrong = (line) => /\brefy[ \t]+design\b(?![ \t]+system)|\bdesign[ \t]+refy\b/i.test(line) || /\bRefy Design\b/.test(line);
// Registro histórico (change, sincronia e changelog, que não reescreve versão publicada) conta o
// que aconteceu, inclusive o nome errado.
const HISTORY = /^(openspec\/|docs\/sync\/)|(^|\/)CHANGELOG\.md$|^src\/pages\/RefySitePage\/locales\/changelog\.json$/;
const TEXT = /\.(md|mdx|json|mjs|cjs|js|ts|tsx|css|html|txt|ya?ml)$/;

// A promoção roda os gates na árvore exportada por git archive, sem .git (scripts/promote.mjs):
// lá a lista vem do sistema de arquivos, sem o que é gerado ou instalado.
const SKIP = new Set([".git", "node_modules", "dist", "dist-site", "storybook-static", "test-results", "playwright-report"]);
function walk(dir = ".") {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = dir === "." ? entry.name : join(dir, entry.name);
    if (entry.isDirectory()) return SKIP.has(entry.name) ? [] : walk(path);
    return entry.isFile() ? [path] : [];
  });
}
function tracked() {
  try { return execFileSync("git", ["ls-files"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split("\n"); } catch { return walk(); }
}

test("nenhum texto chama o produto de Refy Design ou Design Refy", () => {
  const files = tracked().filter((f) => TEXT.test(f) && !HISTORY.test(f) && f !== "tests/brand-name-refy.test.mjs");
  const hits = [];
  for (const file of files) {
    let text;
    try { text = readFileSync(file, "utf8"); } catch { continue; }
    text.split("\n").forEach((line, i) => { if (wrong(line)) hits.push(`${file}:${i + 1}: ${line.trim().slice(0, 120)}`); });
  }
  assert.deepEqual(hits, [], `nome errado:\n${hits.join("\n")}`);
});

test("o padrão pega o nome errado e deixa passar o domínio, o pacote e a descrição", () => {
  for (const bad of ["Refy Design", "procure Refy Design", "Design Refy", "Refy Design System"]) assert.ok(wrong(bad), bad);
  for (const ok of ["refy.design", "@refy-design/web", "viniciuscoimbra/refy-design", "the refy design system", "refy"]) assert.ok(!wrong(ok), ok);
});
