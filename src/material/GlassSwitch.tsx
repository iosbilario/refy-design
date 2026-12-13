"use client";
// Trilho e botão de vidro do Switch no material vidro. A forma, as molas e o desenho são os do
// Switch do Liquid Glass UI (controls/Switch.tsx, MIT, Bilal Abdullah Gürşen, commit 476bd84):
// trilho 137×60 e botão 81×51 em unidades de desenho, escalados para a altura do switch. O
// estado, o teclado e o rótulo continuam no <input role="switch"> do refy; aqui só o desenho e o
// arrasto. Sem WebGL2 o canvas fica vazio e o trilho de CSS por baixo continua valendo.
import { useEffect, useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { drawTrack, scaleOptics } from "./liquidGlass/controls/glass/draw";
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring } from "./liquidGlass/controls/glass/physics";
import type { Spring } from "./liquidGlass/controls/glass/physics";
import { useGlassCanvas } from "./liquidGlass/controls/glass/useGlassCanvas";

const TRACK = { w: 137, h: 60 };
const KNOB = { w: 81, h: 51 };
const PAD = (TRACK.h - KNOB.h) / 2;
const MARGIN = { x: 60, top: 50, bottom: 130 };
/** Solto ainda em movimento (px/ms nos últimos `window` ms), vai para onde foi jogado. */
const FLICK = { speed: 0.11, window: 80 };
const LENS_SCALE = 1.55;
const REFRACTION = 26;
const KNOB_BOUNCE = 0.3;

export interface GlassSwitchDrag {
  onPointerDown: (e: ReactPointerEvent<HTMLInputElement>) => void;
  onPointerMove: (e: ReactPointerEvent<HTMLInputElement>) => void;
  onPointerUp: (e: ReactPointerEvent<HTMLInputElement>) => void;
  /** O clique que encerra um arrasto obedece ao arrasto, não à alternância do checkbox. */
  onClick: (e: React.MouseEvent<HTMLInputElement>) => void;
}

export function useGlassSwitch({ on, height, color, disabled }: { on: boolean; height: number; color?: string; disabled?: boolean }) {
  const unit = height / TRACK.h;
  const travel = TRACK.w - KNOB.w - PAD * 2;
  const sim = useRef({ pos: { x: on ? 1 : 0, v: 0 } as Spring, press: { x: 0, v: 0 } as Spring, pressed: false, dragPos: null as number | null });
  const onRef = useRef(on);
  onRef.current = on;
  const drag = useRef<{ id: number; startX: number; startPos: number; moved: boolean; trail: { x: number; t: number }[] } | null>(null);
  const decided = useRef<boolean | null>(null);

  const { canvasRef, invalidate } = useGlassCanvas({
    width: (TRACK.w + MARGIN.x * 2) * unit,
    height: (TRACK.h + MARGIN.top + MARGIN.bottom) * unit,
    unit,
    cursorLight: true,
    step(dt, reduced) {
      const s = sim.current;
      const target = s.dragPos ?? (onRef.current ? 1 : 0);
      if (reduced) {
        s.pos = { x: target, v: 0 };
        s.press = { x: s.pressed ? 1 : 0, v: 0 };
        return false;
      }
      const travelling = s.dragPos === null && Math.abs(s.pos.x - target) > 0.08;
      const a = s.dragPos !== null ? stepSpring(s.pos, target, 40, 1, dt) : stepSpring(s.pos, target, 15, 1 - KNOB_BOUNCE, dt);
      const b = stepSpring(s.press, s.pressed || travelling ? 1 : 0, PRESS.omega, PRESS.zeta, dt);
      return a || b;
    },
    draw(bg, _fg, tokens) {
      const s = sim.current;
      drawTrack(bg, {
        x: MARGIN.x * unit,
        y: (MARGIN.top + TRACK.h / 2) * unit,
        length: TRACK.w * unit,
        height: TRACK.h * unit,
        fillEnd: (MARGIN.x + TRACK.w) * unit,
        track: tokens.track,
        accent: color ?? tokens.accent,
        fillOpacity: saturate(s.pos.x),
      });
      const k = (KNOB.h * LENS_SCALE) / 120;
      const o = { ...scaleOptics(sliderOptics, k), refraction: REFRACTION, cornerRadius: 999 };
      const lens = pressedLens(s.press.x, KNOB, { w: KNOB.w * LENS_SCALE, h: KNOB.h * LENS_SCALE }, 1, o);
      return { ...lens, x: MARGIN.x + PAD + KNOB.w / 2 + s.pos.x * travel, y: MARGIN.top + TRACK.h / 2, stretchX: 1, stretchY: 1, shiftX: 0, frostCenter: "#ffffff", frostEdge: "#e9ebef" };
    },
  });
  useEffect(() => invalidate(), [on, invalidate]);

  const localX = (e: ReactPointerEvent<HTMLInputElement>) => e.clientX - e.currentTarget.getBoundingClientRect().left;
  const handlers: GlassSwitchDrag = {
    onPointerDown(e) {
      if (disabled || e.button !== 0 || drag.current) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      sim.current.pressed = true;
      decided.current = null;
      drag.current = { id: e.pointerId, startX: localX(e), startPos: onRef.current ? 1 : 0, moved: false, trail: [{ x: localX(e), t: e.timeStamp }] };
      invalidate();
    },
    onPointerMove(e) {
      const d = drag.current;
      if (!d || e.pointerId !== d.id) return;
      d.trail.push({ x: localX(e), t: e.timeStamp });
      while (d.trail.length > 2 && e.timeStamp - d.trail[0].t > FLICK.window) d.trail.shift();
      const dx = localX(e) - d.startX;
      if (!d.moved && Math.abs(dx) < 3) return;
      d.moved = true;
      sim.current.dragPos = saturate(d.startPos + dx / (travel * unit));
      invalidate();
    },
    onPointerUp(e) {
      const d = drag.current;
      if (d && e.pointerId !== d.id) return;
      drag.current = null;
      const s = sim.current;
      s.pressed = false;
      if (!d) return;
      if (e.type !== "pointercancel" && d.moved) {
        const first = d.trail[0];
        const span = e.timeStamp - first.t;
        const speed = span > 0 && span <= FLICK.window * 2 ? (localX(e) - first.x) / span : 0;
        decided.current = Math.abs(speed) >= FLICK.speed ? speed > 0 : (s.dragPos ?? 0) > 0.5;
      }
      s.dragPos = null;
      invalidate();
    },
    onClick(e) {
      const want = decided.current;
      decided.current = null;
      if (want !== null && e.currentTarget.checked !== want) e.preventDefault();
    },
  };
  const canvasStyle = {
    position: "absolute" as const,
    pointerEvents: "none" as const,
    left: -MARGIN.x * unit,
    top: -MARGIN.top * unit,
    width: (TRACK.w + MARGIN.x * 2) * unit,
    height: (TRACK.h + MARGIN.top + MARGIN.bottom) * unit,
  };
  return { canvasRef, canvasStyle, handlers, width: TRACK.w * unit };
}
