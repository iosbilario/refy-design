// As molas do vidro no toque, as mesmas do motor da web (engine.ts): o aperto que incha a lente
// (SPRINGS.press), a luz que acende sob o dedo (LIGHT) e o clarão que se espalha a partir dele
// (GLOW e GLOW_SMALL). Roda um quadro por vez só enquanto alguma mola se mexe.
import { useEffect, useRef, useState } from "react";
import { GLOW, GLOW_SMALL, LIGHT } from "./lens-uniforms";

export interface Spring { x: number; v: number }

/** stepSpring de engine.ts: mola amortecida resolvida exatamente, sem acumular erro. */
export function stepSpring(s: Spring, target: number, { omega, zeta }: { omega: number; zeta: number }, dt: number) {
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
  const scale = Math.max(1, Math.abs(target));
  const settled = Math.abs(s.x - target) < 5e-4 * scale && Math.abs(s.v) < 0.005 * scale;
  if (settled) {
    s.x = target;
    s.v = 0;
  }
  return !settled;
}

export const PRESS = { omega: 16, zeta: 0.6 };
const LIGHT_RISE = { omega: (2 * Math.PI) / LIGHT.rise, zeta: 1 - LIGHT.riseBounce };
const LIGHT_FADE = { omega: (2 * Math.PI) / LIGHT.fade, zeta: 1 };

export interface GlassMotion {
  press: number;
  light: { x: number; y: number; amount: number } | null;
  glow: { x: number; y: number; amount: number; spread: number } | null;
}

interface State {
  press: Spring;
  light: Spring;
  glow: Spring;
  spread: Spring;
  level: number;
  hold: number;
  x: number;
  y: number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Um passo de todas as molas; true enquanto alguma ainda se mexe. Exportado para o teste. */
export function stepMotion(s: State, held: boolean, small: number, dt: number) {
  const rise = lerp(GLOW.riseSpeed, GLOW_SMALL.riseSpeed, small);
  const holding = s.hold > 0;
  s.hold = Math.max(0, s.hold - dt);
  const lit = held || holding;
  const a = stepSpring(s.press, held ? 1 : 0, PRESS, dt);
  const b = stepSpring(s.light, held ? LIGHT.press : 0, held ? LIGHT_RISE : LIGHT_FADE, dt);
  const c = stepSpring(s.glow, lit ? s.level : 0, { omega: lit ? rise : GLOW.fadeSpeed, zeta: 1 }, dt);
  const d = stepSpring(s.spread, lit || s.glow.x > 0.004 ? 1 : 0, { omega: GLOW.spreadSpeed, zeta: 1 }, dt);
  return a || b || c || holding || (d && s.glow.x > 0.004);
}

export function newMotion(): State {
  return { press: { x: 0, v: 0 }, light: { x: 0, v: 0 }, glow: { x: 0, v: 0 }, spread: { x: 0, v: 0 }, level: 0, hold: 0, x: 0, y: 0 };
}

/**
 * O estado das molas de um vidro que responde ao toque. `touch` é o ponto do toque a partir do
 * centro do vidro, em pt (sem ele, o centro). `size` decide entre o clarão largo e o pequeno.
 */
export function useGlassMotion(pressed: boolean, touch: { x: number; y: number } | null | undefined, size: { width: number; height: number }, enabled: boolean): GlassMotion {
  const state = useRef<State>(newMotion());
  const [, tick] = useState(0);
  const held = enabled && pressed;
  const small = 1 - smooth(2, 2.4, size.width / Math.max(size.height, 1));

  // Um toque novo: o clarão sobe a partir de onde o dedo pousou; toques seguidos somam até `stack`.
  const wasHeld = useRef(false);
  if (held && !wasHeld.current) {
    const s = state.current;
    if (s.glow.x < 0.08) s.spread.x = s.spread.v = 0;
    s.x = Math.max(-size.width / 2, Math.min(size.width / 2, touch?.x ?? 0));
    s.y = Math.max(-size.height / 2, Math.min(size.height / 2, touch?.y ?? 0));
    s.level = Math.min(Math.max(s.glow.x, 0) + 1, GLOW.stack);
    s.hold = GLOW.hold;
  }
  wasHeld.current = held;

  useEffect(() => {
    if (!enabled) return;
    let id = 0;
    let last = 0;
    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const moving = stepMotion(state.current, held, small, dt);
      tick((n) => n + 1);
      if (moving) id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [held, small, enabled]);

  const s = state.current;
  return {
    press: s.press.x,
    light: s.light.x > 0.001 ? { x: s.x, y: s.y, amount: Math.min(1, Math.max(0, s.light.x)) } : null,
    glow: s.glow.x > 0.004 ? { x: s.x, y: s.y, amount: s.glow.x, spread: s.spread.x } : null,
  };
}
