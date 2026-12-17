// Home sections. The first fold moves with siteMotion.ts (title words rising); everything below is
// live refy: the template frames get the site's theme by message, nothing is painted by the site.
import { Fragment, useEffect, useRef, useState } from "react";
import type { RefyTheme } from "../../index";
import { prefersReducedMotion } from "./heroMotion";
import { playFrom, power4Out } from "./siteMotion";
import styles from "./RefySitePage.module.css";
import { currentLocale } from "./i18n";

/** Title split in masked words; `playWords` raises them on load. */
export function HeroWords({ text }: { text: string }) {
  return (
    <span className={styles.words} aria-label={text} role="text">
      {text.split(" ").map((word, index) => (
        <Fragment key={index}>
          {index > 0 && " "}
          <span className={styles.wordMask} aria-hidden="true">
            <span className={styles.word} data-hero-word="">{word}</span>
          </span>
        </Fragment>
      ))}
    </span>
  );
}

export function playWords(root: HTMLElement) {
  const words = [...root.querySelectorAll<HTMLElement>("[data-hero-word]")];
  if (prefersReducedMotion() || !words.length) return () => undefined;
  return playFrom(words.map((word, index) => ({ target: word, start: 0.05 + index * 0.07, duration: 1, ease: power4Out, from: { yPercent: 115 } })));
}

export const heroText = {
  title: { pt: "Seu design, do seu jeito", en: "Your design, your way", es: "Tu diseño, a tu manera" },
  lead: { pt: "Componentes web e mobile que a sua IA usa sem inventar peça.", en: "Web and mobile components your AI uses without making up parts.", es: "Componentes web y móvil que tu IA usa sin inventar piezas." },
};


/**
 * A template from the gallery, live, in a document of `width` × `height` scaled to the box. The theme
 * goes by message, like the gallery thumbnails, so a theme switch repaints it without a reload.
 * `interactive` leaves it usable; otherwise it is a picture for the eye and screen readers skip it.
 */
export function LiveTemplate({ id, theme, mode, title, width: wide = 1280, height: tall = 800, interactive = false, phone }: {
  id: string; theme: RefyTheme; mode: string; title: string; width?: number; height?: number; interactive?: boolean;
  /** Document size used when the box is narrower than 640 px: a desktop screen scaled to a phone is unreadable. */
  phone?: { width: number; height: number };
}) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [boxWidth, setBoxWidth] = useState(0);
  const narrow = !!phone && boxWidth > 0 && boxWidth < 640;
  const width = narrow ? phone!.width : wide;
  const height = narrow ? phone!.height : tall;
  const scale = boxWidth / width;
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const resize = new ResizeObserver(() => setBoxWidth(element.clientWidth));
    resize.observe(element);
    // The frame brings the template and the components it uses (charts, maps): it starts once the
    // page is idle, so the home itself loads first (budget in tests/site-home-budget.spec.ts).
    const idle = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 200));
    const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout;
    let pending = 0;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      pending = idle(() => setVisible(true));
    }, { rootMargin: "400px 0px" });
    seen.observe(element);
    return () => { resize.disconnect(); seen.disconnect(); if (pending) cancelIdle(pending); };
  }, []);
  // Geometry goes through custom properties: the site contract refuses inline style in a composition.
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    element.style.setProperty("--live-width", String(width));
    element.style.setProperty("--live-height", String(height));
    element.style.setProperty("--live-scale", String(scale || 0));
  }, [width, height, scale]);
  useEffect(() => {
    const send = () => frame.current?.contentWindow?.postMessage({ type: "refy:block-theme", theme, mode }, window.location.origin);
    const ready = (event: MessageEvent) => {
      if (event.origin === window.location.origin && event.source === frame.current?.contentWindow && event.data?.type === "refy:block-ready") send();
    };
    window.addEventListener("message", ready);
    const element = frame.current;
    element?.addEventListener("load", send);
    send();
    return () => { window.removeEventListener("message", ready); element?.removeEventListener("load", send); };
  }, [theme, mode, visible, id]);
  return (
    <div ref={box} className={styles.liveTemplate} aria-hidden={interactive ? undefined : true}>
      {visible && scale > 0 && (
        <iframe
          ref={frame}
          key={`${id}-${width}`}
          title={title}
          tabIndex={interactive ? undefined : -1}
          src={`/block-preview.html?refy-block=${id}&lang=${currentLocale()}`}
          loading="lazy"
        />
      )}
    </div>
  );
}
