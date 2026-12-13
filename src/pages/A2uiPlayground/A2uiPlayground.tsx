// Playground A2UI do refy.design (change add-a2ui-playground): cenários gravados tocados passo a
// passo, editor de mensagens e instrução para a IA da própria pessoa. A tela desenha com o catálogo
// do pacote (packages/a2ui/src) e herda o tema e o modo do site, como num app anfitrião.
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { ReactNode } from "react";
import { A2uiSurface } from "@a2ui/react";
import { Badge, Bubble, Button, Callout, ChipGroup, Chip, CodeBlock, Collapsible, Tabs, Textarea } from "../../index";
import { createRefyProcessor } from "../../../packages/a2ui/src/catalog";
import { buildAgentPrompt, enqueueReply, extractMessages, scenarios, type QueuedStep } from "../../../packages/a2ui/scenarios/index";
import type { Message, Scenario, Step } from "../../../packages/a2ui/scenarios/index";
import "../../../packages/a2ui/src/catalog.css";
import { useSiteLocale } from "../RefySitePage/i18n";
import type { Locale } from "../RefySitePage/i18n";
import styles from "./A2uiPlayground.module.css";

type Processor = ReturnType<typeof createRefyProcessor>;
type Action = Parameters<NonNullable<Parameters<typeof createRefyProcessor>[0]>>[0];
interface Logged { from: "agent" | "app"; message: unknown }
interface ChatLine { from: "user" | "agent"; text: string }

const photo = (file: string) => `/demo/${file}`;

const copy = {
  pt: {
    tabs: { scenes: "Cenários", editor: "Editor", ai: "Com a sua IA" },
    recorded: "agente gravado", play: "Tocar", pause: "Pausar", step: "Avançar", restart: "Recomeçar", toEditor: "Abrir no editor",
    scene: "Cenário", building: "O agente está montando a tela…", messages: (n: number) => `Mensagens entre o agente e o app (${n})`, data: "Modelo de dados da tela",
    agentToApp: "agente → app", appToAgent: "app → agente",
    editorLabel: "Mensagens A2UI (JSON)", editorHint: "Um array de mensagens, uma mensagem por linha ou a resposta inteira da IA com <a2ui-json>.",
    invalid: "A tela não mudou", empty: "Escreva ou cole mensagens para ver a tela.", noAgent: "Aqui não há agente: cada ação da tela aparece abaixo, como o app mandaria.",
    actions: (n: number) => `Ações que o app mandou (${n})`,
    aiSteps: [
      "Copie a instrução. Ela leva o catálogo do refy e as regras do A2UI 1.0.",
      "Cole na sua IA (Claude, ChatGPT, Gemini ou outra) e escreva o que você quer no fim, depois de Request:.",
      "Cole a resposta inteira aqui embaixo. A tela aparece, ou o erro diz o que a IA errou.",
    ],
    copy: "Copiar instrução", copied: "Instrução copiada", seePrompt: "Ver a instrução", ideas: "Ideias de pedido",
    ideaList: ["Um formulário de reserva de mesa para 2 a 8 pessoas", "Um cartão de perfil com foto, nome e botão de seguir", "Uma pesquisa de satisfação com nota de 0 a 10 e comentário"],
    pasteLabel: "Resposta da sua IA", pasteHint: "Pode colar o texto todo; o playground pega só os blocos <a2ui-json>.",
  },
  en: {
    tabs: { scenes: "Scenarios", editor: "Editor", ai: "With your AI" },
    recorded: "recorded agent", play: "Play", pause: "Pause", step: "Next step", restart: "Restart", toEditor: "Open in editor",
    scene: "Scenario", building: "The agent is building the screen…", messages: (n: number) => `Messages between agent and app (${n})`, data: "Screen data model",
    agentToApp: "agent → app", appToAgent: "app → agent",
    editorLabel: "A2UI messages (JSON)", editorHint: "An array of messages, one message per line, or the whole AI answer with <a2ui-json>.",
    invalid: "The screen did not change", empty: "Write or paste messages to see the screen.", noAgent: "There is no agent here: each action from the screen shows up below, as the app would send it.",
    actions: (n: number) => `Actions the app sent (${n})`,
    aiSteps: [
      "Copy the instruction. It carries the refy catalog and the A2UI 1.0 rules.",
      "Paste it into your AI (Claude, ChatGPT, Gemini or another) and write what you want at the end, after Request:.",
      "Paste the whole answer below. The screen shows up, or the error says what the AI got wrong.",
    ],
    copy: "Copy instruction", copied: "Instruction copied", seePrompt: "See the instruction", ideas: "Request ideas",
    ideaList: ["A table booking form for 2 to 8 people", "A profile card with photo, name and a follow button", "A satisfaction survey with a 0 to 10 score and a comment"],
    pasteLabel: "Your AI's answer", pasteHint: "You can paste all of it; the playground keeps only the <a2ui-json> blocks.",
  },
  es: {
    tabs: { scenes: "Escenarios", editor: "Editor", ai: "Con tu IA" },
    recorded: "agente grabado", play: "Reproducir", pause: "Pausar", step: "Avanzar", restart: "Reiniciar", toEditor: "Abrir en el editor",
    scene: "Escenario", building: "El agente está armando la pantalla…", messages: (n: number) => `Mensajes entre el agente y la app (${n})`, data: "Modelo de datos de la pantalla",
    agentToApp: "agente → app", appToAgent: "app → agente",
    editorLabel: "Mensajes A2UI (JSON)", editorHint: "Un array de mensajes, un mensaje por línea o la respuesta entera de la IA con <a2ui-json>.",
    invalid: "La pantalla no cambió", empty: "Escribe o pega mensajes para ver la pantalla.", noAgent: "Aquí no hay agente: cada acción de la pantalla aparece abajo, como la mandaría la app.",
    actions: (n: number) => `Acciones que mandó la app (${n})`,
    aiSteps: [
      "Copia la instrucción. Lleva el catálogo de refy y las reglas de A2UI 1.0.",
      "Pégala en tu IA (Claude, ChatGPT, Gemini u otra) y escribe lo que quieres al final, después de Request:.",
      "Pega la respuesta entera aquí abajo. La pantalla aparece, o el error dice en qué se equivocó la IA.",
    ],
    copy: "Copiar instrucción", copied: "Instrucción copiada", seePrompt: "Ver la instrucción", ideas: "Ideas de pedido",
    ideaList: ["Un formulario de reserva de mesa para 2 a 8 personas", "Una tarjeta de perfil con foto, nombre y botón de seguir", "Una encuesta de satisfacción con nota de 0 a 10 y comentario"],
    pasteLabel: "Respuesta de tu IA", pasteHint: "Puedes pegar el texto entero; el playground toma solo los bloques <a2ui-json>.",
  },
};
type Copy = (typeof copy)[Locale];

