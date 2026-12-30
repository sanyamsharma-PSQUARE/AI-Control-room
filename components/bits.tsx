"use client";
import { CalendarBlank, CaretDown, DotsThree, X } from "@phosphor-icons/react";
import { short } from "@/lib/dates";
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
        <header><h2 className="title" id={name}>{title}</h2><button type="button" className="round" aria-label="Close" onClick={onClose}><X size={16} /></button></header>
        {hint && <p className="soft">{hint}</p>}
        {children}
        <footer><button type="button" className="btn q" onClick={onClose}>Cancel</button><button className="btn p" disabled={busy}>{button}</button></footer>
      </form>
    </dialog>
  );
}

/** What a page shows before it has content: what goes here, and how to start. */
export const Empty = ({ title, text, children }: { title: string; text: string; children?: ReactNode }) => (
  <div className="empty"><h2 className="title">{title}</h2><p className="soft">{text}</p>{children && <div className="acts">{children}</div>}</div>
);

/** Less common actions wait behind three dots, so the main one stays clear. */
export function More({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const out = (e: Event) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); ref.current?.querySelector("button")?.focus(); } };
    document.addEventListener("pointerdown", out);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="more" ref={ref}>
      <button className="round" aria-label="More actions" aria-expanded={open} onClick={() => setOpen(!open)}><DotsThree size={20} /></button>
      {open && <div className="glass menu" onClick={() => setOpen(false)}>{children}</div>}
    </div>
  );
}

export const Out = ({ href, children }: { href?: string | null; children: ReactNode }) =>
  href?.startsWith("https://") ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> : <>{children}</>;

/** A date in our own type. The browser's calendar opens on click. */
export function DateField({ value, onPick, name, required }: { value: string | null; onPick?: (v: string | null) => void; name?: string; required?: boolean }) {
  const [v, setV] = useState(value ?? "");
  useEffect(() => setV(value ?? ""), [value]);
  return (
    <span className="pick field">
      <span className={v ? "" : "soft"}>{v ? short(v) : "Add a date"}</span><CalendarBlank size={16} />
      <input type="date" name={name} required={required} value={v} onClick={(e) => { try { e.currentTarget.showPicker(); } catch { /* the field still works by typing */ } }}
        onChange={(e) => { setV(e.target.value); onPick?.(e.target.value || null); }} />
    </span>
  );
}

/** A dropdown in our own type. */
export const Choose = ({ value, options, onPick, label, className = "" }: { value: string; options: readonly (readonly [string, string])[]; onPick: (v: string) => void; label?: string; className?: string }) => (
  <span className={`pick ${className}`}>
    <select value={value} aria-label={label} onChange={(e) => onPick(e.target.value)}>{options.map(([v, name]) => <option key={v} value={v}>{name}</option>)}</select><CaretDown size={16} />
  </span>
);
