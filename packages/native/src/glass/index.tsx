// "@refy-design/mobile/glass": o vidro de verdade no celular, com o @shopify/react-native-skia.
//
// Uso: o app que tem o Skia envolve a tela em <GlassBackdrop>. Dali em diante cada superfície do
// tema de vidro (o mesmo vidro.json da web) mostra a tela de trás dobrada na borda, fosca,
// saturada e tingida, com a luz da borda. Sem o Skia o pacote principal desenha o fosco e nada
// deste arquivo carrega.
//
// A ótica é a do Liquid Glass UI (MIT, Bilal Abdullah Gürşen, commit 476bd84): o shader de lente
// da web inteiro para os vidros do refy (lens-sksl.ts), com os mesmos valores que o motor da web
// calcula para cada vidro (lens-uniforms.ts) e as mesmas molas no toque (motion.ts).
//
// Limite conhecido: o fundo é uma foto da tela tirada ao montar, ao mudar de tamanho e quando o app
// chama refresh() (por exemplo no fim de uma rolagem). Conteúdo que se mexe por trás do vidro entre
// duas fotos aparece parado; na web o motor refaz a foto a cada quadro.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Dimensions, PixelRatio, StyleSheet, View } from "react-native";
import type { LayoutChangeEvent, StyleProp, ViewStyle } from "react-native";
import { Canvas, ColorShader, Fill, Image as SkiaImage, ImageShader, Shader, Skia, TileMode, makeImageFromView, matchFont } from "@shopify/react-native-skia";
import type { SkFont, SkImage, SkRuntimeEffect } from "@shopify/react-native-skia";
import { onGlassRefresh, registerGlassRenderer } from "../glassRegistry";
import { useNativeFlush } from "../nativeFlush";
import type { GlassControlProps } from "../glassRegistry";
import { controlUniforms } from "../glassControls";
import { CONTROLS_SKSL } from "./controls-sksl";
import type { GlassLayerBack, GlassRadius, GlassRenderProps } from "../material";
import { LENS_SKSL, PYRAMID } from "./lens-sksl";
import { lensFrame, segmentLensFrame } from "./lens-uniforms";
import type { LensKind, Rgb } from "./lens-uniforms";
import { useGlassMotion } from "./motion";

let effect: SkRuntimeEffect | null | undefined;
function compiled() {
  if (effect === undefined) effect = Skia.RuntimeEffect.Make(LENS_SKSL);
  return effect;
}
let controlEffect: SkRuntimeEffect | null | undefined;
function compiledControls() {
  if (controlEffect === undefined) controlEffect = Skia.RuntimeEffect.Make(CONTROLS_SKSL);
  return controlEffect;
}

/**
 * A pirâmide que o shader lê no lugar dos mipmaps da web: a foto e três cópias desfocadas, cada
 * uma no nível PYRAMID[i] (log2 de pixels do aparelho, sigma 0,42 × 2^nível, como o mip da GPU
 * mede). As desfocadas saem em resolução menor: o desfoque já apagou o detalhe que sobraria.
 */
const SHRINK = [1, 2, 4, 8] as const;
function pyramid(image: SkImage, perDevicePx: number): SkImage[] | null {
  const levels: SkImage[] = [image];
  for (let i = 1; i < PYRAMID.length; i++) {
    const f = SHRINK[i];
    const w = Math.max(1, Math.ceil(image.width() / f));
    const h = Math.max(1, Math.ceil(image.height() / f));
    const surface = Skia.Surface.Make(w, h);
    if (!surface) return null;
    const paint = Skia.Paint();
    const sigma = (0.42 * 2 ** PYRAMID[i] * perDevicePx) / f;
    paint.setImageFilter(Skia.ImageFilter.MakeBlur(sigma, sigma, TileMode.Clamp, null));
    surface.getCanvas().drawImageRect(image, Skia.XYWHRect(0, 0, image.width(), image.height()), Skia.XYWHRect(0, 0, w, h), paint);
    surface.flush();
    levels.push(surface.makeImageSnapshot());
  }
  return levels;
}

/** Folga, em pt, em volta das opções no `back` da lente do Segmented: cabe a tela da lente aberta. */
const BACK_MARGIN = 48;

const luminance = (c: ArrayLike<number>) => {
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
};
const over = (top: ArrayLike<number>, under: ArrayLike<number>) => [0, 1, 2].map((i) => under[i] + (top[i] - under[i]) * top[3]);

