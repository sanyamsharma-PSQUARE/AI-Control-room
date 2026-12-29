import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";

const css = readFileSync("app/globals.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const tokens = readFileSync("app/tokens.css", "utf8");
const screens = readdirSync("components").filter((f) => f !== "Poster.tsx").map((f) => [f, readFileSync(`components/${f}`, "utf8")] as const);

test("colours come only from the tokens", () => {
  expect(css.match(/#[0-9a-f]{3,8}\b(?=[^{]*[;}])|rgba?\(|hsla?\(/gi)?.filter((c) => /^#[0-9a-f]+$/i.test(c)) ?? []).toEqual([]);
  for (const [name, code] of screens) expect(code.match(/#[0-9a-f]{6}/gi) ?? [], name).toEqual([]);
});

test("type uses the three sizes, and every line height sits on the grid", () => {
  expect((css.match(/font-size:[^;]+/g) ?? [])).toEqual([]);
  expect(css.match(/font-(weight|family):[^;]+/g) ?? []).toEqual([]);
  const scale = [...tokens.matchAll(/(\d+)px\/(\d+)px/g)].map((m) => [Number(m[1]), Number(m[2])]);
  expect([...new Set(scale.map(([size]) => size))].sort((a, b) => a - b)).toEqual([15, 16, 20, 28, 32]); // 16 and 28 are the text and display sizes on a phone
  expect(scale.filter(([, line]) => line % 8)).toEqual([]);
});

test("sizes and spaces sit on the 8px grid", () => {
  // Thin lines and nudges (1 to 4px) are free. 7 and 11 are 8 and 12 less a 1px border. Media and container widths are not spaces.
  const free = new Set([0, 1, 2, 4, 7, 11, 12]);
  const body = css.replace(/@(media|container)[^{]+/g, "").replace(/--[\w-]+:[^;]+/g, "");
  const off = [...body.matchAll(/(-?\d+(?:\.\d+)?)px/g)].map((m) => Math.abs(Number(m[1]))).filter((n) => !free.has(n) && n % 8);
  expect(off).toEqual([]);
});
