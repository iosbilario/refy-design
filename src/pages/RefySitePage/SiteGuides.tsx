import { CodeBlock, NavCard } from "../../index";
import styles from "./RefySitePage.module.css";
import type { Locale } from "./i18n";
import type { DocPage } from "./SiteDocs";

// Páginas das Docs que guiam quem chega: quando usar, como funciona, guias por tarefa e quem usa.
// Cada trecho de código daqui foi conferido com o tsc contra os componentes (web e mobile) antes de
// entrar; prop renomeada no pacote quebra o guia em silêncio, então quem muda prop confere aqui.

export type GuideTopic = "quando-usar" | "como-funciona" | "tela-de-entrada" | "tema-da-marca" | "nextjs" | "expo" | "feito-com-refy";

const repo = "https://github.com/viniciuscoimbra/refy-design";

interface SignInText { title: string; description: string; email: string; password: string; keep: string; submit: string; error: string }
const signInText: Record<Locale, SignInText> = {
  pt: { title: "Entrar", description: "Use o e-mail da sua conta.", email: "E-mail", password: "Senha", keep: "Manter conectado", submit: "Entrar", error: "E-mail ou senha não conferem." },
  en: { title: "Sign in", description: "Use your account email.", email: "Email", password: "Password", keep: "Keep me signed in", submit: "Sign in", error: "Email or password does not match." },
  es: { title: "Entrar", description: "Usa el correo de tu cuenta.", email: "Correo", password: "Contraseña", keep: "Mantener la sesión", submit: "Entrar", error: "El correo o la contraseña no coinciden." },
};

const signInWeb = (t: SignInText) => `import { useState } from "react";
import { Button, Card, CardHeader, Checkbox, Input, ThemeProvider, refySiteTheme } from "@refy-design/web";

export function SignIn({ onSignIn }: { onSignIn: (email: string, password: string) => Promise<void> }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  return (
    <ThemeProvider theme={refySiteTheme}>
      <Card>
        <CardHeader title="${t.title}" description="${t.description}" />
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            setSending(true);
            try { await onSignIn(email, password); setError(""); }
            catch { setError("${t.error}"); }
            finally { setSending(false); }
          }}
        >
          <Input label="${t.email}" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          <Input label="${t.password}" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} error={error || undefined} />
          <Checkbox label="${t.keep}" />
          <Button variant="primary" type="submit" block loading={sending}>${t.submit}</Button>
        </form>
      </Card>
    </ThemeProvider>
  );
}`;

const signInNative = (t: SignInText) => `import { useState } from "react";
import { View } from "react-native";
import { Button, Card, CardHeader, Checkbox, Input, RefyProvider } from "@refy-design/mobile";

export default function SignIn({ onSignIn }: { onSignIn: (email: string, password: string) => Promise<void> }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  return (
    <RefyProvider mode="system">
      <View style={{ padding: 24, gap: 16 }}>
        <Card>
          <CardHeader title="${t.title}" description="${t.description}" />
          <Input label="${t.email}" keyboardType="email-address" autoComplete="email" autoCapitalize="none" value={email} onChangeText={setEmail} />
          <Input label="${t.password}" secureTextEntry autoComplete="current-password" value={password} onChangeText={setPassword} error={error || undefined} />
          <Checkbox label="${t.keep}" />
          <Button
            variant="primary"
            block
            loading={sending}
            onPress={async () => {
              setSending(true);
              try { await onSignIn(email, password); setError(""); }
              catch { setError("${t.error}"); }
              finally { setSending(false); }
            }}
          >
            ${t.submit}
          </Button>
        </Card>
      </View>
    </RefyProvider>
  );
}`;

const brandTheme = `{
  "name": "acme",
  "label": "Acme",
  "tokens": {
    "--font-brand": "\\"Space Grotesk\\", system-ui, sans-serif",
    "--radius-md": "10px"
  },
  "modes": {
    "light": { "--primary": "#c2410c" },
    "dark": { "--primary": "#fb923c" }
  }
}`;
const brandUse = `import { ThemeProvider } from "@refy-design/web";
import acme from "./acme.json";

<ThemeProvider theme={acme} mode="system">
  <App />
</ThemeProvider>`;
const brandNative = `import { RefyProvider } from "@refy-design/mobile";
import acme from "./acme.json";

<RefyProvider theme={acme} mode="system">
  <App />
</RefyProvider>`;