/**
 * Famílias tentadas, na ordem, para os rótulos do back. Família que o Skia não conhece volta como
 * fonte sem glifos, sem erro: a lente saía sem texto no iPhone (rodadas 8 e 11) enquanto a prévia,
 * com fonte carregada à mão, mostrava o texto. Fica a primeira que tem glifo para os rótulos.
 */
const FAMILIES = [undefined, ".AppleSystemUIFont", "Helvetica Neue", "Helvetica", "Roboto", "sans-serif"] as const;
const fonts = new Map<string, SkFont>();
function hasGlyphs(font: SkFont, text: string) {
  try {
    const ids = font.getGlyphIDs(text);
    return ids.length > 0 && ids.some((id) => id !== 0);
  } catch {
    return true; // sem getGlyphIDs não há como saber: fica a fonte pedida
  }
}
function fontOf(size: number, weight: string | undefined, text: string): SkFont {
  const key = `${size}/${weight ?? "500"}/${text}`;
  const known = fonts.get(key);
  if (known) return known;
  let chosen: SkFont | null = null;
  for (const fontFamily of FAMILIES) {
    let font: SkFont;
    try { font = matchFont({ ...(fontFamily ? { fontFamily } : {}), fontSize: size, fontWeight: (weight ?? "500") as "500" }); } catch { continue; }
    chosen ??= font;
    if (hasGlyphs(font, text)) { chosen = font; break; }
  }
  fonts.set(key, chosen!);
  return chosen!;
}

/**
 * O `back` da lente do Segmented, como paintOptions de glass-lens.tsx: a cor da página, o trilho
 * e os rótulos redesenhados, cada um na cor escolhida onde ela se lê melhor no trilho. A lente
 * dobra isto e não a foto da tela, que no celular mostrava o que está atrás do trilho (azul).
 */
function paintBack(back: GlassLayerBack, surface: string, dpr: number): SkImage[] | null {
  const m = BACK_MARGIN;
  const target = Skia.Surface.Make(Math.ceil((back.width + 2 * m) * dpr), Math.ceil((back.height + 2 * m) * dpr));
  if (!target) return null;
  const canvas = target.getCanvas();
  const page = Skia.Color(surface);
  canvas.clear(page);
  canvas.scale(dpr, dpr);
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  const track = Skia.Color(back.track);
  paint.setColor(track);
  const r = Math.min(back.radius, back.height / 2 + back.pad);
  canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(m - back.pad, m - back.pad, back.width + 2 * back.pad, back.height + 2 * back.pad), r, r), paint);
  const ground = over(track, page);
  const reads = (css: string) => {
    const a = luminance(over(Skia.Color(css), ground));
    const b = luminance(ground);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  };
  const selectedReads = reads(back.selected);
  for (const l of back.labels) {
    const font = fontOf(l.fontSize, l.fontWeight, l.text);
    paint.setColor(Skia.Color(selectedReads >= reads(l.color) ? back.selected : l.color));
    let width: number;
    try { width = font.measureText(l.text).width; } catch { width = font.getTextWidth(l.text); } // o Skia da web não tem measureText
    const metrics = font.getMetrics();
    canvas.drawText(l.text, m + l.cx - width / 2, m + l.cy - (metrics.ascent + metrics.descent) / 2, paint, font);
  }
  target.flush();
  return pyramid(target.makeImageSnapshot(), 1);
}

interface Backdrop {
  /** A foto e as cópias desfocadas (pyramid). */
  levels: SkImage[] | null;
  /** Canto superior esquerdo da área fotografada, na janela, em pt. */
  origin: { x: number; y: number };
  /** Pixels da foto por pt. */
  scale: number;
  /** Durante a foto o vidro some, para não fotografar a si mesmo. */
  hidden: boolean;
  version: number;
  refresh: () => void;
}
const BackdropContext = createContext<Backdrop | null>(null);

/** Refaz a foto da tela de trás (chame no fim de uma rolagem ou depois de trocar o conteúdo). */
export function useGlassBackdrop() {
  return useContext(BackdropContext)?.refresh ?? noop;
}
function noop() {}

const frame = () => new Promise<void>((done) => requestAnimationFrame(() => done()));

