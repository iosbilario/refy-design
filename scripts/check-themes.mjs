// Every theme is one configuration file in src/themes. This check holds each file to the same
// contract: recognised tokens only, a display label, resolvable references, AA text contrast,
// AA state colours (success, critical, info) and a brand mark visible against the page (3:1).
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { themeValues } from "./tokens.mjs";
import { CONTRAST_PAIRS, measurePairs } from "../tools/refy-agent/contrast.mjs";

const hooks = JSON.parse(readFileSync("src/tokens/component-hooks.json", "utf8"));
const known = new Set([...Object.keys(themeValues("light")), ...hooks]);
const files = readdirSync("src/themes").filter((file) => file.endsWith(".json"));
assert(files.length >= 4, "Esperados ao menos quatro arquivos de tema");

function resolve(name, values, path = []) {
  assert(!path.includes(name), "Ciclo de tokens: " + name);
  assert(name in values, "Referência ausente: " + name);
  return String(values[name]).replace(/var\((--[\w-]+)\)/g, (_, next) => resolve(next, values, [...path, name]));
}
const report = [];
for (const file of files) {
  const theme = JSON.parse(readFileSync(`src/themes/${file}`, "utf8"));
  assert.equal(typeof theme.name, "string", `${file}: name`);
  assert(typeof theme.label === "string" && theme.label.trim(), `${file}: label de exibição`);
  for (const group of [theme.tokens ?? {}, ...Object.values(theme.modes ?? {})])
    for (const [key, value] of Object.entries(group)) {
      assert(known.has(key), `${file}: token não reconhecido: ${key}`);
      assert.equal(typeof value, "string", `${file}: ${key}`);
    }
  for (const mode of ["light", "dark"]) {
    const values = { ...themeValues(mode), ...theme.tokens, ...theme.modes?.[mode] };
    // Só cores sólidas entram na conta: color-mix() e gradiente são conferidos nas suítes de navegador.
    const tokens = new Set(CONTRAST_PAIRS.flatMap(([fg, bg]) => [fg, bg]).filter((name) => name in values));
    const colors = Object.fromEntries([...tokens].map((name) => [name, resolve(name, values)]).filter(([, value]) => /^#[\da-f]{6}$/i.test(value)));
    for (const { foreground, background, min, ratio, passed } of measurePairs(colors)) {
      report.push(`${theme.label} ${mode} ${foreground}/${background} ${ratio.toFixed(2)}`);
      assert(passed, `${file} ${mode}: contraste ${foreground}/${background} = ${ratio.toFixed(2)} < ${min}`);
    }
  }
}
if (process.argv.includes("--report")) console.log(report.join("\n"));
console.log(`OK: ${files.length} arquivos de tema com tokens reconhecidos, label, referências e contraste AA de texto, estado e marca.`);

// O site veste o tema escolhido por cima do Refy: o que o tema não define herda o Refy. Cor do
// Refy que chega assim a um token é vazamento (o Vidro deixava o hover dos botões, o container e
// a marca no verde do Refy, 10/12). Vale para todo tema da vitrine.
const siteTheme = JSON.parse(readFileSync("src/themes/refy-site.json", "utf8"));
const hexes = (text) => new Set((String(text).match(/#[\da-f]{6}\b/gi) ?? []).map((h) => h.toLowerCase()));
const saturated = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  // A cor do Refy é o verde da marca: croma alto com o verde dominante. O quase preto do bloco de
  // código (#10191d) e as cores neutras de sintaxe (amarelo, rosa, azul) ficam de fora.
  return max - min > 48 && g === max && g > r + 30;
};
const sitePalette = [...hexes(JSON.stringify(siteTheme))].filter(saturated);
for (const file of files) {
  const theme = JSON.parse(readFileSync(`src/themes/${file}`, "utf8"));
  if (!theme.featured || theme.name === siteTheme.name) continue;
  const own = hexes(JSON.stringify(theme));
  for (const mode of ["light", "dark"]) {
    const site = { ...themeValues(mode), ...siteTheme.tokens, ...siteTheme.modes?.[mode] };
    const worn = { ...site, ...theme.tokens, ...theme.modes?.[mode] };
    for (const key of Object.keys({ ...siteTheme.tokens, ...siteTheme.modes?.[mode] })) {
      const leaked = [...hexes(resolve(key, worn))].filter((hex) => sitePalette.includes(hex) && !own.has(hex));
      assert(!leaked.length, `${file} ${mode}: ${key} herda a cor do Refy (${leaked.join(", ")}); defina no tema`);
    }
  }
}