const nextCreate = `npx create-next-app@latest my-app --ts --app
cd my-app
npm install @refy-design/web`;
const nextLayout = (lang: string) => `import "@refy-design/web/tokens.css";
import "@refy-design/web/fonts.css";
import type { ReactNode } from "react";
import { ThemeProvider, refySiteTheme } from "@refy-design/web";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="${lang}">
      <body>
        <ThemeProvider theme={refySiteTheme}>{children}</ThemeProvider>
      </body>
    </html>
  );
}`;
const nextConfig = `// next.config.mjs
export default {
  experimental: { optimizePackageImports: ["@refy-design/web"] },
};`;
const nextSubpath = `import { Badge } from "@refy-design/web/Badge";
import { D3Chart } from "@refy-design/web/D3Chart";`;

const expoCreate = `npx create-expo-app@latest my-app
cd my-app
npx expo install @refy-design/mobile react-native-svg`;

const howTheme = `{
  "name": "acme",
  "modes": { "light": { "--primary": "#c2410c" } }
}`;
const howLookup = `refy_search({ query: "login form" })
refy_component({ name: "Input" })`;
const howCheck = `npm exec --offline -- refy-agent check src/SignIn.tsx
{
  "rule": "raw-control",
  "severity": "error",
  "message": "Use Button ou IconButton; justify intrinsic/external widgets explicitly."
}`;

type Next = Array<[string, string, string]>;
const nextCards = (items: Next) => (
  <div className={styles.docNext}>
    {items.map(([href, title, description]) => <NavCard key={href} href={href} title={title} description={description} />)}
  </div>
);

