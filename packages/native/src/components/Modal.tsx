import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Modal as RNModal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import type { ViewProps } from "react-native";
import Svg, { Path } from "react-native-svg";
import type { ModalCoreProps } from "@refy-design/web/contracts";
import { GlassFill, GlassNest, useMaterial } from "../material";
import { useRefy } from "../theme";
import { renderText } from "../primitives";
import { useReducedMotion } from "../hooks";
import { useNativeFlush } from "../nativeFlush";

export interface ModalProps extends ModalCoreProps, Omit<ViewProps, "children" | "role"> {}

/**
 * Modal centralizado com scrim. Fecha no botão voltar do Android (onRequestClose), no toque
 * fora e no ✕. O foco preso da web vem do próprio Modal do RN (accessibilityViewIsModal).
 */
export function Modal({ role = "dialog", hideCloseButton = false, closeOnBackdrop = true, ariaDescribedBy, open, onClose, title, ariaLabel = "Janela modal", footer, width = 520, children, style, ...rest }: ModalProps) {
  const t = useRefy();
  const glass = useMaterial() === "glass";
  const reduced = useReducedMotion(t.pick("--motion-reduced", 0) === 1);
  const { height: screenHeight } = useWindowDimensions();
  const [present, setPresent] = useState(open);
  // O Modal do RN aparece uns 300 ms depois de montar (iPhone, rodada 9): a entrada começa quando
  // ele aparece (onShow), senão o esmaecer acabava antes e o diálogo surgia de um quadro para o
  // outro. Sem onShow (teste, plataforma que não chama), começa em 500 ms.
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!present) { setShown(false); return; }
    if (shown) return;
    const id = setTimeout(() => setShown(true), 500);
    return () => clearTimeout(id);
  }, [present, shown]);
  // O vidro do painel entra liso e vira vidro em +100 ms na tela, como a web. A troca leva uns 40 ms
  // para chegar à tela do iPhone (rodada 19: 100 ms viravam 125 a 146), então o tempo é 65 ms.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!shown) { setSettled(false); return; }
    const id = setTimeout(() => setSettled(true), 65);
    return () => clearTimeout(id);
  }, [shown]);
  const progress = useRef(new Animated.Value(open ? 1 : 0)).current;
  useEffect(() => {
    if (open) setPresent(true);
    if (open && !shown) return;
    const run = Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: reduced ? 0 : t.pick<number>(open ? "--motion-orientation-duration" : "--motion-orientation-exit-duration", open ? 240 : 160),
      easing: Easing.bezier(...t.easing(open ? "--motion-ease-enter" : "--motion-ease-exit")),
      useNativeDriver: true,
    });
    run.start(({ finished }) => { if (finished && !open) setPresent(false); });
    return () => run.stop();
  }, [open, shown, reduced, progress, t]);
  useEffect(() => {
    if (open && typeof title === "string") AccessibilityInfo.announceForAccessibility(title);
  }, [open, title]);
  // Abrir, aparecer, assentar e sumir chegam por timer e pelo fim da animação nativa: sem um empurrão
  // nativo, o iPhone mostrava o diálogo já em vidro e deixava um fantasma do diálogo fechado (rodada 17).
  const flush = useNativeFlush(`${open}/${shown}/${settled}/${present}`);
  if (!present) return flush;
  const line = t.pick<string>("--line");
  const scrimPadding = t.size("--dialog-scrim-padding", 32);
  // --dialog-max-height é calc(100dvh - 64px) na web; calc não vira token nativo.
  const maxHeight = screenHeight - 2 * scrimPadding;
  const bodySize = t.size("--text-base", 14);
  const h5 = t.size("--text-h5", 18);
  return (
    <>
    {flush}
    <RNModal transparent visible animationType="none" statusBarTranslucent onRequestClose={onClose} onShow={() => setShown(true)}>
      <View style={{ flex: 1 }}>
        {/* Só o véu esmaece ao abrir. No vidro o cartão entra opaco, liso, como na web: esmaecido
            junto, o liso saía translúcido e a página aparecia através dele (iPhone, rodada 18). */}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: progress, backgroundColor: t.pick<string>("--legacy-modal-scrim") }]} />
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          onPress={open && closeOnBackdrop ? onClose : undefined}
          style={{ flex: 1, padding: scrimPadding, alignItems: "center", justifyContent: t.pick<string>("--dialog-align", "center") as "center" }}
        >
          <Animated.View
            accessibilityViewIsModal
            accessibilityRole={role === "alertdialog" ? "alert" : undefined}
            accessibilityLabel={!title ? ariaLabel : typeof title === "string" ? title : undefined}
            aria-describedby={ariaDescribedBy}
            onStartShouldSetResponder={() => true}
            {...rest}
            style={[{
              width: "100%",
              maxWidth: width,
              maxHeight,
              overflow: glass ? "visible" : "hidden",
              backgroundColor: glass ? undefined : t.pick<string>("--dialog-surface", "--surface"),
              borderWidth: t.size("--dialog-border-width", 0),
              borderColor: t.pick<string>("--dialog-border-color", "--line"),
              borderRadius: t.size("--dialog-radius", t.pick<number>("--radius-xl", 16)),
              boxShadow: glass ? undefined : t.pick<string>("--dialog-shadow", "--elev-5", "") || undefined,
              opacity: glass && open ? 1 : progress,
              transform: [
                { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) },
                { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.99, 1] }) },
              ],
            }, style]}
          >
            {glass && <GlassFill kind="pane" radius={t.size("--dialog-radius", t.pick<number>("--radius-xl", 16))} solid={!settled} />}
            <GlassNest>
            {title != null && (
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16, paddingTop: 18, paddingBottom: 18, paddingRight: 20, paddingLeft: 24, borderBottomWidth: glass ? 0 : 1, borderBottomColor: line }}>
                <View accessibilityRole="header" style={{ flexShrink: 1 }}>
                  {renderText(title, { color: t.pick<string>("--ink-1"), fontSize: h5, letterSpacing: -0.01 * h5, ...t.font("--font-headline", "--weight-semi") })}
                </View>
                {!hideCloseButton && (
                  <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={onClose} hitSlop={6} style={({ pressed }) => ({ width: t.size("--icon-button-md", 32), height: t.size("--icon-button-md", 32), alignItems: "center", justifyContent: "center", borderRadius: t.pick<number>("--control-radius", "--radius-default", 6), backgroundColor: pressed ? t.mix(t.pick<string>("--ink-1"), 9, "transparent") : "transparent" })}>
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={t.pick<string>("--ink-1")} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><Path d="M18 6 6 18M6 6l12 12" /></Svg>
                  </Pressable>
                )}
              </View>
            )}
            <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ padding: 24 }}>
              {renderText(children, { color: t.pick<string>("--ink-2"), fontSize: bodySize, lineHeight: Math.round(bodySize * 1.55), ...t.font("--font-body", "--weight-regular") })}
            </ScrollView>
            {footer != null && (
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 10, paddingVertical: 16, paddingHorizontal: 24, borderTopWidth: glass ? 0 : 1, borderTopColor: line, backgroundColor: glass ? undefined : t.pick<string>("--surface-2") }}>{footer}</View>
            )}
            </GlassNest>
          </Animated.View>
        </Pressable>
      </View>
    </RNModal>
    </>
  );
}
