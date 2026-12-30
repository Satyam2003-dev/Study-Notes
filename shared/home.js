// Builds the shelves from library.js and each topic's topic.js.
{
  const shelves = document.getElementById("shelves");
  const search = document.getElementById("search");
  const topics = [], problems = [];

  // Script tags, not fetch(), so this works when index.html is opened by double-click.
  const load = slug => new Promise(done => {
    window.topic = null;
    const script = el("script", { src: `topics/${link(slug)}/topic.js` });
    script.onload = () => {
      if (window.topic) topics.push({ ...window.topic, slug });
      else problems.push(`topics/${slug}/topic.js has a mistake in it, often a missing comma or quote.`);
      done();
    };
    script.onerror = () => { problems.push(`Could not find topics/${slug}/topic.js. Check the folder name in library.js.`); done(); };
    document.head.append(script);
  });

  const words = t => [t.title, t.subject, t.summary, ...(t.tags || []),
    ...(t.notes || []).map(n => n.title), ...(t.images || []).map(i => i.caption),
    ...(t.books || []).flatMap(b => [b.title, b.author]),
    ...(t.cards || []).flatMap(c => [c.q, c.a])].join(" ").toLowerCase();

  const count = (list, one) => `${(list || []).length} ${one}${(list || []).length === 1 ? "" : "s"}`;

  function book(t) {
    const cover = el("span", { className: "cover" }, el("strong", { textContent: t.title }));
    if (t.colour) cover.style.setProperty("--topic", t.colour);
    if (t.cover) cover.append(el("img", { src: `topics/${link(t.slug)}/${link(t.cover)}`, alt: "" }));
    return el("a", { className: "book", href: `topics/${link(t.slug)}/index.html` }, cover,
      el("span", { className: "label" }, `${count(t.notes, "note")}, ${count(t.books, "book")}`, el("br"), revised.label(t.slug)));
  }

  function draw() {
    const terms = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    const found = topics.filter(t => terms.every(w => words(t).includes(w)));
    const subjects = [...new Set(found.map(t => t.subject || "Other"))];
    shelves.replaceChildren(...subjects.map(s => el("section", { className: "shelf band" },
      el("h2", { textContent: s }),
      el("div", { className: "row" }, ...found.filter(t => (t.subject || "Other") === s).map(book)))));
    document.getElementById("none").hidden = found.length > 0 || !terms.length;
  }

  (async () => {
    for (const slug of window.library || []) await load(slug);
    if (!window.library) problems.push("library.js has a mistake in it, often a missing comma or quote.");
    const box = document.getElementById("problems");
    box.hidden = !problems.length;
    box.append(...problems.map(p => el("p", { textContent: p })));
    draw();
    search.addEventListener("input", draw);
    addEventListener("pageshow", draw);
  })();
}
