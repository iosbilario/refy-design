import { forwardRef, useEffect, useRef, useState } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/cn";
import { useMaterial } from "../../lib/themeScope";
import { useGlassSwitch } from "../../material/GlassSwitch";
import { usePrimaryColor } from "../../material/usePrimaryColor";
import styles from "./Switch.module.css";

/** Props for the Switch control. */
export interface SwitchProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  /** Accessible label when there is no associated visible <label>. */
  "aria-label"?: string;
  label?: ReactNode;
  icon?: ReactNode;
  appearance?: "plain" | "control";
}

/** Toggle on/off com semântica de switch; usa a cor primary do tema quando ligado. */
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch({ appearance = "plain", ...props }, ref) {
  return useMaterial() === "glass" ? <GlassSwitch ref={ref} appearance={appearance} {...props} /> : <SolidSwitch ref={ref} appearance={appearance} {...props} />;
});

const SolidSwitch = forwardRef<HTMLInputElement, SwitchProps>(function SolidSwitch(
  { className, disabled, label, icon, appearance = "plain", ...rest },
  ref
) {
  return (
    <label className={cn(styles.wrap, appearance === "control" && styles.control, Boolean(label) && appearance === "plain" && styles.labelled, disabled && styles.disabled, className)}>
      {icon && <span className={styles.icon} aria-hidden="true">{icon}</span>}
      {label && <span>{label}</span>}
      <input ref={ref} type="checkbox" role="switch" className={styles.input} disabled={disabled} {...rest} />
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb} />
      </span>
    </label>
  );
});

/** Altura do switch de vidro; a largura sai da proporção do trilho (137 × 60). */
const GLASS_HEIGHT = 28;

// O mesmo <input role="switch">, por cima de um trilho de vidro que se arrasta e pula com mola.
const GlassSwitch = forwardRef<HTMLInputElement, SwitchProps>(function GlassSwitch(
  { className, disabled, label, icon, appearance = "plain", checked, defaultChecked, onChange, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onClick, ...rest },
  ref
) {
  const [on, setOn] = useState(Boolean(checked ?? defaultChecked));
  useEffect(() => { if (checked !== undefined) setOn(Boolean(checked)); }, [checked]);
  // O trilho ligado é a cor primária do tema; o desenho precisa dela resolvida, não como var().
  const wrapRef = useRef<HTMLLabelElement>(null);
  const color = usePrimaryColor(wrapRef);
  const glass = useGlassSwitch({ on, height: GLASS_HEIGHT, color, disabled });
  const size = { width: glass.width, height: GLASS_HEIGHT };
  return (
    <label ref={wrapRef} className={cn(styles.wrap, appearance === "control" && styles.control, Boolean(label) && appearance === "plain" && styles.labelled, disabled && styles.disabled, className)}
      style={appearance === "control" || label ? undefined : size}>
      {icon && <span className={styles.icon} aria-hidden="true">{icon}</span>}
      {label && <span>{label}</span>}
      <input
        ref={ref}
        type="checkbox"
        role="switch"
        className={cn(styles.input, styles.glassInput)}
        style={size}
        disabled={disabled}
        checked={checked}
        defaultChecked={defaultChecked}
        onChange={(e) => { setOn(e.currentTarget.checked); onChange?.(e); }}
        onPointerDown={(e) => { glass.handlers.onPointerDown(e); onPointerDown?.(e); }}
        onPointerMove={(e) => { glass.handlers.onPointerMove(e); onPointerMove?.(e); }}
        onPointerUp={(e) => { glass.handlers.onPointerUp(e); onPointerUp?.(e); }}
        onPointerCancel={(e) => { glass.handlers.onPointerUp(e); onPointerCancel?.(e); }}
        onClick={(e) => { glass.handlers.onClick(e); onClick?.(e); }}
        {...rest}
      />
      <span className={styles.glassTrack} style={size} aria-hidden="true">
        <span className={styles.glassThumb} />
        <canvas ref={glass.canvasRef} style={glass.canvasStyle} />
      </span>
    </label>
  );
});
