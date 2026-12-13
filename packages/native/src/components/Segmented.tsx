import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, ScrollView, View } from "react-native";
import type { ViewProps } from "react-native";
import type { SegmentedCoreProps, SegmentedOption } from "@refy-design/web/contracts";
import { useRefy } from "../theme";
import { hitSlopFor, paddingFrom, renderText } from "../primitives";
import { useReducedMotion } from "../hooks";
import { GlassFill, useMaterial } from "../material";
import { stepSpring } from "../glassControls";
import type { Spring } from "../glassControls";
import { useFrameLoop } from "../glassLoop";
import { useNativeFlush } from "../nativeFlush";

export type { SegmentedOption };
export interface SegmentedProps extends SegmentedCoreProps, Omit<ViewProps, "children"> {}

/**
 * Seleção única em pílula. Semântica de radiogroup; cada segmento é radio. Sem tooltip no
 * toque: em iconOnly o rótulo textual vira só o nome acessível.
 */
export function Segmented({ options, value, defaultValue, onChange, label, disabled = false, sliding: slidingProp = false, iconOnly = false, style, ...rest }: SegmentedProps) {
  // Vidro (web: Segmented.tsx): a seleção é uma lente de vidro que viaja; sempre deslizante.
  const glass = useMaterial() === "glass";
  const sliding = slidingProp || glass;
  const t = useRefy();
  const reduced = useReducedMotion(t.pick("--motion-reduced", 0) === 1);
  const [internal, setInternal] = useState(defaultValue ?? options[0]?.value);
  const current = value !== undefined ? value : internal;
  const [frames, setFrames] = useState<Record<string, { x: number; width: number }>>({});
  const x = useRef(new Animated.Value(0)).current;
  const w = useRef(new Animated.Value(0)).current;
  const active = current != null ? frames[current] : undefined;
  // Vidro: a lente anda com a mola da web (SPRINGS.slide, omega 14, zeta 0,75) e, enquanto anda,
  // fica clara e incha como no toque (glass-lens.tsx: traveling).
  const lens = useRef({ x: { x: 0, v: 0 } as Spring, w: { x: 0, v: 0 } as Spring, press: { x: 0, v: 0 } as Spring, placed: false }).current;
  if (glass && active && !lens.placed) {
    lens.x = { x: active.x, v: 0 };
    lens.w = { x: active.width, v: 0 };
    lens.placed = true;
  }
  useFrameLoop((dt) => {
    if (!active) return false;
    if (reduced) {
      lens.x = { x: active.x, v: 0 };
      lens.w = { x: active.width, v: 0 };
      return false;
    }
    const a = stepSpring(lens.x, active.x, 14, 0.75, dt);
    const b = stepSpring(lens.w, active.width, 14, 0.75, dt);
    // O aperto abre a lente enquanto ela anda (SPRINGS.press: omega 16, zeta 0,6), como glass-lens.tsx.
    const open = Math.abs(lens.x.x - active.x) > active.width * 0.06;
    const c = stepSpring(lens.press, open ? 1 : 0, 16, 0.6, dt);
    return a || b || c;
  }, [active?.x, active?.width], glass);
  // Anda enquanto está a mais de 6% da largura do destino (glass-lens.tsx: traveling).
  const traveling = glass && active !== undefined && Math.abs(lens.x.x - active.x) > active.width * 0.06;
  const pressAmount = lens.press.x;
  const [scrollX, setScrollX] = useState(0);
  const pad = t.pick<number>("--segmented-padding", 3);
  useEffect(() => {
    if (glass || !sliding || !active) return;
    const cfg = { duration: reduced ? 0 : t.pick<number>("--motion-feedback-duration", 120), easing: Easing.bezier(...t.easing("--ease-out")), useNativeDriver: false };
    const run = Animated.parallel([Animated.timing(x, { toValue: active.x, ...cfg }), Animated.timing(w, { toValue: active.width, ...cfg })]);
    run.start();
    return () => run.stop();
  }, [glass, sliding, active?.x, active?.width, reduced, t, x, w]);

  const select = (next: string) => {
    if (value === undefined) setInternal(next);
    onChange?.(next);
  };
  const groupRadius = t.pick<number>("--control-group-radius", "--radius-pill");
  const activeBg = t.pick<string>("--segment-active-background", "--surface", "--surface-container");
  const elev = t.pick<string>("--elev-1", "");
  const fontSize = t.size("--control-font-size", t.size("--text-xs", 12));
  const segHeight = t.size("--segment-height", sliding ? 28 : iconOnly ? 34 : 0);
  const activeColor = t.pick<string>("--segment-active-color", "--ink-1", "--on-surface");
  const frontText = { fontSize, lineHeight: Math.round(fontSize * 1.3), ...t.font("--font-body", t.pick<number | string>("--segment-active-weight", "--weight-medium")) };
  // O que a lente dobra (paintOptions de glass-lens.tsx): o trilho e os rótulos, cada um na cor que
  // tem agora (o escolhido, enquanto ela anda, na dos outros).
  const inkOff = t.pick<string>("--ink-3", "--on-surface-variant");
  const offFont = t.font("--font-body", "--weight-medium");
  const optPad = paddingFrom(t, "--segment-padding", [7, 14]);
  const optionHeight = segHeight || optPad.paddingTop + optPad.paddingBottom + Math.round(fontSize * 1.3);
  const back = glass && active ? {
    at: lens.x.x,
    width: Math.max(0, ...Object.values(frames).map((f) => f.x + f.width)),
    height: optionHeight,
    pad,
    radius: groupRadius,
    track: t.pick<string>("--segmented-background", "--surface-2", "--surface-container-low"),
    selected: activeColor,
    labels: options.flatMap((option) => {
      const f = frames[option.value];
      if (!f || typeof option.label !== "string" || iconOnly) return [];
      const on = option.value === current && !traveling;
      const font = on ? frontText : { ...offFont };
      return [{ text: option.label, cx: f.x + f.width / 2, cy: optionHeight / 2, color: on ? activeColor : inkOff, fontSize, fontWeight: font.fontWeight != null ? String(font.fontWeight) : undefined, fontFamily: font.fontFamily }];
    }),
  } : undefined;
  // Parada, a lente sai com display none, e cada viagem monta uma tela do Skia nova (key). No
  // iPhone (rodada 13), opacidade 0, quadro vazio e desmontar deixavam a lente da viagem anterior
  // presa na tela; só display none limpou nas três trocas, mas a mesma tela, mostrada de novo, não
  // desenhava a viagem seguinte.
  const lensRest = pressAmount < 0.01;
  const trips = useRef({ n: 0, rest: true }).current;
  if (trips.rest && !lensRest) trips.n += 1;
  trips.rest = lensRest;
  // No iPhone a última montagem da viagem (lente fora, destaque liso) só chegava à tela no
  // evento nativo seguinte: metade das trocas ficava com a lente parada até outro toque (rodadas
  // 11 a 16). Depois que a lente para, dez mudanças de 1 pt em 500 ms levam a montagem até a tela;
  // renders sem mudança nativa não bastavam (rodada 15), e com elas as 12 trocas ficaram lisas (rodada 17).
  const flush = useNativeFlush(lensRest && trips.n > 0, glass);
  const layerAt = (part: "flat" | "lens") => (
        <View key={part === "lens" ? `lens-${trips.n}` : part} pointerEvents="none" style={{ position: "absolute", top: pad, bottom: pad, left: pad + lens.x.x - scrollX, width: lens.w.x, borderRadius: groupRadius, display: part === "lens" && lensRest ? "none" : "flex" }}>
          <GlassFill kind="control" radius={groupRadius} pressed={traveling} lit={false} shift={{ x: lens.x.x - scrollX, y: 0 }} layer={{ part, color: activeBg, shadow: elev, press: pressAmount, back: part === "lens" ? back : undefined }} />
          {/* A camada da frente da web (uFront): os rótulos na cor escolhida, recortados na lente,
              sobre o fosco, somem enquanto ela clareia. */}
          {part === "lens" && pressAmount >= 0.01 && pressAmount < 0.99 && (
            <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, overflow: "hidden", borderRadius: groupRadius, opacity: 1 - Math.min(1, Math.max(0, pressAmount)) }}>
              <View style={{ position: "absolute", top: 0, bottom: 0, left: -lens.x.x, right: 0 }}>
                {options.map((option) => {
                  const f = frames[option.value];
                  return f ? <View key={option.value} style={{ position: "absolute", left: f.x, width: f.width, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>{renderText(option.label, { ...frontText, color: activeColor }, { numberOfLines: 1 })}</View> : null;
                })}
              </View>
            </View>
          )}
        </View>
      );
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      {...rest}
      style={[{ alignSelf: "flex-start", maxWidth: "100%", opacity: disabled ? 0.55 : 1, padding: t.pick<number>("--segmented-padding", 3), backgroundColor: t.pick<string>("--segmented-background", "--surface-2", "--surface-container-low"), borderWidth: t.pick<number>("--segmented-border-width", "--control-border-width", 1), borderColor: t.pick<string>("--line", "--surface-container-high"), borderRadius: groupRadius }, style]}
    >
      {/* A lente fica fora da rolagem: a ScrollView recorta, e a sombra e a borda da lente saíam
          em tracinhos colados à pílula (iPhone, 10/12). Como na web, parada ela é o destaque liso
          por baixo dos rótulos; andando, é vidro por cima deles, e o rótulo sob ela é o da foto
          dobrado (por baixo, o texto saía duas vezes: "Listaa"). */}
      {glass && active && layerAt("flat")}
      <ScrollView horizontal style={{ flexGrow: 0 }} scrollEventThrottle={16} onScroll={glass ? (e) => setScrollX(e.nativeEvent.contentOffset.x) : undefined} showsHorizontalScrollIndicator={false} scrollEnabled={!iconOnly} contentContainerStyle={{ gap: t.pick<number>("--segmented-gap", 2) }}>
        {!glass && sliding && active && (
          <Animated.View pointerEvents="none" style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: w, transform: [{ translateX: x }], borderRadius: groupRadius, backgroundColor: activeBg, boxShadow: elev || undefined }} />
        )}
        {options.map((option) => {
          const isActive = option.value === current;
          const compact = iconOnly && Boolean(option.icon) && typeof option.label === "string";
          const off = disabled || Boolean(option.disabled);
          // Enquanto a lente anda, o rótulo escolhido fica como os outros até ela chegar (data-glass-traveling).
          const color = isActive && !traveling ? t.pick<string>("--segment-active-color", "--ink-1", "--on-surface") : t.pick<string>("--ink-3", "--on-surface-variant");
          const text = { color, fontSize, lineHeight: Math.round(fontSize * 1.3), ...t.font("--font-body", isActive ? t.pick<number | string>("--segment-active-weight", "--weight-medium") : "--weight-medium") };
          const pad = compact ? { paddingTop: 6, paddingRight: 6, paddingBottom: 6, paddingLeft: 6 } : paddingFrom(t, "--segment-padding", [7, 14]);
          // Altura natural da web (padding + linha) fica explícita para o hitSlop completar 44 pt.
          const height = compact ? segHeight || 34 : segHeight || pad.paddingTop + pad.paddingBottom + Math.round(fontSize * 1.3);
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={compact ? String(option.label) : undefined}
              accessibilityState={{ checked: isActive, disabled: off }}
              disabled={off}
              onPress={() => select(option.value)}
              onLayout={(e) => {
                const { x: fx, width } = e.nativeEvent.layout;
                setFrames((prev) => (prev[option.value]?.x === fx && prev[option.value]?.width === width ? prev : { ...prev, [option.value]: { x: fx, width } }));
              }}
              hitSlop={hitSlopFor(height, compact ? height : undefined)}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                ...pad,
                width: compact ? height : undefined,
                height,
                borderRadius: groupRadius,
                opacity: option.disabled && !disabled ? 0.45 : 1,
                backgroundColor: isActive && !sliding ? activeBg : pressed ? t.mix(t.pick<string>("--ink-1"), 9, "transparent") : "transparent",
                boxShadow: isActive && !sliding && elev ? elev : undefined,
              })}
            >
              {option.icon != null && <View style={{ width: compact ? 16 : 13, height: compact ? 16 : 13 }}>{option.icon}</View>}
              {!compact && renderText(option.label, text, { numberOfLines: 1 })}
            </Pressable>
          );
        })}
      </ScrollView>
      {glass && active && layerAt("lens")}
      {flush}
    </View>
  );
}
