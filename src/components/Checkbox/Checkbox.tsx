import { forwardRef, useEffect, useRef, useState } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/cn";
import styles from "./Checkbox.module.css";
import { useMaterial } from "../../lib/themeScope";
import { useGlassCheckbox } from "../../material/GlassCheckbox";
import { usePrimaryColor } from "../../material/usePrimaryColor";

/** Props for the accessible Checkbox control. */
export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  /** Label to the right of the box. */
  label?: ReactNode;
  /** Supporting text below the label. */
  description?: ReactNode;
  /**
   * Inline tag after the label (e.g. `<Badge tone="danger">destructive</Badge>`
on a dangerous permission). Slot: the atom does not bundle text.
   */
  tag?: ReactNode;
  /** Mono meta on the right of the row (e.g. "42k clicks / 28d"). */
  meta?: ReactNode;
  /**
   * Boxed variant: a selectable row with a border (property lists,
choices in a modal). The border lights up when checked.
   */
  boxed?: boolean;
}

/** Caixa de seleção com check customizado, mantendo o input nativo no DOM. */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox({ boxed = false, ...props }, ref) {
  return useMaterial() === "glass" ? <GlassCheckbox ref={ref} boxed={boxed} {...props} /> : <SolidCheckbox ref={ref} boxed={boxed} {...props} />;
});

const SolidCheckbox = forwardRef<HTMLInputElement, CheckboxProps>(function SolidCheckbox(
  { label, description, tag, meta, boxed = false, className, id, disabled, ...rest },
  ref
) {
  const fieldId = id || rest.name;
  return (
    <label
      className={cn(styles.row, boxed && styles.boxed, disabled && styles.disabled, className)}
      htmlFor={fieldId}
    >
      <input
        ref={ref}
        id={fieldId}
        type="checkbox"
        className={styles.input}
        disabled={disabled}
        {...rest}
      />
      <span className={styles.box} aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <polyline points="20 6 9 17 4 12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {(label || description) && (
        <span className={styles.text}>
          {label && (
            <span className={styles.label}>
              {label}
              {tag != null && <span className={styles.tag}>{tag}</span>}
            </span>
          )}
          {description && <span className={styles.desc}>{description}</span>}
        </span>
      )}
      {meta != null && <span className={styles.meta}>{meta}</span>}
    </label>
  );
});

/** Lado da caixa de vidro, o do Checkbox md da referência. */
const GLASS_BOX = 22;

// O mesmo <input type="checkbox">, com a caixa desenhada em vidro: a marca se desenha por baixo
// de uma tampa que incha enquanto o dedo segura.
const GlassCheckbox = forwardRef<HTMLInputElement, CheckboxProps>(function GlassCheckbox(
  { label, description, tag, meta, boxed = false, className, id, disabled, checked, defaultChecked, onChange, ...rest },
  ref
) {
  const fieldId = id || rest.name;
  const [on, setOn] = useState(Boolean(checked ?? defaultChecked));
  useEffect(() => { if (checked !== undefined) setOn(Boolean(checked)); }, [checked]);
  const rowRef = useRef<HTMLLabelElement>(null);
  const color = usePrimaryColor(rowRef);
  const glass = useGlassCheckbox({ on, box: GLASS_BOX, color });
  return (
    <label
      ref={rowRef}
      className={cn(styles.row, boxed && styles.boxed, disabled && styles.disabled, className)}
      htmlFor={fieldId}
      {...(disabled ? {} : glass.pointer)}
    >
      <input
        ref={ref}
        id={fieldId}
        type="checkbox"
        className={styles.input}
        disabled={disabled}
        checked={checked}
        defaultChecked={defaultChecked}
        onChange={(e) => { setOn(e.currentTarget.checked); onChange?.(e); }}
        {...rest}
      />
      <span className={cn(styles.box, styles.glassBox)} aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <polyline points="20 6 9 17 4 12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <canvas ref={glass.canvasRef} style={glass.canvasStyle} />
      </span>
      {(label || description) && (
        <span className={styles.text}>
          {label && (
            <span className={styles.label}>
              {label}
              {tag != null && <span className={styles.tag}>{tag}</span>}
            </span>
          )}
          {description && <span className={styles.desc}>{description}</span>}
        </span>
      )}
      {meta != null && <span className={styles.meta}>{meta}</span>}
    </label>
  );
});
