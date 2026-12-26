// Builds the gallery: copies everything in /pages to /dist and writes /dist/index.html
// listing every .html page it finds. No dependencies — Netlify runs `node build.js`.
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

// Change these two lines to change the heading at the top of the homepage
const SITE_TITLE = "Reactions of a Curious Mind";
const SITE_SUBTITLE = "Elmir's explorations and imagination in the study of chemistry";

// The options of the button at the top of the homepage. A page's folder decides where it belongs:
// a folder name containing one of these words goes to that option, and everything else goes to General.
const LEVELS = {
  "General": [],
  "High School": ["DP", "High School"],
  "Middle School": ["MYP", "Middle School"],
};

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

const slug = (s) => s.toLowerCase().replace(/\s+/g, "-");
function levelOf(folder) {
  const words = " " + folder.toLowerCase().replace(/[-_\s]+/g, " ") + " ";
  return Object.keys(LEVELS).find((l) => LEVELS[l].some((w) => words.includes(" " + w.toLowerCase() + " "))) || "General";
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
  const level = levelOf(parts.length > 1 ? parts[0] : "");
  return { title, desc, category, level, url: "pages/" + rel, date: dateOf(file) };
}).sort((a, b) => b.date.localeCompare(a.date));

// Return button: a slim bar with a "Main page" button, added above every page while the site is
// built. The files in /pages stay as they are, and new pages get the button automatically.
const HOME_LABEL = "Main page";
const BAR = 44; // height of the bar in pixels
const homeStyle = `<style>
html { box-sizing:border-box; padding-top:${BAR}px; }
#site-home { all:initial; position:absolute; top:0; left:0; right:0; z-index:100; box-sizing:border-box; height:${BAR}px; padding:0 12px; display:flex; align-items:center; background:#1d2330; }
#site-home a { all:initial; position:relative; box-sizing:border-box; display:inline-flex; align-items:center; gap:7px; height:32px; padding:0 13px; border:1px solid #6d7a90; border-radius:8px; color:#fff; font:600 15px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; cursor:pointer; }
#site-home a::after { content:""; position:absolute; inset:-7px; }
#site-home a:hover { background:#34405a; border-color:#fff; }
#site-home a:focus-visible { outline:3px solid #7cb8e4; outline-offset:2px; }
@media print { html { padding-top:0; } #site-home { display:none; } }
</style>`;
// The script line moves the bar out of <body>, so a page's own layout cannot affect it.
const homeBar = `<div id="site-home"><a href="/"><span aria-hidden="true">&#8592;</span>${esc(HOME_LABEL)}</a></div>` +
  `<script>document.documentElement.insertBefore(document.getElementById("site-home"), document.body)</script>`;

function addHomeButton(html) {
  const headEnd = html.search(/<\/head>/i);
  if (headEnd < 0) return html + "\n" + homeStyle + homeBar;
  // Parts sized to the full window height give up the height of the bar, so nothing is cut off.
  const head = html.slice(0, headEnd).replace(/<style[\s\S]*?<\/style>/gi, (css) =>
    css.replace(/\b100([dsl]?vh)\b/g, (_, unit) => `calc(100${unit} - ${BAR}px)`));
  const rest = html.slice(headEnd);
  const body = rest.match(/<body[^>]*>/i);
  const at = body ? body.index + body[0].length : "</head>".length;
  return head + homeStyle + rest.slice(0, at) + homeBar + rest.slice(at);
}
for (const file of walk(path.join(OUT, "pages"))) {
  fs.writeFileSync(file, addHomeButton(fs.readFileSync(file, "utf8")));
}

const categories = [...new Set(pages.map((p) => p.category))].sort();