function whenPage(locale: Locale): DocPage {
  const text = {
    pt: {
      label: "Quando usar o refy", description: "Para que o refy serve, quando outra biblioteca resolve melhor e como ele se compara a shadcn/ui, MUI e ao catálogo básico do A2UI.",
      s: [["serve", "Serve para"], ["comparacao", "Comparação"], ["outro", "Quando usar outra coisa"]] as Array<[string, string]>,
      serve: ["App React na web, React Native no celular, ou os dois com o mesmo tema e as mesmas props.", "Marca própria sem reescrever componente: cor, fonte, raio e densidade num arquivo JSON.", "Telas montadas por agente de IA, que consulta o catálogo pelo MCP ou pela CLI e confere o código antes de entregar."],
      head: ["", "refy", "shadcn/ui", "MUI", "Catálogo básico do A2UI"],
      rows: [
        ["Como chega", "Pacote npm", "Código copiado para o seu projeto", "Pacote npm", "Protocolo e renderers por plataforma"],
        ["Tema", "Um JSON de tokens; trocou o arquivo, a interface toda muda", "Variáveis CSS e classes Tailwind no código copiado", "createTheme em JavaScript", "Fica com o tema do app"],
        ["Celular nativo", "@refy-design/mobile, com as mesmas props", "Não", "Não", "Flutter, SwiftUI e Jetpack Compose"],
        ["Licença", "Apache 2.0", "MIT", "MIT (núcleo)", "Apache 2.0"],
      ],
      other: ["O app não é React (Vue, Svelte, Angular): o refy é React e React Native.", "Você quer o código-fonte de cada componente dentro do projeto para editar à mão: é o modelo do shadcn/ui.", "O produto precisa seguir o Material Design à risca: o MUI já é isso.", "Um agente remoto desenha telas em Flutter, SwiftUI ou Compose: use o A2UI com o renderer dessas plataformas. No React e no React Native o refy entra como catálogo A2UI, pelo pacote @refy-design/a2ui."],
      next: [["/docs/como-funciona", "Como funciona", "Do arquivo de tema à tela conferida, passo a passo."], ["/docs/primeiros-passos", "Primeiros passos", "Um prompt para o seu agente ou quatro passos à mão."]] as Next,
    },
    en: {
      label: "When to use refy", description: "What refy is for, when another library fits better, and how it compares with shadcn/ui, MUI and the A2UI basic catalog.",
      s: [["serve", "What it is for"], ["comparacao", "Comparison"], ["outro", "When to use something else"]] as Array<[string, string]>,
      serve: ["A React app on the web, React Native on mobile, or both with the same theme and the same props.", "Your own brand without rewriting components: color, font, radius and density in one JSON file.", "Screens built by an AI agent that looks up the catalog through MCP or the CLI and checks the code before handing it over."],
      head: ["", "refy", "shadcn/ui", "MUI", "A2UI basic catalog"],
      rows: [
        ["How it arrives", "npm package", "Code copied into your project", "npm package", "Protocol and per-platform renderers"],
        ["Theme", "One JSON of tokens; swap the file and the whole interface changes", "CSS variables and Tailwind classes in the copied code", "createTheme in JavaScript", "Stays with the app's own theme"],
        ["Native mobile", "@refy-design/mobile, with the same props", "No", "No", "Flutter, SwiftUI and Jetpack Compose"],
        ["License", "Apache 2.0", "MIT", "MIT (core)", "Apache 2.0"],
      ],
      other: ["The app is not React (Vue, Svelte, Angular): refy is React and React Native.", "You want the source of every component inside your project to edit by hand: that is the shadcn/ui model.", "The product has to follow Material Design to the letter: MUI already is that.", "A remote agent draws screens in Flutter, SwiftUI or Compose: use A2UI with those platforms' renderers. In React and React Native refy plugs in as an A2UI catalog, through the @refy-design/a2ui package."],
      next: [["/docs/como-funciona", "How it works", "From the theme file to a checked screen, step by step."], ["/docs/primeiros-passos", "Quick start", "One prompt for your agent or four steps by hand."]] as Next,
    },
    es: {
      label: "Cuándo usar refy", description: "Para qué sirve refy, cuándo otra biblioteca resuelve mejor y cómo se compara con shadcn/ui, MUI y el catálogo básico de A2UI.",
      s: [["serve", "Sirve para"], ["comparacao", "Comparación"], ["outro", "Cuándo usar otra cosa"]] as Array<[string, string]>,
      serve: ["Una app React en la web, React Native en el móvil, o las dos con el mismo tema y las mismas props.", "Marca propia sin reescribir componentes: color, fuente, radio y densidad en un archivo JSON.", "Pantallas armadas por un agente de IA, que consulta el catálogo por el MCP o la CLI y revisa el código antes de entregarlo."],
      head: ["", "refy", "shadcn/ui", "MUI", "Catálogo básico de A2UI"],
      rows: [
        ["Cómo llega", "Paquete npm", "Código copiado a tu proyecto", "Paquete npm", "Protocolo y renderers por plataforma"],
        ["Tema", "Un JSON de tokens; cambias el archivo y cambia toda la interfaz", "Variables CSS y clases Tailwind en el código copiado", "createTheme en JavaScript", "Queda con el tema de la app"],
        ["Móvil nativo", "@refy-design/mobile, con las mismas props", "No", "No", "Flutter, SwiftUI y Jetpack Compose"],
        ["Licencia", "Apache 2.0", "MIT", "MIT (núcleo)", "Apache 2.0"],
      ],
      other: ["La app no es React (Vue, Svelte, Angular): refy es React y React Native.", "Quieres el código fuente de cada componente dentro del proyecto para editarlo a mano: es el modelo de shadcn/ui.", "El producto tiene que seguir Material Design al pie de la letra: MUI ya es eso.", "Un agente remoto dibuja pantallas en Flutter, SwiftUI o Compose: usa A2UI con el renderer de esas plataformas. En React y React Native refy entra como catálogo A2UI, con el paquete @refy-design/a2ui."],
      next: [["/docs/como-funciona", "Cómo funciona", "Del archivo de tema a la pantalla revisada, paso a paso."], ["/docs/primeiros-passos", "Primeros pasos", "Un prompt para tu agente o cuatro pasos a mano."]] as Next,
    },
  }[locale];
  return {
    label: text.label, group: "start", description: text.description, sections: text.s,
    body: (<>
      <section id="serve">
        <h2>{text.s[0][1]}</h2>
        <ul>{text.serve.map((item) => <li key={item}>{item}</li>)}</ul>
      </section>
      <section id="comparacao">
        <h2>{text.s[1][1]}</h2>
        <div className={styles.compareTable} role="region" aria-label={text.s[1][1]} tabIndex={0}>
        <table>
          <thead><tr>{text.head.map((cell, index) => <th key={index} scope="col">{cell}</th>)}</tr></thead>
          <tbody>{text.rows.map((row) => <tr key={row[0]}><th scope="row">{row[0]}</th>{row.slice(1).map((cell, index) => <td key={index}>{cell}</td>)}</tr>)}</tbody>
        </table>
        </div>
      </section>
      <section id="outro">
        <h2>{text.s[2][1]}</h2>
        <ul>{text.other.map((item) => <li key={item}>{item}</li>)}</ul>
        {nextCards(text.next)}
      </section>
    </>),
  };
}