export interface GlassBackdropProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Área cuja imagem o vidro dobra. Liga o renderizador do Skia enquanto estiver montada. */
export function GlassBackdrop({ children, style }: GlassBackdropProps) {
  const scene = useRef<View>(null);
  const size = useRef({ width: 0, height: 0 });
  const busy = useRef(false);
  const again = useRef(false);
  const [shot, setState] = useState<Omit<Backdrop, "refresh">>({ levels: null, origin: { x: 0, y: 0 }, scale: 1, hidden: false, version: 0 });

  const [cover, setCover] = useState<SkImage | null>(null);
  // O Skia só entra no lugar do fosco depois que a cópia da tela cobre a cena: ligado ao montar, os
  // vidros saíam lisos e brancos e o interruptor, a caixa e o deslizante sumiam por ~0,6 s antes da
  // primeira foto (troca Fosco→Skia, rodada 29).
  const unregister = useRef<(() => void) | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; unregister.current?.(); unregister.current = null; };
  }, []);
  const turnOn = () => { if (alive.current && !unregister.current) unregister.current = registerGlassRenderer(SkiaGlass, SkiaControl); };

  const refresh = useCallback(() => {
    if (busy.current) { again.current = true; return; }
    busy.current = true;
    void (async () => {
      try {
        do {
          again.current = false;
          // Antes de esconder o vidro para a foto, a tela inteira, com o vidro, fica congelada numa
          // cópia por cima da cena: escondido, o vidro piscava ~80 ms sem fundo (rodadas 20 e 21).
          // A cópia fica fora da View fotografada e sai depois que o vidro volta e pinta.
          // Também na primeira foto: a tela já mostra o vidro liso, e escondido ele saía sem fundo
          // por ~120 ms (troca Fosco→Skia, rodada 28). A cópia leva uns quadros para pintar e,
          // tirada cedo demais, deixava um quadro sem vidro.
          // Ao ligar o Skia a cena acabou de montar: a lente do deslizante e o destaque do Segmented
          // só se põem no lugar depois do primeiro layout, e a cópia tirada na hora os mostrava no
          // zero e sem a pílula por ~0,6 s (rodada 30). O fosco segue na tela enquanto isso.
          if (!unregister.current) for (let i = 0; i < 8; i++) await frame();
          const covered = size.current.width > 0 ? await makeImageFromView(scene) : null;
          if (covered) {
            setCover(covered);
            for (let i = 0; i < 6; i++) await frame();
          }
          turnOn();
          setState((s) => ({ ...s, hidden: true }));
          await frame();
          await frame();
          const origin = await new Promise<{ x: number; y: number }>((done) => {
            if (!scene.current) return done({ x: 0, y: 0 });
            scene.current.measureInWindow((x, y) => done({ x, y }));
          });
          const image = await makeImageFromView(scene);
          const scale = image && size.current.width > 0 ? image.width() / size.current.width : 1;
          const levels = image ? pyramid(image, scale / PixelRatio.get()) : null;
          setState((s) => (levels
            ? { levels, origin, scale, hidden: false, version: s.version + 1 }
            : { ...s, hidden: false }));
          if (covered) {
            // O vidro volta numa tela do Skia nova, que pinta uns quadros depois de montar.
            await new Promise((done) => setTimeout(done, 200));
            setCover(null);
          }
        } while (again.current);
      } finally {
        busy.current = false;
        turnOn();
        setState((s) => (s.hidden ? { ...s, hidden: false } : s));
        setCover(null);
      }
    })();
  }, []);

  useEffect(() => onGlassRefresh(refresh), [refresh]);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width === size.current.width && height === size.current.height) return;
    size.current = { width, height };
    refresh();
  }, [refresh]);

  const flush = useNativeFlush(cover ? 1 : 0);
  const value = useMemo(() => ({ ...shot, refresh }), [shot, refresh]);
  return (
    <BackdropContext.Provider value={value}>
      <View style={[{ flex: 1 }, style]}>
        <View ref={scene} collapsable={false} onLayout={onLayout} style={{ flex: 1 }}>{children}</View>
        {/* Sempre montada: a tela do Skia nasce vazia e só pinta uns quadros depois. */}
        <Canvas pointerEvents="none" style={StyleSheet.absoluteFill}>
          {cover && size.current.width > 0
            ? <SkiaImage image={cover} x={0} y={0} width={size.current.width} height={size.current.height} fit="fill" />
            : <Fill color="transparent" />}
        </Canvas>
        {flush}
      </View>
    </BackdropContext.Provider>
  );
}

/** Raios por canto, limitados à metade menor da caixa, como o RN faz com borderRadius. */
export function corners(radius: GlassRadius, width: number, height: number): [number, number, number, number] {
  const max = Math.min(width, height) / 2;
  const all = typeof radius === "number" ? [radius, radius, radius, radius] : radius;
  return all.map((r) => Math.max(0, Math.min(r, max))) as [number, number, number, number];
}

