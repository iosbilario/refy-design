"use client";
// O motor (≈90 kB) só é baixado quando um tema de vidro monta um componente: Button, Card e
// Segmented importam este módulo por import() dinâmico, nunca de forma estática.
import { useEffect, useInsertionEffect } from "react";
import { GLASS_CSS, GlassLayer } from "./liquidGlass/glass-layer";
import type { GlassLayerProps } from "./liquidGlass/glass-layer";
import { GlassLens } from "./liquidGlass/glass-lens";
import { GlassPopupAnchor, GlassPopupSurface, useGlassPopup } from "./liquidGlass/glass-popup";
import type { GlassPopup, GlassPopupOpening } from "./liquidGlass/glass-popup";
import type { GlassLensProps } from "./liquidGlass/glass-lens";

// O painel do refy tem fundo, borda e sombra de tema; com o vidro desenhando, eles saem.
const REFY_POPUP_CSS = "[data-glass-popup]:not([data-glass-off]){background:transparent!important;border-color:transparent!important;box-shadow:none!important}";

// A tela do vidro passa alguns px da borda do anfitrião (sombra e aro). Com o campo ou o botão de
// largura inteira no celular, ela fazia a página rolar de lado (telas de acesso, 375 px): sombra de
// CSS não gera rolagem, e o vidro também não deve gerar.
const REFY_PAGE_CSS = "html,body{overflow-x:clip}";

// O React 18 não tem <style precedence>; a folha entra uma vez por documento.
const injected = new WeakSet<Document>();
function useGlassCss() {
  useInsertionEffect(() => {
    if (typeof document === "undefined" || injected.has(document)) return;
    const style = document.createElement("style");
    style.setAttribute("data-refy-glass", "");
    style.textContent = GLASS_CSS + REFY_POPUP_CSS + REFY_PAGE_CSS;
    document.head.appendChild(style);
    injected.add(document);
  }, []);
}

export function Layer(props: GlassLayerProps) {
  useGlassCss();
  return <GlassLayer {...props} />;
}

export function Lens(props: GlassLensProps) {
  useGlassCss();
  return <GlassLens {...props} />;
}

/** Cria o popup (a forma que une o botão e o painel) e o entrega a quem o pediu. */
export function PopupBridge({ opening, matchWidth, onReady }: { opening: GlassPopupOpening; matchWidth: boolean; onReady: (popup: GlassPopup | null) => void }) {
  const popup = useGlassPopup({ opening, matchWidth });
  useEffect(() => {
    onReady(popup);
    return () => onReady(null);
  }, [popup, onReady]);
  return null;
}

export function PopupAnchor({ popup }: { popup: GlassPopup }) {
  useGlassCss();
  return <GlassPopupAnchor popup={popup} />;
}

export function PopupSurface({ popup }: { popup: GlassPopup }) {
  useGlassCss();
  return <GlassPopupSurface popup={popup} />;
}