function howPage(locale: Locale): DocPage {
  const text = {
    pt: {
      label: "Como funciona", description: "Um pedido do começo ao fim: o tema num arquivo, o agente que consulta o catálogo, a tela conferida e a troca de tema.",
      s: [["tema", "1. O tema"], ["catalogo", "2. O agente consulta o catálogo"], ["codigo", "3. O código"], ["conferir", "4. A conferência"], ["trocar", "5. A troca de tema"]] as Array<[string, string]>,
      intro: "Exemplo: alguém pede ao agente uma tela de entrada com a cor da marca.",
      theme: <>O <code>ThemeProvider</code> (web) e o <code>RefyProvider</code> (mobile) recebem o mesmo JSON. Token que o arquivo não escreve vem da base do refy. Detalhes em <a href="/docs/tema-por-arquivo">Tema por arquivo</a>.</>,
      lookup: <>Antes de escrever, o agente procura o componente pela necessidade e lê a API. Pelo <a href="/para-ias/mcp">MCP</a> são as ferramentas <code>refy_search</code> e <code>refy_component</code>; sem MCP, a <a href="/para-ias/cli">CLI</a> <code>refy-agent</code> faz o mesmo no terminal.</>,
      code: <>O agente escreve a tela só com componentes que existem e nada de cor ou fonte solta. O resultado é o do guia <a href="/docs/tela-de-entrada">Tela de entrada</a>.</>,
      check: <>A conferência reprova controle cru, cor escrita à mão e prop que não existe, com a regra e o motivo. No MCP é <code>refy_validate</code>; no terminal e na CI, <code>refy-agent check</code>:</>,
      swap: <>Trocar o arquivo de tema repinta tudo: as mesmas telas, outra marca. É o que o seletor de tema faz no topo da home.</>,
    },
    en: {
      label: "How it works", description: "One request from start to end: the theme in a file, the agent that looks up the catalog, the checked screen and the theme swap.",
      s: [["tema", "1. The theme"], ["catalogo", "2. The agent looks up the catalog"], ["codigo", "3. The code"], ["conferir", "4. The check"], ["trocar", "5. The theme swap"]] as Array<[string, string]>,
      intro: "Example: someone asks the agent for a sign-in screen in the brand color.",
      theme: <><code>ThemeProvider</code> (web) and <code>RefyProvider</code> (mobile) take the same JSON. Any token the file leaves out comes from the refy base. Details in <a href="/docs/tema-por-arquivo">Theme from a file</a>.</>,
      lookup: <>Before writing, the agent finds the component by need and reads its API. Through the <a href="/para-ias/mcp">MCP</a> those are the <code>refy_search</code> and <code>refy_component</code> tools; without MCP, the <code>refy-agent</code> <a href="/para-ias/cli">CLI</a> does the same in the terminal.</>,
      code: <>The agent writes the screen with components that exist only, and no loose color or font. The result is the one in the <a href="/docs/tela-de-entrada">Sign-in screen</a> guide.</>,
      check: <>The check rejects raw controls, hand-written colors and props that do not exist, with the rule and the reason. In MCP it is <code>refy_validate</code>; in the terminal and in CI, <code>refy-agent check</code>:</>,
      swap: <>Swapping the theme file repaints everything: the same screens, another brand. That is what the theme switcher at the top of the home page does.</>,
    },
    es: {
      label: "Cómo funciona", description: "Un pedido de principio a fin: el tema en un archivo, el agente que consulta el catálogo, la pantalla revisada y el cambio de tema.",
      s: [["tema", "1. El tema"], ["catalogo", "2. El agente consulta el catálogo"], ["codigo", "3. El código"], ["conferir", "4. La revisión"], ["trocar", "5. El cambio de tema"]] as Array<[string, string]>,
      intro: "Ejemplo: alguien le pide al agente una pantalla de acceso con el color de la marca.",
      theme: <><code>ThemeProvider</code> (web) y <code>RefyProvider</code> (móvil) reciben el mismo JSON. El token que el archivo no escribe viene de la base de refy. Detalles en <a href="/docs/tema-por-arquivo">Tema por archivo</a>.</>,
      lookup: <>Antes de escribir, el agente busca el componente por la necesidad y lee la API. Por el <a href="/para-ias/mcp">MCP</a> son las herramientas <code>refy_search</code> y <code>refy_component</code>; sin MCP, la <a href="/para-ias/cli">CLI</a> <code>refy-agent</code> hace lo mismo en la terminal.</>,
      code: <>El agente escribe la pantalla solo con componentes que existen y sin color ni fuente sueltos. El resultado es el de la guía <a href="/docs/tela-de-entrada">Pantalla de acceso</a>.</>,
      check: <>La revisión rechaza controles crudos, colores escritos a mano y props que no existen, con la regla y el motivo. En el MCP es <code>refy_validate</code>; en la terminal y en la CI, <code>refy-agent check</code>:</>,
      swap: <>Cambiar el archivo de tema repinta todo: las mismas pantallas, otra marca. Es lo que hace el selector de tema arriba en la portada.</>,
    },
  }[locale];
  return {
    label: text.label, group: "start", description: text.description, sections: text.s,
    body: (<>
      <p>{text.intro}</p>
      <section id="tema"><h2>{text.s[0][1]}</h2><CodeBlock label="acme.json" language="json" code={howTheme} /><p>{text.theme}</p></section>
      <section id="catalogo"><h2>{text.s[1][1]}</h2><p>{text.lookup}</p><CodeBlock label="MCP" code={howLookup} /></section>
      <section id="codigo"><h2>{text.s[2][1]}</h2><p>{text.code}</p></section>
      <section id="conferir"><h2>{text.s[3][1]}</h2><p>{text.check}</p><CodeBlock label="Terminal" language="bash" code={howCheck} wrap /></section>
      <section id="trocar"><h2>{text.s[4][1]}</h2><p>{text.swap}</p></section>
    </>),
  };
}

