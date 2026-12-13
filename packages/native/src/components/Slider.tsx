import { useRef, useState } from "react";
import { Text, View } from "react-native";
import type { AccessibilityActionEvent, ViewProps } from "react-native";
import type { SliderCoreProps } from "@refy-design/web/contracts";
import { useRefy } from "../theme";
import { useReducedMotion } from "../hooks";
import { GlassFill, useMaterial } from "../material";
import { useGlassControlRenderer } from "../glassRegistry";
import { PRESS, SLIDER, SLIDER_AREA, lensCenter, sliderFrame, stepLight, stepSpring } from "../glassControls";
import type { Spring } from "../glassControls";
import { useFrameLoop } from "../glassLoop";
import { Header, clamp, mono, snap, thumbStyle, useTrackGesture } from "./Track";

export interface SliderProps extends SliderCoreProps, Omit<ViewProps, "children"> {}

const HEIGHT = 28;
// Vidro (web: GlassSlider): trilho de 12 e lente de 50 por 26 que cresce para 92 por 45 no arrasto.
const GLASS = { track: 12, lens: { w: 50, h: 26 }, swell: 1.76 };

/**
 * Controle contínuo arrastável. Tocar na trilha leva o controle ao ponto; arrastar segue o dedo.
 * Com leitor de tela, deslizar para cima ou para baixo anda um passo.
 */
export function Slider({ min = 0, max = 100, step = 1, value, defaultValue, onChange, label, hideLabel = false, formatValue = String, showValue: showValueProp = true, ticks, marks, disabled, style, ...rest }: SliderProps) {
  const t = useRefy();
  const glass = useMaterial() === "glass";
  // Com o Skia, trilho, preenchimento e lente são o shader dos controles da web (GlassSlider).
  const Control = useGlassControlRenderer();
  const drawn = glass && Control !== null;
  const bar = glass ? GLASS.track : 4;
  const reduced = useReducedMotion(t.pick<number>("--motion-reduced", 0) === 1);
  const [internal, setInternal] = useState(defaultValue ?? min);
  const [dragging, setDragging] = useState(false);
  const current = clamp(value !== undefined ? value : internal, min, max);
  const ratio = max === min ? 0 : (current - min) / (max - min);
  const commit = (next: number) => {
    const fixed = snap(next, min, max, step);
    if (fixed === current) return;
    if (value === undefined) setInternal(fixed);
    onChange?.(fixed);
  };
  const touchAt = useRef({ x: 0, y: 0 });
  const gesture = useTrackGesture(min, max, disabled, { onStart: (v) => { setDragging(true); commit(v); }, onMove: commit, onEnd: () => setDragging(false) });
  const sim = useGlassSlider(ratio, dragging, gesture.width, drawn, reduced);
  const readout = formatValue(current);
  const showValue = showValueProp && !hideLabel;
  const stepCount = marks ? marks.length - 1 : 0;
  const valueText = marks ? marks[Math.round((current - min) / step)] ?? readout : readout;
  const onAction = (e: AccessibilityActionEvent) => commit(current + (e.nativeEvent.actionName === "increment" ? step : -step));
  return (
    <View {...rest} style={[{ width: "100%", maxWidth: 520, opacity: disabled ? 0.55 : 1 }, style]}>
      <Header t={t} label={hideLabel ? undefined : label} readout={showValue ? readout : undefined} />
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min: Math.round(min), max: Math.round(max), now: Math.round(current), text: valueText }}
        accessibilityState={{ disabled: Boolean(disabled) }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={onAction}
        hitSlop={{ top: 8, bottom: 8 }}
        onLayout={gesture.onLayout}
        {...gesture.handlers}
        onTouchStart={(e) => { touchAt.current = { x: e.nativeEvent.locationX, y: e.nativeEvent.locationY }; }}
        style={{ height: glass ? SLIDER_AREA : HEIGHT, justifyContent: "center" }}
      >
        {drawn && Control && gesture.width > 0 ? (
          <Control frame={sim.frame} accent={t.pick<string>("--primary")} dark={t.mode === "dark"} light={sim.light(touchAt.current)} />
        ) : null}
        {!drawn && <View pointerEvents="none" style={{ height: bar, borderRadius: t.pick<number>("--radius-pill", 999), backgroundColor: glass ? (t.mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.055)") : t.pick<string>("--line", "--surface-container-high") }} />}
        {!drawn && <View pointerEvents="none" style={{ position: "absolute", left: 0, width: `${ratio * 100}%`, height: bar, borderRadius: t.pick<number>("--radius-pill", 999), backgroundColor: t.pick<string>("--primary") }} />}
        {marks && marks.map((_, i) => (
          <View key={i} pointerEvents="none" style={{ position: "absolute", left: (i / stepCount) * gesture.width - 2, width: 4, height: 4, borderRadius: 2, backgroundColor: t.pick<string>("--ink-4", "--outline") }} />
        ))}
        {drawn ? null : glass ? (
          <View pointerEvents="none" style={{
            position: "absolute", top: "50%", left: ratio * gesture.width, width: GLASS.lens.w, height: GLASS.lens.h,
            marginLeft: -GLASS.lens.w / 2, marginTop: -GLASS.lens.h / 2,
            transform: dragging && !reduced ? [{ scale: GLASS.swell }] : undefined,
          }}>
            <GlassFill kind="control" radius={GLASS.lens.h / 2} pressed={dragging} />
          </View>
        ) : (
          <View pointerEvents="none" style={thumbStyle(t, 18, ratio * gesture.width, dragging, reduced)} />
        )}
      </View>
      {marks ? (
        <View style={{ marginTop: 10, flexDirection: "row", justifyContent: "space-between" }}>{marks.map((m) => <Text key={m} style={mono(t, "--text-eyebrow")}>{m}</Text>)}</View>
      ) : ticks && (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ marginTop: 10, flexDirection: "row", justifyContent: "space-between" }}>
          {ticks.map((tick) => <Text key={tick} style={{ ...mono(t, "--text-eyebrow"), textTransform: t.pick<string>("--interface-label-transform", "uppercase") as "uppercase", letterSpacing: t.size("--interface-label-tracking", t.size("--tracking-uppercase", 1.8, 11), 11) }}>{tick}</Text>)}
        </View>
      )}
    </View>
  );
}

