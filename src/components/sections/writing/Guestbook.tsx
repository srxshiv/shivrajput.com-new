"use client";

import { useState, type CSSProperties, type FormEvent, type KeyboardEvent } from "react";
import type { GuestNote, NoteColor } from "@/lib/types";
import { COPY } from "@/lib/copy";
import { NOTE_COLORS, formatDate, noteColor } from "@/lib/format";
import { track } from "@/lib/track";
import { ButtonFaces } from "@/components/ui/Button";
import { Note } from "@/components/ui/Note";

const MAX_BODY = 280;
const MAX_AUTHOR = 28;
const SHOWN = 12;
const T = COPY.writing.guestbook;

/* a small, stable tilt per note, so the wall never reshuffles between renders */
function tiltFor(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  return ((Math.abs(hash) % 41) - 20) / 10; // −2.0° … +2.0°
}

type Status = { kind: "idle" | "error" | "success"; text: string };

/**
 * The guestbook: a blank slip to write on and the notes visitors have left.
 * The notes arrive with the page (no loading state); a new one is added to
 * the front only after the server has accepted it.
 */
export function Guestbook({ initial }: { initial: GuestNote[] }) {
  const [notes, setNotes] = useState(initial);
  const [body, setBody] = useState("");
  const [author, setAuthor] = useState("");
  const [color, setColor] = useState<NoteColor>("butter");
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle", text: "" });
  const [all, setAll] = useState(false);

  const trimmed = body.trim();
  const canSend = trimmed.length >= 2 && !sending;
  const visible = all ? notes : notes.slice(0, SHOWN);

  const submit = async () => {
    if (!canSend) return;
    setSending(true);
    setStatus({ kind: "idle", text: "" });
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: trimmed, author: author.trim(), color }),
      });
      const data: { note?: { id: string; author: string | null; body: string; color: string; createdAt: string }; error?: string } =
        await res.json().catch(() => ({}));
      if (!res.ok || !data.note) {
        setStatus({ kind: "error", text: data.error ?? T.fallbackError });
        return;
      }
      const saved = data.note;
      setNotes((current) => [
        {
          id: saved.id,
          author: saved.author,
          body: saved.body,
          color: noteColor(saved.color),
          dateLabel: formatDate(saved.createdAt),
          dateISO: saved.createdAt,
        },
        ...current,
      ]);
      track("note_pinned", { text: trimmed.slice(0, 120) });
      setBody("");
      setStatus({ kind: "success", text: T.success });
      setTimeout(() => setStatus((s) => (s.kind === "success" ? { kind: "idle", text: "" } : s)), 2600);
    } catch {
      setStatus({ kind: "error", text: T.networkError });
    } finally {
      setSending(false);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submit();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void submit();
    }
  };

  return (
    <div className="grid-page gap-y-(--sp-7)">
      <div className="col-span-full lg:col-span-4">
        <h3 className="text-[clamp(2.5rem,5.4vw,5.75rem)] leading-[0.95] tracking-[-0.03em]">
          <span className="t-turn">{T.title}</span>
        </h3>
        <Note stroke="underline" rotate={-1.5} className="mt-(--sp-4)">
          {T.note}
        </Note>

        {/* the composer: a blank slip in the colour you pick */}
        <form onSubmit={onSubmit} className="mt-(--sp-7) max-w-[340px]">
          <div className={`note-${color} shadow-lift -rotate-1 p-(--sp-5)`}>
            <label htmlFor="note-body" className="t-label block opacity-70">
              {T.bodyLabel}
            </label>
            <textarea
              id="note-body"
              value={body}
              onChange={(e) => setBody(e.target.value.slice(0, MAX_BODY))}
              onKeyDown={onKeyDown}
              maxLength={MAX_BODY}
              rows={4}
              placeholder={T.bodyPlaceholder}
              className="t-body mt-1 block w-full resize-none bg-transparent placeholder:text-current placeholder:opacity-45"
            />
            <div className="mt-(--sp-3) flex items-end justify-between gap-(--sp-3) pt-(--sp-2)">
              <div className="min-w-0 flex-1">
                <label htmlFor="note-author" className="t-label block opacity-70">
                  {T.authorLabel}
                </label>
                <input
                  id="note-author"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value.slice(0, MAX_AUTHOR))}
                  maxLength={MAX_AUTHOR}
                  placeholder={T.authorPlaceholder}
                  autoComplete="nickname"
                  className="t-voice mt-1 block w-full bg-transparent placeholder:text-current placeholder:opacity-45"
                />
              </div>
              <span className="t-mono shrink-0 opacity-60" aria-hidden="true">
                {T.left(MAX_BODY - body.length)}
              </span>
            </div>
          </div>

          <fieldset className="mt-(--sp-4) flex items-center gap-(--sp-3)">
            <legend className="t-label float-left mr-(--sp-3) text-faint">{T.colorLabel}</legend>
            {NOTE_COLORS.map((c) => (
              <label key={c} className="relative cursor-pointer">
                <input
                  type="radio"
                  name="note-color"
                  value={c}
                  checked={color === c}
                  onChange={() => setColor(c)}
                  className="peer sr-only"
                  aria-label={T.colorName(c)}
                />
                <span
                  className={`note-${c} block h-8 w-8 rounded-full transition-[scale] duration-(--d-hover) peer-checked:scale-125 peer-checked:shadow-slip peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-(--focus)`}
                />
              </label>
            ))}
          </fieldset>

          <div className="mt-(--sp-5) flex flex-wrap items-center gap-(--sp-4)">
            <button type="submit" disabled={!canSend} className="btn t-label">
              <ButtonFaces>{sending ? T.sending : T.submit}</ButtonFaces>
            </button>
            {/* one polite live region for both the errors and the thank-you */}
            <p
              aria-live="polite"
              className={`t-voice min-h-[1.4em] ${status.kind === "error" ? "text-foreground" : "text-pencil"}`}
            >
              {status.text}
            </p>
          </div>

          <p className="t-caption mt-(--sp-5) text-muted">
            <span className="text-foreground">{T.trustLead}</span> {T.trust}
          </p>
        </form>
      </div>

      <div className="col-span-full lg:col-start-6 lg:col-end-13">
        {visible.length > 0 && (
          <ul className="grid grid-cols-2 gap-(--sp-4) sm:flex sm:flex-wrap sm:gap-(--sp-5)">
            {visible.map((note, i) => (
              <li
                key={note.id}
                className={`note-${note.color} u-slip shadow-slip flex min-h-[170px] flex-col p-(--sp-5) sm:w-[220px] ${i % 3 === 1 ? "sm:mt-(--sp-7)" : ""}`}
                style={{ "--tilt": `${tiltFor(note.id)}deg`, "--i": i % 6 } as CSSProperties}
                data-reveal="up"
              >
                <p className="t-body break-words [overflow-wrap:anywhere]">{note.body}</p>
                <p className="mt-auto pt-(--sp-4)">
                  <span className="t-voice block text-[0.95rem]">— {note.author || T.anonymous}</span>
                  <time dateTime={note.dateISO} className="t-mono block opacity-60">
                    {note.dateLabel}
                  </time>
                </p>
              </li>
            ))}
          </ul>
        )}
        {!all && notes.length > SHOWN && (
          <button type="button" onClick={() => setAll(true)} className="u-link t-label mt-(--sp-6) cursor-pointer" data-always="">
            {T.showAll(notes.length)}
          </button>
        )}
      </div>
    </div>
  );
}
