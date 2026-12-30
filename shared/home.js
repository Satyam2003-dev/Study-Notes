// Builds the home page from library.js and each sheet's topic.js: the tree, the file cards and "In progress".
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
  const revised = t => { const done = marks(t); return (t.lessons || []).filter(l => done[l[0]]).length; };

  // The tree: every subject, with its sheets inside.
  function tree() {
    const all = el("a", { className: "top", href: "index.html" }, el("span", { textContent: "All notes" }));
    all.setAttribute("aria-current", "page");
    const groups = [...new Set(topics.map(t => t.slug.split("/")[0]))].map(s => {
      const sheets = topics.filter(t => t.slug.split("/")[0] === s);
      return category(s, sheets.map(t => el("a", { href: folder(t) + "index.html" }, el("span", { textContent: t.title }))), true);
    });
    $(".side").append(all, ...groups, el("div", { className: "side-art", innerHTML: art }));
  }

  let byName = saved.get("by-name", false);
  function draw() {
    const terms = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    const match = text => terms.every(w => text.toLowerCase().includes(w));
    const about = t => [t.title, t.subject, t.slug, t.summary, ...(t.tags || []), ...["notes", "images", "books"].flatMap(k => (t[k] || []).flatMap(x => [x.title, x.caption, x.author]))].join(" ");
    const found = topics.filter(t => match(about(t)));
    if (byName) found.sort((a, b) => a.title.localeCompare(b.title));
    const pages = terms.length ? topics.flatMap(t => (t.lessons || []).filter(l => match([l[1], l[2], t.title].join(" ")) && !match(t.title)).map(l => [t, l])).slice(0, 60) : [];
    $("#files").replaceChildren(...found.map(t => sheetCard(t, folder(t), marks(t))), ...pages.map(([t, l]) =>
      el("a", { className: "file", href: folder(t) + link(l[0]) + "/index.html" }, el("span", { className: "tile" }, icon("doc")), el("span", { className: "count", textContent: marks(t)[l[0]] ? "Revised" : "" }), el("b", { textContent: l[1] }), el("span", { className: "state", textContent: t.title }))));
    $("#none").hidden = found.length + pages.length > 0;
    const count = topics.reduce((n, t) => n + (t.lessons || []).length, 0);
    $("#total").replaceChildren(...(terms.length ? [`${found.length + pages.length} found`] : ["Total: ", el("b", { textContent: `${count} topics` }), ` in ${topics.length} sheets`]));

    // Sheets you have started. The cross hides one until you revise more of it.
    const hidden = saved.get("hidden", {});
    const going = topics.map(t => [t, revised(t), (t.lessons || []).length]).filter(([t, n, total]) => n && n < total && hidden[t.slug] !== n).slice(0, 2);
    $("#going").hidden = !going.length || terms.length > 0;
    $("#going").replaceChildren(el("h2", { textContent: "In progress" }), ...going.map(([t, n, total]) => {
      const bar = el("span", { className: "bar" }, el("i"));
      bar.firstChild.style.width = 100 * n / total + "%";
      return el("div", { className: "going" }, sheetTile(t, folder(t), "tile"), el("a", { href: folder(t) + "index.html" }, t.title, el("small", { textContent: `${total - n} topic${total - n === 1 ? "" : "s"} left` })), bar,
        el("button", { type: "button", textContent: "×", ariaLabel: `Hide ${t.title}`, onclick: () => { saved.set("hidden", { ...saved.get("hidden", {}), [t.slug]: n }); draw(); } }));
    }));

    const last = saved.get("last", null), go = $("#continue");
    go.hidden = !last;
    if (last) { go.href = root + last.url; go.title = last.title; }
  }

  $(".logo").insertAdjacentHTML("afterbegin", logo);
  $(".subjects").append(...subjectLinks());
  const sort = el("button", { type: "button", className: "sort", onclick: () => { byName = !byName; saved.set("by-name", byName); paintSort(); draw(); } });
  const paintSort = () => { sort.textContent = byName ? "Name ↑" : "My order"; sort.ariaLabel = byName ? "Sorted by name. Use my order" : "In my order. Sort by name"; };
  paintSort();
  $(".files-head").append(viewButtons(sort));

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
