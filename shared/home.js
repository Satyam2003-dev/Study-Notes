// Builds the shelves from library.js and each topic's topic.js.
{
  const shelves = document.getElementById("shelves"), search = document.getElementById("search");
  const topics = [], problems = [];

  // Script tags, not fetch(), so this works when index.html is opened by double-click.
  const load = slug => new Promise(done => {
    window.topic = null;
    const script = el("script", { src: `notes/${link(slug)}/topic.js` });
    script.onload = () => {
      if (window.topic) topics.push({ ...window.topic, slug });
      else problems.push(`notes/${slug}/topic.js has a mistake in it, often a missing comma or quote.`);
      done();
    };
    script.onerror = () => { problems.push(`Could not find notes/${slug}/topic.js. Check the folder name in library.js.`); done(); };
    document.head.append(script);
  });
  const url = (t, lesson) => `notes/${link(t.slug)}/${lesson ? link(lesson) + "/" : ""}index.html`;

  function book(t) {
    const cover = el("span", { className: "cover" }, el("strong", { textContent: t.title }));
    if (t.colour) cover.style.setProperty("--topic", t.colour);
    if (t.cover) cover.append(el("img", { src: `notes/${link(t.slug)}/${link(t.cover)}`, alt: "" }));
    const done = saved.get("done:" + t.slug, {}), total = (t.lessons || []).length, n = (t.lessons || []).filter(l => done[l[0]]).length;
    return el("a", { className: "book", href: url(t) }, cover,
      el("span", { className: "label", textContent: n ? `${n} of ${total} revised` : total ? `${total} topic${total === 1 ? "" : "s"}` : "No topics yet" }));
  }

  function draw() {
    const terms = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    const match = text => terms.every(w => text.toLowerCase().includes(w));
    const about = t => [t.title, t.subject, t.summary, ...(t.tags || []), ...["notes", "images", "books"].flatMap(k => (t[k] || []).flatMap(x => [x.title, x.caption, x.author]))].join(" ");
    const found = terms.length ? topics.filter(t => match(about(t))) : topics;
    const pages = terms.length ? topics.flatMap(t => (t.lessons || []).filter(l => match([l[1], l[2], t.title].join(" ")) && !match(t.title)).map(l => [t, l])) : [];
    const shelf = (name, inner, page) => el("section", { className: "shelf band" }, el("h2", {}, page ? el("a", { href: page, textContent: name }) : name), inner);
    // A subject with several sheets has its own page, such as notes/AWS.
    const pageOf = s => { const t = topics.find(t => (t.subject || "Other") === s && t.slug.includes("/")); return t && `notes/${link(t.slug.split("/")[0])}/index.html`; };
    shelves.replaceChildren(
      ...[...new Set(found.map(t => t.subject || "Other"))].map(s => shelf(s, el("div", { className: "row" }, ...found.filter(t => (t.subject || "Other") === s).map(book)), pageOf(s))),
      ...(pages.length ? [shelf("Lessons", el("ul", { className: "results" }, ...pages.slice(0, 50).map(([t, l]) => el("li", {}, el("a", { href: url(t, l[0]) }, el("b", { textContent: l[1] }), el("span", { textContent: t.title }))))))] : []));
    document.getElementById("none").hidden = found.length + pages.length > 0 || !terms.length;
  }

  (async () => {
    for (const slug of window.library || []) await load(slug);
    if (!window.library) problems.push("library.js has a mistake in it, often a missing comma or quote.");
    const box = document.getElementById("problems");
    box.hidden = !problems.length;
    box.append(...problems.map(p => el("p", { textContent: p })));
    draw();
    search.addEventListener("input", draw);
    search.form.addEventListener("submit", e => e.preventDefault());
    addEventListener("pageshow", draw);
  })();
  const button = document.getElementById("theme");
  const paint = () => { button.textContent = document.documentElement.dataset.theme === "dark" ? "Light" : "Dark"; };
  button.onclick = theme.toggle;
  document.addEventListener("themechange", paint); paint();
}
