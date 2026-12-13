// O ponto de entrada "@refy-design/mobile/glass" com um Skia de mentira: o que importa aqui é a
// ligação (foto, pirâmide desfocada, registro e uniformes). O SkSL é compilado e desenhado de
// verdade no CanvasKit pela prova em docs/evidence (o Skia não roda no Jest).
import { act, create } from "react-test-renderer";
import { Text } from "react-native";

jest.mock("@shopify/react-native-skia", () => {
  const React = require("react");
  const image = (w: number, h: number) => ({ width: () => w, height: () => h });
  const surface = (w: number, h: number) => ({ getCanvas: () => ({ drawImageRect: () => undefined, clear: () => undefined, scale: () => undefined, drawRRect: () => undefined, drawText: () => undefined }), flush: () => undefined, makeImageSnapshot: () => image(w, h) });
  return {
    TileMode: { Clamp: 0 },
    Skia: {
      RuntimeEffect: { Make: (src: string) => ({ src }) },
      Color: () => new Float32Array([1, 1, 1, 1]),
      Paint: () => ({ setImageFilter: () => undefined, setColor: () => undefined, setAntiAlias: () => undefined }),
      RRectXY: (rect: unknown, rx: number, ry: number) => ({ rect, rx, ry }),
      XYWHRect: (x: number, y: number, width: number, height: number) => ({ x, y, width, height }),
      Surface: { Make: surface },
      ImageFilter: { MakeBlur: () => ({}) },
    },
    makeImageFromView: async () => image(780, 1688),
    matchFont: () => ({ measureText: (t: string) => ({ x: 0, y: 0, width: t.length * 7, height: 14 }), getMetrics: () => ({ ascent: -11, descent: 3, leading: 0 }) }),
    Canvas: ({ children }: { children: unknown }) => React.createElement("SkiaCanvas", null, children),
    Fill: ({ children, color }: { children: unknown; color?: string }) => React.createElement("SkiaFill", { color }, children),
    Image: (p: Record<string, unknown>) => React.createElement("SkiaImage", p),
    Shader: ({ children, uniforms }: { children: unknown; uniforms: Record<string, unknown> }) => React.createElement("SkiaShader", { uniforms }, children),
    ImageShader: () => React.createElement("SkiaImageShader"),
    ColorShader: ({ color }: { color: string }) => React.createElement("SkiaColorShader", { color }),
  };
}, { virtual: true });

beforeAll(() => {
  const rn = require("react-native");
  rn.View.prototype.measureInWindow = function (cb: (x: number, y: number, w: number, h: number) => void) { cb(0, 0, 390, 844); };
  global.requestAnimationFrame = ((fn: (now: number) => void) => setTimeout(() => fn(performance.now()), 0)) as never;
});

test("GlassBackdrop fotografa a tela, liga o Skia no vidro e desliga ao sair", async () => {
  const { RefyProvider, Button } = require("../src");
  const { GlassBackdrop } = require("../src/glass");
  const vidro = require("../../../src/themes/vidro.json");
  let tree!: ReturnType<typeof create>;
  await act(async () => {
    tree = create(<RefyProvider theme={vidro}><GlassBackdrop><Text>Fundo</Text><Button>Salvar</Button></GlassBackdrop></RefyProvider>);
  });
  // onLayout não dispara no renderizador de teste: a foto sai pelo primeiro layout simulado.
  const scene = tree.root.findAll((n) => typeof n.type === "string" && typeof n.props.onLayout === "function")[0];
  // Até a cópia da tela cobrir a cena, o vidro segue fosco: o Skia não liga ao montar (rodada 29).
  expect(tree.root.findAll((n) => n.type === ("SkiaShader" as never)).length).toBe(0);
  // Cópia, seis quadros, foto, 200 ms com a cópia e o empurrão nativo de 500 ms depois dela.
  await act(async () => { scene.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 844 } } }); await new Promise((r) => setTimeout(r, 1000)); });
  // O act só desenha ao sair: o vidro que o Skia acabou de montar mede no quadro seguinte, e o empurrão nativo da capa (500 ms) termina.
  await act(async () => { await new Promise((r) => setTimeout(r, 600)); });
  const shaders = tree.root.findAll((n) => n.type === ("SkiaShader" as never));
  expect(shaders.length).toBe(1);
  const u = shaders[0].props.uniforms;
  // Foto de 780 px para 390 pt: 2 px por pt; o PixelRatio do teste também é 2.
  expect(u.uBackScale).toBe(1);
  expect(u.uTextured).toBe(1);
  // A foto e as três cópias desfocadas.
  expect(tree.root.findAll((n) => n.type === ("SkiaImageShader" as never)).length).toBe(4);
  await act(async () => { tree.unmount(); });
  await act(async () => { tree = create(<RefyProvider theme={vidro}><Button>Salvar</Button></RefyProvider>); });
  expect(tree.root.findAll((n) => n.type === ("SkiaShader" as never)).length).toBe(0);
});

