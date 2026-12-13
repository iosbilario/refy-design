// Os valores que o shader de lente (lens-sksl.ts) recebe, calculados como o motor da web calcula
// para cada vidro do refy: as óticas de src/material/Glass.tsx (CARD_OPTICS, FIELD_OPTICS,
// PANE_OPTICS e o botão sem óticas próprias), a lente de glass-layer.tsx (swell, bisel, sombra e
// refração que mudam com o aperto) e os uniforms de engine.ts (draw). Tudo em unidades de desenho:
// a altura de repouso do vidro vale 120 (DESIGN_HEIGHT), e uUnit diz quantos pixels do aparelho
// cabem numa unidade.
//
// Sem React e sem Skia: o mesmo cálculo roda no teste em node, que compara com os uniforms
// capturados da web.
//
// Origem: Liquid Glass UI (MIT, Bilal Abdullah Gürşen, commit 476bd84).

export type Rgb = [number, number, number];
export type LensKind = "control" | "surface" | "field" | "pane" | "toast" | "tile";

/** O subconjunto de GlassOptics da web (glass-layer.tsx) que os vidros do refy usam. */
export interface LensOptics {
  bendMode?: "radial";
  borderColor?: Rgb;
  borderAlpha?: number;
  borderWidth?: number;
  outlineColor?: Rgb;
  outlineAlpha?: number;
  outlineWidth?: number;
  frostMix?: number;
  frostEdge?: number;
  saturation?: number;
  refraction?: number;
  bendDepth?: number;
  bendCurve?: number;
  dispersion?: number;
  magnify?: number;
  light?: number;
  shadow?: number;
  shadowSoftness?: number;
  shadowOffset?: number;
  inner?: number;
  reflection?: number;
  caustic?: number;
  rim?: number;
  mirror?: number;
  tint?: number;
  tintColor?: Rgb;
  dark?: Partial<LensOptics>;
}

const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [1, 1, 1];

// src/material/Glass.tsx
const CARD: LensOptics = {
  bendMode: "radial", borderColor: BLACK, borderAlpha: 0, borderWidth: 0.95, outlineColor: BLACK, outlineAlpha: 0, outlineWidth: 0.1,
  frostMix: 1, frostEdge: 1, saturation: 1.5, refraction: 1, bendDepth: 0.7, bendCurve: 12, dispersion: 0, magnify: 0, light: 0, shadow: 0,
  dark: { tintColor: [0x28 / 255, 0x28 / 255, 0x28 / 255], tint: 0.62, borderColor: WHITE, borderAlpha: 0.45, outlineColor: BLACK, outlineAlpha: 0.17 },
};
const FIELD: LensOptics = {
  outlineColor: BLACK, outlineAlpha: 0.13, outlineWidth: 0.85, inner: 0.25, reflection: 0.25, caustic: 0.25,
  rim: 0.75, mirror: 0.25, saturation: 2, shadow: 1.74, shadowSoftness: 4.17, shadowOffset: 1.82,
};
const PANE: LensOptics = {
  ...CARD,
  borderColor: BLACK, borderAlpha: 0.08, borderWidth: 0.3, frostMix: 0.89, frostEdge: 1.15, bendDepth: 0.7, bendCurve: 12,
  dark: { tintColor: BLACK, borderColor: WHITE, borderAlpha: 0.79 },
};

/** Cada vidro do refy: as óticas, a tinta, o fosco em px e se incha no toque (GlassFill da web). */
export const LENS_KINDS: Record<LensKind, { optics: LensOptics | undefined; tint: number; blur: number; swell: boolean }> = {
  control: { optics: undefined, tint: 0.6, blur: 0, swell: true },
  surface: { optics: CARD, tint: 0.85, blur: 3, swell: false },
  field: { optics: FIELD, tint: 0.74, blur: 3.5, swell: false },
  pane: { optics: PANE, tint: 0.6, blur: 10.25, swell: false },
  toast: { optics: PANE, tint: 0.6, blur: 10.25, swell: false },
  tile: { optics: PANE, tint: 0.6, blur: 10.25, swell: false },
};

