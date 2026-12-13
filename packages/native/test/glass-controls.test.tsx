// Switch, Slider e Checkbox de vidro: as telas têm o tamanho das da web (medidas no Chromium com o
// tema vidro: switch de 28, slider de 300, checkbox de 22), e com o renderizador dos controles
// ligado o componente entrega a ele o quadro animado no lugar do trilho e do botão nativos.
import { act, create } from "react-test-renderer";
import { checkboxFrame, controlUniforms, sliderFrame, switchFrame } from "../src/glassControls";

test("as telas dos controles medem o mesmo que na web", () => {
  const sw = switchFrame(28, 1, 0);
  expect(sw.width).toBeCloseTo(119.93, 1);
  expect(sw.height).toBeCloseTo(112, 1);
  const sl = sliderFrame(300, 0.4, 0, 0);
  expect(sl.width).toBeCloseTo(360, 1);
  expect(sl.height).toBeCloseTo(112.5, 1);
  const cb = checkboxFrame(22, 1, 0);
  expect(cb.width).toBeCloseTo(39.6, 1);
  expect(cb.height).toBeCloseTo(57.2, 1);
});

test("segurada, a lente do switch cresce 1,55 vez e fica clara", () => {
  const rest = switchFrame(28, 0, 0).lens;
  const held = switchFrame(28, 0, 1).lens;
  expect(rest.frost).toBe(1);
  expect(held.frost).toBe(0);
  expect(held.hy / rest.hy).toBeCloseTo(1.55, 2);
  const u = controlUniforms(switchFrame(28, 0, 1), { dpr: 3, dark: false, accent: "#1b6fd8" });
  expect(u.uShOp).toBeGreaterThan(0);
});

test("com o renderizador dos controles, o switch entrega o quadro e a lente assenta do outro lado", async () => {
  global.requestAnimationFrame = ((fn: (t: number) => void) => setTimeout(() => fn(Date.now()), 16)) as never;
  global.cancelAnimationFrame = ((id: number) => clearTimeout(id)) as never;
  const { RefyProvider, Switch, registerGlassRenderer } = require("../src");
  const vidro = require("../../../src/themes/vidro.json");
  const frames: number[] = [];
  const Control = ({ frame }: { frame: { lens: { x: number } } }) => { frames.push(frame.lens.x); return null; };
  let off!: () => void;
  act(() => { off = registerGlassRenderer(() => null, Control as never); });
  let tree!: ReturnType<typeof create>;
  await act(async () => { tree = create(<RefyProvider theme={vidro}><Switch label="Avisos" /></RefyProvider>); });
  const start = frames[frames.length - 1];
  const sw = tree.root.findAll((n) => n.props.accessibilityRole === "switch")[0];
  await act(async () => { sw.props.onPress({}); });
  await act(async () => { await new Promise((r) => setTimeout(r, 700)); });
  const end = frames[frames.length - 1];
  // Saiu de desligado (lente em 105 unidades) e assentou em ligado (105 + 47 de curso).
  expect(start).toBeCloseTo(105, 3);
  expect(end).toBeCloseTo(152, 1);
  act(() => off());
  await act(async () => { tree.unmount(); });
});
