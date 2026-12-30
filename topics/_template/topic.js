// Everything the library needs to know about this topic.
window.topic = {
  title: "New topic",
  subject: "Other",            // the shelf it sits on
  summary: "One sentence on what this topic is about.",
  colour: "#1f5f8b",           // any dark colour, because the text on it is white
  cover: "",                   // optional, for example "images/cover.png"
  tags: [],                    // extra search words, for example ["exam", "maths"]

  // Files in notes/ (web pages, PDFs, anything your browser can open)
  notes: [
    { file: "01-first-note.html", title: "First note" },
  ],

  // Files in images/
  images: [
    // { file: "diagram.png", caption: "What it shows" },
  ],

  // Files in books/
  books: [
    // { file: "book.pdf", title: "Book title", author: "Author" },
  ],

  // Questions for "Test yourself"
  cards: [
    // { q: "Question?", a: "Answer." },
  ],
};