const json = (value: unknown) => JSON.stringify(value, null, 2);

/** Superfícies do processador, na ordem em que nasceram. */
function surfacesOf(processor: Processor | null) {
  return processor ? [...processor.model.surfacesMap.values()] : [];
}

/** Lê o modelo de dados de tempos em tempos: os campos escrevem nele sem avisar a página. */
function useDataModel(processor: Processor | null, surfaceId: string | undefined) {
  const [snapshot, setSnapshot] = useState("{}");
  useEffect(() => {
    const read = () => {
      const surface = surfaceId ? processor?.model.surfacesMap.get(surfaceId) : undefined;
      setSnapshot(surface ? json(surface.dataModel.get("/")) : "{}");
    };
    read();
    const timer = setInterval(read, 400);
    return () => clearInterval(timer);
  }, [processor, surfaceId]);
  return snapshot;
}

function MessageLog({ log, t }: { log: Logged[]; t: Copy }) {
  return (
    <div className={styles.log}>
      {log.map((item, index) => (
        <CodeBlock key={index} label={item.from === "agent" ? t.agentToApp : t.appToAgent} language="json" code={json(item.message)} />
      ))}
    </div>
  );
}

function ScenarioPlayer({ t, locale, onOpenEditor }: { t: Copy; locale: Locale; onOpenEditor: (messages: Message[]) => void }) {
  const list = useMemo(() => scenarios.map((factory) => factory(locale, photo)), [locale]);
  const [chosen, setChosen] = useState(list[0].id);
  const scenario = list.find((item) => item.id === chosen) ?? list[0];
  const [run, restart] = useReducer((n: number) => n + 1, 0);
  const [playing, setPlaying] = useState(true);
  const [chat, setChat] = useState<ChatLine[]>([]);
  const [surfaceAfter, setSurfaceAfter] = useState<number | null>(null);
  const [log, setLog] = useState<Logged[]>([]);
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const queue = useRef<QueuedStep[]>([]);
  const sent = useRef<Message[]>([]);
  const scenarioRef = useRef<Scenario>(scenario);
  scenarioRef.current = scenario;
  const [processor, setProcessor] = useState<Processor | null>(null);
  const [tick, bump] = useReducer((n: number) => n + 1, 0);

  // Quantas falas já estão na conversa: a tela aparece logo depois da fala que a criou.
  const chatLength = useRef(0);
  const apply = useCallback((step: Step, target: Processor) => {
    if (step.text) {
      chatLength.current += 1;
      setChat((lines) => [...lines, { from: step.from, text: step.text! }]);
    }
    if (step.messages?.length) {
      // Cópia: o processador escreve no dataModel recebido, e o cenário gravado tem que tocar igual no Recomeçar.
      target.processMessages(structuredClone(step.messages) as never);
      sent.current.push(...step.messages);
      setLog((items) => [...items, ...step.messages!.map((message) => ({ from: "agent" as const, message }))]);
      if (step.messages.some((message) => "createSurface" in message)) setSurfaceAfter(chatLength.current - 1);
      rerender();
    }
  }, []);

  // Cada cenário (ou Recomeçar) nasce com processador, conversa e fila novos.
  useEffect(() => {
    const next = createRefyProcessor((action: Action) => {
      setLog((items) => [...items, { from: "app", message: { version: "1.0", action } }]);
      const reply = scenarioRef.current.reply(action.name, (action.context ?? {}) as Record<string, unknown>);
      queue.current = enqueueReply(queue.current, action.name, reply);
      bump();
    });
    queue.current = [...scenario.steps];
    sent.current = [];
    chatLength.current = 0;
    setChat([]);
    setLog([]);
    setSurfaceAfter(null);
    setProcessor(next);
    setPlaying(true);
    bump();
  }, [scenario, run]);

  // Toca a fila: um passo por vez, cada um depois da sua espera.
  useEffect(() => {
    if (!processor || !playing || !queue.current.length) return;
    const step = queue.current[0];
    const timer = setTimeout(() => {
      queue.current.shift();
      apply(step, processor);
      bump();
    }, step.wait ?? 0);
    return () => clearTimeout(timer);
  }, [processor, playing, tick, apply]);

  const stepOnce = () => {
    const step = queue.current.shift();
    if (step && processor) apply(step, processor);
    bump();
  };
  const data = useDataModel(processor, scenario.surfaceId);
  const surface = processor?.model.surfacesMap.get(scenario.surfaceId);
  const waiting = queue.current.length > 0;

  return (
    <div className={styles.stack}>
      <ChipGroup label={t.scene} hideLabel mode="single" value={chosen} onChange={(next) => { const id = Array.isArray(next) ? next[0] : next; if (id) setChosen(id); }}>
        {list.map((item) => <Chip key={item.id} variant="filter" value={item.id}>{item.title}</Chip>)}
      </ChipGroup>
      <p className={styles.summary}>{scenario.summary}</p>
      <div className={styles.toolbar}>
        <Badge tone="neutral">{t.recorded}</Badge>
        <div className={styles.buttons}>
          <Button size="sm" variant="secondary" onClick={() => setPlaying(!playing)} disabled={!waiting}>{playing && waiting ? t.pause : t.play}</Button>
          <Button size="sm" variant="ghost" onClick={stepOnce} disabled={playing || !waiting}>{t.step}</Button>
          <Button size="sm" variant="ghost" onClick={restart}>{t.restart}</Button>
          <Button size="sm" variant="ghost" onClick={() => onOpenEditor(sent.current)} disabled={!sent.current.length}>{t.toEditor}</Button>
        </div>
      </div>
      <div className={styles.chat} data-testid="a2ui-chat">
        {chat.map((line, index) => (
          <ChatItem key={index} line={line} after={surfaceAfter === index ? <div className={styles.surface} data-testid="a2ui-surface">{surface ? <A2uiSurface surface={surface} /> : null}</div> : null} />
        ))}
        {surfaceAfter === null && waiting && chat.length > 0 && <p className={styles.summary}>{t.building}</p>}
      </div>
      <Collapsible title={t.data} defaultOpen>
        <CodeBlock label="dataModel" language="json" code={data} />
      </Collapsible>
      <Collapsible title={t.messages(log.length)}>
        <MessageLog log={log} t={t} />
      </Collapsible>
    </div>
  );
}

