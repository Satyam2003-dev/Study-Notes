// Loaded first, in the head of every page: the theme, saved progress and small helpers.

// Address of the My Notes folder, worked out from this file, so pages can sit at any depth.
const root = new URL("../", document.currentScript.src).href;

const saved = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem("library:" + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem("library:" + key, JSON.stringify(value)); } catch { /* this browser is not saving */ } },
};

// Light or dark follows the computer until you choose one. The choice applies to the whole library.
const theme = {
  dark: matchMedia("(prefers-color-scheme: dark)"),
  apply() {
    const now = saved.get("theme", null) || (theme.dark.matches ? "dark" : "light");
    document.documentElement.dataset.theme = now;
    document.dispatchEvent(new CustomEvent("themechange", { detail: now }));
  },
  toggle() { saved.set("theme", document.documentElement.dataset.theme === "dark" ? "light" : "dark"); theme.apply(); },
};
theme.dark.addEventListener("change", theme.apply);
theme.apply();
document.documentElement.classList.add("js");
// Cards or a list, wherever files are shown.
document.documentElement.dataset.view = saved.get("view", "grid");
document.documentElement.style.setProperty("--size", saved.get("size", 16) + "px");

// Make an element. Text is always added as text, so < and & in notes are safe.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// Turn a file name into a safe link, so spaces and # in names work.
const link = path => path.split("/").map(encodeURIComponent).join("/");

/* Parts that the home page and every study page share */
const logo = `<svg viewBox="0 0 34 34" aria-hidden="true"><rect x="3" y="5" width="20" height="25" rx="5" fill="#a9b4fb"/><rect x="9" y="3" width="21" height="25" rx="5" fill="#5162e2"/><path d="M15 3h8v12l-4-3.200L15 15z" fill="#fff"/></svg>`;
const icon = name => { const i = el("i", { className: "icon", ariaHidden: "true" }); i.style.setProperty("--icon", `var(--i-${name})`); return i; };

// Links to the subjects, from the folder names in library.js.
const subjectLinks = now => [...new Set((window.library || []).map(s => s.split("/")[0]))].map(s => {
  const a = el("a", { href: `${root}notes/${link(s)}/index.html`, textContent: s });
  if (s === now) a.setAttribute("aria-current", "true");
  return a;
});

// A heading in the topic tree that opens and closes.
function category(name, nodes, open) {
  const list = el("div", { hidden: !open }, ...nodes);
  const head = el("button", { type: "button", textContent: name, ariaExpanded: String(open) });
  const set = on => { list.hidden = !on; head.ariaExpanded = String(on); };
  head.onclick = () => set(list.hidden);
  return Object.assign(el("div", { className: "cat" }, head, list), { set });
}

// The buttons that switch between cards and a list. The choice is remembered.
function viewButtons(...more) {
  const make = (view, name, label) => {
    const b = el("button", { type: "button", ariaLabel: label, title: label }, icon(name));
    b.onclick = () => { document.documentElement.dataset.view = view; saved.set("view", view); paint(); };
    b.dataset.view = view;
    return b;
  };
  const all = [make("list", "rows", "Show as a list"), make("grid", "home", "Show as cards")];
  const paint = () => all.forEach(b => b.setAttribute("aria-pressed", b.dataset.view === document.documentElement.dataset.view));
  paint();
  return el("div", { className: "view" }, ...more, ...all);
}

// A small coloured picture for a sheet, from its cover.
function sheetTile(t, path, name = "tile art") {
  const tile = el("span", { className: name });
  if (t.colour) tile.style.setProperty("--topic", t.colour);
  if (t.cover) tile.append(el("img", { src: path + link(t.cover), alt: "" }));
  return tile;
}
// One sheet as a file card.
function sheetCard(t, path, marks) {
  const total = (t.lessons || []).length, n = (t.lessons || []).filter(l => marks[l[0]]).length;
  return el("a", { className: "file" + (total && n === total ? " done" : ""), href: path + "index.html", title: t.summary || "" }, sheetTile(t, path),
    el("span", { className: "count", textContent: total ? `${total} topic${total === 1 ? "" : "s"}` : "" }), el("b", { textContent: t.title }),
    el("span", { className: "state", textContent: total ? `${n} of ${total} revised` : "No topics yet" }));
}

const art = `<svg viewBox="0 0 220 170" aria-hidden="true"><rect x="0" y="62" width="220" height="108" rx="24" fill="var(--accent-bg)"/>
<g transform="rotate(-10 92 52)"><rect x="66" y="16" width="50" height="66" rx="7" fill="#fff" stroke="#cdd4fb" stroke-width="2"/><path d="M76 32h30M76 42h30M76 52h18" stroke="#f38b7a" stroke-width="4" stroke-linecap="round"/></g>
<g transform="rotate(9 136 46)"><rect x="112" y="8" width="50" height="66" rx="7" fill="#fff" stroke="#cdd4fb" stroke-width="2"/><rect x="121" y="19" width="32" height="20" rx="4" fill="#7ed3b2"/><path d="M121 50h32M121 59h20" stroke="#b7c0f8" stroke-width="4" stroke-linecap="round"/></g>
<path d="M44 62a9 9 0 0 1 9-9h32l11 13h72a9 9 0 0 1 9 9v60a9 9 0 0 1-9 9H53a9 9 0 0 1-9-9z" fill="#4254d6"/><path d="M34 86a8 8 0 0 1 8-9h124a8 8 0 0 1 8 7l8 52a8 8 0 0 1-8 9H50a8 8 0 0 1-8-7z" fill="#6f80f2"/>
<circle cx="164" cy="112" r="21" fill="#dfe4ff" fill-opacity=".85" stroke="#2f3da8" stroke-width="6"/><path d="M180 128l17 18" stroke="#f2a45c" stroke-width="9" stroke-linecap="round"/></svg>`;
