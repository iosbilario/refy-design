// App Expo da galeria do @refy-design/mobile. Roda no simulador para a comparação lado a lado com
// o Storybook web: `npm install` e `npx expo start --ios` dentro de packages/native/example.
import { useState } from "react";
import type { ReactNode } from "react";
import { SafeAreaView, StatusBar, View } from "react-native";
import { RefyProvider, Segmented, useRefy } from "../src";
import type { FontResolver } from "../src";
import { Gallery } from "./Gallery";
import refySite from "../../../src/themes/refy-site.json";
import vidro from "../../../src/themes/vidro.json";
import { VidroScreen } from "./VidroScreen";

const themes = {
  "refy-light": { theme: undefined, mode: "light" },
  "refy-dark": { theme: undefined, mode: "dark" },
  "refy-editorial": { theme: undefined, mode: "editorial" },
  "site-dark": { theme: refySite, mode: "dark" },
  "site-light": { theme: refySite, mode: "light" },
  "vidro-light": { theme: vidro, mode: "light" },
  "vidro-dark": { theme: vidro, mode: "dark" },
} as const;
type ThemeKey = keyof typeof themes;

// As famílias do tema (Manrope, Source Sans 3, Source Code Pro) não estão embarcadas neste
// exemplo; sem expo-font a fonte do sistema entra no lugar e o peso continua valendo.
const systemFonts: FontResolver = (_family, weight) => ({ fontWeight: String(weight) as "400" });

export default function App() {
  const [key, setKey] = useState<ThemeKey>("refy-light");
  const { theme, mode } = themes[key];
  return (
    <RefyProvider theme={theme as never} mode={mode} fonts={systemFonts}>
      <StatusBar barStyle={mode === "light" ? "dark-content" : "light-content"} />
      <Screen>
        <View style={{ padding: 12 }}>
          <Segmented label="Tema" value={key} onChange={(v) => setKey(v as ThemeKey)} options={Object.keys(themes).map((value) => ({ value, label: value }))} />
        </View>
        {key.startsWith("vidro") ? <VidroScreen /> : <Gallery />}
      </Screen>
    </RefyProvider>
  );
}

// O fundo da tela vem do tema: sem ele, no escuro o topo ficava branco e o relógio sumia.
function Screen({ children }: { children: ReactNode }) {
  const t = useRefy();
  return <SafeAreaView style={{ flex: 1, backgroundColor: t.pick<string>("--background", "--surface") }}>{children}</SafeAreaView>;
}
