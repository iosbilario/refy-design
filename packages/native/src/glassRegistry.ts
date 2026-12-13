// O registro do renderizador de vidro. Mora no globalThis porque o ponto de entrada
// "@refy-design/mobile/glass" é outro arquivo do pacote e traz a sua cópia deste módulo: as duas
// cópias precisam achar o mesmo registro. Este arquivo não importa o tema de propósito, para que a
// cópia do ponto de entrada não carregue um segundo contexto do Refy.
import { useEffect, useState } from "react";
import type { ComponentType } from "react";
import type { GlassRenderProps } from "./material";
import type { ControlFrame, ControlLight } from "./glassControls";

/** O que o renderizador de controles recebe: o quadro do controle, a cor de destaque, o modo e a luz do dedo. */
export interface GlassControlProps {
  frame: ControlFrame;
  accent: string;
  dark: boolean;
  light: ControlLight | null;
}

type Registry = { renderer: ComponentType<GlassRenderProps> | null; control: ComponentType<GlassControlProps> | null; listeners: Set<() => void>; refreshers?: Set<() => void> };
const KEY = Symbol.for("refy.glass.renderer");
function registry(): Registry {
  const g = globalThis as unknown as Record<symbol, Registry | undefined>;
  return (g[KEY] ??= { renderer: null, control: null, listeners: new Set() });
}

/**
 * Liga um renderizador de vidro (o do Skia) e, se vier, o dos controles (Switch, Slider e
 * Checkbox desenhados inteiros pelo shader dos controles). Devolve a função que desliga.
 */
export function registerGlassRenderer(renderer: ComponentType<GlassRenderProps>, control?: ComponentType<GlassControlProps>): () => void {
  const r = registry();
  r.renderer = renderer;
  r.control = control ?? null;
  r.listeners.forEach((fn) => fn());
  return () => {
    if (r.renderer !== renderer) return;
    r.renderer = null;
    r.control = null;
    r.listeners.forEach((fn) => fn());
  };
}

export function useGlassControlRenderer() {
  const [control, setControl] = useState(() => registry().control);
  useEffect(() => {
    const r = registry();
    const update = () => setControl(() => r.control);
    r.listeners.add(update);
    update();
    return () => void r.listeners.delete(update);
  }, []);
  return control;
}

export function useGlassRenderer() {
  const [renderer, setRenderer] = useState(() => registry().renderer);
  useEffect(() => {
    const r = registry();
    const update = () => setRenderer(() => r.renderer);
    r.listeners.add(update);
    update();
    return () => void r.listeners.delete(update);
  }, []);
  return renderer;
}


/**
 * Pede ao GlassBackdrop uma foto nova da tela de trás. Componente que muda a própria posição
 * sem mudar o tamanho da tela (o acordeão abrindo) chama ao parar: com a foto velha, a faixa de
 * baixo mostrava, apagado, o rótulo que estava ali antes (iPhone, rodada 27). Sem Skia não faz nada.
 */
export function requestGlassRefresh() {
  registry().refreshers?.forEach((fn) => fn());
}

/** O GlassBackdrop se inscreve aqui; devolve a função que desinscreve. */
export function onGlassRefresh(fn: () => void): () => void {
  const r = registry();
  (r.refreshers ??= new Set()).add(fn);
  return () => void r.refreshers?.delete(fn);
}
