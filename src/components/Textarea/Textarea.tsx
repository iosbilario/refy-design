import type { TextareaCoreProps } from "../../contracts/textarea";
import field from "../Input/Field.module.css";
import { forwardRef, useId } from "react";
import type { TextareaHTMLAttributes } from "react";
import { cn } from "../../lib/cn";
import styles from "./Textarea.module.css";
import { GlassFill, useGlassHost } from "../../material/Glass";

/** Props for the Textarea field. */
export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement>, TextareaCoreProps {
  label?: string;
  hint?: string;
  error?: string;
  block?: boolean;
}

/** Área de texto multi-linha. Mesmo chrome do Input, altura ajustável. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    {
      label,
      hint,
      error,
      block = true,
      className,
      id,
      disabled,
      rows = 3,
      ...rest
    },
    ref,
  ) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const helpId = `${fieldId}-help`;
    const glassHost = useGlassHost();
    const glass = "data-glass-host" in glassHost;
    const control = (
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        disabled={disabled}
        data-refy-field={glass ? undefined : ""}
        className={cn(
          glass ? styles.bare : field.surface,
          styles.textarea,
          !glass && error && field.error,
          !glass && disabled && field.disabled,
        )}
        {...rest}
        aria-invalid={error ? true : rest["aria-invalid"]}
        aria-describedby={
          [rest["aria-describedby"], (error || hint) && helpId]
            .filter(Boolean)
            .join(" ") || undefined
        }
      />
    );
    return (
      <div className={cn(styles.field, block && styles.block, className)}>
        {label && (
          <label className={field.label} htmlFor={fieldId}>
            {label}
          </label>
        )}
        {glass ? (
          // Vidro: a lente precisa de um filho do campo, e textarea não tem filhos; a caixa vira o host.
          <div
            {...glassHost}
            data-refy-field=""
            className={cn(field.surface, styles.glassBox, error && field.error, disabled && field.disabled)}
          >
            <GlassFill kind="field" />
            {control}
          </div>
        ) : (
          control
        )}
        {(error || hint) && (
          <p id={helpId} className={cn(styles.help, error && styles.helpError)}>
            {error || hint}
          </p>
        )}
      </div>
    );
  },
);
