// O vidro de Switch, Slider e Checkbox como a web desenha (src/material/GlassSwitch.tsx,
// GlassSlider.tsx, GlassCheckbox.tsx e controls/glass/physics.ts): as mesmas formas em unidades
// de desenho, as mesmas molas e a mesma lente que cresce no toque. Daqui sai, a cada quadro, o
// que o shader dos controles (glass/controls-sksl.ts) recebe. Sem React e sem Skia.
//
// Origem: Liquid Glass UI (MIT, Bilal Abdullah Gürşen, commit 476bd84).

export interface Spring { x: number; v: number }

export function stepSpring(s: Spring, target: number, omega: number, zeta: number, dt: number) {
  const d = s.x - target;
  if (zeta > 0.9995) {
    const b = s.v + omega * d;
    const e = Math.exp(-omega * dt);
    s.x = target + (d + b * dt) * e;
    s.v = (s.v - omega * b * dt) * e;
  } else {
    const wd = omega * Math.sqrt(1 - zeta * zeta);
    const b = (s.v + zeta * omega * d) / wd;
    const e = Math.exp(-zeta * omega * dt);
    const cos = Math.cos(wd * dt);
    const sin = Math.sin(wd * dt);
    const x = (d * cos + b * sin) * e;
    s.x = target + x;
    s.v = e * wd * (b * cos - d * sin) - zeta * omega * x;
  }
  const settled = Math.abs(s.x - target) < 5e-4 * Math.max(1, Math.abs(target)) && Math.abs(s.v) < 0.005;
  if (settled) {
    s.x = target;
    s.v = 0;
  }
  return !settled;
}

export const PRESS = { omega: 16, zeta: 0.6 };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const saturate = (v: number) => Math.max(0, Math.min(1, v));

interface Optics {
  refraction: number; restRefraction: number; bevelWidth: number; cornerRadius: number; magnification: number; dispersion: number;
  blurCenter: number; blurEdge: number; frostBlur: number; rimIntensity: number; topReflection: number; innerShading: number;
  causticStrength: number; shadowOpacity: number; shadowSoftness: number; shadowOffset: number;
}
const SLIDER_OPTICS: Optics = {
  refraction: 37, restRefraction: 6, bevelWidth: 62, cornerRadius: 126, magnification: 0, dispersion: 0.12, blurCenter: 0.35, blurEdge: 2.2,
  frostBlur: 4, rimIntensity: 0.55, topReflection: 0.3, innerShading: 0.1, causticStrength: 0.08, shadowOpacity: 0.12, shadowSoftness: 34, shadowOffset: 22,
};
const scaleOptics = (o: Optics, k: number): Optics => ({ ...o, refraction: o.refraction * k, restRefraction: o.restRefraction * k, bevelWidth: o.bevelWidth * k, shadowSoftness: o.shadowSoftness * k, shadowOffset: o.shadowOffset * k });

/** A lente em unidades de desenho, como LensState da web. */
export interface ControlLens {
  x: number; y: number; hx: number; hy: number; radius: number; bevel: number; refract: number; mag: number; disp: number;
  blurCenter: number; blurEdge: number; frost: number; rim: number; caustic: number; inner: number; topRefl: number;
  shadowOpacity: number; shadowSoftness: number; shadowOffset: number; stretchX: number; stretchY: number; shiftX: number;
  frostCenter?: string; frostEdge?: string;
}

function pressedLens(press: number, rest: { w: number; h: number }, lens: { w: number; h: number }, frostAtRest: number, o: Optics) {
  const p = Math.max(-0.12, Math.min(1.15, press));
  const pc = saturate(press);
  const hx = lerp(rest.w / 2, lens.w / 2, p);
  const hy = lerp(rest.h / 2, lens.h / 2, p);
  const frost = frostAtRest * (1 - pc);
  const clear = 1 - frost;
  return {
    hx, hy,
    radius: Math.min(lerp(rest.h / 2, o.cornerRadius, pc), Math.min(hx, hy) - 1),
    bevel: Math.max(lerp(rest.h * 0.42, o.bevelWidth, pc), 2),
    refract: lerp(o.restRefraction, o.refraction, pc) * lerp(0.06, 1, clear),
    mag: o.magnification * pc,
    disp: o.dispersion * clear,
    blurCenter: lerp(o.blurCenter, o.frostBlur, frost),
    blurEdge: lerp(o.blurEdge, o.frostBlur, frost),
    frost,
    rim: o.rimIntensity * lerp(0.04, 1, clear),
    caustic: o.causticStrength * clear,
    inner: o.innerShading * clear,
    topRefl: o.topReflection * clear,
    shadowOpacity: o.shadowOpacity * lerp(0.55, 1, pc) * clear,
    shadowSoftness: o.shadowSoftness * lerp(0.6, 1, pc),
    shadowOffset: o.shadowOffset * lerp(0.5, 1, pc),
  };
}

