import { forwardRef, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { GestureResponderEvent, PressableProps, View as ViewType } from "react-native";
import Svg, { Polyline } from "react-native-svg";
import type { CheckboxCoreProps } from "@refy-design/web/contracts";
import { useRefy } from "../theme";
import { useControllable, useReducedMotion } from "../hooks";
import { hitSlopFor, lineHeight, renderText } from "../primitives";
import { GlassFill, useMaterial } from "../material";
import { useGlassControlRenderer } from "../glassRegistry";
import { PRESS, checkboxFrame, lensCenter, stepLight, stepSpring } from "../glassControls";
import type { Spring } from "../glassControls";
import { useFrameLoop } from "../glassLoop";

export interface CheckboxProps extends CheckboxCoreProps, Omit<PressableProps, "children" | "style" | "disabled"> {
  /** Chamado com o novo estado. Na web o equivalente é o `onChange` do input. */
  onCheckedChange?: (checked: boolean) => void;
  style?: PressableProps["style"];
}

/** Caixa de seleção com check desenhado; `boxed` vira linha com borda que acende quando marcada. */
export const Checkbox = forwardRef<ViewType, CheckboxProps>(function Checkbox(
  { label, description, tag, meta, boxed = false, checked, defaultChecked = false, disabled, onCheckedChange, onPress, style, accessibilityLabel, ...rest },
  ref,
) {
  const t = useRefy();
  const [on, setOn] = useControllable(checked, defaultChecked, onCheckedChange);
  const primary = t.pick<string>("--primary");
  const surface = t.pick<string>("--surface", "--surface-container-low");
  const labelSize = t.pick<number>("--text-sm", 13);
  const descSize = t.pick<number>("--text-xs", 12);
  const snug = t.pick<number>("--leading-snug", 1.35);
  // Vidro (web: GlassCheckbox): caixa rebaixada de 22 com canto de 30%, e uma tampa de vidro
  // 1,2 vez maior por cima, que incha 1,18 enquanto o dedo segura.
  const glass = useMaterial() === "glass";
  const box = glass ? 22 : 18;
  const well = t.mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.055)";
  const min = Math.max(t.pick<number>("--choice-hit-height", 0), boxed ? box + 2 * t.pick<number>("--space-3", 12) : box);
  const name = accessibilityLabel ?? (typeof label === "string" ? label : undefined);
  // Com o Skia, caixa, marca e tampa são o shader dos controles da web (GlassCheckbox).
  const Control = useGlassControlRenderer();
  const drawn = glass && Control !== null;
  const reduced = useReducedMotion(t.pick<number>("--motion-reduced", 0) === 1);
  const sim = useGlassCheckbox(on, drawn && !disabled, reduced, box);
  return (
    <Pressable
      ref={ref}
      accessibilityRole="checkbox"
      accessibilityLabel={name}
      accessibilityHint={typeof description === "string" ? description : undefined}
      accessibilityState={{ checked: on, disabled: Boolean(disabled) }}
      disabled={disabled}
      hitSlop={hitSlopFor(min, label || description || meta != null ? undefined : box)}
      onPress={(event) => { onPress?.(event); setOn(!on); }}
      {...rest}
      onPressIn={(e) => { sim.press(true, e); rest.onPressIn?.(e); }}
      onPressOut={(e) => { sim.press(false, e); rest.onPressOut?.(e); }}
      style={(state) => [
        {
          flexDirection: "row" as const, gap: 10, minHeight: min, opacity: disabled ? 0.55 : 1,
          alignItems: boxed ? ("center" as const) : t.pick<"flex-start" | "center">("--choice-align", "flex-start"),
          ...(label || description || meta != null || boxed ? {} : { width: box, alignSelf: "flex-start" as const }),
          ...(boxed ? {
            paddingVertical: t.pick<number>("--space-3", 12), paddingHorizontal: t.pick<number>("--space-4", 16),
            borderWidth: t.pick<number>("--control-border-width", 1), borderRadius: t.pick<number>("--radius-md", 8),
            borderColor: on ? primary : state.pressed ? t.pick<string>("--legacy-line-strong") : t.pick<string>("--border", "--line"),
            backgroundColor: on ? t.mix(primary, 3, surface) : surface,
          } : {}),
        },
        typeof style === "function" ? style(state) : style,
      ]}
    >
      {(state) => {
        const pressed = !disabled && state.pressed;
        const filled = on ? (pressed && !glass ? t.mix(t.pick<string>("--ink-1"), 10, primary) : primary) : glass ? well : surface;
        const cap = box * 1.2;
        return (
          <>
            {drawn && Control ? (
              <View style={{ width: box, height: box, marginTop: boxed ? 0 : 1 }}>
                <Control frame={sim.frame} accent={primary} dark={t.mode === "dark"} light={sim.light} />
              </View>
            ) : (
            <View style={glass ? {
              width: box, height: box, marginTop: boxed ? 0 : 1, alignItems: "center", justifyContent: "center",
              borderRadius: box * 0.3, backgroundColor: filled,
            } : {
              width: box, height: box, marginTop: boxed ? 0 : 1, alignItems: "center", justifyContent: "center",
              borderWidth: t.pick<number>("--control-border-width", 1.5), borderRadius: t.pick<number>("--checkbox-radius", "--radius-sm", 4),
              borderColor: on ? filled : pressed ? t.pick<string>("--ink-3") : t.pick<string>("--line", "--surface-container-high"),
              backgroundColor: filled, transform: [{ scale: pressed ? 0.92 : 1 }],
            }}>
              {on && (
                <Svg width={glass ? 13 : 11} height={glass ? 13 : 11} viewBox="0 0 24 24" fill="none" stroke={t.pick<string>("--selection-on-primary", "--on-primary")} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="20 6 9 17 4 12" />
                </Svg>
              )}
              {glass && (
                <View pointerEvents="none" style={{ position: "absolute", width: cap, height: cap, left: (box - cap) / 2, top: (box - cap) / 2, transform: [{ scale: pressed ? 1.18 : 1 }] }}>
                  <GlassFill kind="control" radius={cap * 0.3} pressed={pressed} clear />
                </View>
              )}
            </View>
            )}
            {(label || description) && (
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                {label && (
                  <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: t.pick<number>("--space-2", 8) }}>
                    {renderText(label, { fontSize: labelSize, lineHeight: lineHeight(labelSize, snug), color: t.pick<string>("--ink-1"), ...t.font("--font-body", "--weight-regular") })}
                    {tag}
                  </View>
                )}
                {description && renderText(description, { fontSize: descSize, lineHeight: lineHeight(descSize, snug), color: t.pick<string>("--ink-3"), ...t.font("--font-body", "--weight-regular") })}
              </View>
            )}
            {meta != null && (
              <Text style={{ marginLeft: "auto", alignSelf: "center", fontSize: t.pick<number>("--text-2xs", 11), color: t.pick<string>("--ink-3"), ...t.font(["--interface-detail-font", "--font-mono"], "--weight-regular") }}>{meta}</Text>
            )}
          </>
        );
      }}
    </Pressable>
  );
});