// engine.ts
const DESIGN_HEIGHT = 120;
const MIRROR = { line: 1, band: 0.7, depth: 0.58, fall: 1, soft: 1, gain: 1.8, dim: 0.65, under: 0.08, underFull: 0.24, reach: 0.55, reachMin: 24, reachMax: 96, near: 0.25, mid: 0.35, far: 0.4, bounce: 0.6, tint: 1 };
export const LIGHT = { strength: 0.3, strengthDark: 0.16, press: 1, size: 0.9, sizeMin: 36, sizeMax: 180, rise: 0.24, riseBounce: 0.2, fade: 0.42 };
export const GLOW = { amount: 3.55, stack: 3, reach: 1.65, spread: 3, hold: 0.2, riseSpeed: 60, fadeSpeed: 5.5, spreadSpeed: 5 };
export const GLOW_SMALL = { ...GLOW, reach: 0.7, spread: 0.7, riseSpeed: 24 };
// glass-layer.tsx
const PRESS_SCALE = 1.08;
const MAX_GROW_PX = 6;

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const luma = (c: Rgb) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

export interface LensInput {
  kind: LensKind;
  /** Tamanho do vidro em repouso, em pt. */
  width: number;
  height: number;
  /** Raio de cada canto em pt [sup. esq., sup. dir., inf. dir., inf. esq.]; null é pílula. */
  corners: [number, number, number, number] | null;
  /** Cor do vidro tingido (primário); sem ela, vidro limpo. */
  tinted?: Rgb;
  /** Cor da página por trás: o espelho da borda mostra o que difere dela, e a luz do dedo é mais fraca na escura. */
  surface: Rgb;
  /** Tema escuro: óticas `dark` e tinta preta (na web, --glass-tint segue o tema). */
  dark: boolean;
  /** Janela, em pt: a dobra radial é uma fração dela. */
  window: { width: number; height: number };
  /** Pixels do aparelho por pt. */
  dpr: number;
  /** Aperto, a mola de 0 a 1 (passa um pouco de 1 no balanço). */
  press?: number;
  /** Luz do dedo (LIGHT): onde, a partir do centro, em pt, e quanto (a mola de 0 a 1). */
  light?: { x: number; y: number; amount: number } | null;
  /** Clarão do toque (GLOW): onde, a partir do centro, em pt, quanto (mola) e quanto já se espalhou (0 a 1). */
  glow?: { x: number; y: number; amount: number; spread: number } | null;
}

export interface LensFrame {
  /** Onde a tela do Skia fica em relação ao vidro, em pt: cabe o vidro inchado e a sombra. */
  canvas: { left: number; top: number; width: number; height: number };
  uniforms: Record<string, number | number[]>;
}