function ChatItem({ line, after }: { line: ChatLine; after: ReactNode }) {
  return (
    <>
      <Bubble side={line.from === "user" ? "end" : "start"}>{line.text}</Bubble>
      {after}
    </>
  );
}

/** Desenha o que está escrito: cada mudança válida troca a tela; a inválida deixa a anterior e diz o erro. */
function MessageEditor({ t, value, onChange, label, hint, testId }: { t: Copy; value: string; onChange: (next: string) => void; label: string; hint: string; testId: string }) {
  const [processor, setProcessor] = useState<Processor | null>(null);
  const [error, setError] = useState("");
  const [actions, setActions] = useState<Logged[]>([]);
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const messages = extractMessages(value);
        if (!messages.length) { setProcessor(null); setError(""); return; }
        const next = createRefyProcessor((action: Action) => setActions((items) => [...items, { from: "app", message: { version: "1.0", action } }]));
        next.processMessages(messages as never);
        setProcessor(next);
        setError("");
        setActions([]);
      } catch (problem) {
        setError(problem instanceof Error ? problem.message : String(problem));
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [value]);
  const surfaces = surfacesOf(processor);
  const data = useDataModel(processor, surfaces[0]?.id);
  return (
    <div className={styles.editor}>
      <Textarea label={label} hint={hint} value={value} onChange={(event) => onChange(event.target.value)} rows={14} spellCheck={false} className={styles.code} data-testid={`${testId}-input`} />
      <div className={styles.stack}>
        {error && <Callout tone="danger" title={t.invalid} data-testid={`${testId}-error`}>{error}</Callout>}
        {surfaces.length ? surfaces.map((surface) => (
          <div key={surface.id} className={styles.surface} data-testid={`${testId}-surface`}><A2uiSurface surface={surface} /></div>
        )) : <p className={styles.summary}>{t.empty}</p>}
        {surfaces.length > 0 && <p className={styles.summary}>{t.noAgent}</p>}
        {actions.length > 0 && <Collapsible title={t.actions(actions.length)} defaultOpen><MessageLog log={actions} t={t} /></Collapsible>}
        {surfaces.length > 0 && <Collapsible title={t.data}><CodeBlock label="dataModel" language="json" code={data} /></Collapsible>}
      </div>
    </div>
  );
}

