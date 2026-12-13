// Um quadro por vez enquanto alguma mola do vidro se mexe, e nada quando todas param.
import { useEffect, useReducer, useRef } from "react";

/** Chama `step(dt)` a cada quadro enquanto ele devolver true; `wake` muda quando há algo novo a animar. */
export function useFrameLoop(step: (dt: number) => boolean, wake: unknown[], enabled = true) {
  const [, render] = useReducer((n: number) => n + 1, 0);
  const latest = useRef(step);
  latest.current = step;
  useEffect(() => {
    if (!enabled) return;
    let id = 0;
    let last = 0;
    const frame = (now: number) => {
      // A mola é resolvida exata (stepSpring): um quadro longo avança o tempo inteiro, e a lente
      // não se arrasta quando o JS atrasa (no iPhone a viagem durava 0,6 s contra 0,44 s na web).
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
      last = now;
      const moving = latest.current(dt);
      render();
      if (moving) id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...wake]);
}