function signInPage(locale: Locale): DocPage {
  const t = signInText[locale];
  const text = {
    pt: { label: "Tela de entrada", description: "E-mail, senha, manter conectado e botão Entrar com estado de envio e erro, na web e no celular.", s: [["web", "Web"], ["mobile", "Mobile"], ["notas", "O que cada parte faz"]] as Array<[string, string]>,
      notes: ["O erro fica no campo da senha, pela prop error, e é lido pelo leitor de tela.", "loading no Button mostra o progresso e evita o segundo envio.", "Na web o form envia com Enter; no celular, onPress chama a mesma função.", "Nenhuma cor nem fonte no código: tudo vem do tema."] },
    en: { label: "Sign-in screen", description: "Email, password, keep me signed in and a Sign in button with sending and error states, on the web and on mobile.", s: [["web", "Web"], ["mobile", "Mobile"], ["notas", "What each part does"]] as Array<[string, string]>,
      notes: ["The error sits on the password field through the error prop, and screen readers announce it.", "loading on Button shows progress and blocks a second submit.", "On the web the form submits with Enter; on mobile, onPress calls the same function.", "No color or font in the code: everything comes from the theme."] },
    es: { label: "Pantalla de acceso", description: "Correo, contraseña, mantener la sesión y botón Entrar con estado de envío y error, en la web y en el móvil.", s: [["web", "Web"], ["mobile", "Móvil"], ["notas", "Qué hace cada parte"]] as Array<[string, string]>,
      notes: ["El error queda en el campo de la contraseña, por la prop error, y el lector de pantalla lo anuncia.", "loading en Button muestra el progreso y evita el segundo envío.", "En la web el form envía con Enter; en el móvil, onPress llama a la misma función.", "Ningún color ni fuente en el código: todo viene del tema."] },
  }[locale];
  return {
    label: text.label, group: "guide", description: text.description, sections: text.s,
    body: (<>
      <section id="web"><h2>{text.s[0][1]}</h2><CodeBlock label="SignIn.tsx" language="tsx" code={signInWeb(t)} /></section>
      <section id="mobile"><h2>{text.s[1][1]}</h2><CodeBlock label="SignIn.tsx" language="tsx" code={signInNative(t)} /></section>
      <section id="notas"><h2>{text.s[2][1]}</h2><ul>{text.notes.map((note) => <li key={note}>{note}</li>)}</ul></section>
    </>),
  };
}

