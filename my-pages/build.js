// Builds the gallery: copies everything in /pages to /dist and writes /dist/index.html
// listing every .html page it finds. No dependencies — Netlify runs `node build.js`.
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

// Change these two lines to change the heading at the top of the homepage
const SITE_TITLE = "Reactions of a Curious Mind";
const SITE_SUBTITLE = "Elmir's explorations and imagination in the study of chemistry";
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

// "Bonding" button at the top of the homepage. It opens three buttons that lead to the
// simulations inside bonding.html. It appears once bonding.html is in any /pages folder.
const bonding = pages.find((p) => /(^|\/)bonding\.html$/i.test(p.url));
const bondingTab = !bonding ? "" : `
<nav class="topics" aria-label="Topics">
  <button class="topic" id="bonding-tab" aria-expanded="false" aria-controls="bonding-menu">Bonding</button>
  <div class="submenu" id="bonding-menu" hidden>
    ${["Ionic", "Covalent", "Metallic"].map((t) =>
      `<a href="${esc(bonding.url)}#${t.toLowerCase()}" target="_blank" rel="noopener">${t} bonding</a>`).join("\n    ")}
  </div>
</nav>`;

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
  header.top { max-width:1100px; margin:0 auto; padding:48px 20px 20px; }
  h1 { margin:0 0 6px; font-size:2rem; letter-spacing:-.02em; }
  .sub { color:var(--muted); margin:0; font-size:1.05rem; }
  .controls { display:flex; flex-wrap:wrap; gap:10px; align-items:center; }
  input[type=search] { flex:1 1 260px; padding:10px 14px; border:1px solid var(--line); border-radius:10px; background:var(--card); color:var(--ink); font-size:1rem; }
  .chip { padding:7px 14px; border:1px solid var(--line); border-radius:999px; background:var(--card); color:var(--ink); cursor:pointer; font-size:.9rem; }
  .chip.on { background:var(--accent); border-color:var(--accent); color:#fff; }
  main { max-width:1100px; margin:0 auto; padding:8px 20px 60px; display:grid; grid-template-columns:repeat(auto-fill,minmax(280px,1fr)); gap:16px; }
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
  .topics { max-width:1100px; margin:0 auto; padding:0 20px 16px; }
  .topic { font:inherit; font-weight:600; min-height:44px; padding:8px 20px; border:1px solid var(--accent); border-radius:10px; background:var(--card); color:var(--accent); cursor:pointer; }
  .topic::after { content:"\\25BE"; margin-left:8px; }
  .topic[aria-expanded=true] { background:var(--accent); color:var(--bg); }
  .topic[aria-expanded=true]::after { content:"\\25B4"; }
  .submenu { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; margin-top:10px; }
  .submenu[hidden] { display:none; }
  .submenu a { display:flex; align-items:center; justify-content:center; min-height:56px; padding:10px; border:1px solid var(--line); border-radius:12px; background:var(--card); color:var(--ink); font-weight:600; text-align:center; text-decoration:none; }
  .submenu a:hover { border-color:var(--accent); color:var(--accent); }
  @media (max-width:560px) { .submenu { grid-template-columns:minmax(0,1fr); } }
</style>
</head>
<body>
<header class="top">
  <h1>${esc(SITE_TITLE)}</h1>
  <p class="sub">${esc(SITE_SUBTITLE)}</p>
</header>${bondingTab}
<main id="grid">${cards}
  ${pages.length ? "" : '<div class="empty">No pages yet.</div>'}
</main>
<script>
  document.querySelectorAll(".copy").forEach(b => b.addEventListener("click", async () => {
    const url = new URL(b.dataset.url, location.href).href;
    try { await navigator.clipboard.writeText(url); b.textContent = "Copied!"; }
    catch { prompt("Copy this link:", url); }
    setTimeout(() => b.textContent = "Copy link", 1500);
  }));
  const tab = document.getElementById("bonding-tab");
  if (tab) tab.addEventListener("click", () => {
    const menu = document.getElementById("bonding-menu");
    menu.hidden = !menu.hidden;
    tab.setAttribute("aria-expanded", String(!menu.hidden));
  });
</script>
</body>
</html>`;

fs.writeFileSync(path.join(OUT, "index.html"), index);
console.log(`Built gallery with ${pages.length} page(s) in ${categories.length} categor${categories.length === 1 ? "y" : "ies"}.`);
