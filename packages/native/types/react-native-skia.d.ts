// O pedaço do @shopify/react-native-skia que src/glass usa. O Skia é dependência opcional e pesa
// mais de 400 MB instalado: o repositório compila com esta declaração e quem usa o vidro instala o
// pacote de verdade. As assinaturas são as da 2.2 (as do Expo SDK 54); conferir de novo ao subir
// a versão mínima, compilando src/glass com o pacote instalado e sem este arquivo.
declare module "@shopify/react-native-skia" {
  import type { ReactNode, RefObject } from "react";
  import type { StyleProp, ViewStyle } from "react-native";

  export interface SkImage { width(): number; height(): number }
  export interface SkRect { readonly x: number; readonly y: number; readonly width: number; readonly height: number }
  export interface SkImageFilter { readonly __brand: "SkImageFilter" }
  export interface SkPaint { setImageFilter(filter: SkImageFilter | null): void; setColor(color: Float32Array): void; setAntiAlias(aa: boolean): void }
  export interface SkRRect { readonly rect: SkRect; readonly rx: number; readonly ry: number }
  export interface SkFont { measureText(text: string, paint?: SkPaint): SkRect; getTextWidth(text: string, paint?: SkPaint): number; getMetrics(): { ascent: number; descent: number; leading: number }; getGlyphIDs(text: string, numCodePoints?: number): number[] }
  export interface SkCanvas {
    drawImageRect(image: SkImage, src: SkRect, dest: SkRect, paint: SkPaint, fastSample?: boolean): void;
    drawRRect(rrect: SkRRect, paint: SkPaint): void;
    drawText(str: string, x: number, y: number, paint: SkPaint, font: SkFont): void;
    clear(color: Float32Array): void;
    scale(sx: number, sy: number): void;
  }
  export interface SkSurface { getCanvas(): SkCanvas; flush(): void; makeImageSnapshot(): SkImage }
  export enum TileMode { Clamp = 0, Repeat = 1, Mirror = 2, Decal = 3 }
  export interface SkRuntimeEffect { readonly __brand: "SkRuntimeEffect" }
  type Uniform = number | readonly number[] | Float32Array;
  export const Skia: {
    RuntimeEffect: { Make(sksl: string): SkRuntimeEffect | null };
    Color(color: string): Float32Array;
    Paint(): SkPaint;
    XYWHRect(x: number, y: number, width: number, height: number): SkRect;
    RRectXY(rect: SkRect, rx: number, ry: number): SkRRect;
    Surface: { Make(width: number, height: number): SkSurface | null };
    ImageFilter: { MakeBlur(sigmaX: number, sigmaY: number, mode: TileMode, input?: SkImageFilter | null): SkImageFilter };
  };
  type Weight = "normal" | "bold" | "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";
  export function matchFont(style?: Partial<{ fontFamily: string; fontSize: number; fontStyle: "normal" | "italic" | "oblique"; fontWeight: Weight }>): SkFont;
  export function makeImageFromView<T>(viewRef: RefObject<T>): Promise<SkImage | null>;
  export function Canvas(props: { style?: StyleProp<ViewStyle>; pointerEvents?: "none"; children?: ReactNode }): ReactNode;
  export function Fill(props: { children?: ReactNode; color?: string }): ReactNode;
  export function Image(props: { image: SkImage | null; x: number; y: number; width: number; height: number; fit?: "fill" | "contain" | "cover" }): ReactNode;
  export function Shader(props: { source: SkRuntimeEffect; uniforms: Record<string, Uniform>; children?: ReactNode }): ReactNode;
  export function ImageShader(props: { image: SkImage | null; fit?: "none" | "fill"; rect?: SkRect; tx?: "clamp"; ty?: "clamp" }): ReactNode;
  export function ColorShader(props: { color: string }): ReactNode;
}