/** Os uniforms de um quadro, menos os da foto (uBackOrigin, uBackScale), que dependem de onde o vidro está na tela. */
export function lensFrame(input: LensInput): LensFrame {
  const { kind, width: w, height: h, dpr } = input;
  const spec = LENS_KINDS[kind];
  const base = spec.optics ?? {};
  const o: LensOptics = input.dark ? { ...base, ...base.dark } : base;
  const clear = !input.tinted;
  const p = spec.swell ? clamp(input.press ?? 0, -0.12, 1.15) : 0;
  const pc = clamp(p);
  const k = lerp(1, Math.min(PRESS_SCALE, 1 + (2 * MAX_GROW_PX) / Math.max(w, 1)), p);
  const unit = Math.max(1, h) / DESIGN_HEIGHT;
  const hx = (w / 2) * k;
  const hy = (h / 2) * k;
  const pill = input.corners === null;
  const each = input.corners ? input.corners.map((r) => r * (hy / (h / 2))) : null;
  const radius = pill ? 999 : Math.max(...(each as number[]));
  const strength = Math.max(clamp(o.light ?? 1, 0, 3), 1e-4);
  const bevelRaw = lerp(DESIGN_HEIGHT * 0.42, 62, pc);
  const bevel = (pill ? bevelRaw : Math.min(bevelRaw, (Math.min(...(each as number[])) / unit) * 1.2));
  const band = pill ? 0 : bevelRaw * 0.35 * Math.max(0.05, o.bendDepth ?? 1);
  const shadow = (0.12 * lerp(0.55, 1, pc) * Math.max(0, o.shadow ?? 1)) / strength;
  const soft = 34 * lerp(0.6, 1, pc) * Math.max(0.05, o.shadowSoftness ?? 1);
  const off = 22 * lerp(0.5, 1, pc) * Math.max(0, o.shadowOffset ?? 1);

  // Cor: o limpo tinge pela tinta (branca na página clara, preta na escura); o tingido pela própria cor.
  const tc: Rgb = o.tintColor ?? (input.dark ? BLACK : WHITE);
  const color: Rgb = input.tinted ?? tc;
  const line = o.borderColor && (o.borderAlpha ?? 0) > 0 ? o.borderColor : null;
  const outlined = clear && o.outlineColor && (o.outlineAlpha ?? 0) > 0 ? Math.max(0, o.outlineWidth ?? 1) : 0;

  // Refração (só no limpo).
  const frost = clear ? clamp(o.tint ?? spec.tint) : 0;
  const clearShare = clear ? clamp((1 - frost) / 0.4) : 0;
  const mirror = strength * Math.max(0, o.mirror ?? 1) * clearShare;
  const reached = clear ? clamp(h * MIRROR.reach, MIRROR.reachMin, MIRROR.reachMax) : 0;
  const deep = (MIRROR.depth * Math.max(1, Math.min(hx, hy, reached || Infinity))) / unit;
  const radial = clear && o.bendMode === "radial" ? 0.065 * Math.max(0, o.refraction ?? 1) : 0;

  // A tela: o vidro e a sombra, como shownOf (engine.ts), com folga de 3 px do aparelho. Vidro que
  // incha guarda o lugar do inchaço e da sombra do aperto inteiro: a tela não muda de tamanho no toque.
  const dx = hx / unit, dy = hy / unit;
  const kMax = spec.swell ? 1 + (Math.min(PRESS_SCALE, 1 + (2 * MAX_GROW_PX) / Math.max(w, 1)) - 1) * 1.15 : 1;
  const pcMax = spec.swell ? 1 : pc;
  const softMax = 34 * lerp(0.6, 1, pcMax) * Math.max(0.05, o.shadowSoftness ?? 1);
  const offMax = 22 * lerp(0.5, 1, pcMax) * Math.max(0, o.shadowOffset ?? 1);
  const rx = (w / 2 / unit) * Math.max(kMax, 1), ry = (h / 2 / unit) * Math.max(kMax, 1);
  let side = rx, up = ry, down = ry;
  if (shadow * strength > 0) {
    side = rx + 1.5 * softMax;
    up = ry + Math.max(0, softMax - offMax, 1.5 * softMax - 1.6 * offMax);
    down = ry + Math.max(0, softMax + offMax, 1.5 * softMax + 1.6 * offMax);
  }
  const pad = 3 / dpr;
  const left = Math.ceil(side * unit + pad);
  const top = Math.ceil(up * unit + pad);
  const bottom = Math.ceil(down * unit + pad);
  const canvas = { left: w / 2 - left, top: h / 2 - top, width: 2 * left, height: top + bottom };

  const cornerUnits = (r: number) => Math.max(0, Math.min(r, hx - 0.5, hy - 0.5) / unit);
  const corners = each ? each.map(cornerUnits) : [radius, radius, radius, radius].map(cornerUnits);
  const fieldCorner = (c: number) => Math.min(Math.max(c, band), Math.max(0, (Math.min(hx, hy) - 0.5) / unit));

  // Luz do dedo e clarão, como shineOf e flashOf (engine.ts).
  const lit = input.light && input.light.amount > 0 ? input.light : null;
  const span = clamp(LIGHT.size * 2 * Math.max(hx, hy), LIGHT.sizeMin, LIGHT.sizeMax);
  const white = lit ? lit.amount * clamp(lerp(LIGHT.strengthDark, LIGHT.strength, smooth(0.25, 0.6, luma(input.surface)))) : 0;
  const g = input.glow && input.glow.amount > 0.004 ? input.glow : null;
  const small = 1 - smooth(2, 2.4, w / Math.max(h, 1));
  const tune = { reach: lerp(GLOW.reach, GLOW_SMALL.reach, small), spread: lerp(GLOW.spread, GLOW_SMALL.spread, small) };
  const glowR = g ? h * (tune.reach + tune.spread * clamp(g.spread)) : 0;

  const u: Record<string, number | number[]> = {
    uDpr: dpr,
    uSize: [canvas.width * dpr, canvas.height * dpr],
    uCenter: [(w / 2 - canvas.left) / unit, (h / 2 - canvas.top) / unit],
    uHalf: [Math.max(dx, 0.5), Math.max(dy, 0.5)],
    uLightDir: [0, -1],
    uUnit: unit * dpr,
    uDevicePx: 1 / (unit * dpr),
    uBevel: Math.max(bevel, 2),
    uBand: band,
    uCorners: corners,
    uFieldCorners: corners.map(fieldCorner),
    uRim: 0.55 * strength * (o.rim ?? 1),
    uCaustic: 0.08 * strength * (o.caustic ?? 1),
    uInner: 0.1 * strength * (o.inner ?? 1),
    uTopRefl: 0.3 * strength * (o.reflection ?? 1),
    uTopBase: 0.02 * strength * (o.reflection ?? 1),
    uRimWidth: 1,
    uFresnel: 0.02,
    uShadow: shadow * strength,
    uShadowSoft: soft,
    uShadowOffset: off,
    uLightMix: 0,
    uEdgeClear: 0.2,
    uSurface: input.surface,
    uColor: color,
    uBorder: line ?? color,
    uBorderWidth: line ? (Math.max(0, o.borderWidth ?? 1) + outlined) / unit : 0,
    uBorderAlpha: line ? clamp(o.borderAlpha ?? 0) : 1,
    uOutline: [...(clear && o.outlineColor ? o.outlineColor : color), outlined ? clamp(o.outlineAlpha ?? 0) : 0],
    uOutlineWidth: outlined / unit,
    uTextured: clear ? 1 : 0,
    uRefract: clear ? lerp(44, 37, pc) * Math.max(0, o.refraction ?? 1) : 0,
    uMag: clear ? Math.max(0, o.magnify ?? 0) : 0,
    uDisp: clear ? Math.max(0, o.dispersion ?? 0.12) : 0,
    uBlurCenter: clear ? 0.35 : 0,
    uBlurEdge: clear ? 2.2 : 0,
    uBlurShift: Math.log2(Math.max((unit * dpr) / 2.27, 1e-3)),
    uFrost: frost,
    uFrostBlur: clear ? spec.blur / unit : 0,
    uFrostMix: clear ? clamp(o.frostMix ?? 1) : 1,
    uFrostEdge: Math.max(0.05, o.frostEdge ?? 1),
    uSaturation: Math.max(0, o.saturation ?? 1),
    uBendCurve: Math.max(0.05, o.bendCurve ?? 1.6),
    uEdgeBand: 0.35 * Math.max(0.05, o.bendDepth ?? 1),
    uRadial: [(radial * input.window.width) / unit, (radial * input.window.height) / unit],
    uCssPx: 1 / unit,
    uReach: mirror > 1e-3 ? reached / unit : 0,
    uMirror: [MIRROR.line * mirror, MIRROR.band * mirror, deep, MIRROR.dim],
    uSeen: [MIRROR.near, MIRROR.mid, MIRROR.far, MIRROR.gain],
    uBounce: [MIRROR.bounce, MIRROR.tint * clearShare],
    uFall: MIRROR.fall,
    uSoft: (MIRROR.soft * reached) / unit,
    uUnder: [MIRROR.under, MIRROR.underFull],
    uGlow: g ? [g.x / unit, g.y / unit, glowR / unit, Math.max(0, g.amount) * GLOW.amount] : [0, 0, 0, 0],
    uLight: lit ? [lit.x / unit, lit.y / unit, span / unit, white] : [0, 0, 1, 0],
  };
  return { canvas, uniforms: u };
}

