"use client";
import { useState, type FormEvent } from "react";
import { Mark } from "@/components/Mark";

export default function Login() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function enter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const body = JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)));
    const res = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body }).catch(() => null);
    if (res?.ok) return location.assign("/");
    setError((await res?.json().catch(() => null))?.error ?? "No connection. Try again.");
    setBusy(false);
  }
  return (
    <main id="login" className="night">
      <div className="lights" aria-hidden="true"><i /><i /></div>
      <form className="glass" onSubmit={enter}>
        <h1 className="brand"><Mark />PSQUARE COMPANY</h1>
        <label>Your name<input name="name" required maxLength={40} autoComplete="name" /></label>
        <label>Room password<input name="password" type="password" required autoComplete="current-password" /></label>
        <button className="btn p" disabled={busy}>Open the room</button>
        <p className="accent err" role="alert">{error}</p>
      </form>
    </main>
  );
}