function brandPage(locale: Locale): DocPage {
  const text = {
    pt: { label: "Tema da sua marca", description: "Três caminhos para a sua marca virar um arquivo de tema: pedir ao agente, copiar de um site ou montar no Playground.",
      s: [["agente", "Pelo agente"], ["site", "A partir de um site"], ["playground", "No Playground"], ["aplicar", "Aplicar"]] as Array<[string, string]>,
      agent: <>Peça ao agente com o <a href="/para-ias/mcp">MCP</a> ligado: "gere um tema refy com a cor #c2410c, cantos arredondados e densidade confortável". A ferramenta <code>refy_theme_generate</code> devolve o tema claro e escuro, já conferido para contraste WCAG AA. Para um tema escrito à mão, <code>refy_theme_validate</code> faz a conferência.</>,
      site: <><code>refy_theme_extract</code> lê cores, fontes e raios de um site público e monta o tema, com a evidência de cada escolha. As cores e fontes são do dono do site: use como ponto de partida.</>,
      playground: <>No <a href="/playground">Playground</a> você ajusta cor, fonte e forma na tela e exporta o mesmo JSON.</>,
      apply: <>O mesmo arquivo serve na web e no celular:</> },
    en: { label: "Your brand theme", description: "Three ways to turn your brand into a theme file: ask the agent, copy it from a website or build it in the Playground.",
      s: [["agente", "Through the agent"], ["site", "From a website"], ["playground", "In the Playground"], ["aplicar", "Apply"]] as Array<[string, string]>,
      agent: <>Ask the agent with the <a href="/para-ias/mcp">MCP</a> connected: "generate a refy theme with color #c2410c, round corners and comfortable density". The <code>refy_theme_generate</code> tool returns the light and dark theme, already checked for WCAG AA contrast. For a hand-written theme, <code>refy_theme_validate</code> runs the check.</>,
      site: <><code>refy_theme_extract</code> reads the colors, fonts and radii of a public website and builds the theme, with the evidence behind each choice. The colors and fonts belong to the site's owner: use it as a starting point.</>,
      playground: <>In the <a href="/playground">Playground</a> you tune color, font and shape on screen and export the same JSON.</>,
      apply: <>The same file works on the web and on mobile:</> },
    es: { label: "Tema de tu marca", description: "Tres caminos para que tu marca sea un archivo de tema: pedírselo al agente, copiarlo de un sitio o armarlo en el Playground.",
      s: [["agente", "Con el agente"], ["site", "A partir de un sitio"], ["playground", "En el Playground"], ["aplicar", "Aplicar"]] as Array<[string, string]>,
      agent: <>Pídeselo al agente con el <a href="/para-ias/mcp">MCP</a> conectado: "genera un tema refy con el color #c2410c, esquinas redondeadas y densidad cómoda". La herramienta <code>refy_theme_generate</code> devuelve el tema claro y oscuro, ya revisado para contraste WCAG AA. Para un tema escrito a mano, <code>refy_theme_validate</code> hace la revisión.</>,
      site: <><code>refy_theme_extract</code> lee colores, fuentes y radios de un sitio público y arma el tema, con la evidencia de cada elección. Los colores y las fuentes son del dueño del sitio: úsalo como punto de partida.</>,
      playground: <>En el <a href="/playground">Playground</a> ajustas color, fuente y forma en pantalla y exportas el mismo JSON.</>,
      apply: <>El mismo archivo sirve en la web y en el móvil:</> },
  }[locale];
  return {
    label: text.label, group: "guide", description: text.description, sections: text.s,
    body: (<>
      <section id="agente"><h2>{text.s[0][1]}</h2><p>{text.agent}</p></section>
      <section id="site"><h2>{text.s[1][1]}</h2><p>{text.site}</p></section>
      <section id="playground"><h2>{text.s[2][1]}</h2><p>{text.playground}</p><CodeBlock label="acme.json" language="json" code={brandTheme} /></section>
      <section id="aplicar"><h2>{text.s[3][1]}</h2><p>{text.apply}</p><CodeBlock label="Web" language="tsx" code={brandUse} /><CodeBlock label="Mobile" language="tsx" code={brandNative} /></section>
    </>),
  };
}