/** As cores da web (controls/glass/tokens.ts). */
export const CONTROL_TOKENS = {
  light: { surface: "#dedfe2", track: "#c6c5c9", frostCenter: "#f9fafc", frostEdge: "#e2e4e9", well: [0, 0, 0, 0.055] as const },
  dark: { surface: "#17181c", track: "#34353b", frostCenter: "#2a2c31", frostEdge: "#1c1d21", well: [1, 1, 1, 0.06] as const },
};

/** Um quadro de um controle: onde fica a tela (em pt, a partir do canto do controle), a escala e o que o shader desenha. */
export interface ControlFrame {
  left: number; top: number; width: number; height: number;
  /** pt por unidade de desenho. */
  unit: number;
  lens: ControlLens;
  /** 1 trilho, 2 caixa com marca. */
  scene: 1 | 2;
  /** Trilho: x e y do centro da linha, comprimento e altura. Caixa: x e y do canto, lado e raio. Unidades de desenho. */
  shape: [number, number, number, number];
  /** Trilho: onde o preenchimento acaba (unidades de desenho) e a opacidade dele. Caixa: quanto da cor e da marca. */
  fill: number;
  fillOpacity: number;
}

// Switch (GlassSwitch.tsx)
export const SWITCH = { track: { w: 137, h: 60 }, knob: { w: 81, h: 51 }, margin: { x: 60, top: 50, bottom: 130 }, lensScale: 1.55, refraction: 26, bounce: 0.3, flick: { speed: 0.11, window: 80 } };
const SWITCH_PAD = (SWITCH.track.h - SWITCH.knob.h) / 2;
export const SWITCH_TRAVEL = SWITCH.track.w - SWITCH.knob.w - SWITCH_PAD * 2;

export function switchFrame(height: number, pos: number, press: number): ControlFrame {
  const { track, knob, margin } = SWITCH;
  const unit = height / track.h;
  const k = (knob.h * SWITCH.lensScale) / 120;
  const o = { ...scaleOptics(SLIDER_OPTICS, k), refraction: SWITCH.refraction, cornerRadius: 999 };
  const lens = pressedLens(press, knob, { w: knob.w * SWITCH.lensScale, h: knob.h * SWITCH.lensScale }, 1, o);
  return {
    left: -margin.x * unit, top: -margin.top * unit, width: (track.w + margin.x * 2) * unit, height: (track.h + margin.top + margin.bottom) * unit, unit,
    lens: { ...lens, x: margin.x + SWITCH_PAD + knob.w / 2 + pos * SWITCH_TRAVEL, y: margin.top + track.h / 2, stretchX: 1, stretchY: 1, shiftX: 0, frostCenter: "#ffffff", frostEdge: "#e9ebef" },
    scene: 1, shape: [margin.x, margin.top + track.h / 2, track.w, track.h], fill: margin.x + track.w, fillOpacity: saturate(pos),
  };
}

// Slider (GlassSlider.tsx)
export const SLIDER = { track: 32, lens: { w: 245, h: 120 }, rest: { w: 132, h: 68 }, lead: 22, margin: { x: 80, top: 80, bottom: 220 }, stretch: 3, smoothing: 30, px: 12 };
/** Altura da área do slider de vidro, em pt (GLASS_SLIDER_AREA da web). */
export const SLIDER_AREA = (SLIDER.rest.h * SLIDER.px) / SLIDER.track + 8;

export function sliderFrame(width: number, value: number, press: number, stretch: number): ControlFrame {
  const { margin } = SLIDER;
  const unit = SLIDER.px / SLIDER.track;
  const len = Math.max(width / unit, 1);
  const lens = pressedLens(press, SLIDER.rest, SLIDER.lens, 1, SLIDER_OPTICS);
  const pc = saturate(press);
  const inset = lens.hx * (1 - 0.44 * pc);
  const x = Math.min(len - inset, Math.max(inset, value * len - SLIDER.lead * pc));
  return {
    left: -margin.x * unit, top: SLIDER_AREA / 2 - margin.top * unit, width: width + margin.x * 2 * unit, height: (margin.top + margin.bottom) * unit, unit,
    lens: { ...lens, x: margin.x + x, y: margin.top, stretchX: 1 + Math.abs(stretch), stretchY: 1 - Math.abs(stretch) * 0.45, shiftX: stretch * -60, frostCenter: "#ffffff", frostEdge: "#e9ebef" },
    scene: 1, shape: [margin.x, margin.top, len, SLIDER.track], fill: margin.x + value * len, fillOpacity: 1,
  };
}

// Checkbox (GlassCheckbox.tsx)
export const CHECKBOX = { box: 100, margin: { x: 40, top: 40, bottom: 120 }, cap: 1.2, restBend: 0.55, swell: 1.18, radius: 30, px: 22 };

