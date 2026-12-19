import { createServer } from "node:http";
import { randomBytes, createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
export const hash = (value) => createHash("sha256").update(value).digest("hex");
const login = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>LeanMath · Sign in</title>
<style>body{background:#f6f6f6;color:#161616;font:14px system-ui;margin:0;padding:18vh 18px}form{margin:auto;max-width:330px;padding:36px;background:white;border:1px solid #ddd;border-radius:16px}h1{font:32px Georgia;margin:0 0 12px}p{color:#555;margin-bottom:26px}input,button{display:block;padding:12px;border:1px solid #ccc;border-radius:7px;width:100%;box-sizing:border-box;margin:6px 0 18px;font:inherit}button{background:#191919;color:white;margin:24px 0 0}</style>
<form method="post" action="/login"><h1>LeanMath</h1><p>Sign in to your private demo workspace.</p><label>Account<input name="name" required autocomplete="username"></label><label>Access key<input type="password" name="key" required autocomplete="current-password"></label><button>Sign in →</button></form></html>`;
export function gateway({ origin, accounts, now = Date.now, send = fetch }) {
  const trusted = new URL(origin);
  if (
    trusted.origin !== origin ||
    !(
      trusted.protocol === "https:" ||
      ["localhost", "127.0.0.1"].includes(trusted.hostname)
    )
  )
    throw Error("Use an exact HTTPS origin or a loopback URL.");
  const cookie = "lm_demo",
    flags =
      "; HttpOnly; SameSite=Strict; Path=/" +
      (trusted.protocol === "https:" ? "; Secure" : "");
  const sessions = new Map(),
    limits = new Map();
  function allow(id, count, ms = 60000) {
    const t = now(),
      entry = limits.get(id);
    if (!entry || entry.until <= t) {
      limits.set(id, { until: t + ms, used: 1 });
      return true;
    }
    return ++entry.used <= count;
  }
  async function handle(req, res) {
    const finish = (status, body = "", headers = {}) => {
      res.writeHead(status, {
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
        "referrer-policy": "same-origin",
        "x-frame-options": "DENY",
        ...headers,
      });
      res.end(body);
    };
    const redirect = (key) =>
      finish(303, "", {
        location: "/",
        "set-cookie":
          cookie + "=" + key + flags + "; Max-Age=" + (key ? 3600 : 0),
      });
    if (req.headers.host !== trusted.host) return finish(403);
    const url = new URL(req.url, origin);
    if (url.origin !== origin) return finish(403);
    const path = url.pathname,
      method = req.method;
    if (path === "/healthz" && method === "GET") return finish(200, "Ready");
    if (!["GET", "POST", "PUT"].includes(method)) return finish(405);
    if (method !== "GET" && req.headers.origin !== origin) return finish(403);
    async function read(limit) {
      const chunks = [];
      let length = 0;
      for await (const chunk of req) {
        length += chunk.length;
        if (length > limit) throw Error("size");
        chunks.push(chunk);
      }
      return Buffer.concat(chunks);
    }
    if (path === "/login" && method === "POST") {
      if (!allow("login:" + req.socket.remoteAddress, 15))
        return finish(429, "Try again later");
      const form = new URLSearchParams((await read(2048)).toString());
      const account = accounts.find(
        (a) =>
          a.name === form.get("name") &&
          a.digest === hash(form.get("key") || ""),
      );
      if (!account)
        return finish(401, "Invalid account or key. Return to sign in.");
      const key = randomBytes(32).toString("hex");
      for (const [id, s] of sessions)
        if (s.expires <= now() || s.account === account) sessions.delete(id);
      sessions.set(key, { account, expires: now() + 3600000 });
      return redirect(key);
    }
    const key = req.headers.cookie
      ?.split(";")
      .map((s) => s.trim())
      .find((s) => s.startsWith(cookie + "="))
      ?.slice(cookie.length + 1);
    const s = sessions.get(key);
    if (!s || s.expires <= now())
      return path === "/" && method === "GET"
        ? finish(200, login, { "content-type": "text/html; charset=utf-8" })
        : finish(401);
    if (path === "/logout" && method === "POST") {
      sessions.delete(key);
      return redirect("");
    }
    const { account: a } = s;
    if (!allow(a.name, 240)) return finish(429, "Request limit reached");
    const readable =
      path === "/" ||
      path.startsWith("/_next/static/") ||
      [
        "/icon.svg",
        "/favicon.ico",
        "/api/engine",
        "/api/implementation",
      ].includes(path);
    const writable =
      (method === "PUT" && path === "/api/workspace") ||
      (method === "POST" && path === "/api/engine");
    if (!((method === "GET" && readable) || writable)) return finish(403);
    const headers = {};
    if (req.headers["x-leanmath"] === "studio")
      headers["x-leanmath"] = "studio";
    if (req.headers["sec-fetch-site"] === "same-origin")
      headers["sec-fetch-site"] = "same-origin";
    let body;
    if (writable) {
      if (
        !headers["x-leanmath"] ||
        !req.headers["content-type"]?.startsWith("application/json")
      )
        return finish(403);
      if (!allow(a.name + ":writes", 30)) return finish(429);
      headers["content-type"] = "application/json";
      body = await read(method === "PUT" ? 512000 : 4096);
      const payload = JSON.parse(body.toString());
      if (method === "PUT" && payload.projects?.length > 20) return finish(413);
      if (
        method === "POST" &&
        payload.action === "submit" &&
        !allow(a.name + ":proof", 6)
      )
        return finish(
          429,
          JSON.stringify({
            error: "Six proof submissions per minute. Please wait.",
          }),
          { "content-type": "application/json" },
        );
    }
    const reply = await send(a.base + path + url.search, {
      method,
      body,
      headers,
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    const out = Buffer.from(await reply.arrayBuffer());
    return finish(reply.status, out, {
      "content-type":
        reply.headers.get("content-type") || "application/octet-stream",
    });
  }
  const server = createServer(
    { requestTimeout: 15000, headersTimeout: 10000, maxHeaderSize: 16384 },
    (req, res) => {
      handle(req, res).catch((e) => {
        if (!res.headersSent)
          res.writeHead(
            e.message === "size" ? 413 : e instanceof SyntaxError ? 400 : 502,
          );
        res.end();
      });
    },
  );
  server.setTimeout(30000);
  return server;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const config = JSON.parse(readFileSync("/config/accounts.json", "utf8"));
  gateway(config).listen(8080, "0.0.0.0");
}
