// Tela de prova do tema Vidro: a cena do diálogo da referência (quadros coloridos atrás) com os
// componentes de vidro por cima. "Skia" liga o GlassBackdrop; desligado, vale o fosco.
import { useState } from "react";
import { ScrollView, StyleSheet, Text as RNText, View } from "react-native";
import type { ReactNode } from "react";
import { Accordion, Button, Card, Checkbox, Input, Modal, Segmented, Select, Slider, Switch, ToastRegion, useRefy } from "../src";
import type { ToastData } from "../src";
import { GlassBackdrop } from "../src/glass";

function Text({ children }: { children: ReactNode }) {
  const t = useRefy();
  return <RNText style={{ color: t.pick<string>("--ink-2", "--ink-1"), fontSize: 15 }}>{children}</RNText>;
}

const TILES = ["#0a5fb4", "#b34a2a", "#b39a08", "#239640", "#8640a8", "#b42742", "#4795b5", "#b37006"];

function Scene() {
  const [view, setView] = useState("lista");
  const [open, setOpen] = useState(false);
  const onShare = () => setOpen(true);
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const [city, setCity] = useState("lisboa");
  const notify = () => setToasts((list) => [...list, { id: String(Date.now()), title: "Link copiado", description: "Quem tiver o link vê as 8 fotos.", action: { label: "Desfazer", onClick: () => {} } }]);
  return (
    <View style={{ flex: 1, backgroundColor: "#b3b3b3" }}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { flexDirection: "row", flexWrap: "wrap", padding: 8, gap: 8 }]}>
        {TILES.concat(TILES).map((c, i) => <View key={i} style={{ width: "48%", height: 150, borderRadius: 16, backgroundColor: c }} />)}
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }}>
        <Input accessibilityLabel="Cidade" defaultValue="Lisboa" />
        <Segmented label="Vista" value={view} onChange={setView} options={[{ value: "lista", label: "Lista" }, { value: "grade", label: "Grade" }, { value: "mapa", label: "Mapa" }]} />
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Button onPress={onShare}>Compartilhar</Button>
          <Button variant="primary" onPress={onShare}>Copiar link</Button>
        </View>
        <Switch accessibilityLabel="Avisos" defaultChecked />
        <Checkbox label="Mostrar fotos antigas" defaultChecked />
        <Slider label="Brilho" defaultValue={60} />
        <Card><Text>8 fotos · Lisboa, dezembro</Text></Card>
        <Accordion items={[{ id: "a", title: "Quem vê o álbum", content: "Quem tiver o link." }, { id: "b", title: "Por quanto tempo", content: "Até você desligar o link." }, { id: "c", title: "Fotos antigas", content: "Entram se a opção estiver ligada." }]} />
        <Select accessibilityLabel="Cidade" label="Cidade" value={city} onValueChange={setCity} options={[{ value: "lisboa", label: "Lisboa" }, { value: "porto", label: "Porto" }, { value: "faro", label: "Faro" }]} />
        <Button onPress={notify}>Avisar</Button>
      </ScrollView>
      <ToastRegion toasts={toasts} onDismiss={(id) => setToasts((list) => list.filter((x) => x.id !== id))} />
      <Modal open={open} onClose={() => setOpen(false)} title="Compartilhar o álbum" footer={<><Button onPress={() => setOpen(false)}>Agora não</Button><Button variant="primary" onPress={() => setOpen(false)}>Copiar link</Button></>}>
        <Text>Quem tiver o link vê as 8 fotos. Você pode desligar quando quiser.</Text>
      </Modal>
    </View>
  );
}

export function VidroScreen() {
  const [skia, setSkia] = useState("on");
  const scene = <Scene />;
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 12, paddingBottom: 8 }}>
        <Segmented label="Skia" value={skia} onChange={setSkia} options={[{ value: "on", label: "Skia" }, { value: "off", label: "Fosco" }]} />
      </View>
      {skia === "on" ? <GlassBackdrop>{scene}</GlassBackdrop> : scene}
    </View>
  );
}