/**
 * As molas da lente do slider de vidro (useGlassSlider da web): o valor segue com mola (omega 30),
 * a lente estica com a velocidade e, segurada, abre de pílula fosca em lente clara.
 */
function useGlassSlider(ratio: number, held: boolean, width: number, active: boolean, reduced: boolean) {
  const s = useRef({ value: { x: ratio, v: 0 } as Spring, press: { x: 0, v: 0 } as Spring, light: { x: 0, v: 0 } as Spring, stretch: 0 }).current;
  const unit = SLIDER.px / SLIDER.track;
  const len = Math.max(width / unit, 1);
  useFrameLoop((dt) => {
    if (reduced) {
      s.value = { x: ratio, v: 0 };
      s.press = { x: held ? 1 : 0, v: 0 };
      s.stretch = 0;
      return false;
    }
    const moving = stepSpring(s.value, ratio, SLIDER.smoothing, 1, dt);
    const speed = s.value.v * len;
    const stretch = Math.max(-0.04, Math.min(0.04, speed * 3e-5 * SLIDER.stretch));
    s.stretch += (stretch - s.stretch) * Math.min(1, dt * 18);
    const pressing = stepSpring(s.press, held ? 1 : 0, PRESS.omega, PRESS.zeta, dt);
    const lit = stepLight(s.light, held, dt);
    return moving || pressing || lit || Math.abs(s.stretch) > 1e-4;
  }, [ratio, held, width], active);
  const frame = sliderFrame(Math.max(width, 1), s.value.x, s.press.x, s.stretch);
  const centre = lensCenter(frame);
  return {
    frame,
    // O ponto do toque é do trilho; a área do slider começa no mesmo canto que a tela do vidro conta.
    light: (at: { x: number; y: number }) => (s.light.x > 0.001 ? { x: at.x - centre.x, y: at.y - centre.y, amount: s.light.x } : null),
  };
}
