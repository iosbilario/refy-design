import { useEffect, useRef, useState } from "react";
import { Animated, LayoutAnimation, Pressable, View } from "react-native";
import type { ViewProps } from "react-native";
import Svg, { Path } from "react-native-svg";
import type { AccordionCoreProps, AccordionItem } from "@refy-design/web/contracts";
import { GlassFill, useMaterial } from "../material";
import { useRefy } from "../theme";
import type { RefyContext } from "../theme";
import { useControllable, useReducedMotion } from "../hooks";
import { baseText, hitSlopFor, lineHeight, paddingFrom, renderText } from "../primitives";
import { useFrameLoop } from "../glassLoop";
import { requestGlassRefresh } from "../glassRegistry";
import { useNativeFlush } from "../nativeFlush";

export type { AccordionItem };
export interface AccordionProps extends AccordionCoreProps, Omit<ViewProps, "children"> {}

/** Abre e fecha o conteúdo com a mesma transição de altura nos dois sentidos, e respeita movimento reduzido. */
export function animateDisclosure(t: RefyContext, reduced: boolean) {
  if (reduced) return;
  LayoutAnimation.configureNext(LayoutAnimation.create(t.pick<number>("--motion-context-duration", 180), "easeInEaseOut", "opacity"));
}

function Chevron({ open, color, size, path, to, reduced }: { open: boolean; color: string; size: number; path: string; to: string; reduced: boolean }) {
  const t = useRefy();
  const turn = useRef(new Animated.Value(open ? 1 : 0)).current;
  useEffect(() => {
    const anim = Animated.timing(turn, { toValue: open ? 1 : 0, duration: reduced ? 0 : t.pick<number>("--motion-context-duration", 180), useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [open, reduced, t, turn]);
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", to] });
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><Path d={path} /></Svg>
    </Animated.View>
  );
}

/** Seções que abrem e fecham. `single` mantém uma aberta; `multiple` permite várias. */
export function Accordion({ items, type = "single", value, defaultValue = [], onChange, variant = "default", size = "default", leadingIndicator = false, indentContent = false, style, ...rest }: AccordionProps) {
  const t = useRefy();
  const reduced = useReducedMotion(t.pick<number>("--motion-reduced", 0) === 1);
  const [open, setOpen] = useControllable(value, defaultValue, onChange);
  const small = size === "sm";
  const plain = variant === "plain";
  const joined = variant === "joined";
  const line = t.pick<string>("--line");
  // Vidro (web: glass-accordion, faixas): cada item é uma faixa; a aberta se afasta 10 pt e
  // arredonda os quatro cantos, e as vizinhas arredondam o canto voltado para ela.
  const glass = useMaterial() === "glass" && !plain;
  const tileRadius = t.pick<number>("--accordion-item-radius", 18);
  const triggerPad = small
    ? paddingFrom(t, "--accordion-sm-trigger-padding", [t.pick<number>("--space-2", 8), t.pick<number>("--space-3", 12)])
    : paddingFrom(t, "--accordion-trigger-padding", [t.pick<number>("--space-3", 12), t.pick<number>("--space-4", 16)]);
  const contentPad = small
    ? paddingFrom(t, "--accordion-sm-content-padding", [0, t.pick<number>("--space-3", 12), t.pick<number>("--space-2", 8)])
    : paddingFrom(t, "--accordion-content-padding", [0, t.pick<number>("--space-4", 16), t.pick<number>("--space-3", 12)]);
  if (plain) { triggerPad.paddingLeft = 0; triggerPad.paddingRight = 0; contentPad.paddingLeft = 0; contentPad.paddingRight = 0; }
  const titleSize = small ? t.pick<number>("--accordion-sm-trigger-size", "--text-sm", 13) : t.pick<number>("--accordion-trigger-size", "--text-base", 14);
  const contentSize = small ? t.pick<number>("--accordion-sm-content-size", "--text-xs", 12) : t.pick<number>("--accordion-content-size", "--text-sm", 13);
  const leadGap = t.pick<number>("--accordion-lead-gap", 10);
  const rowHeight = titleSize * 1.4 + triggerPad.paddingTop + triggerPad.paddingBottom;
  // Vidro: a faixa abre como na web, em --motion-context-duration, crescendo a altura, afastando
  // e arredondando aos poucos. O LayoutAnimation dava um salto de 1 a 3 quadros no iPhone, com o
  // conteúdo fora da faixa no primeiro (rodada 23).
  const openKey = open.join("|");
  const anim = useRef<Record<string, number>>({}).current;
  for (const item of items) if (anim[item.id] === undefined) anim[item.id] = open.includes(item.id) ? 1 : 0;
  const duration = reduced ? 0 : t.pick<number>("--motion-context-duration", 180) / 1000;
  useFrameLoop((dt) => {
    let moving = false;
    let changed = false;
    for (const item of items) {
      const target = open.includes(item.id) ? 1 : 0;
      const x = anim[item.id];
      if (x === target) continue;
      const next = duration === 0 ? target : x + Math.sign(target - x) * (dt / duration);
      anim[item.id] = target > x ? Math.min(target, next) : Math.max(target, next);
      if (anim[item.id] !== target) moving = true;
      else changed = true;
    }
    if (!moving && changed) requestGlassRefresh();
    return moving;
  }, [openKey], glass);
  const flush = useNativeFlush(openKey, glass);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const eased = (id: string) => { const x = anim[id] ?? 0; return x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2; };
  const toggle = (id: string) => {
    if (!glass) animateDisclosure(t, reduced);
    const isOpen = open.includes(id);
    setOpen(type === "single" ? (isOpen ? [] : [id]) : isOpen ? open.filter((x) => x !== id) : [...open, id]);
  };
  return (
    <View
      {...rest}
      style={[{
        gap: joined || glass ? 0 : t.pick<number>("--accordion-gap", 0), overflow: glass ? "visible" : "hidden",
        ...(plain || glass ? {} : {
          borderWidth: joined ? t.pick<number>("--surface-border-width", 1) : t.pick<number>("--accordion-border-width", "--surface-border-width", 1),
          borderColor: line, borderRadius: t.pick<number>("--radius-md", 10), backgroundColor: t.pick<string>("--accordion-surface", "--surface"),
        }),
      }, style]}
    >
      {items.map((item, index) => {
        const isOpen = open.includes(item.id);
        const itemBorder = joined || plain ? 0 : t.pick<number>("--accordion-item-border-width", 0);
        const prevOpen = index > 0 && open.includes(items[index - 1].id);
        const nextOpen = index < items.length - 1 && open.includes(items[index + 1].id);
        const self = glass ? eased(item.id) : isOpen ? 1 : 0;
        const before = index > 0 ? (glass ? eased(items[index - 1].id) : prevOpen ? 1 : 0) : 1;
        const after = index < items.length - 1 ? (glass ? eased(items[index + 1].id) : nextOpen ? 1 : 0) : 1;
        const top = Math.max(self, before) * tileRadius;
        const bottom = Math.max(self, after) * tileRadius;
        // No vidro o conteúdo fica montado e medido também fechado (altura 0): aberto pela primeira
        // vez, sem altura conhecida, ele só crescia nos dois últimos quadros e o texto saía da faixa (rodada 24).
        const shown = glass || isOpen;
        const corners: [number, number, number, number] = [top, top, bottom, bottom];
        return (
          <View key={item.id} style={glass ? {
            borderTopLeftRadius: top, borderTopRightRadius: top, borderBottomLeftRadius: bottom, borderBottomRightRadius: bottom,
            marginTop: self * 10 + (1 - self) * (index > 0 ? -(1 - before) : 0),
            marginBottom: self * 10,
          } : {
            overflow: "hidden", borderColor: line, borderWidth: itemBorder, borderRadius: joined || plain ? 0 : t.pick<number>("--accordion-item-radius", 0),
            ...(index > 0 ? { borderTopWidth: t.pick<number>("--accordion-divider-width", 1) } : {}),
            backgroundColor: isOpen ? (joined ? t.pick<string>("--accordion-joined-open-background", "transparent") : t.pick<string>("--accordion-open-background", "transparent")) : "transparent",
          }}>
            {glass && <GlassFill kind="tile" radius={corners} />}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={typeof item.title === "string" ? item.title : undefined}
              accessibilityState={{ expanded: isOpen, disabled: Boolean(item.disabled) }}
              disabled={item.disabled}
              hitSlop={hitSlopFor(rowHeight)}
              onPress={() => toggle(item.id)}
              style={({ pressed }) => ({
                minHeight: rowHeight, ...triggerPad, flexDirection: "row", alignItems: "center", gap: 12,
                backgroundColor: pressed && !isOpen && !glass ? t.pick<string>("--legacy-surface-hover") : "transparent",
              })}
            >
              {leadingIndicator && <Chevron open={isOpen} color={t.pick<string>("--ink-2")} size={14} path="m9 6 6 6-6 6" to="90deg" reduced={reduced} />}
              <View style={{ flex: 1, minWidth: 0, marginLeft: leadingIndicator ? leadGap : 0 }}>
                {renderText(item.title, {
                  fontSize: titleSize, lineHeight: small ? lineHeight(titleSize, t.pick<number>("--accordion-sm-leading", 1.4)) : undefined,
                  color: item.disabled ? t.pick<string>("--ink-4") : t.pick<string>("--ink-1"), ...t.font(["--accordion-trigger-font", "--font-body"], 600),
                })}
              </View>
              <Chevron open={isOpen} color={t.pick<string>("--ink-3")} size={16} path="m6 9 6 6 6-6" to="180deg" reduced={reduced} />
            </Pressable>
            {shown && (
              <View
                accessibilityElementsHidden={!isOpen}
                importantForAccessibility={isOpen ? "auto" : "no-hide-descendants"}
                // O vidro da faixa chega à altura nova uns quadros depois da View (ele mede a si mesmo), e
                // o texto passava da borda dele por ~70 ms (rodada 26): o conteúdo só aparece no fim da abertura.
                style={glass && self < 1 ? { height: self * (heights[item.id] ?? 0), overflow: "hidden", opacity: Math.max(0, (self - 0.6) / 0.4) } : undefined}
              >
                <View
                  accessibilityLabel={typeof item.title === "string" ? item.title : undefined}
                  onLayout={glass ? (e) => { const h = e.nativeEvent.layout.height; setHeights((prev) => (prev[item.id] === h ? prev : { ...prev, [item.id]: h })); } : undefined}
                  // Enquanto a faixa não abriu de todo, o conteúdo fica solto (absolute) para medir a
                  // altura natural; dentro de uma caixa de altura 0 ele saía medido pela caixa (rodada 25).
                  style={{ ...(glass && self < 1 ? { position: "absolute", top: 0, left: 0, right: 0 } : {}), ...contentPad, ...(leadingIndicator && indentContent ? { paddingLeft: contentPad.paddingLeft + 14 + 12 + leadGap } : {}) }}
                >
                  {renderText(item.content, { ...baseText(t, { size: contentSize }), lineHeight: lineHeight(contentSize, 1.55) })}
                </View>
              </View>
            )}
          </View>
        );
      })}
      {flush}
    </View>
  );
}
