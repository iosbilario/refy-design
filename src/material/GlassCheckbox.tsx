"use client";
// Tampa de vidro do Checkbox no material vidro: uma caixa rebaixada, a marca que se desenha
// por baixo e uma tampa de vidro que incha no toque. Forma, molas e desenho são os de
// useGlassCap e do Checkbox do Liquid Glass UI (controls/Checkbox.tsx, MIT, Bilal Abdullah
// Gürşen, commit 476bd84). Estado, teclado e rótulo continuam no <input type="checkbox"> do refy.
import { useEffect, useRef } from "react";
import { roundRect, scaleOptics } from "./liquidGlass/controls/glass/draw";
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring } from "./liquidGlass/controls/glass/physics";
import type { Spring } from "./liquidGlass/controls/glass/physics";
import { useGlassCanvas } from "./liquidGlass/controls/glass/useGlassCanvas";

const BOX = 100;
const MARGIN = { x: 40, top: 40, bottom: 120 };
const CAP = 1.2;
const REST_BEND = 0.55;
const SWELL = 1.18;
const RADIUS = 30;

export function useGlassCheckbox({ on, box, color }: { on: boolean; box: number; color?: string }) {
  const unit = box / BOX;
  const sim = useRef({ fill: { x: on ? 1 : 0, v: 0 } as Spring, press: { x: 0, v: 0 } as Spring });
  const onRef = useRef(on);
  onRef.current = on;
  const pressed = useRef(false);
  const size = { width: (BOX + MARGIN.x * 2) * unit, height: (BOX + MARGIN.top + MARGIN.bottom) * unit };
  const { canvasRef, invalidate } = useGlassCanvas({
    ...size,
    unit,
    cursorLight: true,
    step(dt, reduced) {
      const s = sim.current;
      const target = onRef.current ? 1 : 0;
      if (reduced) {
        s.fill = { x: target, v: 0 };
        s.press = { x: pressed.current ? 1 : 0, v: 0 };
        return false;
      }
      const a = stepSpring(s.fill, target, 18, 1, dt);
      const b = stepSpring(s.press, pressed.current ? 1 : 0, PRESS.omega, PRESS.zeta, dt);
      return a || b;
    },
    draw(bg, _fg, tokens) {
      const s = sim.current;
      const x = MARGIN.x * unit;
      const y = MARGIN.top * unit;
      const r = (RADIUS / BOX) * box;
      roundRect(bg, x, y, box, box, r);
      bg.fillStyle = tokens.well;
      bg.fill();
      const p = saturate(s.fill.x);
      if (p > 0) {
        bg.save();
        bg.globalAlpha = p;
        roundRect(bg, x, y, box, box, r);
        bg.fillStyle = color ?? tokens.accent;
        bg.fill();
        drawCheck(bg, p, x + box / 2, y + box / 2, box);
        bg.restore();
      }
      const scaled = scaleOptics(sliderOptics, (BOX * CAP * SWELL) / 120);
      const o = { ...scaled, restRefraction: scaled.refraction * REST_BEND, cornerRadius: RADIUS * CAP * SWELL };
      const lens = pressedLens(s.press.x, { w: BOX * CAP, h: BOX * CAP }, { w: BOX * CAP * SWELL, h: BOX * CAP * SWELL }, 0, o);
      lens.radius = RADIUS * (lens.hy / (BOX / 2));
      return { ...lens, x: MARGIN.x + BOX / 2, y: MARGIN.top + BOX / 2, stretchX: 1, stretchY: 1, shiftX: 0 };
    },
  });
  useEffect(() => invalidate(), [on, invalidate]);
  const press = (down: boolean) => () => { pressed.current = down; invalidate(); };
  return {
    canvasRef,
    canvasStyle: { position: "absolute" as const, pointerEvents: "none" as const, left: -MARGIN.x * unit, top: -MARGIN.top * unit, ...size },
    pointer: { onPointerDown: press(true), onPointerUp: press(false), onPointerLeave: press(false), onPointerCancel: press(false) },
  };
}

function drawCheck(ctx: CanvasRenderingContext2D, progress: number, cx: number, cy: number, b: number) {
  if (progress <= 0.02) return;
  const pts = [[-0.27, 0.02], [-0.08, 0.2], [0.29, -0.2]].map(([px, py]) => [cx + px * b, cy + py * b]);
  const l1 = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]);
  const l2 = Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]);
  ctx.save();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = b * 0.13;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash([l1 + l2, l1 + l2]);
  ctx.lineDashOffset = (l1 + l2) * (1 - progress);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  ctx.lineTo(pts[1][0], pts[1][1]);
  ctx.lineTo(pts[2][0], pts[2][1]);
  ctx.stroke();
  ctx.restore();
}
