"use client";
import { forwardRef, useId, useLayoutEffect, useRef, useState } from "react";
import type { HTMLAttributes } from "react";
import { cn } from "../../lib/cn";
import field from "../Input/Field.module.css";
import styles from "./Slider.module.css";
import { useMaterial } from "../../lib/themeScope";
import { GLASS_SLIDER_AREA, useGlassSlider } from "../../material/GlassSlider";
import { usePrimaryColor } from "../../material/usePrimaryColor";

/** Props for the Slider control. */
export interface SliderProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  min?: number;
  max?: number;
  /** Keyboard and value grid increment. Default 1. */
  step?: number;
  /** Controlled value. */
  value?: number;
  /** Initial value (uncontrolled). Default: `min`. */
  defaultValue?: number;
  onChange?: (value: number) => void;
  /** Control name, shown above the track. */
  label?: string;
  /** Keeps `label` as the accessible name without showing it (compact bars, such as a player's). */
  hideLabel?: boolean;
  /** Formats the value in the readout and in `aria-valuetext` (e.g. `(v) => v + "%"`). */
  formatValue?: (value: number) => string;
  /** Mono pill with the current value. Default `true` when there is a `label`. */
  showValue?: boolean;
  /** Captions at the ends of the track (e.g. ["Shallow", "Deep"]). */
  ticks?: [string, string];
  /** Discrete slider: one label per step, draws the points and the label ruler. */
  marks?: string[];
  disabled?: boolean;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Slider — controle contínuo arrastável.
 *
 * Clique na track teleporta o thumb; arraste com pointer capture; setas ←/→
 * ajustam por `step` (Shift = 10×), Home/End vão aos extremos. `marks`
 * transforma em slider discreto com pontos e rótulos por step. Acessível via
 * `role="slider"` + `aria-valuemin/max/now/text`. Controlado (`value`/
 * `onChange`) ou não-controlado (`defaultValue`).
 *
 *   <Slider label="Profundidade" defaultValue={35} formatValue={(v) => `${v}%`} />
 */
export const Slider = forwardRef<HTMLDivElement, SliderProps>(function Slider(
  {
    min = 0,
    max = 100,
    step = 1,
    value,
    defaultValue,
    onChange,
    label,
    hideLabel = false,
    formatValue = String,
    showValue: showValueProp = true,
    ticks,
    marks,
    disabled,
    className,
    ...rest
  },
  ref
) {
  const uid = useId();
  const trackRef = useRef<HTMLDivElement>(null);
  const [internal, setInternal] = useState(defaultValue ?? min);
  const [dragging, setDragging] = useState(false);
  const current = clamp(value !== undefined ? value : internal, min, max);
  const pct = max === min ? 0 : ((current - min) / (max - min)) * 100;
  const glass = useMaterial() === "glass";

  function commit(next: number) {
    const snapped = clamp(Math.round((next - min) / step) * step + min, min, max);
    // evita 0.30000000000000004 em steps decimais
    const decimals = (String(step).split(".")[1] ?? "").length;
    const fixed = Number(snapped.toFixed(decimals));
    if (fixed === current) return;
    if (value === undefined) setInternal(fixed);
    onChange?.(fixed);
  }

  function valueFromPointer(e: React.PointerEvent) {
    const rect = trackRef.current!.getBoundingClientRect();
    const ratio = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    return min + ratio * (max - min);
  }

  function onPointerDown(e: React.PointerEvent) {
    if (disabled) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragging(true);
    commit(valueFromPointer(e));
    // No vidro o anel de foco ficaria em volta da lente aberta sob o dedo; o teclado continua mostrando o anel.
    trackRef.current?.querySelector<HTMLElement>("[role=slider]")?.focus(glass ? ({ focusVisible: false } as FocusOptions) : undefined);
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!dragging || disabled) return;
    commit(valueFromPointer(e));
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (disabled) return;
    const big = e.shiftKey ? step * 10 : step;
    switch (e.key) {
      case "ArrowRight": case "ArrowUp": e.preventDefault(); commit(current + big); break;
      case "ArrowLeft": case "ArrowDown": e.preventDefault(); commit(current - big); break;
      case "Home": e.preventDefault(); commit(min); break;
      case "End": e.preventDefault(); commit(max); break;
      case "PageUp": e.preventDefault(); commit(current + step * 10); break;
      case "PageDown": e.preventDefault(); commit(current - step * 10); break;
    }
  }

  const stepCount = marks ? marks.length - 1 : 0;
  const readout = formatValue(current);
  const showValue = showValueProp && !hideLabel;
  const visibleLabel = hideLabel ? undefined : label;

  return (
    <div ref={ref} className={cn(styles.block, disabled && styles.disabled, className)} {...rest}>
      {(visibleLabel || showValue) && (
        <div className={styles.row}>
          {visibleLabel && (
            <span className={cn(field.label, styles.name)} id={`${uid}-label`}>
              {label}
            </span>
          )}
          {showValue && <span className={styles.readout}>{readout}</span>}
        </div>
      )}
      <div
        ref={trackRef}
        className={cn(styles.slider, glass && styles.glass)}
        style={glass ? { height: GLASS_SLIDER_AREA } : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        {glass && <GlassTrack fraction={pct / 100} pressed={dragging} />}
        <div className={styles.track} />
        <div className={styles.fill} style={{ width: `${pct}%` }} />
        {marks &&
          marks.map((_, i) => (
            <span key={i} className={styles.stepDot} style={{ left: `${(i / stepCount) * 100}%` }} />
          ))}
        <div
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-labelledby={visibleLabel ? `${uid}-label` : undefined}
          aria-label={hideLabel ? label : undefined}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={current}
          aria-valuetext={marks ? marks[Math.round((current - min) / step)] ?? readout : readout}
          aria-disabled={disabled || undefined}
          className={cn(styles.thumb, dragging && styles.dragging)}
          style={{ left: `${pct}%` }}
          onKeyDown={onKeyDown}
        />
      </div>
      {marks ? (
        <div className={styles.stepLabels}>
          {marks.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
      ) : (
        ticks && (
          <div className={styles.ticks} aria-hidden="true">
            <span>{ticks[0]}</span>
            <span>{ticks[1]}</span>
          </div>
        )
      )}
    </div>
  );
});

// Só existe no material vidro: mede a largura do trilho e desenha trilho e lente por cima do CSS.
// O trilho é o pai do canvas: o ref do pai ainda não está ligado quando o efeito do filho roda.
function GlassTrack({ fraction, pressed }: { fraction: number; pressed: boolean }) {
  const [width, setWidth] = useState(0);
  const selfRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = selfRef.current?.parentElement;
    if (!el) return;
    const update = () => setWidth(el.offsetWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const color = usePrimaryColor(selfRef);
  const glass = useGlassSlider({ fraction, pressed, width, color });
  return <>
    <span ref={selfRef} hidden />
    <canvas ref={glass.canvasRef} aria-hidden="true" style={glass.canvasStyle} />
  </>;
}
