"use client";
import { useEffect, useRef, useState } from "react";

const W = 1080, H = 1350;

function wrap(x: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && x.measureText(next).width > max) { lines.push(line); line = word; } else line = next;
  }
  return line ? [...lines, line] : lines;
}

/** Draws the poster: line 1 is the headline, the rest is the small text. */
function draw(c: HTMLCanvasElement, text: string) {
  const x = c.getContext("2d")!;
  const font = '"Host Grotesk Variable", system-ui, sans-serif';
  const [head = "", ...rest] = text.split("\n").map((v) => v.trim()).filter(Boolean);
  x.fillStyle = "#0f0e13";
  x.fillRect(0, 0, W, H);
  const glow = x.createRadialGradient(900, 1330, 0, 900, 1330, 1050);
  for (const [at, color] of [[0, "#7a35f0"], [0.38, "#3a1590"], [0.75, "rgba(28,10,66,.45)"], [1, "rgba(15,14,19,0)"]] as const) glow.addColorStop(at, color);
  x.fillStyle = glow;
  x.fillRect(0, 0, W, H);
  x.fillStyle = "#fafaf8";
  let size = 148, lines: string[] = [];
  for (; size >= 60; size -= 6) {
    x.font = `400 ${size}px ${font}`;
    x.letterSpacing = `${-size * 0.035}px`;
    lines = wrap(x, head, W - 160);
    if (lines.length <= 5 && lines.every((l) => x.measureText(l).width <= W - 160)) break;
  }
  lines.forEach((l, i) => x.fillText(l, 76, 96 + size * 0.82 + i * size * 1.02));
  x.font = `400 40px ${font}`;
  x.letterSpacing = "0px";
  const small = wrap(x, rest.join(" "), 700);
  small.forEach((l, i) => x.fillText(l, 80, H - 190 - (small.length - 1 - i) * 56));
  const mark = document.querySelector<SVGSVGElement>(".mark");
  if (mark) {
    x.save();
    x.translate(80, H - 126);
    x.scale(46 / 2720, 46 / 2720);
    x.translate(-688, -706);
    for (const e of mark.children) {
      const n = (k: string) => Number(e.getAttribute(k));
      const turn = /rotate\(([-\d.]+) ([-\d.]+) ([-\d.]+)\)/.exec(e.getAttribute("transform") ?? "");
      x.save();
      if (turn) { x.translate(+turn[2], +turn[3]); x.rotate((+turn[1] * Math.PI) / 180); x.translate(-turn[2], -turn[3]); }
      if (e.tagName === "path") x.fill(new Path2D(e.getAttribute("d")!));
      else { x.beginPath(); x.roundRect(n("x"), n("y"), n("width"), n("height"), n("rx")); x.fill(); }
      x.restore();
    }
    x.restore();
  }
  x.font = `600 30px ${font}`;
  x.fillText("PSQUARE COMPANY", 146, H - 92);
}

export function Poster({ text }: { text: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [src, setSrc] = useState("");
  useEffect(() => {
    let on = true;
    const paint = () => { if (!on || !ref.current) return; draw(ref.current, text); setSrc(ref.current.toDataURL()); };
    paint();
    Promise.all(["400 40px", "600 30px"].map((f) => document.fonts.load(`${f} "Host Grotesk Variable"`))).then(paint, () => {});
    return () => { on = false; };
  }, [text]);
  // Shown as a picture, because browsers shrink pictures more smoothly than a canvas
  return <><canvas id="poster" ref={ref} width={W} height={H} hidden />{src && <img className="poster" src={src} width={W} height={H} alt={`Poster: ${text}`} />}</>;
}

export function downloadPoster() {
  document.querySelector<HTMLCanvasElement>("#poster")?.toBlob((b) => {
    if (!b) return;
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(b), download: "Psquare poster.png" });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, "image/png");
}
