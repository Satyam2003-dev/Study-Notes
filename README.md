# My notes library

A website of revision notes. Open `index.html` by double-click. It needs no install, no build step and no internet.

## Folders

```
My Notes/
  index.html              the home page with every sheet
  library.js              which sheets are shown, and in what order
  shared/                 the design and the code every page uses
  notes/
    AWS/                  a subject
      index.html style.css script.js topic.js images/ books/
      saa-c03-full-notes/       a revision sheet
        index.html style.css script.js topic.js images/ books/
        03-permissions-and-best-practices/       a topic
          index.html style.css script.js lesson.js
          notes/ images/ books/
      devops-engineer-professional/
    Kubernetes/
      absolute-beginners/
      simulation-lab/
    Linux/                one sheet, so its topics are directly inside
      01-installing-linux/
    SY0-801/              one sheet, so its topics are directly inside
      01-security-goals-and-strategies/
    SY0-701/              one sheet, so its topics are directly inside
      01-security-controls/
    CISA/                 one sheet, so its topics are directly inside
      01-auditor-role-and-ethics/
    _template/            copy this to start something new
```

Change the look of the whole library in `shared/library.css`. A style.css further in changes only its own subject, sheet or topic.

## Add your own files

1. Put a PDF, picture or book into the `notes`, `images` or `books` folder of a topic.
2. Add a line for it in that topic's `lesson.js`. An example is in the file.

For a subject or sheet, use its `images` or `books` folder and its `topic.js`. Keep each file under 25 MB, which is the limit of most free hosts.

## Add a topic

1. Copy `notes/_template/01-first-topic` into the subject, for example `notes/SY0-801/01-first-topic`, and rename the copy.
2. Edit its `index.html`. Each `<section class="page">` becomes one page.
3. Add a line for it under `lessons` in the subject's `topic.js`.

Inside a sheet such as `notes/AWS/saa-c03-full-notes`, copy one of its own topic folders instead, because the links to `shared` are one level longer there.

## Add a subject

1. Copy `notes/_template` and rename the copy, for example `notes/Docker`.
2. Fill in its `topic.js` and `index.html`.
3. Add the folder name to `library.js`.
4. To show an official logo, save it in the subject's `images/` folder and add `logo: "images/logo.svg",` to `topic.js`. It sits in a white box of the same size for every subject. `logoWidth: 60,` sets how much of the box it fills: about 85 for a wide logo, 40 for a square one.

The logos belong to their owners (Amazon, The Linux Foundation, CompTIA and ISACA; Tux was drawn by Larry Ewing with The GIMP). They only mark the subject here.

## While studying

- `/` jumps to the search box. The left and right arrow keys change the page.
- Every `<details class="qa">` question becomes a flashcard.
- Progress is stored in the browser you use, so each device keeps its own.

## Put it online

1. Save to GitHub: `git add -A && git commit -m "Update notes" && git push`.
2. Publish: `bash publish.sh`. It checks that the address asks for a login before it uploads your notes.

To take the site offline: `npx wrangler@latest deploy`.