function YourAi({ t, locale }: { t: Copy; locale: Locale }) {
  const prompt = useMemo(() => {
    const example = scenarios[1](locale, (file) => `https://refy.design/demo/${file}`).steps.flatMap((step) => step.messages ?? []).slice(0, 1);
    return buildAgentPrompt(locale, example);
  }, [locale]);
  const [copied, setCopied] = useState(false);
  const [answer, setAnswer] = useState("");
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(copiedTimer.current), []);
  const copyPrompt = async () => {
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
    clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(false), 2500);
  };
  return (
    <div className={styles.stack}>
      <ol className={styles.steps}>
        {t.aiSteps.map((line) => <li key={line}>{line}</li>)}
      </ol>
      <div className={styles.buttons}>
        <Button variant="primary" onClick={copyPrompt} data-testid="a2ui-copy-prompt">{copied ? t.copied : t.copy}</Button>
      </div>
      <Collapsible title={t.seePrompt}>
        <CodeBlock label="prompt" language="text" code={prompt} />
      </Collapsible>
      <div>
        <p className={styles.summary}>{t.ideas}</p>
        <ul className={styles.ideas}>{t.ideaList.map((idea) => <li key={idea}>{idea}</li>)}</ul>
      </div>
      <MessageEditor t={t} value={answer} onChange={setAnswer} label={t.pasteLabel} hint={t.pasteHint} testId="a2ui-ai" />
    </div>
  );
}

export function A2uiPlayground() {
  const { locale } = useSiteLocale();
  const t = copy[locale];
  const [tab, setTab] = useState("scenes");
  const [draft, setDraft] = useState("");
  const openEditor = (messages: Message[]) => {
    setDraft(json(messages));
    setTab("editor");
  };
  useEffect(() => {
    if (!draft) setDraft(json(scenarios[1](locale, photo).steps.flatMap((step) => step.messages ?? []).slice(0, 1)));
  }, [draft, locale]);
  return (
    <div className={styles.root} data-testid="a2ui-playground">
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "scenes", label: t.tabs.scenes, content: <ScenarioPlayer t={t} locale={locale} onOpenEditor={openEditor} /> },
          { id: "editor", label: t.tabs.editor, content: <MessageEditor t={t} value={draft} onChange={setDraft} label={t.editorLabel} hint={t.editorHint} testId="a2ui-editor" /> },
          { id: "ai", label: t.tabs.ai, content: <YourAi t={t} locale={locale} /> },
        ]}
      />
    </div>
  );
}
