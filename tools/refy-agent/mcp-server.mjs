// Núcleo do servidor MCP do Refy, comum ao stdio (mcp.mjs) e ao remoto por HTTP (remote.mjs). Lê só o que vem no pacote instalado (ai/, dist/ e a fundação de
// tokens) e o que o agente passa na chamada. Não escreve no projeto e não executa IA: busca,
// validação e tema são determinísticos. Só refy_theme_extract com url fala com a rede, e só com
// o endereço público que a pessoa passou; refy_compare grava a imagem de diferença na pasta temporária.
// No remoto não há projeto nem computador da pessoa: saem refy_compare e validate por files, e o tema
// de site lê pelo fetch do servidor, sem navegador.
import { readFileSync, readdirSync, realpathSync, mkdtempSync, mkdirSync, symlinkSync, writeFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { dirname, join, resolve, relative, isAbsolute, sep, basename } from "node:path";
import { tmpdir } from "node:os";
import { buildIndex, searchCatalog, normalize } from "./search.mjs";
import { checkContract, loadTypeScript, readTypeAliases, readRuntimeExports } from "./contract.mjs";
import { generateTheme, validateTheme } from "./theme.mjs";
import { inspectFiles, localFile } from "./check.mjs";
import { comparePng, decodePng, encodePng } from "./compare.mjs";
import { SITE_PROBE, fetchSite, observeCss, observeHtml, probeWithBrowser, themeFromObservations } from "./theme-extract.mjs";

const packageRoot = fileURLToPath(new URL("../../", import.meta.url));
const read = (path) => readFileSync(join(packageRoot, path), "utf8");
const instructions = read("ai/instructions.md");
const foundations = JSON.parse(read("src/tokens/foundations.tokens.json"));

// Um contexto por versão do catálogo: ai/ e os .d.ts de dist/ de uma raiz de pacote. A raiz do
// pacote é a versão deste servidor; o Worker leva também a versão anterior publicada, em
// mcp-versions/<versão>/, para o agente ler a API que o consumidor consegue instalar.
function loadContext(root) {
  const aiRoot = realpathSync(join(root, "ai"));
  const catalog = JSON.parse(readFileSync(join(aiRoot, "catalog.json"), "utf8"));
  const choices = readFileSync(join(aiRoot, "control-choices.md"), "utf8");
  const documents = new Map();
  const documentFor = (component) => {
    if (!documents.has(component.id)) {
      const path = realpathSync(resolve(aiRoot, component.document));
      const local = relative(aiRoot, path);
      if (isAbsolute(local) || local.startsWith(".." + sep)) throw Error(`Documento fora do catálogo: ${component.id}`);
      documents.set(component.id, JSON.parse(readFileSync(path, "utf8")));
    }
    return documents.get(component.id);
  };
  let aliases, runtimeExports;
  return {
    catalog,
    choices,
    documentFor,
    index: buildIndex(catalog, documentFor, choices),
    typeAliases: () => (aliases ??= readTypeAliases(join(root, "dist"))),
    exportedNames: () => (runtimeExports ??= readRuntimeExports(join(root, "dist"))),
    header: { package: catalog.package, packageVersion: catalog.packageVersion, sourceSha256: catalog.sourceSha256 },
  };
}
const current = loadContext(packageRoot);
const { catalog, choices } = current;
const header = current.header;
let others;
function otherVersions() {
  if (others) return others;
  others = new Map();
  const dir = process.env.REFY_MCP_VERSIONS || join(packageRoot, "mcp-versions");
  let names = [];
  try { names = readdirSync(dir); } catch { return others; }
  for (const name of names) {
    try {
      const context = loadContext(join(dir, name));
      if (context.catalog.packageVersion !== catalog.packageVersion) others.set(context.catalog.packageVersion, context);
    } catch {}
  }
  return others;
}
const availableVersions = () => [catalog.packageVersion, ...otherVersions().keys()].sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
function contextFor(version) {
  if (version === undefined || version === null || version === "" || version === catalog.packageVersion) return current;
  const found = otherVersions().get(String(version));
  if (found) return found;
  throw Error(`A versão ${version} não está neste servidor. Versões disponíveis: ${availableVersions().join(", ")}.`);
}
const VERSION = { type: "string", description: "Package version whose API to read, e.g. 1.2.0. Defaults to the version this server ships; an unknown version returns an error listing the available ones." };
// Na extensão do Claude Desktop a pasta do projeto é opcional: sem ela (variável vazia ou com o
// marcador não preenchido), o servidor não lê arquivo nenhum da máquina e usa uma pasta vazia.
let noProject;
const projectRoot = () => {
  const chosen = process.env.REFY_MCP_PROJECT;
  if (chosen === undefined) return realpathSync(process.cwd());
  if (!chosen.trim() || chosen.includes("${")) return (noProject ??= realpathSync(mkdtempSync(join(tmpdir(), "refy-sem-projeto-"))));
  return realpathSync(chosen);
};

function findComponent(name, context = current) {
  const { catalog, documentFor, index } = context;
  const wanted = normalize(name);
  const direct = catalog.components.find((c) => normalize(c.id) === wanted || normalize(c.publicName ?? "") === wanted);
  if (direct) return { component: direct };
  const owners = catalog.components.filter((c) => (documentFor(c).api ?? []).some((m) => normalize(m.name) === wanted));
  if (owners.length === 1) return { component: owners[0], member: name };
  if (owners.length > 1) throw Error(`${name} aparece em mais de uma família: ${owners.map((c) => c.id).join(", ")}. Use o nome da família.`);
  const suggestions = searchCatalog(index, name, { limit: 3 }).results.map((r) => r.id);
  throw Error(`Família desconhecida: ${name}.${suggestions.length ? ` Parecidas: ${suggestions.join(", ")}.` : ""}`);
}

function typeScriptDir(roots) {
  for (const root of roots)
    try { return dirname(createRequire(join(root, "package.json")).resolve("typescript/package.json")); } catch {}
  return null;
}

async function validate({ code, filename = "Tela.tsx", files, version, theme }, mode = LOCAL) {
  const versioned = contextFor(version);
  const { catalog, documentFor } = versioned;
  if (mode.remote && typeof code !== "string") throw Error("No servidor remoto passe o código da tela em code; ele não lê arquivos da sua máquina.");
  const roots = [projectRoot(), packageRoot];
  const ts = loadTypeScript(roots);
  if (!ts) throw Error("A validação usa o TypeScript do projeto: npm install --save-dev typescript@^5.");
  const context = { catalog, documentFor, aliases: versioned.typeAliases(), exports: versioned.exportedNames() };
  const contract = [], used = new Set();
  let staticReport;
  if (typeof code === "string") {
    if (!/^[\w.-]+\.(?:tsx|jsx|ts|js|mjs|cjs|css)$/.test(basename(filename))) throw Error("filename precisa terminar em .tsx, .jsx, .ts, .js, .mjs, .cjs ou .css.");
    const name = basename(filename);
    const temp = mkdtempSync(join(tmpdir(), "refy-mcp-"));
    try {
      mkdirSync(join(temp, "node_modules"));
      symlinkSync(typeScriptDir(roots), join(temp, "node_modules", "typescript"), "junction");
      writeFileSync(join(temp, name), code);
      staticReport = await inspectFiles(temp, [name], catalog, theme ? { theme } : {});
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
    if (!name.endsWith(".css")) {
      const result = checkContract(ts, code, name, context);
      contract.push(...result.findings);
      result.components.forEach((c) => used.add(c));
    }
  } else if (Array.isArray(files) && files.length) {
    const root = projectRoot();
    staticReport = await inspectFiles(root, files, catalog, theme ? { theme } : {});
    for (const file of staticReport.scanned ?? files) {
      if (/\.css$/.test(file)) continue;
      const { absolute, file: rel } = localFile(root, file);
      const result = checkContract(ts, readFileSync(absolute, "utf8"), rel, context);
      contract.push(...result.findings);
      result.components.forEach((c) => used.add(c));
    }
  } else throw Error("Passe code (o código da tela) ou files (caminhos dentro do projeto).");
  const staticFindings = (staticReport.findings ?? []).map((f) => ({ ...f, severity: f.severity ?? "error" }));
  const blocking = [...staticFindings.filter((f) => f.severity === "error" && !f.exception), ...contract.filter((f) => f.severity === "error")];
  return {
    ...versioned.header,
    passed: blocking.length === 0,
    errors: blocking.length,
    contract: { findings: contract, components: [...used].sort(), aliasesVerified: context.aliases.size > 0, exportsVerified: context.exports.size > 0 },
    static: staticReport,
    limits: [
      "Confere a API documentada e regras estáticas; não roda o TypeScript do projeto nem o navegador.",
      "Valores vindos de variável, spread ou expressão não são conferidos.",
      ...(catalog.limits ?? []),
    ],
  };
}

const LOCAL = { remote: false };
const themeContext = { catalog, foundations };
const themeUsage = (name) =>
  `import '@refy-design/web/tokens.css';\nimport { ThemeProvider } from '@refy-design/web';\nimport theme from './${name}.theme.json';\n\n<ThemeProvider theme={theme} mode="system">{/* app */}</ThemeProvider>`;

const slug = (text) => String(text).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "meu-tema";
async function extractTheme({ url, html, css, observations, name, label, description, browser = "auto" }, mode = LOCAL) {
  const notes = [];
  let found, source = url, reading;
  if (Array.isArray(observations) && observations.length) {
    found = observations;
    reading = "estilos computados no navegador do agente";
  } else if (typeof html === "string" || typeof css === "string" || Array.isArray(css)) {
    found = [...observeHtml(html ?? ""), ...[].concat(css ?? []).flatMap((c) => observeCss(c))];
    reading = "HTML e CSS passados na chamada";
  } else if (typeof url === "string") {
    if (browser !== "never" && !mode.remote) {
      try {
        const probe = await probeWithBrowser(url, [projectRoot(), packageRoot]);
        if (probe?.observations?.length) { found = probe.observations; reading = "estilos computados no Playwright do projeto"; }
      } catch (error) { notes.push(`O navegador do projeto não abriu o site (${error.message.split("\n")[0]}); li o HTML e o CSS servidos.`); }
    }
    if (!found) {
      const site = await (mode.fetchSite ?? fetchSite)(url);
      found = [...observeHtml(site.html), ...site.css.flatMap((c) => observeCss(c))];
      reading = `HTML e ${site.stylesheets.length} folha(s) de estilo servidas`;
      if (site.failed.length) notes.push(`Folhas que não abriram: ${site.failed.slice(0, 3).join("; ")}.`);
    }
  } else throw Error("Passe url, ou html/css, ou observations (resultado da sonda refy://theme-probe rodada no navegador).");
  const host = (() => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return null; } })();
  const themeName = name ? String(name) : slug(host ?? "meu-tema");
  let result;
  try {
    result = themeFromObservations(found, { name: themeName, label: label ?? (host ? `Tema de ${host}` : themeName), description, source: host }, themeContext);
  } catch (error) {
    throw Error(`${error.message} Lido: ${reading}, ${found.length} observações. Se o site monta a tela por JavaScript ou dentro de um iframe, rode a sonda refy://theme-probe no navegador (no frame da tela, quando ela devolver frames) e passe o resultado em observations.`);
  }
  return {
    ...header,
    source: { url: url ?? null, reading, observations: found.length },
    ...result,
    notes: [...notes, ...result.notes],
    file: `${result.theme.name}.theme.json`,
    usage: themeUsage(result.theme.name),
    rights: "Cores, fontes e marca do site pertencem a quem o fez. Use o tema no seu projeto como ponto de partida; não publique como tema do Refy nem como marca de outra pessoa.",
    next: "Grave o tema em <name>.theme.json no projeto, mostre as decisões (evidence) à pessoa e monte uma tela de exemplo com ThemeProvider para ela ver o resultado.",
  };
}
const TOOLS = [
  {
    name: "refy_search",
    title: "Search components by need",
    description:
      "Finds the refy component families that fit a screen need written in plain English, Portuguese or Spanish (\"confirm before deleting\", \"searchable dropdown\"). Returns ranked families, each with the reason it matched, how to use it, when to pick another family and the import line. Use it first, when you know what the screen needs but not which component does it. If you already know the family name, call refy_component instead; to browse whole groups of components, call refy_collections. Read-only and deterministic: it searches the catalog bundled with the server and returns an empty list, not an error, when nothing matches.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "What the screen needs, in natural language, e.g. \"pick a date range\"." },
        limit: { type: "integer", minimum: 1, maximum: 20, default: 5, description: "Maximum number of families to return, 1 to 20." },
        collection: { type: "string", description: "Only search this collection id (core, media, geolocation, conversation, analytics...). Get the ids from refy_collections." },
        version: VERSION,
      },
      required: ["query"],
    },
    run: ({ query, limit, collection, version }) => {
      const context = contextFor(version);
      const wanted = Number.isInteger(Number(limit)) && Number(limit) > 0 ? Number(limit) : 5;
      const result = searchCatalog(context.index, String(query ?? ""), { limit: Math.min(20, wanted), collection });
      return { ...context.header, ...result, empty: result.results.length === 0, next: "Leia a API da família escolhida com refy_component antes de escrever o código." };
    },
  },
  {
    name: "refy_component",
    title: "Read a component's API",
    description:
      "Returns the real API of one refy component family or documented member (e.g. Button, CardHeader, D3Chart): props with types and which are required, code examples, usage guidance, alternatives, keyboard behavior, maturity and React Native support. Call it after refy_search picks a family and before writing code, so props come from the API and not from memory. To find a family by need, use refy_search; to check code you already wrote, use refy_validate. Read-only. An unknown name returns an error with the closest family names; a member shared by several families asks for the family name.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Family id or documented member name, e.g. Button, Combobox, CardHeader. Case-insensitive." },
        version: VERSION,
      },
      required: ["name"],
    },
    run: ({ name, version }) => {
      const context = contextFor(version);
      const { component, member } = findComponent(String(name), context);
      return { ...context.header, ...context.documentFor(component), maturity: component.maturity, mobile: component.mobile, ...(member ? { resolution: { family: component.id, apiMember: member } } : {}) };
    },
  },
  {
    name: "refy_collections",
    title: "List component collections",
    description:
      "Lists the collections of the refy catalog (core plus specialized ones such as media, geolocation, conversation and analytics) with the id, label, description and the families that belong to each. Use it to see what the library covers or to get a collection id for the collection filter of refy_search. To find a component for a specific need, use refy_search instead; for one family's props, use refy_component. Read-only. With no query it returns every collection; a query that matches nothing returns an empty list.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Optional text to filter collections by id, label, description or keywords, e.g. \"map\". Leave empty to list all." },
        version: VERSION,
      },
    },
    run: ({ query = "", version }) => {
      const { catalog, header } = contextFor(version);
      const wanted = normalize(query);
      const collections = (catalog.collections ?? []).filter((c) => !wanted || normalize([c.id, c.label, c.description, ...(c.keywords ?? [])].join(" ")).includes(wanted));
      return {
        ...header,
        collections: collections.map((c) => ({ ...c, members: catalog.components.filter((m) => (m.collections ?? []).includes(c.id)).map((m) => m.id) })),
      };
    },
  },
  {
    name: "refy_validate",
    title: "Check screen code against refy",
    description:
      "Checks screen code that uses refy against the real component API and the library rules: missing required props, values outside an accepted union, props the component does not have, raw HTML controls where a refy component exists, literal colors or fonts instead of theme tokens, and imports from internal paths. Returns a list of findings with line, rule and fix; an empty list means the code passed. Call it after writing or changing a screen, and fix every finding before showing the result. It checks code only; to check a theme object, use refy_theme_validate. Read-only: it never edits files. Takes the screen code in code or project paths in files.",
    inputSchema: {
      type: "object",
      properties: {
        code: { type: "string", description: "Source of the screen to check (TSX, JSX, TS, JS or CSS). Required unless files is given." },
        filename: { type: "string", description: "File name for code; its extension sets the language. Defaults to a .tsx file." },
        files: { type: "array", items: { type: "string" }, description: "Paths inside the current project to check instead of code." },
        theme: { type: "object", description: "The project's theme (a RefyTheme, or an object holding several themes). Tokens it declares are not reported as unverified. With files and no theme, the project's root theme.json is used." },
        version: VERSION,
      },
    },
    run: validate,
  },
  {
    name: "refy_theme_generate",
    title: "Generate a theme",
    description:
      "Generates a complete refy theme, light and dark, from one primary color plus optional corner radius, density and fonts. Returns the theme object for ThemeProvider, already checked for known tokens, resolvable references and WCAG AA contrast, plus how to use it and its limits. Use it to give a product its own look from a brand color. To copy the look of an existing website, use refy_theme_extract; to check a theme someone wrote by hand, use refy_theme_validate. Read-only: it returns the theme and writes nothing. An invalid name or color returns an error.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Theme id: lowercase letters, digits and hyphens, e.g. acme." },
        label: { type: "string", description: "Display name shown in theme pickers. Defaults to the name." },
        description: { type: "string", description: "One sentence about the theme, shown next to the label." },
        primary: { type: "string", description: "Primary brand color in hex, e.g. #2163ad." },
        radius: { type: "string", enum: ["sharp", "default", "round"], description: "Corner shape: sharp, default or round." },
        density: { type: "string", enum: ["compact", "default", "comfortable"], description: "Spacing and control size: compact, default or comfortable." },
        fontBody: { type: "string", description: "CSS font family for body text, e.g. Inter." },
        fontHeading: { type: "string", description: "CSS font family for headings. Defaults to fontBody." },
        fontMono: { type: "string", description: "CSS font family for code." },
      },
      required: ["name", "primary"],
    },
    run: (input) => {
      const result = generateTheme(input, themeContext);
      return {
        ...header,
        ...result,
        usage: themeUsage(result.theme.name),
        limits: ["Contraste conferido para pares com cor hexadecimal; color-mix e gradientes precisam do navegador.", "Cores de estado (sucesso, erro, info) vêm da fundação."],
      };
    },
  },
  {
    name: "refy_theme_extract",
    title: "Extract a theme from a website",
    description:
      "Reads the colors, fonts and corner radii of a public website and builds a refy theme, light and dark, checked for WCAG AA contrast, with the evidence behind each choice. Use it when someone wants their product to look like a site they like. To start from a single brand color instead, use refy_theme_generate. Takes url (read with the project's Playwright when available, otherwise from the served HTML and CSS), or html and css, or observations from the refy://theme-probe script run in the agent's browser, which is the most faithful reading for sites built with JavaScript. Read-only: it fetches the page and returns the theme without writing files. The colors and fonts belong to the site's owner, so use the result as a starting point. An unreachable site returns an error.",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Public address of the site, http or https." },
        html: { type: "string", description: "Page HTML, instead of url." },
        css: { type: "array", items: { type: "string" }, description: "Stylesheet contents, instead of url." },
        observations: { type: "array", items: { type: "object" }, description: "The observations field returned by the refy://theme-probe script." },
        name: { type: "string", description: "Theme id: lowercase letters, digits and hyphens. Defaults to the site's domain." },
        label: { type: "string", description: "Display name shown in theme pickers. Defaults to the name." },
        description: { type: "string", description: "One sentence about the theme, shown next to the label." },
        browser: { type: "string", enum: ["auto", "never"], description: "auto tries the project's Playwright before the served HTML; never reads only the served HTML." },
      },
    },
    run: extractTheme,
  },
  {
    name: "refy_compare",
    title: "Compare a screen with the original",
    description:
      "Compares two PNG screenshots of the same size, the original and the screen rebuilt with refy, and returns the percentage of different pixels, the regions that differ most (pixel positions) and the path of a diff image with the changes in red. Use it in a loop to rebuild an existing screen until it matches. It compares images only; to check the code, use refy_validate. Reads files only inside the project or the temp folder and writes the diff image to the temp folder. Different sizes or a path outside those folders return an error.",
    inputSchema: {
      type: "object",
      properties: {
        original: { type: "string", description: "Path of the original screenshot (PNG), inside the project or the temp folder." },
        candidate: { type: "string", description: "Path of the screenshot of the refy screen, same size and scale as the original." },
        threshold: { type: "integer", minimum: 0, maximum: 255, default: 24, description: "How much a color channel may vary, 0 to 255, before a pixel counts as different." },
      },
      required: ["original", "candidate"],
    },
    run: ({ original, candidate, threshold }) => {
      const allowed = [projectRoot(), realpathSync(tmpdir())];
      const open = (file) => {
        const path = realpathSync(resolve(projectRoot(), String(file)));
        if (!allowed.some((root) => path === root || path.startsWith(root + sep))) throw Error(`${file} fica fora do projeto e da pasta temporária.`);
        return decodePng(readFileSync(path));
      };
      const result = comparePng(open(original), open(candidate), { threshold: Number.isInteger(threshold) ? threshold : 24 });
      const diffPath = join(mkdtempSync(join(tmpdir(), "refy-compare-")), "diferenca.png");
      writeFileSync(diffPath, encodePng(result.diff));
      const { diff, ...report } = result;
      return {
        ...header,
        ...report,
        diffImage: diffPath,
        next: report.differentPercent === 0 ? "As capturas são iguais." : "Abra diffImage, corrija primeiro a região mais diferente (token do tema, depois composição, depois extensão) e capture de novo.",
      };
    },
  },
  {
    name: "refy_theme_validate",
    title: "Check a theme",
    description:
      "Checks a theme object for refy's ThemeProvider against the theme contract: every token is one refy knows, the label exists, references resolve, and text, state and brand colors meet WCAG AA contrast in light and dark mode. Returns whether it passed and each problem with the token and the fix. Use it after editing a theme by hand or before shipping one. Themes from refy_theme_generate and refy_theme_extract are already checked; to check screen code, use refy_validate. Read-only: it never changes the theme.",
    inputSchema: {
      type: "object",
      properties: { theme: { type: "object", description: "The theme object exactly as passed to ThemeProvider." } },
      required: ["theme"],
    },
    run: ({ theme }) => ({ ...header, ...validateTheme(theme, themeContext) }),
  },
];

