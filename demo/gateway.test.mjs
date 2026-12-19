import { test } from "node:test";
import assert from "node:assert/strict";
import { gateway, hash } from "./gateway.mjs";
import { randomBytes } from "node:crypto";
test("authenticated account routing, origin enforcement, expiry and bounded load", async (t) => {
  const key = randomBytes(32).toString("hex"),
    origin = "http://127.0.0.1:3220";
  let timestamp = 0;
  const server = gateway({
    origin,
    accounts: [
      { name: "alice", digest: hash(key), base: "http://studio-alice:3000" },
    ],
    now: () => timestamp,
    send: async (url) => Response.json({ url }),
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const port = server.address().port;
  // Bind the trusted host to the random listening port in this test.
  const { request } = await import("node:http");
  const call = (path, body, session = "", site = origin) =>
    new Promise((resolve, reject) => {
      const r = request(
        {
          host: "127.0.0.1",
          port,
          method: body ? "POST" : "GET",
          path,
          headers: {
            host: "127.0.0.1:3220",
            origin: site,
            cookie: session,
            "content-type": "application/json",
            "x-leanmath": "studio",
          },
        },
        (res) => {
          let text = "";
          res.on("data", (c) => (text += c));
          res.on("end", () =>
            resolve({
              status: res.statusCode,
              cookie: res.headers["set-cookie"]?.[0].split(";")[0],
              text,
            }),
          );
        },
      );
      r.on("error", reject);
      r.end(body);
    });
  assert.equal((await call("/login", "name=alice&key=wrong")).status, 401);
  const { cookie } = await call("/login", "name=alice&key=" + key);
  assert.ok(cookie);
  assert.equal(
    (await call("/api/engine", "{}", cookie, "https://outside.example")).status,
    403,
  );
  assert.equal((await call("/api/brain", undefined, cookie)).status, 403);
  assert.equal(
    (await call("/api/engine", "x".repeat(4100), cookie)).status,
    413,
  );
  assert.equal(
    (await call("/api/engine?account=bob", undefined, cookie)).text.includes(
      "studio-alice",
    ),
    true,
  );
  const load = await Promise.all(
    Array.from({ length: 12 }, () =>
      call("/api/engine", '{"action":"submit"}', cookie),
    ),
  );
  assert.equal(load.filter((x) => x.status === 200).length, 6);
  assert.equal(load.filter((x) => x.status === 429).length, 6);
  timestamp = 61000;
  assert.equal(
    (await call("/api/engine", '{"action":"submit"}', cookie)).status,
    200,
  );
  timestamp = 3600001;
  assert.equal((await call("/api/engine", undefined, cookie)).status, 401);
});
