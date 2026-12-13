"use client";
// Material vidro do refy: o tema diz `"material": "glass"` e os componentes que têm superfície
// (Button, Card, Segmented, Switch) põem a camada de vidro como primeiro filho. Sem WebGL2, antes
// do primeiro quadro ou com o material desligado, vale o CSS do tema; nada some.
//
// O motor (liquidGlass/) é o do Liquid Glass UI, MIT, de Bilal Abdullah Gürşen
// (github.com/bilalgursen/liquid-glass, commit 476bd84). As constantes do cartão vêm de
// glass-card.tsx do mesmo projeto: a aparência depende delas, então não são reajustadas aqui.
import { Suspense, createContext, lazy, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useMaterial } from "../lib/themeScope";
import type { GlassLayerProps, GlassOptics } from "./liquidGlass/glass-layer";
import type { GlassLensProps } from "./liquidGlass/glass-lens";
import type { GlassPopup, GlassPopupOpening } from "./liquidGlass/glass-popup";

export type RefyMaterial = "solid" | "glass";

// O motor (~56 kB gzip) espera o navegador ficar ocioso: um vidro abaixo da dobra, como o slide do
// Vidro na vitrine de temas da home, não entra na primeira carga (orçamento de JS da home, 10/12).
// Até ele chegar vale o CSS do tema, como sem WebGL2. O timeout garante a chegada em até 1,5 s.
let idle: Promise<void> | null = null;
function whenIdle(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  idle ??= new Promise<void>((done) => {
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(() => done(), { timeout: 1500 });
    else window.setTimeout(done, 1);
  });
  return idle;
}
const parts = () => whenIdle().then(() => import("./GlassParts"));
const LazyLayer = lazy(() => parts().then((m) => ({ default: m.Layer })));
const LazyLens = lazy(() => parts().then((m) => ({ default: m.Lens })));
function GlassLayer(props: GlassLayerProps) {
  return <Suspense fallback={null}><LazyLayer {...props} /></Suspense>;
}
/** Lente da seleção do Segmented: primeiro filho do grupo, no material vidro. */
export function GlassLens(props: GlassLensProps) {
  return <Suspense fallback={null}><LazyLens {...props} /></Suspense>;
}

const LazyBridge = lazy(() => parts().then((m) => ({ default: m.PopupBridge })));
const LazyAnchor = lazy(() => parts().then((m) => ({ default: m.PopupAnchor })));
const LazySurface = lazy(() => parts().then((m) => ({ default: m.PopupSurface })));

// O botão que abre um painel de vidro desenha a parte do botão na forma comum (glass-popup.tsx):
// o vidro dele cresce até virar o painel e volta. O contexto vale só em volta do botão.
const GlassAnchorContext = createContext<GlassPopup | null>(null);
export const GlassAnchorProvider = GlassAnchorContext.Provider;

// O vidro lê a página por uma foto do DOM, e a foto não enxerga o painel de vidro (é WebGL): um campo
// dentro do diálogo via a página de trás, e os itens dela pareciam texto digitado no campo (rodada dos
// templates, 11/12). Dentro do painel o vidro aninhado cobre quase tudo com a cor da superfície.
const GlassPaneContext = createContext(false);
export const GlassPaneProvider = GlassPaneContext.Provider;

/**
 * O popup de vidro de um botão e do painel que ele abre. `popup` é nulo fora do material vidro e
 * até o motor chegar; `bridge` vai em qualquer lugar da árvore do componente.
 */
export function useGlassPopup(opening: GlassPopupOpening, matchWidth = false): { popup: GlassPopup | null; bridge: ReactNode } {
  const glass = useMaterial() === "glass";
  const [popup, setPopup] = useState<GlassPopup | null>(null);
  const onReady = useCallback((next: GlassPopup | null) => setPopup(() => next), []);
  const bridge = glass ? <Suspense fallback={null}><LazyBridge opening={opening} matchWidth={matchWidth} onReady={onReady} /></Suspense> : null;
  return { popup: glass ? popup : null, bridge };
}

/** A parte do painel: primeiro filho do conteúdo do popup. */
export function GlassPopupFill({ popup }: { popup: GlassPopup }): ReactNode {
  return <Suspense fallback={null}><LazySurface popup={popup} /></Suspense>;
}

/** Atributos do anfitrião do vidro; vazio quando o tema não usa vidro. */
export function useGlassHost(): Record<string, string> {
  return useMaterial() === "glass" ? { "data-glass-host": "" } : {};
}