export function checkboxFrame(box: number, fill: number, press: number): ControlFrame {
  const { margin, cap, swell, radius } = CHECKBOX;
  const unit = box / CHECKBOX.box;
  const scaled = scaleOptics(SLIDER_OPTICS, (CHECKBOX.box * cap * swell) / 120);
  const o = { ...scaled, restRefraction: scaled.refraction * CHECKBOX.restBend, cornerRadius: radius * cap * swell };
  const lens = pressedLens(press, { w: CHECKBOX.box * cap, h: CHECKBOX.box * cap }, { w: CHECKBOX.box * cap * swell, h: CHECKBOX.box * cap * swell }, 0, o);
  lens.radius = radius * (lens.hy / (CHECKBOX.box / 2));
  return {
    left: -margin.x * unit, top: -margin.top * unit, width: (CHECKBOX.box + margin.x * 2) * unit, height: (CHECKBOX.box + margin.top + margin.bottom) * unit, unit,
    lens: { ...lens, x: margin.x + CHECKBOX.box / 2, y: margin.top + CHECKBOX.box / 2, stretchX: 1, stretchY: 1, shiftX: 0 },
    scene: 2, shape: [margin.x, margin.top, CHECKBOX.box, radius], fill: saturate(fill), fillOpacity: 1,
  };
}

/** A luz do dedo dos controles (pointerLight em runtime.ts): onde, a partir do centro da lente, em pt, e quanto (mola). */
export interface ControlLight { x: number; y: number; amount: number }

type Rgb = [number, number, number];
const hex = (c: string): Rgb => {
  const h = c.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h.slice(0, 6), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** Os uniforms do shader dos controles para um quadro (o que runtime.ts põe no bloco Lens). */
export function controlUniforms(f: ControlFrame, o: { dpr: number; dark: boolean; accent: string; light?: ControlLight | null }) {
  const tokens = o.dark ? CONTROL_TOKENS.dark : CONTROL_TOKENS.light;
  const l = f.lens;
  const shine = o.light ? saturate(o.light.amount) : 0;
  const span = Math.min(180, Math.max(36, 0.9 * 2 * Math.max(l.hx * l.stretchX, l.hy * l.stretchY) * f.unit));
  const strength = o.dark ? 0.16 : 0.3;
  const accent = hex(o.accent);
  return {
    uSize: [f.width * o.dpr, f.height * o.dpr],
    uDpr: o.dpr,
    uUnit: f.unit * o.dpr,
    uCenter: [l.x, l.y],
    uStretch: [l.stretchX, l.stretchY],
    uHalf: [Math.max(l.hx, 0.5), Math.max(l.hy, 0.5)],
    uRadius: Math.max(0, Math.min(l.radius, Math.min(l.hx, l.hy) - 0.5)),
    uBevel: Math.max(l.bevel, 1),
    uRefract: l.refract,
    uShift: [l.shiftX, 0],
    uMag: l.mag,
    uDisp: l.disp,
    uBlurC: l.blurCenter,
    uBlurE: l.blurEdge,
    uBlurShift: Math.log2(Math.max((f.unit * o.dpr) / 2.27, 1e-3)),
    uSurface: hex(tokens.surface),
    uTopRefl: l.topRefl,
    uFrostCenter: hex(l.frostCenter ?? tokens.frostCenter),
    uFrostEdge: hex(l.frostEdge ?? tokens.frostEdge),
    uFrost: l.frost,
    uInner: l.inner,
    uLightDir: [0, -1],
    uLightMix: 0,
    uDevicePx: 1 / (f.unit * o.dpr),
    uRim: l.rim,
    uCaustic: l.caustic,
    uLight: shine > 0 && o.light ? [o.light.x / f.unit, o.light.y / f.unit, span / f.unit, shine * strength] : [0, 0, 1, 0],
    uLensOn: 1,
    uShSoft: l.shadowSoftness,
    uShOff: l.shadowOffset,
    uShOp: l.shadowOpacity,
    uScene: f.scene,
    uShape: f.shape,
    uTrackColor: f.scene === 1 ? [...hex(tokens.track), 1] : [...tokens.well],
    uAccent: [...accent, f.scene === 1 ? f.fillOpacity : 1],
    uFill: f.fill,
  };
}

/** A mola da luz do dedo (LIGHT do motor): sobe em 0,24 s com um pouco de balanço e apaga em 0,42 s. */
export function stepLight(light: Spring, held: boolean, dt: number) {
  return held
    ? stepSpring(light, 1, (2 * Math.PI) / 0.24, 0.8, dt)
    : stepSpring(light, 0, (2 * Math.PI) / 0.42, 1, dt);
}

/** O centro da lente na tela do controle, em pt a partir do canto do controle. */
export function lensCenter(f: ControlFrame) {
  return { x: f.left + f.lens.x * f.unit, y: f.top + f.lens.y * f.unit };
}