// Nenhuma ferramenta muda estado de quem chama: leem o pacote e o que vem na chamada. Sem a
// anotação, o protocolo manda o cliente presumir escrita destrutiva e pedir aprovação a cada uso.
// refy_theme_extract lê um site público (mundo aberto); refy_compare grava só na pasta temporária.
for (const tool of TOOLS)
  tool.annotations = { title: tool.title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: tool.name === "refy_theme_extract" };

// Só o remoto confere o npm (o local não tem rede e serve o pacote instalado, que é instalável).
async function withPublished(result, mode) {
  if (!mode.published || !result || typeof result !== "object" || !("packageVersion" in result)) return result;
  const published = await mode.published();
  const warnings = [...(Array.isArray(result.warnings) ? result.warnings : [])];
  if (!published) warnings.push("Não consegui ler o npm agora; a versão publicada não foi conferida.");
  else if (!published.versions.includes(result.packageVersion)) {
    const loaded = availableVersions().includes(published.latest);
    warnings.push(
      `${result.packageVersion} não está publicada no npm; a versão instalável é ${published.latest}.` +
        (loaded ? ` Chame de novo com version: "${published.latest}" para ler a API que o projeto instala.` : ""),
    );
  }
  return { ...result, publishedVersion: published?.latest ?? null, ...(warnings.length ? { warnings } : {}) };
}

