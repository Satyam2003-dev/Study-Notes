# My notes library

Open `index.html` to use it. It needs no server, no installation and no internet.

## How it is organised

```
My Notes/
├── index.html            Home page: shelves and search
├── library.js            The list of topic folders
├── shared/               The look and code every page uses
│   ├── library.css
│   ├── common.js
│   ├── home.js
│   ├── topic-page.js
│   └── note-page.js
└── topics/
    ├── _template/        Copy this to start a topic
    └── binary-search/    A sample topic
        ├── index.html    The topic page and its key points
        ├── style.css     Styles for this topic only
        ├── script.js     Code for this topic only
        ├── topic.js      Title, subject, colour, file lists, test questions
        ├── notes/        Study notes (web pages, PDFs)
        ├── images/       Diagrams, photos, scans
        └── books/        PDFs and e-books
```

Each topic keeps its own content, styles and code. The common look sits in `shared/`, so one change there updates every topic. A topic's own `style.css` can override it.

## Add a topic

1. Copy `topics/_template` and rename the copy. Use lowercase words with hyphens, such as `linear-algebra`.
2. Put your files in `notes`, `images` and `books`.
3. Open `topic.js` and fill in the title, subject and file lists.
4. Write the key points in the topic's `index.html`.
5. Add the folder name to `library.js`.

A web page cannot look inside folders by itself, which is why files are listed in `topic.js`. A file you forget to list is still safe in its folder, but it will not show on the page.

## Good to know

- Search covers titles, summaries, tags, captions, authors and test questions. It does not read inside notes or PDFs, so add important words to `tags`.
- "Revised" dates are saved in the browser you use, not in these files. Some browsers, Firefox among them, may not share them with the home page when you open the files directly.
- PDFs open in the browser. EPUB files usually download or open in your e-book app.
- To remove a topic, delete its folder and its line in `library.js`.
- If you publish this folder online, everyone who can open the site can download the books too.
