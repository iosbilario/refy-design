"use client";
// Contexto do tema sem folha de estilo: componente que só lê o escopo (o material, por exemplo)
// não arrasta scoped.css e motion.css para quem importa o componente sozinho.
import { createContext, useContext } from "react";

/** editorial is retained for existing consumers; new interfaces use light, dark or system. */
export type ThemeMode = "light" | "dark" | "system" | "editorial";
export type ThemeTokens = Partial<Record<`--${string}`, string | number>>;
export interface RefyTheme {
  /** Identificador da aplicação; não controla o modo. */
  name: string;
  /** Nome de exibição do tema (seletores, documentação). */
  label?: string;
  /** Descrição curta do tema. */
  description?: string;
  /** Conjunto de fontes com que o tema foi desenhado (chave de `fontSets`). */
  fonts?: string;
  /** Posição na vitrine de temas do site; sem o campo, não aparece. */
  featured?: number;
  /** `glass`: Button, Card, Segmented, Switch, Checkbox e Slider ganham a camada de vidro líquido (WebGL2, com CSS de reserva). */
  material?: "solid" | "glass";
  tokens?: ThemeTokens;
  modes?: Partial<Record<ThemeMode, ThemeTokens>>;
}
export interface ThemeScope {
  theme?: RefyTheme;
  mode: ThemeMode;
  portal: HTMLDivElement | null;
  /** false só fora de qualquer provider. */
  nested: boolean;
  /** Temas aplicados da raiz até este escopo, na ordem em que valem. */
  chain: RefyTheme[];
}
export const Context = createContext<ThemeScope>({ mode: "light", portal: null, nested: false, chain: [] });

/** Material do tema em vigor: `glass` liga o vidro líquido nos componentes com superfície. */
export function useMaterial(): "solid" | "glass" { return useContext(Context).theme?.material ?? "solid"; }
