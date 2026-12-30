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

// The picture for a sheet: its official logo on white, or its own cover on a colour.
function sheetTile(t, path, name = "tile art") {
  if (t.logo) {
    const box = el("span", { className: "tile official" }, el("img", { src: path + link(t.logo), alt: "" }));
    box.style.setProperty("--logo", (t.logoWidth || 60) + "%");
    return box;
  }
  const tile = el("span", { className: name });
  if (t.colour) tile.style.setProperty("--topic", t.colour);
  if (t.cover) tile.append(el("img", { src: path + link(t.cover), alt: "" }));
  return tile;
}
// Shown on the large cards only.
const revised = (n, total) => el("progress", { max: total || 1, value: n, ariaHidden: "true" });
// One sheet as a file card.
function sheetCard(t, path, marks) {
  const total = (t.lessons || []).length, n = (t.lessons || []).filter(l => marks[l[0]]).length;
  return el("a", { className: "file" + (total && n === total ? " done" : ""), href: path + "index.html", title: t.summary || "" }, sheetTile(t, path),
    el("span", { className: "count", textContent: total ? `${total} topic${total === 1 ? "" : "s"}` : "" }), el("b", { textContent: t.title }), ...(t.summary ? [el("span", { className: "about", textContent: t.summary })] : []),
    el("span", { className: "state", textContent: total ? `${n} of ${total} revised` : "No topics yet" }), revised(n, total));
}
