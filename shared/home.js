// Builds the home page from library.js and each sheet's topic.js: one card per subject. Search also finds sheets and topics.
{
  const $ = s => document.querySelector(s);
  const search = $("#search"), topics = [], problems = [];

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
  const folder = t => `notes/${link(t.slug)}/`;
  const marks = t => saved.get("done:" + t.slug, {});

  // The side lists only the subjects. Each subject's own page lists what is inside it.
  const tree = () => $(".side").append(...subjectLinks(), el("div", { className: "side-art", innerHTML: art }));

  // One card per subject. Its page lists the sheets and topics inside.
  function subjectCard(name) {
    const sheets = topics.filter(t => t.slug.split("/")[0] === name);
    const total = sheets.reduce((n, t) => n + (t.lessons || []).length, 0);
    const done = sheets.reduce((n, t) => { const m = marks(t); return n + (t.lessons || []).filter(l => m[l[0]]).length; }, 0);
    return el("a", { className: "file", href: `notes/${link(name)}/index.html` }, sheetTile(sheets[0], folder(sheets[0])),
      el("span", { className: "count", textContent: total ? `${total} topics` : "" }), el("b", { textContent: name }),
      el("span", { className: "state", textContent: total ? `${done} of ${total} revised` : "No topics yet" }));
  }

  function draw() {
    const terms = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    const match = text => terms.every(w => text.toLowerCase().includes(w));
    const about = t => [t.title, t.subject, t.slug, t.summary, ...(t.tags || []), ...["notes", "images", "books"].flatMap(k => (t[k] || []).flatMap(x => [x.title, x.caption, x.author]))].join(" ");
    const subjects = [...new Set(topics.map(t => t.slug.split("/")[0]))];
    const found = terms.length ? topics.filter(t => match(about(t))) : [];
    const pages = terms.length ? topics.flatMap(t => (t.lessons || []).filter(l => match([l[1], l[2], t.title].join(" ")) && !match(t.title)).map(l => [t, l])).slice(0, 60) : [];
    $("#files").replaceChildren(...(terms.length ? [] : subjects.map(subjectCard)), ...found.map(t => sheetCard(t, folder(t), marks(t))), ...pages.map(([t, l]) =>
      el("a", { className: "file", href: folder(t) + link(l[0]) + "/index.html" }, el("span", { className: "tile" }, icon("doc")), el("span", { className: "count", textContent: marks(t)[l[0]] ? "Revised" : "" }), el("b", { textContent: l[1] }), el("span", { className: "state", textContent: t.title }))));
    $("#none").hidden = !terms.length || found.length + pages.length > 0;
    const count = topics.reduce((n, t) => n + (t.lessons || []).length, 0);
    $("#total").replaceChildren(...(terms.length ? [`${found.length + pages.length} found`] : ["Total: ", el("b", { textContent: `${count} topics` }), ` in ${subjects.length} subjects`]));

    const last = saved.get("last", null), go = $("#continue");
    // Not when the sheet you last read has since been removed.
    const there = last && topics.some(t => last.url.startsWith(folder(t)));
    go.hidden = !there;
    if (there) { go.href = root + last.url; go.title = last.title; }
  }

  $(".logo").insertAdjacentHTML("afterbegin", logo);
  $(".subjects").append(...subjectLinks());
  $(".files-head").append(viewButtons());

  (async () => {
    for (const slug of window.library || []) await load(slug);
    if (!window.library) problems.push("library.js has a mistake in it, often a missing comma or quote.");
    $("#problems").hidden = !problems.length;
    $("#problems").append(...problems.map(p => el("p", { textContent: p })));
    tree();
    draw();
    search.addEventListener("input", draw);
    search.form.addEventListener("submit", e => e.preventDefault());
    addEventListener("pageshow", draw);
  })();

  const menu = open => { document.body.classList.toggle("menu-open", open); $(".app-menu").setAttribute("aria-expanded", open); };
  document.body.classList.toggle("side-closed", saved.get("side-closed", false));
  $(".app-menu").onclick = () => {
    if (matchMedia("(max-width:900px)").matches) menu(!document.body.classList.contains("menu-open"));
    else saved.set("side-closed", document.body.classList.toggle("side-closed"));
  };
  document.addEventListener("click", e => { if (!e.target.closest(".side,.app-menu")) menu(false); });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") menu(false);
    if (e.key === "/" && !e.target.closest("input")) { e.preventDefault(); search.focus(); }
  });
  const paint = () => $("#theme").setAttribute("aria-label", document.documentElement.dataset.theme === "dark" ? "Use light colours" : "Use dark colours");
  $("#theme").onclick = theme.toggle;
  document.addEventListener("themechange", paint); paint();
}
