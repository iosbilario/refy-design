import { useEffect, useRef, useState } from "react";
import { View } from "react-native";

/**
 * No iPhone (Expo 54, rodadas 11 a 17 do vidro) o último commit de uma animação feita em JS, por
 * quadro ou por timer, podia não chegar à tela até o evento nativo seguinte: a lente do Segmented
 * ficava parada e o diálogo fechado ficava na tela até outro toque. Renders sem mudança nativa não
 * bastavam. Quando `trigger` muda, este gancho faz dez mudanças de 1 pt em 500 ms, e cada uma leva
 * à tela o que estava pendente. Devolve a View que muda; o dono a põe em qualquer lugar da árvore.
 */
export function useNativeFlush(trigger: unknown, enabled = true) {
  const [n, setN] = useState(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!enabled) return;
    const ids = Array.from({ length: 10 }, (_, i) => setTimeout(() => setN((k) => k + 1), (i + 1) * 50));
    return () => ids.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger, enabled]);
  return enabled ? <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: 1, height: 1, backgroundColor: "#000", opacity: n % 2 ? 0.011 : 0.01 }} /> : null;
}
