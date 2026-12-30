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
document.documentElement.style.setProperty("--size", saved.get("size", 16) + "px");

// Make an element. Text is always added as text, so < and & in notes are safe.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// Turn a file name into a safe link, so spaces and # in names work.
const link = path => path.split("/").map(encodeURIComponent).join("/");
