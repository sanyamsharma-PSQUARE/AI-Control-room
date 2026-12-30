export type Video = { kind: "frame" | "file"; src: string } | null;

/** Turns a shared link into something the page can play. Null means: show it as a plain link. */
export function video(link: string): Video {
  let u: URL;
  try { u = new URL(link); } catch { return null; }
  if (u.protocol !== "https:") return null;
  const id = (v?: string | null) => (v && /^[\w-]{6,80}$/.test(v) ? v : null);
  const host = u.hostname.replace(/^(www|m)\./, "");
  if (host === "drive.google.com") {
    const d = id(/\/file\/d\/([^/]+)/.exec(u.pathname)?.[1]) ?? id(u.searchParams.get("id"));
    return d ? { kind: "frame", src: `https://drive.google.com/file/d/${d}/preview` } : null;
  }
  if (host === "youtu.be" || host === "youtube.com") {
    const y = id(host === "youtu.be" ? u.pathname.slice(1) : u.searchParams.get("v") ?? /^\/(?:shorts|embed)\/([^/]+)/.exec(u.pathname)?.[1]);
    return y ? { kind: "frame", src: `https://www.youtube-nocookie.com/embed/${y}` } : null;
  }
  return /\.(mp4|webm)$/i.test(u.pathname) ? { kind: "file", src: u.href } : null;
}
