// Fills a topic page from the topic.js in the same folder.
{
  const t = window.topic, get = id => document.getElementById(id);
  const slug = decodeURIComponent(location.pathname.split("/").slice(-2)[0]);
  if (!t) {
    get("title").textContent = "topic.js has a mistake in it";
    get("summary").textContent = "Look for a missing comma or quote, then reload.";
  } else {
    document.title = t.title;
    if (t.colour) document.documentElement.style.setProperty("--topic", t.colour);
    get("title").textContent = t.title;
    get("summary").textContent = t.summary || "";

    const fill = (id, list, make) => {
      if (list && list.length) get(id).querySelector(".list").append(...list.map(make));
      else { get(id).hidden = true; document.querySelector(`nav a[href="#${id}"]`)?.remove(); }
    };
    const type = file => file.split(".").pop().toUpperCase();
    const file = folder => x => el("li", {}, el("a", { href: `${folder}/${link(x.file)}` },
      el("strong", { textContent: x.title }),
      el("span", { textContent: [x.author, type(x.file)].filter(Boolean).join(", ") })));

    fill("notes", t.notes, file("notes"));
    fill("books", t.books, file("books"));
    fill("images", t.images, i => el("figure", {},
      el("a", { href: "images/" + link(i.file) }, el("img", { src: "images/" + link(i.file), alt: i.caption, loading: "lazy" })),
      el("figcaption", { textContent: i.caption })));
    fill("test", t.cards, c => el("details", {}, el("summary", { textContent: c.q }), el("p", { textContent: c.a })));

    const status = get("status");
    status.textContent = revised.label(slug);
    get("mark").addEventListener("click", () => {
      status.textContent = revised.set(slug) ? revised.label(slug) : "This browser is not saving dates";
    });
  }
}
