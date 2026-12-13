// Material vidro no celular. O tema diz `"material": "glass"` (o mesmo vidro.json da web) e os
// componentes que têm superfície põem <GlassFill> como primeira camada, atrás do conteúdo.
//
// O vidro de verdade (a tela de trás dobrada na borda, fosca e tingida) precisa do
// @shopify/react-native-skia, que é dependência opcional: quem instala o Skia importa
// "@refy-design/mobile/glass" uma vez e envolve a tela em <GlassBackdrop>. Sem isso vale o
// fosco daqui: tinta translúcida, linha e sombra, sem refração. Nada some.
//
// As medidas de cada superfície são as do Liquid Glass UI (MIT, Bilal Abdullah Gürşen), as
// mesmas que a web lê em src/material/Glass.tsx.
import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useRefy } from "./theme";
import { useGlassRenderer } from "./glassRegistry";

export { registerGlassRenderer } from "./glassRegistry";

export type RefyMaterial = "solid" | "glass";
export type GlassRadius = number | [number, number, number, number];

/** Raio do vidro como estilo de View: cada canto com o seu. */
export function radiusStyle(radius: GlassRadius) {
  if (typeof radius === "number") return { borderRadius: radius };
  const [tl, tr, br, bl] = radius;
  return { borderTopLeftRadius: tl, borderTopRightRadius: tr, borderBottomRightRadius: br, borderBottomLeftRadius: bl };
}
/** `control`: botão que incha no toque. `surface`: cartão. `field`: campo. `pane`: diálogo e painel flutuante. `toast`: aviso. `tile`: faixa do acordeão. */
export type GlassKind = "control" | "surface" | "field" | "pane" | "toast" | "tile";

/** As óticas que o renderizador de vidro lê (o subconjunto de GlassOptics da web que o celular desenha). */
export interface GlassLook {
  /** Quanto a cor da tinta cobre o que aparece por trás, 0 a 1. */
  tint: number;
  /** Fosco, em pt. 0 é vidro limpo, que só dobra. */
  blur: number;
  /** Quanto do fosco cobre a imagem nítida dobrada: 0,89 deixa 11% da página nítida passar. */
  frostMix: number;
  /** O fosco fica mais forte na borda por este fator. */
  frostEdge: number;
  saturation: number;
  /** Profundidade da dobra como fração da metade menor; 0 não dobra. */
  bendDepth: number;
  /** Curva da dobra: quanto maior, mais presa à borda. */
  bendCurve: number;
  /** Luz da borda, 0 a 1. */
  rim: number;
  borderColor: string;
  borderAlpha: number;
  borderWidth: number;
  /** Sombra de baixo: deslocamento, raio e opacidade. */
  shadow: { y: number; radius: number; opacity: number } | null;
}

const PANE: GlassLook = {
  tint: 0.6, blur: 10.25, frostMix: 0.89, frostEdge: 1.15, saturation: 1.5, bendDepth: 0.7, bendCurve: 12, rim: 0,
  borderColor: "#000000", borderAlpha: 0.08, borderWidth: 0.3, shadow: { y: 28, radius: 35, opacity: 0.16 },
};
const LOOKS: Record<GlassKind, GlassLook> = {
  control: { tint: 0.6, blur: 0, frostMix: 0, frostEdge: 1, saturation: 1.5, bendDepth: 0.35, bendCurve: 2, rim: 0.75, borderColor: "#000000", borderAlpha: 0, borderWidth: 0, shadow: { y: 4, radius: 10, opacity: 0.12 } },
  surface: { tint: 0.85, blur: 3, frostMix: 1, frostEdge: 1, saturation: 1.5, bendDepth: 0.7, bendCurve: 12, rim: 0, borderColor: "#000000", borderAlpha: 0, borderWidth: 0, shadow: { y: 16, radius: 28, opacity: 0.08 } },
  field: { tint: 0.74, blur: 3.5, frostMix: 1, frostEdge: 1, saturation: 2, bendDepth: 0.35, bendCurve: 4, rim: 0.75, borderColor: "#000000", borderAlpha: 0.13, borderWidth: 0.85, shadow: { y: 2, radius: 4, opacity: 0.06 } },
  pane: PANE,
  toast: { ...PANE, shadow: { y: 10, radius: 15, opacity: 0.1 } },
  tile: { ...PANE, shadow: { y: 1, radius: 1, opacity: 0.05 } },
};
// No escuro a tinta é preta e a linha branca a 79% (DARK do glass-popup e do glass-toast).
// As sombras de CSS da web (src/material/Glass.tsx, CARD_SHADOW e PANE_SHADOWS), com o boxShadow do RN.
const CSS_SHADOWS: Partial<Record<GlassKind, string>> = {
  surface: "0 16.5px 36px rgba(0, 0, 0, 0.08), 0 26.4px 55.9px rgba(0, 0, 0, 0.08)",
  pane: "0 28px 70px rgba(0, 0, 0, 0.16)",
  toast: "0 10px 30px rgba(0, 0, 0, 0.1)",
  tile: "0 1px 2px rgba(0, 0, 0, 0.05)",
};
const DARK_LINE = { borderColor: "#ffffff", borderAlpha: 0.79 };