const RESOURCES = [
  { uri: "refy://instructions", name: "instructions", title: "Contrato de adoção para agentes", mimeType: "text/markdown", text: () => instructions },
  { uri: "refy://control-choices", name: "control-choices", title: "Escolher e compor controles", mimeType: "text/markdown", text: () => choices },
  { uri: "refy://theme-probe", name: "theme-probe", title: "Sonda de estilos para rodar no navegador", mimeType: "text/javascript", text: () => SITE_PROBE },
  { uri: "refy://catalog", name: "catalog", title: "Catálogo de famílias", mimeType: "application/json", text: () => JSON.stringify(catalog) },
];
const componentUri = /^refy:\/\/component\/([\w-]+)$/;

const SERVER_INSTRUCTIONS =
  "refy is a design system for web and React Native. To build a screen: refy_search with the need, refy_component for the chosen family, write the code, then refy_validate on the result. For the visual identity: refy_theme_generate and refy_theme_validate; to start from a website, refy_theme_extract. Color, font and radius come from the theme, never from loose CSS.";
const PROTOCOLS = ["2025-06-18", "2025-03-26", "2024-11-05"];

// Ferramenta no remoto: sem as que dependem do computador de quem usa, e sem o campo files.
function toolsFor(mode) {
  if (!mode.remote) return TOOLS;
  return TOOLS.filter((t) => t.name !== "refy_compare").map((t) => {
    if (t.name === "refy_validate") {
      const { files, ...properties } = t.inputSchema.properties;
      return { ...t, description: t.description.replace(" Takes the screen code in code or project paths in files.", " Takes the screen code in code."), inputSchema: { ...t.inputSchema, properties, required: ["code"] } };
    }
    if (t.name === "refy_theme_extract") {
      const { browser, ...properties } = t.inputSchema.properties;
      return { ...t, description: t.description.replace("Takes url (read with the project's Playwright when available, otherwise from the served HTML and CSS)", "Takes url (read from the served HTML and CSS)"), inputSchema: { ...t.inputSchema, properties } };
    }
    return t;
  });
}
const REMOTE_NOTE = " This is the remote server: it cannot read files on the user's machine, so pass the code to refy_validate.";