const cards = pages.map((p) => `
    <article class="card" data-level="${slug(p.level)}" data-cat="${esc(p.category)}" data-text="${esc((p.title + " " + p.desc + " " + p.category).toLowerCase())}">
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

const levelMenu = `
<nav class="levels" aria-label="Choose which pages to show">
  <div class="pick">
    <button class="level" id="level-button" aria-expanded="false" aria-controls="level-menu"><span id="level-name">All pages</span></button>
    <div class="level-menu" id="level-menu" hidden>
      ${Object.keys(LEVELS).map((l) =>
        `<button data-level="${slug(l)}" aria-pressed="false"><span>${esc(l)}</span><small>${pages.filter((p) => p.level === l).length}</small></button>`).join("\n      ")}
    </div>
  </div>
  <button class="show-all" id="show-all" hidden>Show all pages</button>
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
  .card[hidden], .empty[hidden], .show-all[hidden], .level-menu[hidden] { display:none; }
  .levels { max-width:1100px; margin:0 auto; padding:0 20px 16px; display:flex; flex-wrap:wrap; align-items:center; gap:8px 16px; }
  .pick { position:relative; }
  .level { font:inherit; font-weight:600; min-height:44px; padding:8px 20px; border:1px solid var(--accent); border-radius:10px; background:var(--card); color:var(--accent); cursor:pointer; }
  .level::after { content:"\\25BE"; margin-left:8px; }
  .level[aria-expanded=true]::after { content:"\\25B4"; }
  .level-menu { position:absolute; z-index:5; top:calc(100% + 6px); left:0; min-width:220px; padding:6px; border:1px solid var(--line); border-radius:12px; background:var(--card); box-shadow:0 10px 30px rgba(0,0,0,.16); }
  .level-menu button { display:flex; align-items:center; justify-content:space-between; gap:20px; width:100%; min-height:44px; padding:8px 14px; border:0; border-radius:8px; background:transparent; color:var(--ink); font:inherit; text-align:left; cursor:pointer; }
  .level-menu button:hover { background:var(--tag); }
  .level-menu button[aria-pressed=true] { background:var(--tag); color:var(--accent); font-weight:600; }
  .level-menu small { color:var(--muted); font-weight:400; }
  .show-all { font:inherit; min-height:44px; padding:0 4px; border:0; background:none; color:var(--accent); text-decoration:underline; text-underline-offset:3px; cursor:pointer; }
  .level:focus-visible, .level-menu button:focus-visible, .show-all:focus-visible { outline:3px solid var(--accent); outline-offset:2px; }
</style>
</head>
<body>
<header class="top">
  <h1>${esc(SITE_TITLE)}</h1>
  <p class="sub">${esc(SITE_SUBTITLE)}</p>
</header>${levelMenu}
<main id="grid">${cards}
  <div class="empty" id="no-match" hidden>No pages here yet.</div>
  ${pages.length ? "" : '<div class="empty">No pages yet.</div>'}
</main>
<script>
  document.querySelectorAll(".copy").forEach(b => b.addEventListener("click", async () => {
    const url = new URL(b.dataset.url, location.href).href;
    try { await navigator.clipboard.writeText(url); b.textContent = "Copied!"; }
    catch { prompt("Copy this link:", url); }
    setTimeout(() => b.textContent = "Copy link", 1500);
  }));

  // The General / High School / Middle School button. The choice is remembered, so it is still set
  // after returning from a page, and it is in the address (for example /#high-school) for sharing.
  const button = document.getElementById("level-button"), menu = document.getElementById("level-menu");
  const options = [...menu.querySelectorAll("button")], all = document.getElementById("show-all");
  const saved = { get() { try { return localStorage.getItem("level") || ""; } catch { return ""; } },
                  set(v) { try { localStorage.setItem("level", v); } catch {} } };
  function openMenu(on) { menu.hidden = !on; button.setAttribute("aria-expanded", String(on)); }
  function show(level) {
    const chosen = options.find(o => o.dataset.level === level);
    if (!chosen) level = "";
    let count = 0;
    document.querySelectorAll(".card").forEach(c => { c.hidden = !!level && c.dataset.level !== level; if (!c.hidden) count++; });
    options.forEach(o => o.setAttribute("aria-pressed", String(o === chosen)));
    document.getElementById("level-name").textContent = chosen ? chosen.querySelector("span").textContent : "All pages";
    document.getElementById("no-match").hidden = !level || count > 0;
    all.hidden = !level;
  }
  function choose(level) {
    saved.set(level);
    history.replaceState(null, "", level ? "#" + level : location.pathname);
    show(level);
    openMenu(false);
    button.focus();
  }
  button.addEventListener("click", () => openMenu(menu.hidden));
  options.forEach(o => o.addEventListener("click", () => choose(o.dataset.level)));
  all.addEventListener("click", () => choose(""));
  document.addEventListener("click", e => { if (!e.target.closest(".pick")) openMenu(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !menu.hidden) { openMenu(false); button.focus(); } });
  addEventListener("hashchange", () => show(location.hash.slice(1)));
  show(location.hash.slice(1) || saved.get());
</script>
</body>
</html>`;

fs.writeFileSync(path.join(OUT, "index.html"), index);
console.log(`Built gallery with ${pages.length} page(s) in ${categories.length} categor${categories.length === 1 ? "y" : "ies"}.`);
