// Read-only screenshot gallery. Serves only PNG files below the given folders, only on the given address.
// node tools/gallery/serve.mjs <host> <port> "Title=/folder" ["Title=/folder" ...]
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { execFile } from "node:child_process";
import { mkdtemp, open, readdir, realpath, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { promisify } from "node:util";

const [host, port, ...specs] = process.argv.slice(2);
if (!host || !port || !specs.length || host === "0.0.0.0" || host === "::") {
  console.error('Usage: serve.mjs <one address, not 0.0.0.0> <port> "Title=/folder" ...');
  process.exit(1);
}
const roots = specs.map((s) => ({ title: s.slice(0, s.indexOf("=")), dir: s.slice(s.indexOf("=") + 1) }));
const LIMIT = 300;
/** So many are open at once. The older ones wait behind a line that opens. */
const RECENT = 24;
const small = await mkdtemp(join(tmpdir(), "gallery-"));
const run = promisify(execFile);
const thumbs = new Map();
const lanes = Array.from({ length: 6 }, () => ({ waiting: 0, last: Promise.resolve() }));

/** A small JPEG, made once. The pictures themselves are up to 3 MB, and a page shows many of them. */
function thumb({ id, path, time }) {
  const out = join(small, `${id}-${time}.jpg`);
  if (!thumbs.has(out)) {
    // A few at a time: a page asks for all of them at once.
    lanes.sort((a, b) => a.waiting - b.waiting);
    const [lane] = lanes;
    lane.waiting++;
    const made = lane.last.then(() => run("sips", ["-s", "format", "jpeg", "--resampleWidth", "840", path, "--out", out])).then(() => out);
    lane.last = made.catch(() => {}).finally(() => lane.waiting--);
    thumbs.set(out, made);
  }
  return thumbs.get(out);
}

/** Width and height stand at the start of every PNG. */
async function sizeOf(path) {
  const file = await open(path);
  try {
    const { buffer } = await file.read(Buffer.alloc(24), 0, 24, 0);
    return [buffer.readUInt32BE(16), buffer.readUInt32BE(20)];
  } finally {
    await file.close();
  }
}
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

async function scan() {
  const files = new Map();
  const sections = [];
  for (const { title, dir } of roots) {
    const base = await realpath(dir).catch(() => null);
    const names = base ? await readdir(base, { recursive: true }).catch(() => []) : [];
    const found = [];
    for (const name of names) {
      if (!name.endsWith(".png") || name.includes("node_modules")) continue;
      const path = await realpath(join(base, name)).catch(() => null);
      if (!path?.startsWith(base + sep)) continue;
      const info = await stat(path).catch(() => null);
      if (!info?.isFile() || !info.size) continue;
      const id = createHash("sha256").update(path).digest("hex").slice(0, 20);
      found.push({ id, path, name: relative(base, path), time: Math.round(info.mtimeMs) });
    }
    found.sort((a, b) => b.time - a.time);
    for (const f of found) files.set(f.id, f);
    sections.push({ title, total: found.length, items: found.slice(0, LIMIT) });
  }
  return { files, sections };
}

// Every picture on a page asks for its file, and looking at a thousand files each time takes seconds.
let last = { at: 0, data: scan() };
function recentScan() {
  if (Date.now() - last.at > 5000) last = { at: Date.now(), data: scan() };
  return last.data;
}

const grid = (items) => `<div class="grid">${items
  .map((f) => `<figure><a class="shot" href="/v/${f.id}"><img loading="lazy" src="/t/${f.id}?t=${f.time}" alt="${esc(f.name)}"></a><figcaption>${esc(f.name)}<br><small>${new Date(f.time).toLocaleString("en-GB")}</small></figcaption></figure>`)
  .join("")}</div>`;

/** One picture, never wider than the window. Pictures of a sharp screen have 2 pixels for each one. */
const view = (f, [width, height]) => `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(f.name)}</title><style>
:root{color-scheme:light dark;font:15px/1.45 system-ui}body{margin:0;padding:16px}p{margin:0 0 12px;overflow-wrap:anywhere}
img{display:block;margin:auto;max-width:min(100%,1440px);height:auto}</style>
<p><a href="/">All pictures</a> &nbsp; ${esc(f.name)}, ${width} × ${height} &nbsp; <a href="/i/${f.id}">Full size</a></p>
<img src="/i/${f.id}?t=${f.time}" width="${width}" height="${height}" alt="${esc(f.name)}"></html>`;

const page = ({ sections }) => `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Design screenshots</title><style>
:root{color-scheme:light dark;font:15px/1.45 system-ui;--line:light-dark(#ddd,#3a3a3a);--soft:light-dark(#666,#aaa)}
body{margin:0 auto;max-width:1600px;padding:24px}h1{font-size:22px;margin:0 0 4px}h2{font-size:17px;margin:36px 0 12px}
p,small{color:var(--soft);margin:0}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr));gap:20px}
figure{margin:0;min-width:0}a.shot{display:block;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:light-dark(#f4f4f4,#222)}
img{display:block;width:100%;height:280px;object-fit:cover;object-position:left top}summary{cursor:pointer;margin:20px 0;color:var(--soft)}figcaption{font-size:13px;margin-top:6px;overflow-wrap:anywhere}
#new{position:fixed;right:20px;bottom:20px;padding:10px 16px;border-radius:8px;border:0;background:#0a5fd8;color:#fff;font:inherit}
</style><h1>Design screenshots</h1><p>Newest first. Click an image to see all of it.</p>
${sections.map((s) => `<h2>${esc(s.title)} <small>${s.items.length < s.total ? `newest ${s.items.length} of ` : ""}${s.total}</small></h2>${s.total ? "" : "<p>Nothing yet.</p>"}${grid(s.items.slice(0, RECENT))}${s.items.length > RECENT ? `<details><summary>${s.items.length - RECENT} older</summary>${grid(s.items.slice(RECENT))}</details>` : ""}`).join("")}
<button id="new" hidden onclick="location.reload()">New screenshots, show them</button>
<script>let v;setInterval(async()=>{try{const n=await(await fetch("/version")).text();if(v&&n!==v)document.getElementById("new").hidden=false;v??=n}catch{}},15000)</script></html>`;

createServer(async (req, res) => {
  const send = (code, type, body) => res.writeHead(code, { "content-type": type, "cache-control": "no-store" }).end(body);
  if (req.method !== "GET") return send(405, "text/plain", "Read only");
  const { pathname } = new URL(req.url, "http://localhost");
  const data = await recentScan();
  if (pathname === "/") return send(200, "text/html; charset=utf-8", page(data));
  if (pathname === "/version") {
    const all = [...data.files.values()].map((f) => f.id + f.time).join();
    return send(200, "text/plain", createHash("sha256").update(all).digest("hex"));
  }
  const [, kind, id] = pathname.split("/");
  const file = ["i", "t", "v"].includes(kind) && data.files.get(id);
  if (!file) return send(404, "text/plain", "Not found");
  if (kind === "v") return send(200, "text/html; charset=utf-8", view(file, await sizeOf(file.path)));
  // Without `sips`, which only a Mac has, the picture itself.
  const jpeg = kind === "t" ? await thumb(file).catch(() => null) : null;
  // The address of a small one has the time of its picture in it.
  res.writeHead(200, { "content-type": jpeg ? "image/jpeg" : "image/png", "cache-control": jpeg ? "max-age=86400" : "no-cache" });
  createReadStream(jpeg ?? file.path).on("error", () => res.destroy()).pipe(res);
}).listen(Number(port), host, () => console.log(`http://${host}:${port}`));
// The first ones that people see are ready before they ask.
for (const { items } of (await recentScan()).sections) for (const file of items.slice(0, RECENT)) thumb(file).catch(() => {});