/** Responde uma mensagem JSON-RPC já interpretada. `mode.remote` liga as restrições do servidor por HTTP. */
export async function handle(message, mode = LOCAL) {
  const { method, params = {} } = message;
  const tools = toolsFor(mode);
  switch (method) {
    case "initialize":
      return {
        protocolVersion: PROTOCOLS.includes(params.protocolVersion) ? params.protocolVersion : PROTOCOLS[0],
        capabilities: { tools: {}, resources: {} },
        serverInfo: { name: "refy", title: "Refy", version: catalog.packageVersion },
        instructions: SERVER_INSTRUCTIONS + (mode.remote ? REMOTE_NOTE : ""),
      };
    case "ping":
      return {};
    case "tools/list":
      return { tools: tools.map(({ run, ...tool }) => tool) };
    case "tools/call": {
      const tool = tools.find((t) => t.name === params.name);
      if (!tool) throw Object.assign(Error(`Ferramenta desconhecida: ${params.name}`), { code: -32602 });
      try {
        const result = await withPublished(await tool.run(params.arguments ?? {}, mode), mode);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }], structuredContent: result, isError: false };
      } catch (error) {
        return { content: [{ type: "text", text: JSON.stringify({ error: error.message }) }], isError: true };
      }
    }
    case "resources/list":
      return { resources: RESOURCES.map(({ text, ...r }) => r) };
    case "resources/templates/list":
      return { resourceTemplates: [{ uriTemplate: "refy://component/{name}", name: "component", title: "Documento de uma família", mimeType: "application/json" }] };
    case "resources/read": {
      const fixed = RESOURCES.find((r) => r.uri === params.uri);
      if (fixed) return { contents: [{ uri: fixed.uri, mimeType: fixed.mimeType, text: fixed.text() }] };
      const match = componentUri.exec(params.uri ?? "");
      if (match) {
        let component;
        try { ({ component } = findComponent(match[1])); }
        catch (error) { throw Object.assign(error, { code: -32002 }); }
        return { contents: [{ uri: params.uri, mimeType: "application/json", text: JSON.stringify(current.documentFor(component)) }] };
      }
      throw Object.assign(Error(`Recurso desconhecido: ${params.uri}`), { code: -32002 });
    }
    default:
      throw Object.assign(Error(`Método não suportado: ${method}`), { code: -32601 });
  }
}

export const rpcError = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });
// Devolve a resposta de uma mensagem, ou undefined para notificação.
export async function answer(message, mode = LOCAL) {
  if (!message || typeof message !== "object" || Array.isArray(message) || typeof message.method !== "string")
    return rpcError(message && typeof message === "object" && "id" in message ? message.id ?? null : null, -32600, "Requisição inválida");
  if (message.id === undefined || message.id === null) return undefined;
  try {
    return { jsonrpc: "2.0", id: message.id, result: await handle(message, mode) };
  } catch (error) {
    return rpcError(message.id, Number.isInteger(error.code) ? error.code : -32603, error.message);
  }
}
