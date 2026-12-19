import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { hash } from "./gateway.mjs";
export function provision(names, folder, port, origin) {
  if (
    !names.length ||
    names.length > 8 ||
    names.some((n) => !/^[a-z][a-z0-9]{1,15}$/.test(n)) ||
    new Set(names).size !== names.length
  )
    throw Error(
      "Use 1–8 unique lowercase account names, 2–16 letters or digits.",
    );
  if (!Number.isInteger(port) || port < 1024 || port > 65535)
    throw Error("Invalid port");
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  if (
    existsSync(join(folder, "accounts.json")) ||
    existsSync(join(folder, "compose.json"))
  )
    throw Error(
      "Use a fresh directory. Existing accounts will not be overwritten.",
    );
  const restrictions = {
    restart: "unless-stopped",
    read_only: true,
    cap_drop: ["ALL"],
    security_opt: ["no-new-privileges:true"],
    tmpfs: ["/tmp:rw,size=128m"],
    pids_limit: 128,
    init: true,
    logging: {
      driver: "json-file",
      options: { "max-size": "5m", "max-file": "2" },
    },
  };
  const networks = { front: {} },
    services = {},
    accounts = [],
    keys = [];
  const probe = (code) => ({
    test: ["CMD", "node", "-e", code],
    interval: "8s",
    timeout: "5s",
    retries: 8,
  });
  for (const name of names) {
    const key = randomBytes(32).toString("base64url");
    keys.push({ name, key });
    const studio = "studio-" + name,
      engine = "worker-" + name;
    accounts.push({
      name,
      digest: hash(key),
      base: "http://" + studio + ":3000",
    });
    networks[studio] = { internal: true };
    mkdirSync(join(folder, name, "engine"), { recursive: true, mode: 0o700 });
    services[studio] = {
      ...restrictions,
      image: "leanmath-studio:latest",
      networks: [studio],
      environment: { LEANMATH_DEMO: "1" },
      volumes: ["./" + name + ":/data"],
      mem_limit: "768m",
      cpus: 1,
      healthcheck: probe(
        "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.ok?0:1))",
      ),
    };
    services[engine] = {
      ...restrictions,
      image: "leanmath-engine:latest",
      network_mode: "none",
      mem_limit: "4g",
      cpus: 2,
      volumes: ["./" + name + "/engine:/records"],
      healthcheck: probe(
        "process.exit(Date.now()-JSON.parse(require('fs').readFileSync('/records/health.json')).time<25000?0:1)",
      ),
    };
  }
  services.gateway = {
    ...restrictions,
    image: "node:24.24.0-bookworm-slim",
    user: "1000:1000",
    networks: Object.keys(networks),
    ports: ["127.0.0.1:" + port + ":8080"],
    mem_limit: "256m",
    cpus: 1,
    command: ["node", "/app/gateway.mjs"],
    volumes: [
      {
        type: "bind",
        source: fileURLToPath(new URL("./gateway.mjs", import.meta.url)),
        target: "/app/gateway.mjs",
        read_only: true,
      },
      "./accounts.json:/config/accounts.json:ro",
    ],
  };
  services.gateway.healthcheck = probe(
    "const s=require('net').connect(8080,'127.0.0.1',()=>s.end());s.on('error',()=>process.exit(1))",
  );
  writeFileSync(
    join(folder, "accounts.json"),
    JSON.stringify({ origin, accounts }),
    { mode: 0o600, flag: "wx" },
  );
  writeFileSync(
    join(folder, "compose.json"),
    JSON.stringify({ name: "leanmath-demo", networks, services }, null, 2),
    { flag: "wx" },
  );
  return keys;
}
if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.DEMO_PORT || 3220);
  const keys = provision(
    process.argv.slice(2),
    fileURLToPath(new URL("../local/demo/", import.meta.url)),
    port,
    process.env.DEMO_ORIGIN || "http://127.0.0.1:" + port,
  );
  console.log("Store these private demo keys securely. They are shown once.");
  for (const { name, key } of keys) console.log(name, key);
}