test("sem GlassBackdrop o renderizador lê a cor da página no lugar da foto", async () => {
  const { RefyProvider, Button, registerGlassRenderer } = require("../src");
  const { SkiaGlass } = require("../src/glass");
  const vidro = require("../../../src/themes/vidro.json");
  let off!: () => void;
  act(() => { off = registerGlassRenderer(SkiaGlass); });
  let tree!: ReturnType<typeof create>;
  await act(async () => { tree = create(<RefyProvider theme={vidro}><Button>Salvar</Button></RefyProvider>); });
  const host = tree.root.findAll((n) => typeof n.type === "string" && typeof n.props.onLayout === "function" && n.props.collapsable === false)[0];
  await act(async () => { host.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 120, height: 44 } } }); });
  expect(tree.root.findAll((n) => n.type === ("SkiaShader" as never)).length).toBe(1);
  expect(tree.root.findAll((n) => n.type === ("SkiaImageShader" as never)).length).toBe(0);
  expect(tree.root.findAll((n) => n.type === ("SkiaColorShader" as never)).length).toBe(4);
  act(() => off());
});

test("raio de pílula do tema (9999) vira a metade menor da caixa", () => {
  const { corners } = require("../src/glass");
  expect(corners(9999, 160, 52)).toEqual([26, 26, 26, 26]);
  expect(corners([18, 18, 0, 0], 300, 60)).toEqual([18, 18, 0, 0]);
});

test("botão primário com Skia fica da cor dele, sem a página por trás", async () => {
  const { RefyProvider, Button, registerGlassRenderer } = require("../src");
  const { SkiaGlass } = require("../src/glass");
  const vidro = require("../../../src/themes/vidro.json");
  let off!: () => void;
  act(() => { off = registerGlassRenderer(SkiaGlass); });
  let tree!: ReturnType<typeof create>;
  await act(async () => { tree = create(<RefyProvider theme={vidro}><Button variant="primary">Copiar link</Button></RefyProvider>); });
  const host = tree.root.findAll((n) => typeof n.type === "string" && typeof n.props.onLayout === "function" && n.props.collapsable === false)[0];
  await act(async () => { host.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 120, height: 44 } } }); });
  const u = tree.root.findAll((n) => n.type === ("SkiaShader" as never))[0].props.uniforms;
  // Tingido como na web: sem refração, a cor do botão.
  expect(u.uTextured).toBe(0);
  expect(u.uFrost).toBe(0);
  act(() => off());
});

test("botão dentro de cartão de vidro não lê a foto da tela", async () => {
  const { RefyProvider, Button, Card } = require("../src");
  const { GlassBackdrop } = require("../src/glass");
  const vidro = require("../../../src/themes/vidro.json");
  let tree!: ReturnType<typeof create>;
  await act(async () => { tree = create(<RefyProvider theme={vidro}><GlassBackdrop><Button>Fora</Button><Card><Button>Dentro</Button></Card></GlassBackdrop></RefyProvider>); });
  const scene = tree.root.findAll((n) => typeof n.type === "string" && typeof n.props.onLayout === "function")[0];
  // Até a cópia da tela cobrir a cena, o vidro segue fosco: o Skia não liga ao montar (rodada 29).
  expect(tree.root.findAll((n) => n.type === ("SkiaShader" as never)).length).toBe(0);
  // Cópia, seis quadros, foto, 200 ms com a cópia e o empurrão nativo de 500 ms depois dela.
  await act(async () => { scene.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 844 } } }); await new Promise((r) => setTimeout(r, 1000)); });
  for (const host of tree.root.findAll((n) => typeof n.type === "string" && n.props.collapsable === false && typeof n.props.onLayout === "function" && n !== scene)) {
    await act(async () => { host.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 120, height: 44 } } }); });
  }
  // O cartão entra liso, como o primeiro quadro da web, e vira vidro logo depois.
  const solid = () => tree.root.findAll((n) => typeof n.type === "string" && n.props.collapsable === false && [n.props.style].flat(3).some((s: { backgroundColor?: string } | undefined) => !!s?.backgroundColor && s.backgroundColor !== "transparent")).length;
  expect(solid()).toBe(1);
  await act(async () => { await new Promise((r) => setTimeout(r, 120)); });
  expect(solid()).toBe(0);
  const shaders = tree.root.findAll((n) => n.type === ("SkiaShader" as never));
  // Fora (com foto), cartão (com foto), Dentro (a cor do cartão no lugar da foto).
  expect(shaders.map((s) => s.findAll((n) => n.type === ("SkiaImageShader" as never)).length)).toEqual([4, 4, 0]);
  await act(async () => { tree.unmount(); });
});

