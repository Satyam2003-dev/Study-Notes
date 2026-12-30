// Small helpers used by the home page and every topic page.

// Make an element. Text is always added as text, so < and & in notes are safe.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// Turn a file name into a safe link, so spaces and # in names work.
const link = path => path.split("/").map(encodeURIComponent).join("/");

// "Last revised" dates, kept in this browser.
const revised = {
  get(slug) {
    try { return Number(localStorage.getItem("revised:" + slug)) || 0; } catch { return 0; }
  },
  set(slug) {
    try { localStorage.setItem("revised:" + slug, Date.now()); return true; } catch { return false; }
  },
  label(slug) {
    const time = revised.get(slug);
    if (!time) return "Not revised yet";
    const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(time).setHours(0, 0, 0, 0)) / 864e5);
    return days < 1 ? "Revised today" : days === 1 ? "Revised yesterday" : `Revised ${days} days ago`;
  },
};
