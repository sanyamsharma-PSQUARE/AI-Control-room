"use client";
import { createContext, use, useCallback, useEffect, useRef, useState } from "react";
import type { Action } from "@/lib/actions";
import type { State } from "@/lib/state";
import { isView, type View } from "@/lib/views";

export type Idea = State["ideas"][number];
export type Piece = State["pieces"][number];
export type Kind = Piece["kind"];
type Ask = { job: "drafts"; ideaId: string; kinds: Kind[] } | { job: "ideas" | "companies" | "places" } | { job: "ask"; text: string; ideaId?: string };
/** The small round tabs under the path. The first one opens by default. */
export const TABS: Partial<Record<View, [string, string][]>> = {
  ideas: [["all", "All"], ["new", "To decide"], ["approved", "Approved"], ["stopped", "Stopped"]],
  content: [["board", "Board"], ["calendar", "Calendar"]],
  audience: [["buyer", "Buyer"], ["problems", "Problems"], ["places", "Places"]],
  results: [["funnel", "All"], ["place", "By place"]],
  companies: [["all", "All"], ["check", "To check"], ["fit", "Good fit"], ["touch", "In touch"]],
};
export type Form = "idea" | "company" | "place" | "week" | "rule" | "edit" | "change" | null;
type Toast = { text: string; undo?: () => void } | null;

export const KIND: Record<Kind, string> = { poster: "Poster", post: "Social post", newsletter: "Newsletter", message: "Message", film: "Film script" };
export const PIECE: Record<Piece["status"], string> = { queued: "Not written", draft: "To check", approved: "Ready", locked: "After test", live: "Posted" };

export async function send<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" }).catch(() => null);
  if (res?.status === 401) location.assign("/login");
  const data = await res?.json().catch(() => null);
  if (!res?.ok) throw new Error(data?.error ?? "No connection. Try again.");
  return data;
}

export function useRoomState(first: State, start: View, startPiece?: string) {
  const [s, setS] = useState(first);
  const [view, setView] = useState<View>(start);
  const [ideaId, setIdeaId] = useState<string | null>(null);
  const [form, setForm] = useState<Form>(null);
  const [chatOpen, setChatOpen] = useState(true);
  const [search, setSearch] = useState(false);
  const [picked, setTab] = useState("");
  const tab = picked || (TABS[view]?.[0][0] ?? "");
  const [pieceId, setPieceId] = useState<string | null>(startPiece ?? null);
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const [draft, setDraft] = useState("");
  const latest = useRef(0);
  // The floating window would cover the page on a smaller screen
  useEffect(() => { if (innerWidth <= 1280) setChatOpen(false); }, []);

  const refresh = useCallback(async () => {
    const mine = ++latest.current;
    const next = await send<State>("/api/state");
    if (mine === latest.current) setS(next); // an older answer never replaces a newer one
  }, []);
  const say = useCallback((text: string, undo?: () => void) => setToast({ text, undo }), []);

  // Live updates: more often while Claude works, and none while the tab is hidden
  const busy = !!s.job;
  useEffect(() => {
    const tick = () => { if (!document.hidden) refresh().catch(() => {}); };
    const t = setInterval(tick, busy ? 2000 : 5000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", tick); };
  }, [busy, refresh]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    const back = () => { const [v = "", id] = location.pathname.slice(1).split("/"); const at = v || "overview"; if (isView(at)) setView(at); if (id) setPieceId(id); setForm(null); setTab(""); };
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, []);

  const go = useCallback((v: View) => {
    setForm(null);
    setTab("");
    setView(v);
    const path = v === "overview" ? "/" : `/${v}`;
    if (location.pathname !== path) history.pushState(null, "", path);
  }, []);
  /** Saves one change. Returns null when it did not work. */
  const act = useCallback(async (a: Action) => {
    try {
      const r = await send<{ id?: string }>("/api/actions", a);
      await refresh();
      return r;
    } catch (e) {
      say((e as Error).message);
      return null;
    }
  }, [refresh, say]);
  /** Gives Claude a job. The room shows progress while it runs. */
  const ask = useCallback(async (a: Ask) => {
    if (innerWidth > 1280) setChatOpen(true);
    const early = setTimeout(() => refresh().catch(() => {}), 500);
    try {
      say((await send<{ message: string }>("/api/ai", a)).message);
    } catch (e) {
      say((e as Error).message);
    } finally {
      clearTimeout(early);
      refresh().catch(() => {});
    }
  }, [refresh, say]);

  const approve = useCallback(async (i: Idea) => {
    const before = i.status;
    if (!(await act({ type: "idea.status", id: i.id, status: "approved" }))) return;
    say(s.ai ? "Approved. Claude is writing the drafts." : "Approved", () => act(before === "new" || before === "change" ? { type: "idea.unapprove", id: i.id } : { type: "idea.status", id: i.id, status: before }));
    if (s.ai && !busy && !s.pieces.some((p) => p.ideaId === i.id)) ask({ job: "drafts", ideaId: i.id, kinds: ["poster", "post", "newsletter", "message"] });
  }, [act, ask, say, s.ai, s.pieces, busy]);
  const stop = useCallback(async (i: Idea) => {
    if (await act({ type: "idea.status", id: i.id, status: "stopped" })) say("Stopped", () => act({ type: "idea.status", id: i.id, status: i.status }));
  }, [act, say]);
  const openIdea = (id: string) => { go("ideas"); setIdeaId(id); };
  const askChange = (id: string) => { setIdeaId(id); setForm("change"); };
  /** Shows a piece under the board: how it looks, or its text to edit. */
  const openPiece = (id: string, edit = false) => { go("content"); setPieceId(id); setEditing(edit); };
  const openPreview = (id: string) => {
    setForm(null); setTab(""); setPieceId(id); setView("preview");
    if (location.pathname !== `/preview/${id}`) history.pushState(null, "", `/preview/${id}`);
    document.getElementById("scroll")?.scrollTo(0, 0);
  };

  const need = s.ideas.filter((i) => i.status === "new");
  const order = Object.keys(KIND);
  const check = s.pieces.filter((p) => p.status === "draft").sort((a, b) => a.ideaId.localeCompare(b.ideaId) || order.indexOf(a.kind) - order.indexOf(b.kind));
  const idea = s.ideas.find((i) => i.id === ideaId) ?? need[0] ?? s.ideas[0];
  const piece = s.pieces.find((p) => p.id === pieceId) ?? check[0] ?? s.pieces[0];
  const title = (p: Piece) => s.ideas.find((i) => i.id === p.ideaId)?.headline ?? "";
  return { s, view, go, busy, act, ask, say, toast, setToast, need, check, idea, setIdeaId, form, setForm, chatOpen, setChatOpen, search, setSearch, tab, setTab, askChange, refresh, piece, title, openIdea, editing, openPiece, openPreview, approve, stop, draft, setDraft };
}

export const RoomContext = createContext<ReturnType<typeof useRoomState> | null>(null);
export const useRoom = () => use(RoomContext)!;
