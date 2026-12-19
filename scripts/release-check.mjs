import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const objects = git("rev-list", "--objects", "--all").trim().split("\n");
const list = execFileSync(
  "git",
  ["cat-file", "--batch-check=%(objectname) %(objecttype) %(objectsize)"],
  {
    input: objects.map((x) => x.split(" ")[0]).join("\n") + "\n",
    encoding: "utf8",
  },
)
  .trim()
  .split("\n");
let blobs = 0,
  commits = 0,
  flagged = 0;
const secret =
  /(?:gh[pousr]_[0-9A-Za-z]{32,}|github_pat_[\w]{30,}|sk-(?:proj-)?[A-Za-z0-9_-]{24,}|AKIA[A-Z0-9]{16}|-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----|https?:\/\/[^\s\/:]+:[^\s@]+@|(?:token|password|secret|api[_-]?key)\s*[:=]\s*['"][\w+\/-]{20,}['"])/i;
const restricted =
  /(?:^|\/)(?:\.env(?:\..*)?|local\/|node_modules\/|accounts\.json$|workspace\.json$|[^/]+\.(?:pem|p12|key)$)/;
function check(id, path, text) {
  if (secret.test(text) || restricted.test(path)) {
    flagged++;
    console.error(
      "Review flagged object",
      id.slice(0, 12),
      path.replace(secret, "[redacted]"),
    );
  }
}
for (const [i, line] of list.entries()) {
  const [id, type, size] = line.split(" ");
  if (type !== "blob" && type !== "commit") continue;
  if (Number(size) > 16000000)
    throw Error("Manual review needed for a large object " + id);
  if (type === "blob") blobs++;
  else commits++;
  check(id, objects[i].slice(id.length + 1), git("cat-file", type, id));
}
console.log({ commits, blobs, flagged });
for (const dir of ["studio", "qa"]) {
  const licenses = {};
  for (const [key, item] of Object.entries(
    JSON.parse(readFileSync(dir + "/package-lock.json", "utf8")).packages,
  )) {
    if (!key) continue;
    const id = item.license ?? "unlisted";
    licenses[id] = (licenses[id] ?? 0) + 1;
  }
  console.log(dir, licenses);
}
if (flagged) process.exitCode = 1;
