// Everything the library needs to know about this topic.
window.topic = {
  title: "Binary search",
  subject: "Algorithms",
  summary: "Find a value in a sorted list by halving the search area at every step. This is a sample topic, so delete it whenever you like.",
  colour: "#0b5d7a",
  cover: "images/cover.svg",
  tags: ["searching", "sorted", "log n", "sample"],
  notes: [
    { file: "01-how-it-works.html", title: "How binary search works" },
  ],
  images: [
    { file: "halving.svg", caption: "15 items need at most 4 checks" },
  ],
  books: [
    { file: "binary-search-quick-reference.pdf", title: "Binary search quick reference", author: "Sample file" },
  ],
  cards: [
    { q: "What must be true of the list before you start?", a: "It must be sorted." },
    { q: "What is the worst-case time?", a: "O(log n), because each check removes half of what is left." },
    { q: "How many checks can 1,000,000 items need?", a: "At most 20, because 2 to the power 20 is just over a million." },
    { q: "Why low <= high and not low < high?", a: "When low equals high there is still one item left to check." },
  ],
};
