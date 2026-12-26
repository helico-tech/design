// Read-only screenshot gallery. Serves only PNG files below the given folders, only on the given address.
// node tools/gallery/serve.mjs <host> <port> "Title=/folder" ["Title=/folder" ...]
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readdir, realpath, stat } from "node:fs/promises";
import { join, relative, sep } from "node:path";

const [host, port, ...specs] = process.argv.slice(2);
if (!host || !port || !specs.length || host === "0.0.0.0" || host === "::") {
  console.error('Usage: serve.mjs <one address, not 0.0.0.0> <port> "Title=/folder" ...');
  process.exit(1);
}
const roots = specs.map((s) => ({ title: s.slice(0, s.indexOf("=")), dir: s.slice(s.indexOf("=") + 1) }));
const LIMIT = 300;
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

const page = ({ sections }) => `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Design screenshots</title><style>
:root{color-scheme:light dark;font:15px/1.45 system-ui;--line:light-dark(#ddd,#3a3a3a);--soft:light-dark(#666,#aaa)}
body{margin:0 auto;max-width:1600px;padding:24px}h1{font-size:22px;margin:0 0 4px}h2{font-size:17px;margin:36px 0 12px}
p,small{color:var(--soft);margin:0}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr));gap:20px}
figure{margin:0;min-width:0}a.shot{display:block;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:light-dark(#f4f4f4,#222)}
img{display:block;width:100%;height:280px;object-fit:contain}figcaption{font-size:13px;margin-top:6px;overflow-wrap:anywhere}
#new{position:fixed;right:20px;bottom:20px;padding:10px 16px;border-radius:8px;border:0;background:#0a5fd8;color:#fff;font:inherit}
</style><h1>Design screenshots</h1><p>Newest first. Click an image for full size.</p>
${sections.map((s) => `<h2>${esc(s.title)} <small>${s.items.length < s.total ? `newest ${s.items.length} of ` : ""}${s.total}</small></h2>${s.total ? "" : "<p>Nothing yet.</p>"}<div class="grid">${s.items
  .map((f) => `<figure><a class="shot" href="/i/${f.id}"><img loading="lazy" src="/i/${f.id}?t=${f.time}" alt="${esc(f.name)}"></a><figcaption>${esc(f.name)}<br><small>${new Date(f.time).toLocaleString("en-GB")}</small></figcaption></figure>`)
  .join("")}</div>`).join("")}
<button id="new" hidden onclick="location.reload()">New screenshots, show them</button>
<script>let v;setInterval(async()=>{try{const n=await(await fetch("/version")).text();if(v&&n!==v)document.getElementById("new").hidden=false;v??=n}catch{}},15000)</script></html>`;

createServer(async (req, res) => {
  const send = (code, type, body) => res.writeHead(code, { "content-type": type, "cache-control": "no-store" }).end(body);
  if (req.method !== "GET") return send(405, "text/plain", "Read only");
  const { pathname } = new URL(req.url, "http://localhost");
  const data = await scan();
  if (pathname === "/") return send(200, "text/html; charset=utf-8", page(data));
  if (pathname === "/version") {
    const all = [...data.files.values()].map((f) => f.id + f.time).join();
    return send(200, "text/plain", createHash("sha256").update(all).digest("hex"));
  }
  const file = pathname.startsWith("/i/") && data.files.get(pathname.slice(3));
  if (!file) return send(404, "text/plain", "Not found");
  res.writeHead(200, { "content-type": "image/png", "cache-control": "no-cache" });
  createReadStream(file.path).on("error", () => res.destroy()).pipe(res);
}).listen(Number(port), host, () => console.log(`http://${host}:${port}`));