const CARD_OPTICS: GlassOptics = {
  bendMode: "radial",
  borderColor: "#000000",
  borderAlpha: 0,
  borderWidth: 0.95,
  outlineColor: "#000000",
  outlineAlpha: 0,
  outlineWidth: 0.1,
  frostMix: 1,
  frostEdge: 1,
  saturation: 1.5,
  refraction: 1,
  bendDepth: 0.7,
  bendCurve: 12,
  dispersion: 0,
  magnify: 0,
  light: 0,
  cursorLight: false,
  shadow: 0,
  dark: { tintColor: "#282828", tint: 0.62, borderColor: "#ffffff", borderAlpha: 0.45, outlineColor: "#000000", outlineAlpha: 0.17 },
};
// Campo: o vidro do GlassInput (glass-input.tsx), tinta 0,74 e fosco de 3,5 px, parado sob o dedo.
// A sombra é a do campo solto da vitrine deles (1,74 / 4,17 / 1,82) encurtada: em formulário um campo
// fica a 30 px do próximo, e aquela sombra cobria o rótulo de baixo e era cortada pela borda do painel.
const FIELD_OPTICS: GlassOptics = {
  outlineColor: "#000000", outlineAlpha: 0.13, outlineWidth: 0.85, inner: 0.25, reflection: 0.25, caustic: 0.25,
  rim: 0.75, mirror: 0.25, saturation: 2, shadow: 0.7, shadowSoftness: 2, shadowOffset: 0.8, shadowFlush: true,
};
// Campo dentro do diálogo: o painel por trás não aparece na foto da página, então o campo cobre e
// desfoca tudo e o aro não espelha a página de trás.
const FIELD_IN_PANE_OPTICS: GlassOptics = { ...FIELD_OPTICS, frostMix: 1, mirror: 0 };
// Painel: o vidro do GlassDialog (glass-dialog.tsx), tinta 0,6, fosco de 10,25 px que deixa passar 11% da
// página, e linha de 0,3 px; sombra mais funda que a do cartão, porque o painel fica acima da página.
const PANE_OPTICS: GlassOptics = {
  ...CARD_OPTICS,
  borderColor: "#000000", borderAlpha: 0.08, borderWidth: 0.3, frostMix: 0.89, frostEdge: 1.15, bendDepth: 0.7, bendCurve: 12,
  dark: { tintColor: "#000000", borderColor: "#ffffff", borderAlpha: 0.79 },
};
// Diálogo: fosco inteiro. Os 11% de página nítida da referência viravam texto fantasma no painel.
const DIALOG_OPTICS: GlassOptics = { ...PANE_OPTICS, frostMix: 1 };
// Painel solto (menu, notificações): sem véu e quase sempre sobre cartões brancos; sem contorno ele
// some no fundo (menu do card do quadro, menu da conta). Leva contorno e fosco inteiro.
const FLOAT_OPTICS: GlassOptics = { ...PANE_OPTICS, frostMix: 1, outlineColor: "#000000", outlineAlpha: 0.18, outlineWidth: 0.85, dark: { ...PANE_OPTICS.dark, outlineColor: "#ffffff", outlineAlpha: 0.14 } };
// Sombras das superfícies que abrem sobre a página: diálogo, aviso (glass-toast) e faixa do acordeão (glass-accordion).
const PANE_SHADOWS = { pane: "0 28px 70px rgb(0 0 0 / 0.16)", toast: "0 10px 30px rgb(0 0 0 / 0.1)", tile: "0 1px 2px rgb(0 0 0 / 0.05)" } as const;
const CARD_SHADOW = "0 16.5px 36px rgba(0, 0, 0, 0.08), 0 26.4px 55.9px rgba(0, 0, 0, 0.08)";

export interface GlassFillProps {
  /** `control`: incha sob o ponteiro e cresce no clique. `surface`: cartão parado e fosco. `field`: campo de texto. `pane`: painel de diálogo ou flutuante, acima da página. `toast`: aviso. `tile`: faixa do acordeão. `float`: painel flutuante solto (notificações, seletor de cor). */
  kind?: "control" | "surface" | "field" | "pane" | "toast" | "tile" | "float";
  /** Controle sobre a cor da marca: o vidro tinge com o fundo do próprio anfitrião. */
  tinted?: boolean;
}

/** Primeiro filho do anfitrião. Não desenha nada fora do material vidro. */
export function GlassFill({ kind = "control", tinted = false }: GlassFillProps): ReactNode {
  const glass = useMaterial() === "glass";
  const anchor = useContext(GlassAnchorContext);
  const inPane = useContext(GlassPaneContext);
  const optics = useMemo(() => ({ surface: CARD_OPTICS, field: FIELD_OPTICS, pane: DIALOG_OPTICS, toast: PANE_OPTICS, tile: PANE_OPTICS, float: FLOAT_OPTICS, control: undefined })[kind], [kind]);
  if (!glass) return null;
  if (anchor && kind === "control") return <Suspense fallback={null}><LazyAnchor popup={anchor} /></Suspense>;
  if (kind === "field") return <GlassLayer material="clear" tint={inPane ? 0.98 : 0.74} blur={inPane ? 14 : 3.5} swell={false} optics={inPane ? FIELD_IN_PANE_OPTICS : optics} backdrop={inPane ? "[data-glass-pane]" : undefined} />;
  if (kind === "pane" || kind === "toast" || kind === "tile" || kind === "float") {
    // O painel flutuante solto não tem véu: com a tinta 0,6 do diálogo dava para ler o texto da
    // página atrás das notificações. Ele cobre mais e desfoca mais; diálogo e menu que cresce do
    // botão seguem a medida da referência. O diálogo também cobre mais: com 0,6 o texto da página
    // atravessava o painel e se confundia com o conteúdo dele (board, agenda, biblioteca).
    const floating = kind === "float";
    const dialog = kind === "pane";
    return (
      <>
        <GlassLayer material="clear" tint={floating ? 0.9 : dialog ? 0.9 : 0.6} blur={floating ? 20 : dialog ? 18 : 10.25} swell={false} optics={optics} />
        <span aria-hidden="true" data-refy-glass-shadow="" style={{ position: "absolute", inset: 0, borderRadius: "inherit", pointerEvents: "none", zIndex: -3, boxShadow: PANE_SHADOWS[floating ? "pane" : kind] }} />
      </>
    );
  }
  if (kind === "surface") {
    return (
      <>
        <GlassLayer material={tinted ? "tinted" : "clear"} tint={inPane ? 0.96 : 0.85} blur={3} swell={false} optics={optics} />
        <span aria-hidden="true" data-refy-glass-shadow="" style={{ position: "absolute", inset: 0, borderRadius: "inherit", pointerEvents: "none", zIndex: -2, boxShadow: CARD_SHADOW }} />
      </>
    );
  }
  return <GlassLayer material={tinted ? "tinted" : "clear"} tint={inPane ? 0.9 : undefined} />;
}