function nextPage(locale: Locale): DocPage {
  const lang = { pt: "pt-BR", en: "en", es: "es" }[locale];
  const text = {
    pt: { label: "Next.js (App Router)", description: "O refy num app Next.js com App Router: estilos no layout, ThemeProvider envolvendo a árvore e componentes renderizando no servidor.",
      s: [["projeto", "Projeto"], ["layout", "Layout"], ["peso", "Peso da página"]] as Array<[string, string]>,
      layout: <>Importe os estilos uma vez em <code>app/layout.tsx</code>. O <code>ThemeProvider</code> é componente de cliente e pode envolver <code>children</code> no layout, que é Server Component; os filhos continuam renderizando no servidor. Componentes sem estado (Badge, Card, PageHeader, EmptyState) não mandam JavaScript ao navegador.</>,
      weight: <>Sem um destes dois caminhos, importar pelo pacote inteiro leva 269 kB de JavaScript à página (Next 15.5, medido com o Badge). Com <code>optimizePackageImports</code> caiu para 102 kB.</> },
    en: { label: "Next.js (App Router)", description: "refy in a Next.js App Router app: styles in the layout, ThemeProvider around the tree and components rendering on the server.",
      s: [["projeto", "Project"], ["layout", "Layout"], ["peso", "Page weight"]] as Array<[string, string]>,
      layout: <>Import the styles once in <code>app/layout.tsx</code>. <code>ThemeProvider</code> is a client component and can wrap <code>children</code> in the layout, which is a Server Component; the children keep rendering on the server. Stateless components (Badge, Card, PageHeader, EmptyState) send no JavaScript to the browser.</>,
      weight: <>Without one of these two paths, importing from the whole package puts 269 kB of JavaScript on the page (Next 15.5, measured with Badge). With <code>optimizePackageImports</code> it dropped to 102 kB.</> },
    es: { label: "Next.js (App Router)", description: "refy en una app Next.js con App Router: estilos en el layout, ThemeProvider envolviendo el árbol y componentes que renderizan en el servidor.",
      s: [["projeto", "Proyecto"], ["layout", "Layout"], ["peso", "Peso de la página"]] as Array<[string, string]>,
      layout: <>Importa los estilos una vez en <code>app/layout.tsx</code>. <code>ThemeProvider</code> es un componente de cliente y puede envolver <code>children</code> en el layout, que es Server Component; los hijos siguen renderizando en el servidor. Los componentes sin estado (Badge, Card, PageHeader, EmptyState) no envían JavaScript al navegador.</>,
      weight: <>Sin uno de estos dos caminos, importar desde el paquete entero lleva 269 kB de JavaScript a la página (Next 15.5, medido con Badge). Con <code>optimizePackageImports</code> bajó a 102 kB.</> },
  }[locale];
  return {
    label: text.label, group: "guide", description: text.description, sections: text.s,
    body: (<>
      <section id="projeto"><h2>{text.s[0][1]}</h2><CodeBlock label="Terminal" language="bash" code={nextCreate} /></section>
      <section id="layout"><h2>{text.s[1][1]}</h2><p>{text.layout}</p><CodeBlock label="app/layout.tsx" language="tsx" code={nextLayout(lang)} /></section>
      <section id="peso"><h2>{text.s[2][1]}</h2><p>{text.weight}</p><CodeBlock label="next.config.mjs" language="js" code={nextConfig} /><CodeBlock label="page.tsx" language="tsx" code={nextSubpath} /></section>
    </>),
  };
}