test("Segmented parado é o destaque liso por baixo dos rótulos; a lente não desenha (glass-lens.tsx)", async () => {
  const { RefyProvider, Segmented, registerGlassRenderer } = require("../src");
  const { SkiaGlass } = require("../src/glass");
  const vidro = require("../../../src/themes/vidro.json");
  let off!: () => void;
  act(() => { off = registerGlassRenderer(SkiaGlass); });
  let tree!: ReturnType<typeof create>;
  const options = [{ value: "lista", label: "Lista" }, { value: "grade", label: "Grade" }];
  await act(async () => { tree = create(<RefyProvider theme={vidro}><Segmented options={options} defaultValue="lista" /></RefyProvider>); });
  const radios = tree.root.findAll((n) => typeof n.type === "string" && n.props.accessibilityRole === "radio" && typeof n.props.onLayout === "function");
  await act(async () => {
    radios[0].props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 60, height: 28 } } });
    radios[1].props.onLayout({ nativeEvent: { layout: { x: 62, y: 0, width: 60, height: 28 } } });
  });
  for (const host of tree.root.findAll((n) => typeof n.type === "string" && typeof n.props.onLayout === "function" && n.props.collapsable === false)) {
    await act(async () => { host.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 60, height: 28 } } }); });
  }
  expect(tree.root.findAll((n) => n.type === ("SkiaShader" as never)).length).toBe(0);
  const flat = tree.root.findAll((n) => typeof n.type === "string" && n.props.collapsable === false && [n.props.style].flat(3).some((s: { backgroundColor?: string } | undefined) => !!s?.backgroundColor && s.backgroundColor !== "transparent"));
  expect(flat.length).toBe(1);
  await act(async () => { tree.unmount(); });
  act(() => off());
});

test("Segmented andando: a lente dobra o trilho e os rótulos redesenhados, não a foto (paintOptions)", async () => {
  // Relógio de mentira: cada quadro anda 16 ms, com a máquina carregada ou não.
  const realRaf = global.requestAnimationFrame;
  let clock = 0;
  let queue: ((now: number) => void)[] = [];
  global.requestAnimationFrame = ((fn: (now: number) => void) => { queue.push(fn); return queue.length; }) as never;
  const tick = async (frames: number) => {
    for (let i = 0; i < frames; i++) {
      const run = queue; queue = []; clock += 16;
      await act(async () => { run.forEach((fn) => fn(clock)); });
    }
  };
  const { RefyProvider, Segmented, registerGlassRenderer } = require("../src");
  const { SkiaGlass } = require("../src/glass");
  const vidro = require("../../../src/themes/vidro.json");
  let off!: () => void;
  act(() => { off = registerGlassRenderer(SkiaGlass); });
  const options = [{ value: "lista", label: "Lista" }, { value: "grade", label: "Grade" }];
  const el = (v: string) => <RefyProvider theme={vidro}><Segmented options={options} value={v} /></RefyProvider>;
  let tree!: ReturnType<typeof create>;
  await act(async () => { tree = create(el("lista")); });
  const radios = tree.root.findAll((n) => typeof n.type === "string" && n.props.accessibilityRole === "radio" && typeof n.props.onLayout === "function");
  await act(async () => {
    radios[0].props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 60, height: 32 } } });
    radios[1].props.onLayout({ nativeEvent: { layout: { x: 64, y: 0, width: 60, height: 32 } } });
  });
  await act(async () => { tree.update(el("grade")); });
  for (const host of tree.root.findAll((n) => typeof n.type === "string" && n.props.collapsable === false && n.props.accessibilityRole !== "radio" && typeof n.props.onLayout === "function")) {
    await act(async () => { host.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 60, height: 32 } } }); });
  }
  // Seis quadros (100 ms): a lente já abriu e ainda anda.
  await tick(6);
  for (const host of tree.root.findAll((n) => typeof n.type === "string" && n.props.collapsable === false && n.props.accessibilityRole !== "radio" && typeof n.props.onLayout === "function")) {
    await act(async () => { host.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 60, height: 32 } } }); });
  }
  const shader = tree.root.findAll((n) => n.type === ("SkiaShader" as never))[0];
  expect(shader).toBeDefined();
  expect(shader.props.uniforms.uBackScale).toBe(1);
  expect(shader.findAll((n) => n.type === ("SkiaImageShader" as never)).length).toBe(4);
  // Chegou: a mesma tela do Skia desenha um quadro vazio (no iPhone, escondida por opacidade, ela
  // seguia mostrando a pílula cinza do último quadro), e o destaque liso volta.
  await tick(120);
  expect(tree.root.findAll((n) => n.type === ("SkiaShader" as never)).length).toBe(0);
  const fills = tree.root.findAll((n) => n.type === ("SkiaFill" as never));
  expect(fills.length).toBe(1);
  expect(fills[0].props.color).toBe("transparent");
  await act(async () => { tree.unmount(); });
  act(() => off());
  global.requestAnimationFrame = realRaf;
});
