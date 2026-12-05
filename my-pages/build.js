// Builds the gallery: copies everything in /pages to /dist and writes /dist/index.html
// listing every .html page it finds. No dependencies — Netlify runs `node build.js`.
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const SITE_TITLE = "Elmir's Pages";
const SITE_SUBTITLE = "Interactive pages, tools and resources";
const SRC = path.join(__dirname, "pages");
const OUT = path.join(__dirname, "dist");

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.cpSync(SRC, path.join(OUT, "pages"), { recursive: true });

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return walk(p);
    return e.name.toLowerCase().endsWith(".html") ? [p] : [];
  });
}

function decode(s) {
  return s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
}
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
const ACRONYMS = ["ib", "dp", "myp", "pyp", "tok", "ee", "cas", "ia", "sl", "hl"];
function pretty(slug) {
  return slug.replace(/[-_]+/g, " ").split(" ")
    .map((w) => ACRONYMS.includes(w.toLowerCase()) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
function dateOf(file) {
  try {
    const d = execSync(`git log -1 --format=%cI -- "${file}"`, { stdio: ["ignore", "pipe", "ignore"] })
      .toString().trim();
    if (d) return d;
  } catch (_) {}
  return fs.statSync(file).mtime.toISOString();
}

const pages = walk(SRC).map((file) => {
  const html = fs.readFileSync(file, "utf8");
  const rel = path.relative(SRC, file).split(path.sep).join("/");
  const parts = rel.split("/");
  const name = parts[parts.length - 1].replace(/\.html$/i, "");
  const title = decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "") ||
    pretty(name === "index" && parts.length > 1 ? parts[parts.length - 2] : name);
  const metaDesc = html.match(/<meta[^>]+name=["']description["'][^>]*>/i);
  const desc = metaDesc ? decode((metaDesc[0].match(/content=["']([\s\S]*?)["']/i) || [])[1] || "") : "";
  const category = parts.length > 1 ? pretty(parts[0]) : "General";
  return { title, desc, category, url: "pages/" + rel, date: dateOf(file) };
}).sort((a, b) => b.date.localeCompare(a.date));

const categories = [...new Set(pages.map((p) => p.category))].sort();

const cards = pages.map((p) => `
    <article class="card" data-cat="${esc(p.category)}" data-text="${esc((p.title + " " + p.desc + " " + p.category).toLowerCase())}">
      <span class="tag">${esc(p.category)}</span>
      <h2><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.title)}</a></h2>
      ${p.desc ? `<p>${esc(p.desc)}</p>` : ""}
      <footer>
        <time>${new Date(p.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</time>
        <span class="actions">
          <a class="btn" href="${esc(p.url)}" target="_blank" rel="noopener">Open</a>
          <button class="btn copy" data-url="${esc(p.url)}">Copy link</button>
        </span>
      </footer>
    </article>`).join("");

const index = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(SITE_TITLE)}</title>
<style>
  :root { --bg:#f6f5f1; --card:#fff; --ink:#1d2330; --muted:#6b7280; --line:#e4e2db; --accent:#1f5f8b; --tag:#e8f0f6; }
  @media (prefers-color-scheme: dark) {
    :root { --bg:#14171c; --card:#1c2027; --ink:#e7e9ee; --muted:#9aa3b2; --line:#2b313b; --accent:#7cb8e4; --tag:#22303d; }
  }
  * { box-sizing:border-box; }
  body { margin:0; font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; background:var(--bg); color:var(--ink); }
  header.top { max-width:1100px; margin:0 auto; padding:48px 20px 16px; }
  h1 { margin:0 0 6px; font-size:2rem; letter-spacing:-.02em; }
  .sub { color:var(--muted); margin:0 0 24px; }
  .controls { display:flex; flex-wrap:wrap; gap:10px; align-items:center; }
  input[type=search] { flex:1 1 260px; padding:10px 14px; border:1px solid var(--line); border-radius:10px; background:var(--card); color:var(--ink); font-size:1rem; }
  .chip { padding:7px 14px; border:1px solid var(--line); border-radius:999px; background:var(--card); color:var(--ink); cursor:pointer; font-size:.9rem; }
  .chip.on { background:var(--accent); border-color:var(--accent); color:#fff; }
  main { max-width:1100px; margin:0 auto; padding:16px 20px 60px; display:grid; grid-template-columns:repeat(auto-fill,minmax(280px,1fr)); gap:16px; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:14px; padding:18px; display:flex; flex-direction:column; gap:8px; }
  .card h2 { font-size:1.1rem; margin:4px 0 0; line-height:1.3; }
  .card h2 a { color:var(--ink); text-decoration:none; }
  .card h2 a:hover { color:var(--accent); }
  .card p { margin:0; color:var(--muted); font-size:.92rem; line-height:1.45; }
  .tag { align-self:flex-start; font-size:.75rem; background:var(--tag); color:var(--accent); padding:3px 9px; border-radius:6px; font-weight:600; }
  .card footer { margin-top:auto; padding-top:10px; display:flex; justify-content:space-between; align-items:center; font-size:.82rem; color:var(--muted); }
  .actions { display:flex; gap:6px; }
  .btn { font:inherit; font-size:.82rem; padding:5px 10px; border-radius:8px; border:1px solid var(--line); background:transparent; color:var(--accent); cursor:pointer; text-decoration:none; }
  .btn:hover { border-color:var(--accent); }
  .empty { grid-column:1/-1; text-align:center; color:var(--muted); padding:40px; }
  .count { color:var(--muted); font-size:.9rem; margin-left:auto; }
</style>
</head>
<body>
<header class="top">
  <h1>${esc(SITE_TITLE)}</h1>
  <p class="sub">${esc(SITE_SUBTITLE)}</p>
  <div class="controls">
    <input type="search" id="q" placeholder="Search pages…" aria-label="Search pages">
    <button class="chip on" data-cat="">All</button>
    ${categories.map((c) => `<button class="chip" data-cat="${esc(c)}">${esc(c)}</button>`).join("\n    ")}
    <span class="count" id="count"></span>
  </div>
</header>
<main id="grid">${cards}
  <div class="empty" id="empty" hidden>No pages match.</div>
</main>
<script>
  const q = document.getElementById("q"), cards = [...document.querySelectorAll(".card")];
  let cat = "";
  function apply() {
    const t = q.value.trim().toLowerCase(); let n = 0;
    cards.forEach(c => { const ok = (!cat || c.dataset.cat === cat) && (!t || c.dataset.text.includes(t)); c.hidden = !ok; if (ok) n++; });
    document.getElementById("empty").hidden = n > 0;
    document.getElementById("count").textContent = n + (n === 1 ? " page" : " pages");
  }
  q.addEventListener("input", apply);
  document.querySelectorAll(".chip").forEach(b => b.addEventListener("click", () => {
    document.querySelectorAll(".chip").forEach(x => x.classList.remove("on")); b.classList.add("on"); cat = b.dataset.cat; apply();
  }));
  document.querySelectorAll(".copy").forEach(b => b.addEventListener("click", async () => {
    const url = new URL(b.dataset.url, location.href).href;
    try { await navigator.clipboard.writeText(url); b.textContent = "Copied!"; }
    catch { prompt("Copy this link:", url); }
    setTimeout(() => b.textContent = "Copy link", 1500);
  }));
  apply();
</script>
</body>
</html>`;

fs.writeFileSync(path.join(OUT, "index.html"), index);
console.log(`Built gallery with ${pages.length} page(s) in ${categories.length} categor${categories.length === 1 ? "y" : "ies"}.`);
