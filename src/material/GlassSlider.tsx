"use client";
// Trilho e lente de vidro do Slider no material vidro: em repouso uma pílula branca, segurado
// abre numa lente larga que dobra o trilho e estica com a velocidade. Forma, molas e desenho são
// os do RangeSlider do Liquid Glass UI (controls/RangeSlider.tsx, MIT, Bilal Abdullah Gürşen,
// commit 476bd84). Valor, teclado e ARIA continuam no Slider do refy.
import { useEffect, useRef } from "react";
import { drawTrack } from "./liquidGlass/controls/glass/draw";
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring } from "./liquidGlass/controls/glass/physics";
import type { Spring } from "./liquidGlass/controls/glass/physics";
import { useGlassCanvas } from "./liquidGlass/controls/glass/useGlassCanvas";

const TRACK = 32;
const LENS = { w: 245, h: 120 };
const REST = { w: 132, h: 68 };
const PRESS_LEAD = 22;
const MARGIN = { x: 80, top: 80, bottom: 220 };
const MOTION_STRETCH = 3;
const MOTION_SMOOTHING = 30;

/** Altura do trilho em px (o md da referência) e a altura da área que ele ocupa. */
export const GLASS_SLIDER_TRACK = 12;
export const GLASS_SLIDER_AREA = (REST.h * GLASS_SLIDER_TRACK) / TRACK + 8;

export function useGlassSlider({ fraction, pressed, width, color }: { fraction: number; pressed: boolean; width: number; color?: string }) {
  const unit = GLASS_SLIDER_TRACK / TRACK;
  const length = Math.max(width / unit, 1);
  const sim = useRef({ value: { x: fraction, v: 0 } as Spring, press: { x: 0, v: 0 } as Spring, stretch: 0 });
  const live = useRef({ fraction, pressed, length, width });
  live.current = { fraction, pressed, length, width };

  const { canvasRef, invalidate } = useGlassCanvas({
    width: width + MARGIN.x * 2 * unit,
    height: (MARGIN.top + MARGIN.bottom) * unit,
    unit,
    cursorLight: true,
    step(dt, reduced) {
      const s = sim.current;
      const { fraction: f, pressed: held, length: len } = live.current;
      const pressTarget = held ? 1 : 0;
      if (reduced) {
        s.value = { x: f, v: 0 };
        s.press = { x: pressTarget, v: 0 };
        s.stretch = 0;
        return false;
      }
      const moving = stepSpring(s.value, f, MOTION_SMOOTHING, 1, dt);
      const speed = s.value.v * len;
      const stretch = Math.max(-0.04, Math.min(0.04, speed * 3e-5 * MOTION_STRETCH));
      s.stretch += (stretch - s.stretch) * Math.min(1, dt * 18);
      const pressing = stepSpring(s.press, pressTarget, PRESS.omega, PRESS.zeta, dt);
      return moving || pressing || Math.abs(s.stretch) > 1e-4;
    },
    draw(bg, _fg, tokens) {
      const s = sim.current;
      const { length: len, width: w } = live.current;
      drawTrack(bg, {
        x: MARGIN.x * unit,
        y: MARGIN.top * unit,
        length: w,
        height: TRACK * unit,
        fillEnd: (MARGIN.x + s.value.x * len) * unit,
        track: tokens.track,
        accent: color ?? tokens.accent,
      });
      const lens = pressedLens(s.press.x, REST, LENS, 1, sliderOptics);
      const pc = saturate(s.press.x);
      const inset = lens.hx * (1 - 0.44 * pc);
      const x = Math.min(len - inset, Math.max(inset, s.value.x * len - PRESS_LEAD * pc));
      return {
        ...lens,
        x: MARGIN.x + x,
        y: MARGIN.top,
        stretchX: 1 + Math.abs(s.stretch),
        stretchY: 1 - Math.abs(s.stretch) * 0.45,
        shiftX: s.stretch * -60,
        frostCenter: "#ffffff",
        frostEdge: "#e9ebef",
      };
    },
  });
  useEffect(() => invalidate(), [fraction, pressed, width, invalidate]);
  return {
    canvasRef,
    canvasStyle: {
      position: "absolute" as const,
      pointerEvents: "none" as const,
      left: -MARGIN.x * unit,
      top: GLASS_SLIDER_AREA / 2 - MARGIN.top * unit,
      width: width + MARGIN.x * 2 * unit,
      height: (MARGIN.top + MARGIN.bottom) * unit,
    },
  };
}
