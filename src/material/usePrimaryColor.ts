"use client";
import { useLayoutEffect, useState } from "react";
import type { RefObject } from "react";

/** A cor primária do tema resolvida no elemento: o desenho em canvas não lê var(). */
export function usePrimaryColor(ref: RefObject<HTMLElement | null>) {
  const [color, setColor] = useState<string>();
  useLayoutEffect(() => {
    const value = ref.current ? getComputedStyle(ref.current).getPropertyValue("--primary").trim() : "";
    setColor(/^(#|rgb)/.test(value) ? value : undefined);
  }, [ref]);
  return color;
}
