// Client for the satisfactory-live MCP server (local HTTP). Its URL and headers come from
// ~/.claude.json, where Claude Code keeps the server's registration, so the token is never
// printed or copied anywhere.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

function findServer(o) {
  if (o && typeof o === "object") {
    if (o["satisfactory-live"]?.url) {
      return o["satisfactory-live"];
    }
    for (const v of Object.values(o)) {
      const r = findServer(v);
      if (r) {
        return r;
      }
    }
  }
  return null;
}

const configFile = path.join(os.homedir(), ".claude.json");
const server = findServer(JSON.parse(fs.readFileSync(configFile, "utf8")));
if (!server) {
  throw new Error(`satisfactory-live is not registered in ${configFile}`);
}

// The game now and then drops a request without answering it.
const ANSWER_WITHIN_MS = 120_000;

let sessionId = null;
let nextId = 1;
let connected = null;

async function rpc(method, params, notify = false) {
  const headers = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    ...server.headers,
  };
  if (sessionId) {
    headers["mcp-session-id"] = sessionId;
  }
  const body = { jsonrpc: "2.0", method, params };
  if (!notify) {
    body.id = nextId++;
  }
  const signal = AbortSignal.timeout(ANSWER_WITHIN_MS);
  const res = await fetch(server.url, { method: "POST", headers, body: JSON.stringify(body), signal });
  const sid = res.headers.get("mcp-session-id");
  if (sid) {
    sessionId = sid;
  }
  const text = await res.text();
  if (notify) {
    return null;
  }
  let json;
  if (text.startsWith("event:") || text.startsWith("data:")) {
    const line = text.split("\n").find((l) => l.startsWith("data:"));
    json = JSON.parse(line.slice(5));
  } else {
    json = JSON.parse(text);
  }
  if (json.error) {
    throw new Error(`${method}: ${JSON.stringify(json.error)}`);
  }
  return json.result;
}

/** Opens the MCP session once; every call() waits for it. */
export function connect() {
  if (!connected) {
    connected = (async () => {
      await rpc("initialize", {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "live-build", version: "1" },
      });
      await rpc("notifications/initialized", {}, true);
    })();
  }
  return connected;
}

/** Calls one live tool and returns its result, parsed from JSON when it is JSON. */
export async function call(name, args = {}) {
  await connect();
  const r = await rpc("tools/call", { name, arguments: args });
  const t = r.content?.[0]?.text ?? "";
  try {
    return JSON.parse(t);
  } catch {
    return t;
  }
}

export async function listTools() {
  await connect();
  const r = await rpc("tools/list", {});
  return r.tools;
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