export function glassLook(kind: GlassKind, mode: "light" | "dark"): GlassLook {
  const look = LOOKS[kind];
  return mode === "dark" && look.borderAlpha > 0 ? { ...look, ...DARK_LINE } : look;
}

/** O que o renderizador recebe de cada superfície. */
export interface GlassRenderProps {
  kind: GlassKind;
  look: GlassLook;
  /** Raio dos cantos, em pt: um só, ou [superior esquerdo, superior direito, inferior direito, inferior esquerdo]. */
  radius: GlassRadius;
  /** Cor da tinta: a da marca no vidro tingido; branco no claro e preto no escuro no vidro limpo. */
  tintColor: string;
  mode: "light" | "dark";
  /** Controle apertado: o vidro incha um pouco. */
  pressed: boolean;
  /** Vidro tingido (botão primário, cartão invertido): a cor cobre tudo, como o tinted da web. */
  tinted: boolean;
  /** Botão ou campo dentro de outro vidro (diálogo, painel, cartão): a foto da tela não tem o vidro de baixo. */
  nested: boolean;
  /** Cor da página por trás (--bg; --surface dentro de outro vidro): o espelho da borda mostra o que difere dela. */
  surface: string;
  /** Onde o dedo pousou, em pt a partir do canto superior esquerdo do vidro. */
  touch?: { x: number; y: number } | null;
  /** O aperto acende a luz e o clarão do dedo (botão); false só incha (lente que viaja). */
  lit: boolean;
  /** Quanto o vidro andou desde o último layout medido, em pt: quem move o vidro a cada quadro diz aqui, e a foto lida acompanha no mesmo quadro. */
  shift: { x: number; y: number };
  /** Cor lisa da superfície (--surface), para o primeiro quadro antes da medida, como o fundo de CSS da web. */
  paper: string;
  /**
   * Lente que repousa num destaque liso (Segmented, glass-lens.tsx da web). "flat" desenha só o
   * destaque, parado e fora da foto do fundo; "lens" desenha só a lente, enquanto ela anda ou incha.
   */
  layer?: GlassLayerPart;
  /** Superfície lisa na cor da superfície, ainda sem vidro: o diálogo no quadro em que aparece, como na web. */
  solid?: boolean;
}

/** As duas camadas de uma lente que repousa num destaque liso. */
export interface GlassLayerPart {
  part: "flat" | "lens";
  color: string;
  shadow?: string;
  /** A mola do aperto da lente (SPRINGS.press), que o dono anda: 0 parada no destaque, 1 aberta e clara. */
  press: number;
  /**
   * O que a lente dobra, como o `back` de glass-lens.tsx: o trilho e os rótulos redesenhados, e
   * não a foto da tela. Coordenadas do conteúdo das opções, em pt.
   */
  back?: GlassLayerBack;
}

export interface GlassLayerBack {
  /** Onde a lente está agora, em x, nas coordenadas das opções. */
  at: number;
  width: number;
  height: number;
  /** Folga do trilho em volta das opções. */
  pad: number;
  radius: number;
  track: string;
  /** Cor do rótulo escolhido: sob a lente, cada rótulo leva essa cor onde ela se lê melhor no trilho (through). */
  selected: string;
  labels: { text: string; cx: number; cy: number; color: string; fontSize: number; fontWeight?: string; fontFamily?: string }[];
}

export function useMaterial(): RefyMaterial {
  return useRefy().theme.material === "glass" ? "glass" : "solid";
}

const Nest = createContext(false);
/**
 * Marca o conteúdo de uma superfície de vidro. Botão e campo ali dentro não leem a foto da tela,
 * que foi tirada sem o vidro de baixo: no iPhone o botão do diálogo mostrava os quadros da página
 * em faixas, no lugar do diálogo. Na web cada vidro vê o de baixo.
 */
export function GlassNest({ children }: { children: ReactNode }) {
  return <Nest.Provider value={true}>{children}</Nest.Provider>;
}

