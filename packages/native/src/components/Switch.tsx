import { forwardRef, useEffect, useRef, useState } from "react";
import { Animated, Pressable, View } from "react-native";
import type { GestureResponderEvent, PressableProps, View as ViewType } from "react-native";
import type { SwitchCoreProps } from "@refy-design/web/contracts";
import { useRefy } from "../theme";
import { useControllable, useReducedMotion } from "../hooks";
import { hitSlopFor, renderText } from "../primitives";
import { IconSlot } from "../icon";
import { GlassFill, useMaterial } from "../material";
import { useGlassControlRenderer } from "../glassRegistry";
import { PRESS, SWITCH, SWITCH_TRAVEL, lensCenter, stepLight, stepSpring, switchFrame } from "../glassControls";
import type { Spring } from "../glassControls";
import { useFrameLoop } from "../glassLoop";

export interface SwitchProps extends SwitchCoreProps, Omit<PressableProps, "children" | "style" | "disabled"> {
  /** Chamado com o novo estado. Na web o equivalente é o `onChange` do input. */
  onCheckedChange?: (checked: boolean) => void;
  style?: PressableProps["style"];
}

/** Liga e desliga com papel de switch; ligado usa a cor primária do tema. */
export const Switch = forwardRef<ViewType, SwitchProps>(function Switch(
  { label, icon, appearance = "plain", checked, defaultChecked = false, disabled, onCheckedChange, onPress, style, accessibilityLabel, ...rest },
  ref,
) {
  const t = useRefy();
  const [on, setOn] = useControllable(checked, defaultChecked, onCheckedChange);
  const reduced = useReducedMotion(t.pick<number>("--motion-reduced", 0) === 1);
  // Vidro (web: GlassSwitch): trilho de 137 por 60 e botão de vidro de 81 por 51, na altura do tema.
  const glass = useMaterial() === "glass";
  // Com o Skia o switch inteiro (trilho e botão) é o shader dos controles da web, na altura da web.
  // O fosco tem a mesma altura: com 20, ligar o Skia descia a tela 8 pt (rodada 30).
  const Control = useGlassControlRenderer();
  const drawn = glass && Control !== null;
  const height = glass ? 28 : t.pick<number>("--switch-height", 20);
  const width = glass ? Math.round((height * 137) / 60) : t.pick<number>("--switch-width", 36);
  const thumb = glass ? Math.round((height * 51) / 60) : t.pick<number>("--switch-thumb-size", 16);
  const thumbWidth = glass ? Math.round((height * 81) / 60) : thumb;
  const inset = glass ? (height - thumb) / 2 : 2;
  const travel = glass ? width - thumbWidth - 2 * inset : t.pick<number>("--switch-travel", 16);
  const x = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    const anim = Animated.timing(x, { toValue: on ? 1 : 0, duration: reduced ? 0 : t.pick<number>("--motion-feedback-duration", 120), useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [on, reduced, t, x]);
  const sim = useGlassSwitch(on, drawn && !disabled, reduced, height, setOn);
  const control = appearance === "control";
  const rowHeight = control ? t.pick<number>("--switch-control-height", "--button-height-sm", 28) : height;
  const name = accessibilityLabel ?? (typeof label === "string" ? label : undefined);
  return (
    <Pressable
      ref={ref}
      accessibilityRole="switch"
      accessibilityLabel={name}
      accessibilityState={{ checked: on, disabled: Boolean(disabled) }}
      disabled={disabled}
      hitSlop={hitSlopFor(rowHeight, label || icon || control ? undefined : width)}
      onPress={(event) => { onPress?.(event); setOn(sim.decide(!on)); }}
      {...rest}
      style={(state) => [
        {
          flexDirection: "row" as const, alignItems: "center" as const, alignSelf: "flex-start" as const, gap: t.pick<number>("--space-2", 8),
          minHeight: rowHeight, opacity: disabled ? 0.5 : 1,
          ...(label || icon || control ? {} : { width }),
          ...(control ? {
            paddingHorizontal: t.pick<number>("--switch-control-padding", "--space-2", 8), borderRadius: t.pick<number>("--radius-default", 6),
            borderWidth: t.pick<number>("--control-border-width", 1), borderColor: state.pressed ? t.pick<string>("--control-hover-border", "--line-strong") : t.pick<string>("--line"),
            backgroundColor: state.pressed ? t.pick<string>("--surface-2") : t.pick<string>("--surface"),
          } : {}),
        },
        typeof style === "function" ? style(state) : style,
      ]}
    >
      {(state) => {
        const ink = t.pick<string>("--ink-1");
        const trackOff = t.pick<string>("--legacy-line");
        const trackOn = t.pick<string>("--primary");
        const pressed = !disabled && state.pressed;
        const track = on ? (pressed ? t.mix(ink, 10, trackOn) : trackOn) : pressed ? t.mix(ink, 12, trackOff) : trackOff;
        const translateX = x.interpolate({ inputRange: [0, 1], outputRange: [0, travel] });
        return (
          <>
            {icon && <IconSlot size={t.pick<number>("--switch-control-icon-size", 14)} color={ink}>{icon}</IconSlot>}
            {label != null && renderText(label, {
              color: ink, ...(control
                ? { fontSize: t.pick<number>("--control-font-size-sm", "--text-xs", 12), ...t.font("--font-body", t.pick<number>("--control-font-weight", "--weight-medium", 500)) }
                : { fontSize: t.pick<number>("--text-sm", 13), ...t.font("--font-body", "--weight-medium") }),
            })}
            {drawn && Control ? (
              <View style={{ width, height }} {...sim.touch}>
                <Control frame={sim.frame} accent={trackOn} dark={t.mode === "dark"} light={sim.light} />
              </View>
            ) : (
            <View style={{ width, height, borderRadius: t.pick<number>("--radius-pill", 999), backgroundColor: track }}>
              <Animated.View style={{
                position: "absolute", top: inset, left: inset, width: thumbWidth, height: thumb, borderRadius: t.pick<number>("--radius-pill", 999),
                backgroundColor: glass ? undefined : on ? t.pick<string>("--switch-thumb-color", "--on-primary") : t.pick<string>("--switch-thumb-off-color", "--switch-thumb-color", "--legacy-white"),
                boxShadow: glass ? undefined : t.pick<string>("--legacy-switch-shadow", "none"),
                // O botão de vidro incha no toque; o sólido encolhe.
                transform: [{ translateX }, { scale: pressed ? (glass ? 1.12 : 0.9) : 1 }],
              }}>
                {glass && <GlassFill kind="control" radius={thumb / 2} pressed={pressed} />}
              </Animated.View>
            </View>
            )}
          </>
        );
      }}
    </Pressable>
  );
});

/**
 * As molas e o arrasto do switch de vidro (useGlassSwitch da web): o botão anda com mola (omega 15,
 * zeta 0,7), segue o dedo (omega 40) e, solto ainda em movimento, vai para onde foi jogado; no
 * toque e enquanto anda, a lente cresce 1,55 vez e fica clara.
 */
function useGlassSwitch(on: boolean, active: boolean, reduced: boolean, height: number, setOn: (next: boolean) => void) {
  const s = useRef({ pos: { x: on ? 1 : 0, v: 0 } as Spring, press: { x: 0, v: 0 } as Spring, light: { x: 0, v: 0 } as Spring, pressed: false, dragPos: null as number | null, at: { x: 0, y: 0 } }).current;
  const drag = useRef<{ startX: number; startPos: number; moved: boolean; trail: { x: number; t: number }[] } | null>(null);
  const decided = useRef<boolean | null>(null);
  const [wake, setWake] = useState(0);
  const unit = height / SWITCH.track.h;
  useFrameLoop((dt) => {
    const target = s.dragPos ?? (on ? 1 : 0);
    if (reduced) {
      s.pos = { x: target, v: 0 };
      s.press = { x: s.pressed ? 1 : 0, v: 0 };
      return false;
    }
    const travelling = s.dragPos === null && Math.abs(s.pos.x - target) > 0.08;
    const a = s.dragPos !== null ? stepSpring(s.pos, target, 40, 1, dt) : stepSpring(s.pos, target, 15, 1 - SWITCH.bounce, dt);
    const b = stepSpring(s.press, s.pressed || travelling ? 1 : 0, PRESS.omega, PRESS.zeta, dt);
    const c = stepLight(s.light, s.pressed, dt);
    return a || b || c;
  }, [on, wake], active);
  const frame = switchFrame(height, s.pos.x, s.press.x);
  const centre = lensCenter(frame);
  const touch = {
    onTouchStart(e: GestureResponderEvent) {
      const x = e.nativeEvent.locationX;
      s.pressed = true;
      s.at = { x, y: e.nativeEvent.locationY };
      decided.current = null;
      drag.current = { startX: x, startPos: on ? 1 : 0, moved: false, trail: [{ x, t: e.nativeEvent.timestamp }] };
      setWake((n) => n + 1);
    },
    onTouchMove(e: GestureResponderEvent) {
      const d = drag.current;
      if (!d) return;
      const x = e.nativeEvent.locationX;
      d.trail.push({ x, t: e.nativeEvent.timestamp });
      while (d.trail.length > 2 && e.nativeEvent.timestamp - d.trail[0].t > SWITCH.flick.window) d.trail.shift();
      const dx = x - d.startX;
      if (!d.moved && Math.abs(dx) < 3) return;
      d.moved = true;
      s.dragPos = Math.max(0, Math.min(1, d.startPos + dx / (SWITCH_TRAVEL * unit)));
      setWake((n) => n + 1);
    },
    onTouchEnd(e: GestureResponderEvent) {
      const d = drag.current;
      drag.current = null;
      s.pressed = false;
      if (d?.moved) {
        const first = d.trail[0];
        const span = e.nativeEvent.timestamp - first.t;
        const speed = span > 0 && span <= SWITCH.flick.window * 2 ? (e.nativeEvent.locationX - first.x) / span : 0;
        decided.current = Math.abs(speed) >= SWITCH.flick.speed ? speed > 0 : (s.dragPos ?? 0) > 0.5;
        // O dedo que saiu do switch não gera toque: a decisão do arrasto vale assim mesmo.
        setTimeout(() => {
          const want = decided.current;
          decided.current = null;
          if (want !== null && want !== on) setOn(want);
        }, 0);
      }
      s.dragPos = null;
      setWake((n) => n + 1);
    },
    onTouchCancel() {
      drag.current = null;
      s.pressed = false;
      s.dragPos = null;
      setWake((n) => n + 1);
    },
  };
  return {
    frame,
    touch: active ? touch : {},
    light: s.light.x > 0.001 ? { x: s.at.x - centre.x, y: s.at.y - centre.y, amount: s.light.x } : null,
    /** O toque que encerra um arrasto obedece ao arrasto, não à alternância. */
    decide(next: boolean) {
      const want = decided.current;
      decided.current = null;
      return want ?? next;
    },
  };
}
