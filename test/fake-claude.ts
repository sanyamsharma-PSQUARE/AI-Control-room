import { createServer } from "node:http";

type Block = Record<string, unknown>;
export type Script = (body: { messages: { role: string; content: unknown }[]; tools: { name: string }[] }) => { content: Block[]; stop_reason?: string; status?: number; wait?: number };

/** A stand-in for the Claude API, so tests need no key and cost nothing. */
export async function fakeClaude(port = 0) {
  let script: Script = () => ({ content: [{ type: "text", text: "Hello" }] });
  const calls: Parameters<Script>[0][] = [];
  const server = createServer(async (req, res) => {
    let raw = "";
    for await (const c of req) raw += c;
    const body = JSON.parse(raw);
    calls.push(body);
    const r = script(body);
    if (r.wait) await new Promise((x) => setTimeout(x, r.wait));
    res.writeHead(r.status ?? 200, { "content-type": "application/json" });
    res.end(JSON.stringify(r.status ? { type: "error", error: { type: "error", message: "no" } } : {
      id: "msg", type: "message", role: "assistant", model: "test", content: r.content, usage: { input_tokens: 1, output_tokens: 1 }, stop_sequence: null,
      stop_reason: r.stop_reason ?? (r.content.some((c) => c.type === "tool_use") ? "tool_use" : "end_turn"),
    }));
  });
  await new Promise<void>((ok) => server.listen(port, "127.0.0.1", ok));
  const { port: used } = server.address() as { port: number };
  return { url: `http://127.0.0.1:${used}`, calls, use: (s: Script) => { script = s; calls.length = 0; }, close: () => server.close() };
}
export const useTool = (name: string, input: unknown) => ({ type: "tool_use", id: `t${Math.random()}`, name, input });
