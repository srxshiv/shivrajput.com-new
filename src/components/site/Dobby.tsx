"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Send, X } from "lucide-react";
import { COPY } from "@/lib/copy";
import { track } from "@/lib/track";
import { Magnet } from "@/components/motion/Magnet";
import { DobbyAvatar } from "./dobby/DobbyAvatar";

type Msg = { role: "user" | "assistant"; content: string };

const T = COPY.dobby;
const MAX_INPUT = 500;

/**
 * Dobby, the small assistant in the corner who answers questions about Shiv.
 * Quiet by design: he sits still, offers himself once a few seconds in, and
 * otherwise waits to be asked. The conversation itself (request shape, plain
 * text streaming, error wording, suggestions) is unchanged from before.
 */
export function Dobby() {
  const [open, setOpen] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([{ role: "assistant", content: T.greeting }]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();

  // one gentle offer a few seconds in, then never again
  useEffect(() => {
    const show = setTimeout(() => setNudge(true), 4200);
    const hide = setTimeout(() => setNudge(false), 11000);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => inputRef.current?.focus(), 120);
    return () => clearTimeout(id);
  }, [open]);

  useEffect(() => {
    // smooth scrolling fights itself when tokens arrive every few ms: jump instead
    listRef.current?.scrollTo({
      top: listRef.current.scrollHeight,
      behavior: streaming ? "auto" : "smooth",
    });
  }, [messages, streaming]);

  const show = () => {
    setNudge(false);
    setOpen(true);
  };
  const hide = () => {
    setOpen(false);
    buttonRef.current?.focus({ preventScroll: true });
  };

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || streaming) return;
    track("dobby_ask", { q: question.slice(0, 300) });

    const history = [...messages, { role: "user" as const, content: question }];
    // the question and an empty answer bubble in one paint, so the dots show at once
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setStreaming(true);

    try {
      const res = await fetch("/api/dobby", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // the greeting is not a real turn: do not feed it back to the model
          messages: history.filter((m, i) => !(i === 0 && m.role === "assistant")),
        }),
      });

      if (!res.ok || !res.body) {
        const data: { error?: string } = await res.json().catch(() => ({}));
        setMessages([...history, { role: "assistant", content: data.error ?? T.unreachable }]);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages([...history, { role: "assistant", content: acc }]);
      }
      // flush any trailing multi-byte character left in the decoder
      acc += decoder.decode();
      setMessages([...history, { role: "assistant", content: acc || T.unreachable }]);
    } catch {
      setMessages([...history, { role: "assistant", content: T.failed }]);
    } finally {
      setStreaming(false);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void send(input);
  };

  return (
    <>
      {/* ── the button, with a chip that slides out on hover, focus and once on its own ── */}
      <div className="group/dobby fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] right-[calc(1.5rem+env(safe-area-inset-right))] z-50 flex items-center gap-2">
        {!open && (
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={show}
            className={`t-voice shadow-slip max-w-[min(15rem,calc(100vw-6.5rem))] cursor-pointer rounded-[18px] bg-surface px-4 py-2 text-left text-[0.95rem] text-muted transition-[opacity,translate] duration-(--d-state) ease-(--ease-ui) group-focus-within/dobby:translate-x-0 group-focus-within/dobby:opacity-100 group-hover/dobby:translate-x-0 group-hover/dobby:opacity-100 ${
              nudge ? "translate-x-0 opacity-100" : "pointer-events-none translate-x-2 opacity-0 group-hover/dobby:pointer-events-auto"
            }`}
          >
            {nudge ? T.nudge : T.chip}
          </button>
        )}
        <Magnet>
          <button
            ref={buttonRef}
            type="button"
            onClick={() => (open ? hide() : show())}
            aria-label={open ? T.closeLabel : T.openLabel}
            aria-expanded={open}
            aria-controls="dobby-panel"
            className="shadow-slip flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-surface"
          >
            <DobbyAvatar size={34} talking={streaming} />
          </button>
        </Magnet>
      </div>

      {/* ── the panel: a corner card on desktop, a bottom sheet on a phone ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="dobby-panel"
            role="dialog"
            aria-label={T.panelLabel}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.stopPropagation();
                hide();
              }
            }}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: reduced ? 0.15 : 0.24, ease: [0.2, 0, 0, 1] }}
            className="shadow-lift fixed inset-x-0 bottom-0 z-[60] flex h-[82svh] flex-col overflow-hidden rounded-t-[28px] bg-surface sm:inset-x-auto sm:bottom-[calc(5.5rem+env(safe-area-inset-bottom))] sm:right-6 sm:h-[min(580px,calc(100svh-7.5rem))] sm:w-[390px] sm:rounded-[28px]"
          >
            <header className="flex items-center gap-(--sp-3) px-(--sp-5) pb-(--sp-3) pt-(--sp-4)">
              <DobbyAvatar size={34} talking={streaming} />
              <div className="min-w-0 flex-1">
                <p className="t-label">{T.name}</p>
                <p className="t-voice text-[0.95rem] text-muted">{T.role}</p>
              </div>
              <button type="button" onClick={hide} aria-label={T.closeLabel} className="icon-button">
                <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </header>

            <div
              ref={listRef}
              role="log"
              aria-live="polite"
              className="flex-1 space-y-(--sp-3) overflow-y-auto overscroll-contain px-(--sp-5) py-(--sp-3)"
            >
              {messages.map((message, i) => (
                <div key={i} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                  <p
                    className={`t-body max-w-[86%] whitespace-pre-wrap break-words rounded-[18px] px-(--sp-4) py-(--sp-2) [overflow-wrap:anywhere] ${
                      message.role === "user" ? "bg-foreground text-background" : "bg-surface-2 text-foreground"
                    }`}
                  >
                    {message.content || (
                      <span className="inline-flex gap-1 py-1.5" role="status" aria-label={T.typing}>
                        {[0, 1, 2].map((dot) => (
                          <span
                            key={dot}
                            className="h-1.5 w-1.5 animate-pulse rounded-full bg-muted"
                            style={{ animationDelay: `${dot * 160}ms` }}
                          />
                        ))}
                      </span>
                    )}
                  </p>
                </div>
              ))}

              {messages.length === 1 && (
                <ul className="flex flex-wrap gap-2 pt-(--sp-2)">
                  {T.suggestions.map((suggestion) => (
                    <li key={suggestion}>
                      <button
                        type="button"
                        onClick={() => void send(suggestion)}
                        className="t-voice cursor-pointer rounded-full bg-surface-2 px-4 py-1.5 text-[0.95rem] text-muted transition-colors duration-(--d-hover) hover:bg-accent hover:text-background"
                      >
                        {suggestion}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <form onSubmit={onSubmit} className="flex items-center gap-2 p-(--sp-4)">
              <input
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={MAX_INPUT}
                placeholder={T.placeholder}
                aria-label={T.inputLabel}
                autoComplete="off"
                className="t-body h-12 min-w-0 flex-1 rounded-full bg-surface-2 px-(--sp-5) placeholder:text-faint"
              />
              <button
                type="submit"
                disabled={!input.trim() || streaming}
                aria-label={T.send}
                className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-accent text-background disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