export interface GlassFillProps {
  kind?: GlassKind;
  /** Raio dos cantos da superfície, em pt (o RN não herda o raio do pai). */
  radius: GlassRadius;
  /** Vidro tingido com esta cor (botão primário, cartão invertido). */
  tint?: string;
  pressed?: boolean;
  /** Lente por cima de um conteúdo que precisa continuar visível (tampa do Checkbox): sem Skia, só a linha do vidro. */
  clear?: boolean;
  /** Onde o dedo pousou, em pt a partir do canto superior esquerdo: a luz e o clarão nascem ali. */
  touch?: { x: number; y: number } | null;
  /** false: o aperto só incha, sem a luz e o clarão do dedo (a lente do Segmented enquanto viaja). */
  lit?: boolean;
  /** Deslocamento do vidro que muda a cada quadro (lente que viaja), em pt. Ver GlassRenderProps.shift. */
  shift?: { x: number; y: number };
  /** Ver GlassRenderProps.layer. */
  layer?: GlassLayerPart;
  /** Ver GlassRenderProps.solid. */
  solid?: boolean;
}

const NO_SHIFT = { x: 0, y: 0 };

/** Primeira camada da superfície. Fora do material vidro não desenha nada. */
export function GlassFill({ kind = "control", radius, tint, pressed = false, clear = false, touch = null, lit = true, shift = NO_SHIFT, layer, solid = false }: GlassFillProps) {
  const t = useRefy();
  const glass = useMaterial() === "glass";
  const Renderer = useGlassRenderer();
  const inside = useContext(Nest);
  const nested = inside && (kind === "control" || kind === "field");
  if (!glass) return null;
  const mode = t.mode === "dark" ? "dark" : "light";
  const look = glassLook(kind, mode);
  const tintColor = tint ?? (mode === "dark" ? "#000000" : "#ffffff");
  // Com o renderizador, botão e campo desenham a própria sombra no shader, como na web; cartão e
  // painéis têm a sombra de CSS da web, que aqui é a da View.
  const shadow = Renderer && (kind === "control" || kind === "field") ? null : look.shadow;
  const css = Renderer ? CSS_SHADOWS[kind] : undefined;
  const surface = inside ? t.pick<string>("--surface") : t.pick<string>("--bg", "--surface");
  const paper = t.pick<string>("--surface", "--bg");
  // Sem o Skia a lente que repousa num destaque é o destaque parado e o fosco enquanto anda.
  if (!Renderer && layer) {
    if (layer.part === "flat" ? layer.press >= 0.01 : layer.press < 0.01) return null;
    if (layer.part === "flat") return <View pointerEvents="none" style={[StyleSheet.absoluteFill, radiusStyle(radius), { backgroundColor: layer.color, boxShadow: layer.shadow || undefined }]} />;
  }
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        radiusStyle(radius),
        css ? { boxShadow: css } : shadow && { shadowColor: "#000000", shadowOffset: { width: 0, height: shadow.y }, shadowRadius: shadow.radius, shadowOpacity: shadow.opacity, elevation: Math.round(shadow.y / 2) },
      ]}
    >
      {Renderer ? (
        <Renderer kind={kind} look={look} radius={radius} tintColor={tintColor} mode={mode} pressed={pressed} tinted={tint !== undefined} nested={nested} surface={surface} touch={touch} lit={lit} shift={shift} paper={paper} layer={layer} solid={solid} />
      ) : (
        <Frost look={look} radius={radius} tintColor={tintColor} tinted={tint !== undefined} clear={clear} />
      )}
    </View>
  );
}

/** Sem Skia: a tinta translúcida e a linha do vidro, sem refração. */
function Frost({ look, radius, tintColor, tinted, clear }: { look: GlassLook; radius: GlassRadius; tintColor: string; tinted: boolean; clear: boolean }) {
  // Sem a página dobrada por trás, a tinta sozinha some na metade: o fosco sobe até 0,86, a
  // cobertura do painel sem WebGL na web ([data-glass-off] do glass-popup).
  const cover = tinted ? 1 : Math.max(look.tint, 0.86);
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        radiusStyle(radius),
        {
          backgroundColor: clear ? "transparent" : tintColor,
          opacity: clear ? 1 : cover,
          borderWidth: look.borderAlpha > 0 ? StyleSheet.hairlineWidth : 0,
          borderColor: withAlpha(look.borderColor, look.borderAlpha),
        },
      ]}
    />
  );
}

/** "#rrggbb" com alfa, em rgba(). */
export function withAlpha(hex: string, alpha: number) {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex.trim());
  if (!m) return hex;
  return `rgba(${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}, ${alpha})`;
}
