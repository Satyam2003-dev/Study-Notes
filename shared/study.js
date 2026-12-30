// Runs every study page: a topic (notes/<subject>/index.html) and each of its lessons
// (a folder next to it, with its own index.html). It reads the <section class="page"> parts of the
// file and adds the top bar, lesson list, search, progress, flashcards and previous/next links.
// A topic's script.js can listen for "pagechange" (detail: page id) and "themechange".
{
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const topic = window.topic || { title: document.title };
  // In a lesson folder, "here" is its line in topic.js: [folder, title, group].
  // A lesson loads ../topic.js, which is how the two kinds of page are told apart.
  const inLesson = !!$('script[src="../topic.js"]');
  const folderOf = url => decodeURIComponent(new URL(url, location.href).href.split("/").at(-2));
  const slug = decodeURIComponent(new URL(inLesson ? "../" : "./", location.href).href.slice((root + "notes/").length, -1));
  const course = topic.lessons || [];
  // A sheet inside a subject, such as AWS/saa-c03-full-notes, gets a link back to that subject.
  const subject = slug.includes("/") ? slug.split("/")[0] : "";
  const here = inLesson ? course.find(l => l[0] === folderOf("./")) || [folderOf("./"), document.title, ""] : null;
  const files = inLesson ? window.lesson || {} : topic;
  const lessonUrl = folder => (inLesson ? "../" : "") + link(folder) + "/index.html";
  const main = $("main");
  const done = saved.get("done:" + slug, {}), known = saved.get("known:" + slug, {});

  /* Files listed in topic.js go on the first page */
  const file = (folder, x) => el("li", {}, el("a", { href: `${folder}/${link(x.file)}` },
    el("span", { textContent: x.title }), el("span", { className: "muted", textContent: [x.author, x.file.split(".").pop().toUpperCase()].filter(Boolean).join(", ") })));
  const first = $(".page", main);
  for (const [folder, name] of [["notes", "Notes"], ["books", "Books"]]) {
    if (files[folder]?.length) first.append(el("h2", { textContent: name }), el("ul", { className: "links" }, ...files[folder].map(x => file(folder, x))));
  }
  if (files.images?.length) first.append(el("h2", { textContent: "Images" }), el("div", { className: "gallery" }, ...files.images.map(i =>
    el("figure", {}, el("a", { href: "images/" + link(i.file) }, el("img", { src: "images/" + link(i.file), alt: i.caption, loading: "lazy" })), el("figcaption", { textContent: i.caption })))));

  /* Flashcards come from every question and answer in the topic */
  const html = n => { const c = n.cloneNode(true); $$("[id]", c).forEach(x => x.removeAttribute("id")); return c.innerHTML; };
  const cards = $$("details.qa").map(d => {
    const page = d.closest(".page"), q = $("summary", d);
    return { q: html(q), a: html($(".inside", d)), from: here ? here[1] : page.dataset.title, id: (here ? here[0] : page.id) + ":" + q.textContent.trim().slice(0, 60) };
  });

  /* A topic page reads its lessons through hidden frames that open "index.html?read", because a page
     opened by double-click may not fetch files. The lesson sends its text and questions, then stops. */
  const clean = n => { const c = n.cloneNode(true); $$("script,button,.page-nav,.page-tools", c).forEach(x => x.remove()); return c.innerHTML.replace(/<[^>]+>/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim(); };
  function textOf(pages, name) {
    return pages.flatMap(p => {
      const parts = $$("details.topic", p).map(d => ({ id: d.id, name: clean($("summary", d)), where: name(p), text: clean(d) }));
      const rest = p.cloneNode(true); $$("details.topic", rest).forEach(x => x.remove());
      return [...parts, { id: p.id, name: name(p), where: p.dataset.group || topic.title, text: clean(rest) }];
    });
  }
  // The same section always gets the same address, so a search result can open it from another lesson.
  $$(".page", main).forEach(p => $$("details.topic", p).forEach((d, i) => { d.id ||= `${p.id}-part-${i + 1}`; }));
  const reading = inLesson && parent !== window && location.search === "?read";
  if (reading) {
    const pages = $$(".page", main);
    parent.postMessage({ lesson: here[0], cards, text: textOf(pages, p => pages.length > 1 ? `${here[1]}: ${p.dataset.title}` : here[1]) }, "*");
    window.stop();
  } else start();

  function start() {
  let others = null;
  const readLessons = () => others ||= Promise.all(course.filter(l => l !== here).map(([folder]) => new Promise(done => {
    const frame = el("iframe", { src: lessonUrl(folder) + "?read", hidden: true, tabIndex: -1 });
    const end = data => { clearTimeout(timer); removeEventListener("message", hear); frame.remove(); done(data); };
    const hear = e => { if (e.source === frame.contentWindow && e.data?.lesson === folder) end(e.data); };
    const timer = setTimeout(end, 15000, null);
    addEventListener("message", hear);
    document.body.append(frame);
  }))).then(all => all.filter(Boolean));

  const allCards = !inLesson && topic.flashcards && course.length > 0;
  if (cards.length || allCards) {
    main.append(el("section", { className: "page no-print", id: "flashcards", innerHTML:
      `<header class="page-head"><p class="where">Revise</p><h1>Flashcards</h1><p class="lead">Say the answer aloud, then turn the card. Every question in this ${here ? "lesson" : "topic"} is here.</p></header>
       <div class="deck-bar"><label for="deck">Cards from</label><select id="deck"></select><button class="btn" data-card="shuffle">Shuffle</button><span class="muted" id="card-count" role="status"></span></div>
       <button class="flash" data-card="turn" type="button"></button>
       <div class="deck-bar"><button class="btn" data-card="back">Previous</button><button class="btn" data-card="again">Review again</button><button class="btn primary" data-card="know">I know this</button><button class="btn" data-card="next">Next</button></div>` }));
    $("#flashcards").dataset.kind = "tool";
    $("#flashcards").dataset.group = "Revise";
    $("#flashcards").dataset.title = "Flashcards";
  }

  const pages = $$(".page", main);
  const lessons = inLesson ? [] : pages.filter(p => !p.dataset.kind);
  const total = course.length + lessons.length;
  const title = p => p.dataset.title || $("h1", p).textContent.trim();

  /* Page furniture */
  // The page before or after page i. At the end of a lesson that is the next lesson's folder.
  function beside(i, by) {
    if (pages[i + by]) return { url: "#" + pages[i + by].id, name: title(pages[i + by]) };
    if (!here) return by > 0 && course.length ? { url: lessonUrl(course[0][0]), name: course[0][1] } : null;
    const next = course[course.indexOf(here) + by];
    return next ? { url: lessonUrl(next[0]), name: next[1] } : { url: "../index.html", name: topic.title };
  }
  const button = (text, act) => el("button", { className: "btn", type: "button", textContent: text, onclick: act });
  pages.forEach((p, i) => {
    const tools = el("div", { className: "page-tools" });
    const key = here ? here[0] : p.id;
    if (p.id !== "flashcards" && (here || !p.dataset.kind)) {
      const mark = button("", () => { if (done[key]) delete done[key]; else done[key] = Date.now(); saved.set("done:" + slug, done); paint(); });
      mark.dataset.mark = key;
      tools.append(mark);
    }
    const groups = [["details.topic", "sections"], ["details.qa", "answers"]].filter(([s]) => $$(s, p).length > 1);
    for (const [s, name] of groups) {
      const b = button("", () => { const all = $$(s, p), open = all.some(d => !d.open); all.forEach(d => { d.open = open; }); label(); });
      const label = () => { b.textContent = ($$(s, p).some(d => !d.open) ? "Open all " : "Close all ") + name; };
      p.addEventListener("toggle", label, true);
      label();
      tools.append(b);
    }
    if (tools.children.length) $(".page-head", p).append(tools);
    const nav = el("nav", { className: "page-nav", ariaLabel: "Previous and next page" });
    for (const [by, text] of [[-1, "Previous"], [1, "Next"]]) {
      const to = beside(i, by);
      if (to) nav.append(el("a", { href: to.url, className: by < 0 ? "prev" : "next" }, el("span", { textContent: text }), el("b", { textContent: to.name })));
    }
    p.append(nav);
  });
  $$(".code").forEach(box => {
    const cap = $("figcaption", box) || box.insertBefore(el("figcaption", {}, el("span", { textContent: "Code" })), box.firstChild);
    cap.append(el("button", { type: "button", textContent: "Copy", onclick: e => copy($("pre", box).textContent, e.target) }));
  });
  async function copy(text, b) {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const t = el("textarea", { value: text, style: "position:fixed;opacity:0" });
      document.body.append(t); t.select(); document.execCommand("copy"); t.remove();
    }
    b.textContent = "Copied";
    setTimeout(() => { b.textContent = "Copy"; }, 1400);
  }

  /* Top bar and lesson list */
  const bar = el("header", { className: "app-bar", innerHTML:
    `<button class="tool app-menu" type="button" aria-label="Topic list" aria-expanded="false"><i class="icon"></i></button>
     <a class="logo" href="${root}index.html" aria-label="My Notes, home">${logo}<span>My Notes</span></a>
     <nav class="subjects" aria-label="Subjects"></nav>
     <div class="app-search" role="search"><input id="search" type="search" placeholder="Search these notes" aria-label="Search this topic" autocomplete="off"><div class="hits" hidden></div></div>
     <button class="tool size" type="button" aria-label="Smaller text" data-size="-1">A−</button>
     <button class="tool size" type="button" aria-label="Larger text" data-size="1">A+</button>
     <button class="tool theme" type="button"><i class="icon"></i></button>
     ${allCards || cards.length ? '<a class="btn primary go" href="#flashcards">Flashcards</a>' : ""}` });
  const crumbs = el("nav", { className: "crumbs", ariaLabel: "Where you are" }, el("a", { href: root + "index.html", textContent: "Home" }),
    ...(subject ? [el("a", { href: `${root}notes/${link(subject)}/index.html`, textContent: subject })] : []),
    ...(here ? [el("a", { className: "up", href: "../index.html", textContent: topic.title })] : []), el("b", { textContent: here ? here[1] : topic.title }));
  const side = el("nav", { className: "side", ariaLabel: "Lessons" });
  const meter = el("div", { className: "meter" }, el("span"), el("progress", { max: total || 1, ariaLabel: "Lessons revised" }));
  side.append(meter);
  const pageLink = p => { const a = el("a", { href: "#" + p.id }, el("span", { textContent: title(p) })); a.dataset.page = p.id; return a; };
  const lessonLink = ([folder, name]) => { const a = el("a", { href: lessonUrl(folder) }, el("span", { textContent: name })); a.dataset.lesson = folder; return a; };
  const smallSubjects = el("div", { className: "side-subjects" });
  side.prepend(smallSubjects);
  if (here) side.append(el("a", { className: "top", href: "../index.html" }, el("span", { textContent: "Overview" })));
  // Pages of a topic come before its lessons, except those in the "Revise" group.
  const groups = new Map();
  const put = (g, node) => { if (!groups.has(g)) groups.set(g, []); groups.get(g).push(node); };
  if (!here) pages.filter(p => p.dataset.group !== "Revise").forEach(p => put(p.dataset.group || "", pageLink(p)));
  course.forEach(l => {
    const a = lessonLink(l);
    put(l[2] || "", a);
    if (l === here) {
      a.setAttribute("aria-current", "page");
      if (pages.length > 1) put(l[2] || "", el("div", { className: "inside-lesson" }, ...pages.map(pageLink)));
    }
  });
  if (!here) pages.filter(p => p.dataset.group === "Revise").forEach(p => put("Revise", pageLink(p)));
  // Groups open and close. The one you are in is open; a sheet's first page opens the first group and "Revise".
  let opened = false;
  for (const [g, nodes] of groups) {
    if (!g) { side.append(...nodes); continue; }
    const mine = nodes.some(n => n.matches("[aria-current]"));
    side.append(category(g, nodes, mine || groups.size < 3 || (!here && (!opened || g === "Revise"))));
    opened = true;
  }
  const overview = $("[data-page]", side);
  if (!here && overview) overview.classList.add("top");
  const toc = el("aside", { className: "toc", ariaLabel: "On this page" });
  const shell = el("div", { className: "app" }), body = el("div", { className: "main" });
  const frame = el("div", { className: "window" }, bar, shell);
  main.before(frame);
  main.prepend(crumbs);
  body.append(main, toc);
  body.tabIndex = -1;
  shell.append(side, body);
  $(".theme", bar).onclick = theme.toggle;
  const paintTheme = () => { const dark = document.documentElement.dataset.theme === "dark"; $(".theme", bar).setAttribute("aria-label", dark ? "Use light colours" : "Use dark colours"); };
  document.addEventListener("themechange", paintTheme); paintTheme();
  $$("[data-size]", bar).forEach(b => { b.onclick = () => {
    const size = Math.max(14, Math.min(22, saved.get("size", 16) + Number(b.dataset.size)));
    saved.set("size", size); document.documentElement.style.setProperty("--size", size + "px");
  }; });
  const menu = open => { document.body.classList.toggle("menu-open", open); $(".app-menu", bar).setAttribute("aria-expanded", open); };
  // On a phone the button opens the topic list; on a computer it hides or shows it.
  const phone = matchMedia("(max-width:900px)");
  document.body.classList.toggle("side-closed", saved.get("side-closed", false));
  $(".app-menu", bar).onclick = () => {
    if (phone.matches) menu(!document.body.classList.contains("menu-open"));
    else saved.set("side-closed", document.body.classList.toggle("side-closed"));
  };
  const listSubjects = () => { for (const box of [$(".subjects", bar), smallSubjects]) box.append(...subjectLinks(slug.split("/")[0])); };
  document.head.append(el("script", { src: root + "library.js", onload: listSubjects }));

  /* A subject page, such as notes/AWS, lists the sheets inside it: put <div data-sheets></div> on it */
  const shelf = $("[data-sheets]");
  if (topic.sheets) $(".app-search", bar).style.visibility = "hidden";
  if (shelf && topic.sheets) (async () => {
    shelf.className = "files";
    const above = shelf.previousElementSibling, head = el("div", { className: "files-head" });
    shelf.before(head); head.append(above, viewButtons());
    side.append(el("div", { className: "side-art", innerHTML: art }));
    for (const folder of topic.sheets) {
      window.topic = null;
      await new Promise(end => { const s = el("script", { src: link(folder) + "/topic.js", onload: end, onerror: end }); document.head.append(s); });
      const t = window.topic, url = link(folder) + "/index.html";
      if (!t) { shelf.append(el("p", { textContent: `Could not read ${folder}/topic.js. Check the folder name.` })); continue; }
      shelf.append(sheetCard(t, link(folder) + "/", saved.get("done:" + slug + "/" + folder, {})));
      $(".side-art", side).before(el("a", { href: url }, el("span", { textContent: t.title })));
    }
    window.topic = topic;
  })();

  /* Course map: put <div data-map></div> on the first page */
  const map = $("[data-map]");
  if (map) {
    // "Lesson 5: Recovery", "5. Recovery" and "5.1 Recovery" show their number in the circle.
    const card = (a, name) => {
      const [, no, rest] = name.match(/^(?:Lesson |Topic |Part )?(\d+(?:\.\d+)?)[.:]?\s+(.+)$/) || [];
      a.className = "file";
      a.replaceChildren(el("span", { className: "tile" }, no || icon("doc")), el("span", { className: "count" }), el("b", { textContent: rest || name }), el("span", { className: "state" }));
      return a;
    };
    const above = map.previousElementSibling;
    if (above?.tagName === "H2") { const head = el("div", { className: "files-head" }); above.before(head); head.append(above, viewButtons()); }
    const all = [...lessons.map(p => [p.dataset.group || "", card(pageLink(p), title(p))]), ...course.map(l => [l[2] || "", card(lessonLink(l), l[1])])];
    for (const g of new Set(all.map(x => x[0]))) {
      map.append(el("h3", { className: "files-group", textContent: g || "Topics" }), el("div", { className: "files" }, ...all.filter(x => x[0] === g).map(x => x[1])));
    }
  }

  function paint() {
    const n = [...course.map(l => l[0]), ...lessons.map(p => p.id)].filter(id => done[id]).length;
    $("span", meter).textContent = `${n} of ${total} revised`;
    $("progress", meter).value = n;
    meter.hidden = !total;
    $$("[data-page]").forEach(a => a.classList.toggle("done", !here && !!done[a.dataset.page]));
    $$("[data-lesson]").forEach(a => a.classList.toggle("done", !!done[a.dataset.lesson]));
    $$(".file .state", main).forEach(s => { if (s.parentNode.dataset.lesson || s.parentNode.dataset.page) s.textContent = s.parentNode.classList.contains("done") ? "Revised" : "Not revised yet"; });
    $$("[data-mark]").forEach(b => { const on = !!done[b.dataset.mark]; b.setAttribute("aria-pressed", on); b.textContent = on ? "Revised ✓" : "Mark as revised"; });
  }

  /* One page at a time. A link to anything inside a page opens that page first. */
  let current = null;
  function route() {
    const id = decodeURIComponent(location.hash.slice(1)), target = id ? document.getElementById(id) : null;
    const page = target?.closest(".page") || pages[0];
    menu(false); closeHits();
    if (page !== current) {
      current = page;
      pages.forEach(p => p.classList.toggle("on", p === page));
      $$("[data-page]", side).forEach(a => { if (a.dataset.page === page.id) { a.setAttribute("aria-current", "page"); } else a.removeAttribute("aria-current"); });
      const mine = $$("[aria-current]", side).filter(a => !a.closest(".side-subjects")).at(-1);
      mine?.closest(".cat")?.set(true);
      mine?.scrollIntoView({ block: "nearest", behavior: "instant" });
      // The home page offers to continue from here.
      if (!topic.sheets) saved.set("last", { url: location.href.slice(root.length).split("#")[0] + (page === pages[0] ? "" : "#" + page.id), title: here ? here[1] : topic.title });
      const heads = $$("h2, details.topic > summary", page).filter(h => !h.closest(".card"));
      toc.replaceChildren(...(heads.length > 2 ? [el("h2", { textContent: "On this page" }), ...heads.map((h, i) => {
        const holder = h.tagName === "SUMMARY" ? h.parentNode : h;
        holder.id ||= `${page.id}-${i + 1}`;
        const text = h.cloneNode(true); $$(".time,.what,.chip", text).forEach(x => x.remove());
        $(".no", text)?.append(" ");
        return el("a", { href: "#" + holder.id, textContent: text.textContent.trim() });
      })] : []));
      const names = [here && here[1], topic.title];
      if (page !== pages[0]) names.unshift(title(page));
      document.title = names.filter(Boolean).join(" | ");
      if (page.id === "flashcards") showCard();
      document.dispatchEvent(new CustomEvent("pagechange", { detail: page.id }));
    }
    if (target && target !== page) {
      if (target.tagName === "DETAILS") target.open = true;
      target.scrollIntoView({ behavior: "instant" });
      target.classList.remove("found"); void target.offsetWidth; target.classList.add("found");
    } else for (const box of [window, body]) box.scrollTo({ top: 0, behavior: "instant" });
    // Space and Page Down scroll the notes straight away.
    if (!phone.matches && !document.activeElement?.closest("a,button,input,select")) body.focus({ preventScroll: true });
  }

  /* "On this page" follows the part you are reading */
  let waiting = false;
  body.addEventListener("scroll", () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => {
      waiting = false;
      const links = $$("a", toc), top = body.getBoundingClientRect().top + 90;
      const at = links.findLast(a => document.getElementById(decodeURIComponent(a.hash.slice(1)))?.getBoundingClientRect().top < top);
      links.forEach(a => a.classList.toggle("here", a === at));
    });
  }, { passive: true });

  /* Search looks through everything written in the topic */
  const box = $("#search"), hits = $(".hits", bar);
  let index = null;
  function build() {
    index = textOf(pages.filter(p => p.id !== "flashcards"), title).map(x => ({ ...x, url: "#" + x.id, near: 1 }));
    // Text of the other lessons arrives a moment later; then the open results are refreshed.
    if (course.length) readLessons().then(all => {
      index.push(...all.flatMap(l => l.text.map(x => ({ ...x, url: `${lessonUrl(l.lesson)}#${x.id}`, near: 0 }))));
      if (!hits.hidden) find();
    });
  }
  const closeHits = () => { hits.hidden = true; };
  function find() {
    const terms = box.value.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length || box.value.trim().length < 2) return closeHits();
    if (!index) build();
    const found = index.map(x => { const name = x.name.toLowerCase(), text = x.text.toLowerCase();
      return terms.every(t => text.includes(t) || name.includes(t)) && { ...x, at: Math.max(0, text.indexOf(terms[0])), score: terms.filter(t => name.includes(t)).length }; })
      .filter(Boolean).sort((a, b) => b.score - a.score || b.near - a.near);
    hits.replaceChildren(...(found.length ? found.slice(0, 40).map(x => {
      const from = Math.max(0, x.at - 50), snippet = el("span");
      const words = new RegExp("(" + terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")", "ig");
      x.text.slice(from, from + 150).split(words).forEach((s, i) => snippet.append(i % 2 ? el("mark", { textContent: s }) : s));
      return el("a", { href: x.url }, el("b", { textContent: x.name.slice(0, 90) }), el("span", { textContent: x.where }), snippet);
    }) : [el("p", { textContent: "Nothing found. Try a shorter word." })]));
    hits.hidden = false; hits.scrollTop = 0;
  }
  box.addEventListener("input", find);
  box.addEventListener("focus", find);
  hits.addEventListener("click", e => { const a = e.target.closest("a"); if (a) { closeHits(); if (a.hash === location.hash) route(); } });
  document.addEventListener("click", e => { if (!e.target.closest(".app-search")) closeHits(); if (!e.target.closest(".side,.app-menu")) menu(false); });

  /* Flashcards */
  let deck = cards.slice(), at = 0, turned = false;
  function showCard() {
    const c = deck[at], face = $(".flash");
    if (!c) return face.replaceChildren(el("span", { className: "muted", textContent: "Collecting the questions from every lesson" }));
    face.replaceChildren(el("span", { className: "muted", textContent: c.from + (known[c.id] ? ", known" : "") }), el("b", { innerHTML: c.q }));
    face.append(turned ? el("div", { className: "answer", innerHTML: c.a }) : el("span", { className: "muted", textContent: "Press to see the answer" }));
    $("#card-count").textContent = `Card ${at + 1} of ${deck.length}, ${deck.filter(x => known[x.id]).length} known`;
  }
  const moveCard = by => { at = (at + by + deck.length) % deck.length; turned = false; showCard(); };
  if ($("#flashcards")) {
    const pick = $("#deck");
    const fill = () => {
      const from = [...new Set(cards.map(c => c.from))];
      pick.replaceChildren(new Option(`${here ? "This lesson" : "All lessons"} (${cards.length})`, ""), ...(from.length > 1 ? from.map(f => new Option(`${f} (${cards.filter(c => c.from === f).length})`, f)) : []));
      deck = cards.slice(); at = 0; turned = false;
    };
    fill();
    pick.onchange = () => { deck = cards.filter(c => !pick.value || c.from === pick.value); at = 0; turned = false; showCard(); };
    if (allCards) document.addEventListener("pagechange", e => {
      if (e.detail === "flashcards" && !others) readLessons().then(all => { cards.push(...all.flatMap(l => l.cards)); fill(); showCard(); });
    });
    $("#flashcards").addEventListener("click", e => {
      const act = e.target.closest("[data-card]")?.dataset.card, c = deck[at];
      if (!c) return;
      if (act === "turn") { turned = !turned; showCard(); }
      if (act === "next") moveCard(1);
      if (act === "back") moveCard(-1);
      if (act === "know") { known[c.id] = 1; saved.set("known:" + slug, known); moveCard(1); }
      if (act === "again") { delete known[c.id]; saved.set("known:" + slug, known); moveCard(1); }
      if (act === "shuffle") { for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; } at = 0; turned = false; showCard(); }
    });
  }

  /* Print or save everything in this file as a PDF: any element with data-print */
  document.addEventListener("click", e => {
    if (!e.target.closest("[data-print]")) return;
    const shut = $$("main details:not([open])");
    shut.forEach(d => { d.open = true; });
    document.body.classList.add("print-all");
    addEventListener("afterprint", () => { document.body.classList.remove("print-all"); shut.forEach(d => { d.open = false; }); }, { once: true });
    print();
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") { closeHits(); menu(false); if (document.activeElement === box) box.blur(); return; }
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.target.closest("input,select,textarea,.scene,[contenteditable]")) return;
    if (e.key === "/") { e.preventDefault(); box.focus(); box.select(); return; }
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!by) return;
    if (current.id === "flashcards") return moveCard(by);
    const to = beside(pages.indexOf(current), by);
    if (to) location.href = to.url;
  });

  addEventListener("hashchange", route);
  paint();
  // Wait for the topic's own script.js, so that it hears the first "pagechange".
  addEventListener("DOMContentLoaded", route);
  }
}