// glass-lens.tsx: a lente da seleção do Segmented. Parada ela é o destaque (fosco na cor dele);
// andando, clareia e incha com o aperto.
const OPTION_UNITS = 80;
const OPTION_OPTICS = (OPTION_UNITS * 1.35) / 120;
const TRAVEL_W = 0.12;
const TRAVEL_H = 0.35;

export interface SegmentLensInput {
  /** Tamanho da lente agora (a mola de tamanho), em pt. */
  width: number;
  height: number;
  /** Raio dos cantos do destaque, em pt; null é pílula. */
  radius: number | null;
  /** Cor do destaque (--segment-active-background). */
  color: Rgb;
  surface: Rgb;
  dark: boolean;
  window: { width: number; height: number };
  dpr: number;
  /** A mola do aperto (SPRINGS.press), aberta enquanto a lente anda. */
  press: number;
}

/** Os uniforms da lente do Segmented, como glass-lens.tsx monta a lente e engine.ts os passa ao shader. */
export function segmentLensFrame(input: SegmentLensInput): LensFrame {
  const { width: w, height: h, dpr } = input;
  // As chaves que o shader espera; as que a lente do Segmented muda vêm abaixo.
  const base = lensFrame({ kind: "control", width: w, height: h, corners: null, surface: input.surface, dark: input.dark, window: input.window, dpr, press: 0 });
  const p = clamp(input.press, -0.12, 1.15);
  const pc = clamp(input.press);
  const frost = 1 - pc;
  const unit = Math.max(1, h) / OPTION_UNITS;
  const swell = 1 + TRAVEL_H * p;
  const hx = (w / 2) * (1 + TRAVEL_W * p);
  const hy = (h / 2) * swell;
  const bevelRaw = lerp(OPTION_UNITS * 0.42, 62 * OPTION_OPTICS, pc);
  const pill = input.radius === null;
  const radius = pill ? 999 : Math.min((input.radius as number) * swell, hx, hy);
  const bevel = pill ? bevelRaw : Math.min(bevelRaw, (radius / unit) * 1.2);
  const band = pill ? 0 : bevelRaw * 0.35;
  const shadow = 0.12 * lerp(0.55, 1, pc);
  const soft = 34 * OPTION_OPTICS * lerp(0.6, 1, pc);
  const off = 22 * OPTION_OPTICS * lerp(0.5, 1, pc);
  const strength = pc;
  const clearShare = clamp((1 - frost) / 0.4);
  const mirror = strength * clearShare;
  const reached = clamp(h * MIRROR.reach, MIRROR.reachMin, MIRROR.reachMax);
  const deep = (MIRROR.depth * Math.max(1, Math.min(hx, hy, reached))) / unit;

  // A tela cabe a lente aberta inteira (aperto até 1,15) e a sombra dela: não muda de tamanho na viagem.
  const rx = ((w / 2) * (1 + TRAVEL_W * 1.15)) / unit, ry = ((h / 2) * (1 + TRAVEL_H * 1.15)) / unit;
  const softMax = 34 * OPTION_OPTICS, offMax = 22 * OPTION_OPTICS;
  const side = rx + 1.5 * softMax;
  const up = ry + Math.max(0, softMax - offMax, 1.5 * softMax - 1.6 * offMax);
  const down = ry + Math.max(0, softMax + offMax, 1.5 * softMax + 1.6 * offMax);
  const pad = 3 / dpr;
  const left = Math.ceil(side * unit + pad), top = Math.ceil(up * unit + pad), bottom = Math.ceil(down * unit + pad);
  const canvas = { left: w / 2 - left, top: h / 2 - top, width: 2 * left, height: top + bottom };
  const corner = Math.max(0, Math.min(radius, hx - 0.5, hy - 0.5) / unit);
  const field = Math.min(Math.max(corner, band), Math.max(0, (Math.min(hx, hy) - 0.5) / unit));

  const u: Record<string, number | number[]> = {
    ...base.uniforms,
    uSize: [canvas.width * dpr, canvas.height * dpr],
    uCenter: [(w / 2 - canvas.left) / unit, (h / 2 - canvas.top) / unit],
    uHalf: [Math.max(hx / unit, 0.5), Math.max(hy / unit, 0.5)],
    uUnit: unit * dpr,
    uDevicePx: 1 / (unit * dpr),
    uBevel: Math.max(bevel, 2),
    uBand: band,
    uCorners: [corner, corner, corner, corner],
    uFieldCorners: [field, field, field, field],
    uRim: 0.55 * strength,
    uCaustic: 0.08 * strength,
    uInner: 0.1 * strength,
    uTopRefl: 0.3 * strength,
    uTopBase: 0.02 * strength,
    uShadow: shadow * strength,
    uShadowSoft: soft,
    uShadowOffset: off,
    uEdgeClear: 0,
    uColor: input.color,
    uBorder: input.color,
    uBorderWidth: 0,
    uBorderAlpha: 1,
    uOutline: [...input.color, 0],
    uOutlineWidth: 0,
    uTextured: 1,
    uRefract: lerp(6, 37, pc) * OPTION_OPTICS * lerp(0.06, 1, pc),
    uMag: 0.12 * pc,
    uDisp: 0.12 * pc,
    uBlurCenter: lerp(0.35, 4, frost),
    uBlurEdge: lerp(2.2, 4, frost),
    uBlurShift: Math.log2(Math.max((unit * dpr) / 2.27, 1e-3)),
    uFrost: frost,
    uFrostBlur: 0,
    uFrostMix: 1,
    uFrostEdge: 1,
    uSaturation: 1,
    uBendCurve: 1.6,
    uEdgeBand: 0.35,
    uRadial: [0, 0],
    uCssPx: 1 / unit,
    uReach: mirror > 1e-3 ? reached / unit : 0,
    uMirror: [MIRROR.line * mirror, MIRROR.band * mirror, deep, MIRROR.dim],
    uBounce: [MIRROR.bounce, MIRROR.tint * clearShare],
    uSoft: (MIRROR.soft * reached) / unit,
    uGlow: [0, 0, 0, 0],
    uLight: [0, 0, 1, 0],
  };
  return { canvas, uniforms: u };
}