function expoPage(locale: Locale): DocPage {
  const t = signInText[locale];
  const text = {
    pt: { label: "React Native com Expo", description: "O refy num app Expo: instalar, envolver o app no RefyProvider, usar o tema da web e montar a primeira tela.",
      s: [["projeto", "Projeto"], ["provider", "Provider e tema"], ["tela", "Primeira tela"], ["navegacao", "Navegação e fontes"]] as Array<[string, string]>,
      provider: <><code>RefyProvider</code> recebe o mesmo JSON de tema da web em <code>theme</code> (sem ele vale o tema do refy) e <code>mode</code> em <code>light</code>, <code>dark</code>, <code>editorial</code> ou <code>system</code>.</>,
      screen: <>A tela de entrada do guia <a href="/docs/tela-de-entrada">Tela de entrada</a>, no celular:</>,
      nav: <>A navegação fica com o roteador do app (Expo Router ou React Navigation). A prop <code>fonts</code> do <code>RefyProvider</code> traduz a fonte do tema para o nome registrado no expo-font; sem ela o sistema usa a fonte padrão.</> },
    en: { label: "React Native with Expo", description: "refy in an Expo app: install, wrap the app in RefyProvider, use the web theme and build the first screen.",
      s: [["projeto", "Project"], ["provider", "Provider and theme"], ["tela", "First screen"], ["navegacao", "Navigation and fonts"]] as Array<[string, string]>,
      provider: <><code>RefyProvider</code> takes the same theme JSON as the web in <code>theme</code> (without it the refy theme applies) and <code>mode</code> as <code>light</code>, <code>dark</code>, <code>editorial</code> or <code>system</code>.</>,
      screen: <>The sign-in screen from the <a href="/docs/tela-de-entrada">Sign-in screen</a> guide, on mobile:</>,
      nav: <>Navigation belongs to the app's router (Expo Router or React Navigation). The <code>fonts</code> prop of <code>RefyProvider</code> maps the theme font to the name registered with expo-font; without it the system falls back to its default font.</> },
    es: { label: "React Native con Expo", description: "refy en una app Expo: instalar, envolver la app en RefyProvider, usar el tema de la web y armar la primera pantalla.",
      s: [["projeto", "Proyecto"], ["provider", "Provider y tema"], ["tela", "Primera pantalla"], ["navegacao", "Navegación y fuentes"]] as Array<[string, string]>,
      provider: <><code>RefyProvider</code> recibe el mismo JSON de tema de la web en <code>theme</code> (sin él vale el tema de refy) y <code>mode</code> como <code>light</code>, <code>dark</code>, <code>editorial</code> o <code>system</code>.</>,
      screen: <>La pantalla de acceso de la guía <a href="/docs/tela-de-entrada">Pantalla de acceso</a>, en el móvil:</>,
      nav: <>La navegación queda con el router de la app (Expo Router o React Navigation). La prop <code>fonts</code> de <code>RefyProvider</code> traduce la fuente del tema al nombre registrado en expo-font; sin ella el sistema usa su fuente por defecto.</> },
  }[locale];
  return {
    label: text.label, group: "guide", description: text.description, sections: text.s,
    body: (<>
      <section id="projeto"><h2>{text.s[0][1]}</h2><CodeBlock label="Terminal" language="bash" code={expoCreate} /></section>
      <section id="provider"><h2>{text.s[1][1]}</h2><p>{text.provider}</p><CodeBlock label="App.tsx" language="tsx" code={brandNative} /></section>
      <section id="tela"><h2>{text.s[2][1]}</h2><p>{text.screen}</p><CodeBlock label="SignIn.tsx" language="tsx" code={signInNative(t)} /></section>
      <section id="navegacao"><h2>{text.s[3][1]}</h2><p>{text.nav}</p></section>
    </>),
  };
}

function builtWithPage(locale: Locale): DocPage {
  const text = {
    pt: { label: "Feito com refy", description: "Produtos e sites que usam o refy, e como pôr o seu na lista.",
      s: [["lista", "Quem usa"], ["adicionar", "Adicione o seu"]] as Array<[string, string]>,
      site: <><strong>refy.design.</strong> Este site: cada página, o Playground, as fichas e os templates são montados com o <code>@refy-design/web</code> e o tema por arquivo. O seletor no topo da home troca o arquivo de tema ao vivo.</>,
      add: <>Usa o refy em algo público? Abra um pull request que acrescente uma linha ao <a href={`${repo}/blob/main/ADOPTERS.md`}>ADOPTERS.md</a>, com o link do produto. Só entra organização em nome da qual você pode falar.</> },
    en: { label: "Built with refy", description: "Products and sites that use refy, and how to add yours to the list.",
      s: [["lista", "Who uses it"], ["adicionar", "Add yours"]] as Array<[string, string]>,
      site: <><strong>refy.design.</strong> This site: every page, the Playground, the component pages and the templates are built with <code>@refy-design/web</code> and the theme file. The switcher at the top of the home page swaps the theme file live.</>,
      add: <>Using refy in something public? Open a pull request that adds one row to <a href={`${repo}/blob/main/ADOPTERS.md`}>ADOPTERS.md</a>, with a link to the product. Only add an organization you can speak for.</> },
    es: { label: "Hecho con refy", description: "Productos y sitios que usan refy, y cómo agregar el tuyo a la lista.",
      s: [["lista", "Quién lo usa"], ["adicionar", "Agrega el tuyo"]] as Array<[string, string]>,
      site: <><strong>refy.design.</strong> Este sitio: cada página, el Playground, las fichas y las plantillas están hechas con <code>@refy-design/web</code> y el tema por archivo. El selector arriba en la portada cambia el archivo de tema en vivo.</>,
      add: <>¿Usas refy en algo público? Abre un pull request que agregue una fila a <a href={`${repo}/blob/main/ADOPTERS.md`}>ADOPTERS.md</a>, con el enlace del producto. Solo entra una organización en cuyo nombre puedes hablar.</> },
  }[locale];
  return {
    label: text.label, group: "ref", description: text.description, sections: text.s,
    body: (<>
      <section id="lista"><h2>{text.s[0][1]}</h2><p>{text.site}</p></section>
      <section id="adicionar"><h2>{text.s[1][1]}</h2><p>{text.add}</p></section>
    </>),
  };
}

export const guidePages: Record<Locale, Record<GuideTopic, DocPage>> = Object.fromEntries(
  (["pt", "en", "es"] as const).map((locale) => [locale, {
    "quando-usar": whenPage(locale), "como-funciona": howPage(locale), "tela-de-entrada": signInPage(locale),
    "tema-da-marca": brandPage(locale), nextjs: nextPage(locale), expo: expoPage(locale), "feito-com-refy": builtWithPage(locale),
  }]),
) as Record<Locale, Record<GuideTopic, DocPage>>;