/** As molas do checkbox de vidro (useGlassCheckbox da web): a cor e a marca entram com mola (omega 18) e a tampa incha no toque. */
function useGlassCheckbox(on: boolean, active: boolean, reduced: boolean, box: number) {
  const s = useRef({ fill: { x: on ? 1 : 0, v: 0 } as Spring, press: { x: 0, v: 0 } as Spring, light: { x: 0, v: 0 } as Spring, pressed: false, at: { x: 0, y: 0 } }).current;
  const [wake, setWake] = useState(0);
  useFrameLoop((dt) => {
    const target = on ? 1 : 0;
    if (reduced) {
      s.fill = { x: target, v: 0 };
      s.press = { x: s.pressed ? 1 : 0, v: 0 };
      return false;
    }
    const a = stepSpring(s.fill, target, 18, 1, dt);
    const b = stepSpring(s.press, s.pressed ? 1 : 0, PRESS.omega, PRESS.zeta, dt);
    const c = stepLight(s.light, s.pressed, dt);
    return a || b || c;
  }, [on, wake], active);
  const frame = checkboxFrame(box, s.fill.x, s.press.x);
  const centre = lensCenter(frame);
  return {
    frame,
    light: s.light.x > 0.001 ? { x: s.at.x - centre.x, y: s.at.y - centre.y, amount: s.light.x } : null,
    press(down: boolean, e: GestureResponderEvent) {
      s.pressed = down;
      // O ponto do toque vem da linha inteira; a luz fica dentro da tampa.
      if (down) s.at = { x: Math.min(box, Math.max(0, e.nativeEvent.locationX)), y: Math.min(box, Math.max(0, e.nativeEvent.locationY)) };
      setWake((n) => n + 1);
    },
  };
}
