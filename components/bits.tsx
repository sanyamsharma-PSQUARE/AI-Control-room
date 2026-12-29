"use client";
import { X, type Icon } from "@phosphor-icons/react";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode, type TextareaHTMLAttributes } from "react";

/** A text box that saves when you leave it, and never changes under you while you type. */
export function AutoText({ value, onSave, onLive, ...rest }: { value: string; onSave: (v: string) => void; onLive?: (v: string) => void } & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange">) {
  const [v, setV] = useState(value);
  const typing = useRef(false);
  useEffect(() => { if (!typing.current) { setV(value); onLive?.(value); } }, [value, onLive]);
  return (
    <textarea {...rest} value={v} onFocus={() => (typing.current = true)}
      onChange={(e) => { setV(e.target.value); onLive?.(e.target.value); }}
      onBlur={() => { typing.current = false; if (v !== value) onSave(v); }} />
  );
}

/** A glass popup with one form. Escape, the X and a click outside close it. */
export function Popup({ title, hint, button, onSend, onClose, children }: { title: string; hint?: string; button: string; onSend: (f: Record<string, string>) => Promise<unknown>; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const name = useId();
  useEffect(() => { ref.current?.showModal(); }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const ok = await onSend(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>);
    setBusy(false);
    if (ok) onClose();
  }
  return (
    <dialog ref={ref} className="glass popup" aria-labelledby={name} onClose={onClose} onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}>
      <form onSubmit={submit}>
        <header><h2 id={name}>{title}</h2><button type="button" className="round" aria-label="Close" onClick={onClose}><X size={16} /></button></header>
        {hint && <p className="soft">{hint}</p>}
        {children}
        <footer><button type="button" className="btn q" onClick={onClose}>Cancel</button><button className="btn p" disabled={busy}>{button}</button></footer>
      </form>
    </dialog>
  );
}

/** What a page shows before it has content: what goes here, and how to start. */
export const Empty = ({ icon: I, title, text, children }: { icon: Icon; title: string; text: string; children?: ReactNode }) => (
  <div className="empty"><span className="tile"><I size={22} /></span><h3>{title}</h3><p className="soft">{text}</p>{children && <div className="acts">{children}</div>}</div>
);

export const Out = ({ href, children }: { href?: string | null; children: ReactNode }) =>
  href?.startsWith("https://") ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> : <>{children}</>;