function rgb(color: string): Rgb {
  const c = Skia.Color(color);
  return [c[0], c[1], c[2]];
}

/**
 * Quanto a superfície fica lisa ao entrar, antes do vidro: o atraso do primeiro quadro do motor da
 * web (liso em +50 ms, vidro em +100 ms). O diálogo segura o liso por conta própria (solid) até
 * o Modal do RN aparecer.
 */
const ENTER_MS: Partial<Record<string, number>> = { surface: 80, toast: 80, pane: 80 };

/** O renderizador que o GlassBackdrop registra. Também pode ser registrado à mão. */
export function SkiaGlass({ kind, radius, tintColor, mode, pressed, tinted, nested, surface, touch, lit = true, shift = { x: 0, y: 0 }, paper, layer, solid: forceSolid = false }: GlassRenderProps) {
  const backdrop = useContext(BackdropContext);
  const host = useRef<View>(null);
  // A posição medida chega um quadro depois. Vidro que anda a cada quadro (shift) guarda a medida
  // sem o deslocamento daquele momento e soma o de agora: a foto lida acompanha no mesmo quadro, e
  // a lente do Segmented não mostrava o texto duplicado no meio do caminho (iPhone, 10/12).
  const [base, setBase] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const shiftNow = useRef(shift);
  // Vidro em movimento não se mede: a posição nativa chega um quadro atrás do deslocamento, e a
  // base saía adiantada pela velocidade; no começo da viagem a lente lia outro pedaço da foto
  // (azul, com o texto apagado; iPhone, rodada 6). A base é a mesma parado ou andando.
  const still = useRef(true);
  still.current = shiftNow.current.x === shift.x && shiftNow.current.y === shift.y;
  shiftNow.current = shift;
  // Uma medida por quadro no máximo, e só muda a base o que andou meio ponto: no acordeão do iPhone a
  // medida devolvida na hora disparava outra renderização, e o laço estourou ("Maximum update
  // depth exceeded", rodada 25).
  const pending = useRef(0);
  const measure = useCallback(() => {
    if (!still.current || pending.current) return;
    pending.current = requestAnimationFrame(() => {
      pending.current = 0;
      const at = shiftNow.current;
      host.current?.measureInWindow((x, y, width, height) => {
        const bx = x - at.x, by = y - at.y;
        const near = (a: number, b: number) => Math.abs(a - b) < 0.5;
        setBase((b) => (near(b.x, bx) && near(b.y, by) && near(b.width, width) && near(b.height, height) ? b : { x: bx, y: by, width, height }));
      });
    });
  }, []);
  useEffect(() => () => cancelAnimationFrame(pending.current), []);
  const box = { x: base.x + shift.x, y: base.y + shift.y, width: base.width, height: base.height };
  // A posição muda com rolagem, animação e teclado sem que o vidro saiba: mede de novo a cada
  // nova foto do fundo e a cada renderização.
  useEffect(measure);
  useEffect(measure, [backdrop?.version, measure]);
  // Diálogo e painel entram com animação que não renderiza de novo: mede outra vez no fim dela.
  useEffect(() => {
    const id = setTimeout(measure, 400);
    return () => clearTimeout(id);
  }, [measure]);

  const swell = kind === "control";
  const sized = useMemo(() => ({ width: box.width, height: box.height }), [box.width, box.height]);
  const moved = useGlassMotion(pressed, touch ? { x: touch.x - box.width / 2, y: touch.y - box.height / 2 } : null, sized, swell && !layer);
  const motion = lit ? moved : { ...moved, light: null, glow: null };
  const source = compiled();
  const levels = !nested ? backdrop?.levels ?? null : null;
  const dpr = PixelRatio.get();
  const window = Dimensions.get("window");
  const [tl, tr, br, bl] = corners(radius, box.width || 9999, box.height || 9999);
  const pill = Math.min(tl, tr, br, bl) >= Math.min(box.width, box.height) / 2 - 0.5;
  const surfaceRgb = useMemo(() => rgb(surface), [surface]);
  const tint = useMemo(() => (tinted ? rgb(tintColor) : undefined), [tinted, tintColor]);
  const layerColor = useMemo(() => (layer ? rgb(layer.color) : null), [layer?.color]);
  const frame = useMemo(
    () => box.width > 0 && box.height > 0
      ? layer && layerColor
        ? segmentLensFrame({ width: box.width, height: box.height, radius: pill ? null : tl, color: layerColor, surface: surfaceRgb, dark: mode === "dark", window, dpr, press: layer.press })
        : lensFrame({
          kind: kind as LensKind, width: box.width, height: box.height, corners: pill ? null : [tl, tr, br, bl], tinted: tint,
          surface: surfaceRgb, dark: mode === "dark", window, dpr, press: motion.press, light: motion.light, glow: motion.glow,
        })
      : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kind, box.width, box.height, pill, tl, tr, br, bl, tint, surfaceRgb, mode, window, dpr, motion.press, motion.light, motion.glow, layerColor, layer?.press],
  );

  // Na web a superfície entra lisa (o fundo de CSS) e o vidro só aparece quando o motor desenha o
  // primeiro quadro dela, uns 100 ms depois; o diálogo do celular saía transparente já no primeiro
  // quadro (iPhone, 10/12). Cartão, painel e aviso ficam lisos esse tempo.
  const solidKind = kind === "surface" || kind === "pane" || kind === "toast";
  const [entered, setEntered] = useState(!solidKind);
  // O tempo conta da primeira medida, quando a superfície já está na tela; o diálogo monta antes de aparecer.
  const placed = box.width > 0 && box.height > 0;
  useEffect(() => {
    if (entered || !placed) return;
    const id = setTimeout(() => setEntered(true), ENTER_MS[kind] ?? 80);
    return () => clearTimeout(id);
  }, [entered, placed]);
  // A tela do Skia nasce vazia e só pinta uns quadros depois de montar: no diálogo e na troca
  // Fosco/Skia o botão aparecia só com o texto, sem a pílula (iPhone, rodada 20). Nos primeiros
  // 60 ms depois de o vidro ficar pronto, a cor lisa fica por baixo da tela.
  const ready = !!frame && entered && !forceSolid;
  const [painted, setPainted] = useState(false);
  useEffect(() => {
    if (!ready) { setPainted(false); return; }
    const id = setTimeout(() => setPainted(true), 60);
    return () => clearTimeout(id);
  }, [ready]);
  // O liso de um botão ou campo sem tinta é da cor do vidro de baixo: num diálogo branco o botão
  // secundário saía só com o texto (rodada 21). Uma linha e a sombra curta do botão o desenham.
  const edge = !tinted && (kind === "control" || kind === "field")
    ? { borderWidth: StyleSheet.hairlineWidth, borderColor: mode === "dark" ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.1)", boxShadow: "0 1px 3px rgba(0,0,0,0.12)" }
    : null;
  const backKey = layer?.back ? JSON.stringify({ ...layer.back, at: 0 }) : "";
  // eslint-disable-next-line react-hooks/exhaustive-deps
  // O back fica pronto enquanto a lente existir, aberta ou não: sem ele, o quadro em que ela
  // desincha lia a foto da tela, e a pílula ficava cinza com o rótulo cinza da foto (iPhone, rodada 10).
  const wantBack = !!layer?.back && layer.part === "lens";
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const backLevels = useMemo(() => (wantBack && layer?.back ? paintBack(layer.back, surface, dpr) : null), [wantBack, backKey, surface, dpr]);
  const empty = <View ref={host} collapsable={false} style={StyleSheet.absoluteFill} onLayout={measure} />;
  // Lente que repousa num destaque liso (glass-lens.tsx): parada e já desinchada, o destaque fica no
  // lugar dela, por baixo dos rótulos; a lente, por cima deles, só enquanto anda ou incha. A foto
  // do fundo não leva nenhum dos dois, como o `back` da web não leva o destaque.
  const resting = layer ? layer.press < 0.01 : false;
  const opened = useRef(false);
  if (layer?.part === "flat") {
    if (!resting || backdrop?.hidden) return empty;
    return <View ref={host} collapsable={false} onLayout={measure} style={[StyleSheet.absoluteFill, { borderTopLeftRadius: tl, borderTopRightRadius: tr, borderBottomRightRadius: br, borderBottomLeftRadius: bl, backgroundColor: layer.color, boxShadow: layer.shadow || undefined }]} />;
  }
  if (layer?.part === "lens" && !resting) opened.current = true;
  if (layer?.part === "lens" && resting && !opened.current) return empty;
  // Parada, a lente desenha um quadro transparente (quem a tira da tela é o Segmented, com display none).
  if (layer?.part === "lens" && resting) {
    return (
      <View ref={host} collapsable={false} style={StyleSheet.absoluteFill} onLayout={measure}>
        <Canvas pointerEvents="none" style={{ position: "absolute", left: frame?.canvas.left ?? 0, top: frame?.canvas.top ?? 0, width: frame?.canvas.width ?? 1, height: frame?.canvas.height ?? 1 }}>
          <Fill color="transparent" />
        </Canvas>
      </View>
    );
  }
  // Depois da primeira viagem, a lente parada não desmonta a tela do Skia: no iPhone a tela desmontada deixava o último
  // quadro na tela por segundos, por cima do destaque (rodada 9, log da lente). Quem a esconde é o
  // dono, com opacidade 0 na View da lente.
  // A lente do Segmented não lê a foto (dobra o próprio back): fica montada também durante a foto.
  if (backdrop?.hidden && !layer) return empty;
  // Antes da primeira medida a superfície é lisa, como o fundo de CSS da web no quadro em que o
  // vidro ainda não entrou; vazia, o diálogo saía transparente sobre a página (iPhone, 10/12).
  if (!frame || !source || !entered || forceSolid) {
    // Antes da primeira medida também botão e campo ficam lisos, como o fundo de CSS da web: no
    // diálogo o primeiro quadro saía só com o texto do botão, sem a pílula (iPhone, rodada 19).
    const solid = solidKind || !frame;
    return <View ref={host} collapsable={false} onLayout={measure} style={[StyleSheet.absoluteFill, solid && { borderTopLeftRadius: tl, borderTopRightRadius: tr, borderBottomRightRadius: br, borderBottomLeftRadius: bl, backgroundColor: tinted ? tintColor : paper }, solid && edge]} />;
  }
  const own = layer?.back && backLevels ? { levels: backLevels, back: layer.back } : null;
  const scale = own ? dpr : backdrop?.scale ?? dpr;
  const at = own
    ? { x: own.back.at + frame.canvas.left + BACK_MARGIN, y: frame.canvas.top + BACK_MARGIN }
    : { x: box.x + frame.canvas.left - (backdrop?.origin.x ?? 0), y: box.y + frame.canvas.top - (backdrop?.origin.y ?? 0) };
  const uniforms = { ...frame.uniforms, uBackOrigin: [at.x * scale, at.y * scale], uBackScale: scale / dpr };
  const read = own ? own.levels : levels;
  const full = read ? Skia.XYWHRect(0, 0, read[0].width(), read[0].height()) : null;
  // Botão e campo dentro de outro vidro: a foto não tem o vidro de baixo, e o que ele mostraria é
  // a cor dele (--surface). O shader lê essa cor lisa no lugar da foto, e também antes da primeira foto.
  return (
    <View ref={host} collapsable={false} style={StyleSheet.absoluteFill} onLayout={measure}>
      {!painted && !layer && <View style={[StyleSheet.absoluteFill, { borderTopLeftRadius: tl, borderTopRightRadius: tr, borderBottomRightRadius: br, borderBottomLeftRadius: bl, backgroundColor: tinted ? tintColor : paper }, edge]} />}
      <Canvas pointerEvents="none" style={{ position: "absolute", left: frame.canvas.left, top: frame.canvas.top, width: frame.canvas.width, height: frame.canvas.height }}>
        <Fill>
          <Shader source={source} uniforms={uniforms}>
            {read && full
              ? read.map((image, i) => <ImageShader key={i} image={image} fit="fill" rect={full} tx="clamp" ty="clamp" />)
              : [0, 1, 2, 3].map((i) => <ColorShader key={i} color={surface} />)}
          </Shader>
        </Fill>
      </Canvas>
    </View>
  );
}

/**
 * Switch, Slider e Checkbox inteiros (trilho, caixa, marca e lente) pelo shader dos controles da
 * web. Não lê a foto da tela: como na web, o que fica sob a lente é a cena do próprio controle.
 */
export function SkiaControl({ frame, accent, dark, light }: GlassControlProps) {
  const source = compiledControls();
  if (!source) return null;
  const uniforms = controlUniforms(frame, { dpr: PixelRatio.get(), dark, accent, light });
  return (
    <Canvas pointerEvents="none" style={{ position: "absolute", left: frame.left, top: frame.top, width: frame.width, height: frame.height }}>
      <Fill>
        <Shader source={source} uniforms={uniforms} />
      </Fill>
    </Canvas>
  );
}
