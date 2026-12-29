"use client";
import { useEffect, useRef, useState, type FormEvent, type ReactNode, type TextareaHTMLAttributes } from "react";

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

/** A form that stays hidden behind a button until it is needed. */
export function Reveal({ label, button, onSend, children }: { label: string; button: string; onSend: (f: Record<string, string>) => Promise<unknown>; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await onSend(Object.fromEntries(new FormData(form)) as Record<string, string>)) { form.reset(); setOpen(false); }
  }
  return (
    <div>
      <button className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>{label}</button>
      {open && <form className="form" onSubmit={submit}>{children}<button className="btn p">{button}</button></form>}
    </div>
  );
}

export const Out = ({ href, children }: { href?: string | null; children: ReactNode }) =>
  href?.startsWith("https://") ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> : <>{children}</>;
