// O celular calcula os uniforms do shader de lente como o motor da web: comparados com os que a
// web mandou à GPU (capturados no Chromium, test/fixtures/web-lens-uniforms.json).
import { lensFrame } from "../src/glass/lens-uniforms";
import type { LensKind, Rgb } from "../src/glass/lens-uniforms";
import { newMotion, stepMotion } from "../src/glass/motion";

const web = require("./fixtures/web-lens-uniforms.json") as {
  window: { width: number; height: number };
  dpr: number;
  glass: { scene: string; kind: LensKind; width: number; height: number; corners: number | null; tinted: Rgb | null; surface: Rgb; uniforms: Record<string, number | number[]> }[];
};

describe.each(web.glass.map((g) => [`${g.kind} ${g.scene} ${g.width}x${g.height}${g.tinted ? " tingido" : ""}`, g] as const))("%s", (_name, g) => {
  const { uniforms } = lensFrame({
    kind: g.kind, width: g.width, height: g.height, corners: g.corners === null ? null : [g.corners, g.corners, g.corners, g.corners],
    tinted: g.tinted ?? undefined, surface: g.surface, dark: false, window: web.window, dpr: web.dpr,
  });
  test.each(Object.keys(g.uniforms))("%s igual ao da web", (name) => {
    const want = [g.uniforms[name]].flat();
    const got = [uniforms[name]].flat();
    expect(got).toHaveLength(want.length);
    got.forEach((v, i) => expect(v).toBeCloseTo(want[i], 2));
  });
});

test("a tela do vidro guarda lugar para a sombra e o inchaço do aperto", () => {
  const rest = lensFrame({ kind: "control", width: 117, height: 48, corners: null, surface: [1, 1, 1], dark: false, window: web.window, dpr: 3 });
  const held = lensFrame({ kind: "control", width: 117, height: 48, corners: null, surface: [1, 1, 1], dark: false, window: web.window, dpr: 3, press: 1.15 });
  expect(held.canvas).toEqual(rest.canvas);
  const [hx] = held.uniforms.uHalf as number[];
  const unit = 48 / 120;
  // Inchado, o vidro ainda cabe na tela, com a sombra abaixo dele.
  expect(hx * unit).toBeLessThan(rest.canvas.width / 2);
  expect(rest.canvas.top + rest.canvas.height).toBeGreaterThan(48 + 22 * 1.6 * unit);
});

test("o aperto passa um pouco de 1 e volta: a mola do motor (omega 16, zeta 0,6)", () => {
  const s = newMotion();
  let peak = 0;
  for (let i = 0; i < 60; i++) {
    stepMotion(s, true, 1, 1 / 60);
    peak = Math.max(peak, s.press.x);
  }
  expect(peak).toBeGreaterThan(1.05);
  expect(s.press.x).toBeCloseTo(1, 2);
  let frames = 0;
  while (stepMotion(s, false, 1, 1 / 60) && frames < 600) frames++;
  expect(s.press.x).toBe(0);
  expect(s.glow.x).toBe(0);
  // Solto, o clarão e a luz apagam em menos de 2 s.
  expect(frames).toBeLessThan(120);
});

test("lente do Segmented: os uniforms da web em cada quadro da viagem (glass-lens.tsx)", () => {
  const { segmentLensFrame } = require("../src/glass/lens-uniforms");
  const { draws } = require("./fixtures/web-segment-uniforms.json");
  expect(draws.length).toBeGreaterThan(4);
  for (const u of draws) {
    // O aperto e o tamanho da lente saem da altura inchada (40 unidades vezes o inchaço) e da unidade.
    const p = (u.uHalf[1] / 40 - 1) / 0.35;
    const unit = u.uUnit / 2;
    const m = segmentLensFrame({ width: (2 * u.uHalf[0] * unit) / (1 + 0.12 * p), height: unit * 80, radius: null, color: u.uColor, surface: u.uSurface, dark: false, window: { width: 760, height: 520 }, dpr: 2, press: p }).uniforms;
    for (const k of Object.keys(u)) {
      if (k === "uSurface") continue;
      const a = [u[k]].flat() as number[], b = [m[k]].flat() as number[];
      a.forEach((v, i) => expect(b[i]).toBeCloseTo(v, 2));
    }
  }
});
