// What the library needs to know about this topic.
window.topic = {
  title: "Kubernetes for beginners",
  subject: "Kubernetes",
  summary: "Ten chapters from containers to cloud clusters, with labs for YAML, scaling, rollouts and Services, and a quiz.",
  colour: "#1f4fa3",
  cover: "images/cover.svg",
  logo: "../images/logo.svg",
  logoWidth: 42,
  tags: ["k8s","kubectl","docker","pods"],

  // Files you add to images/ and books/ here. They appear on the Overview page.
  images: [
    // { file: "diagram.png", caption: "What it shows" },
  ],
  books: [
    // { file: "book.pdf", title: "Book title", author: "Author" },
  ],

  // Every lesson: its folder, its title and the heading it is listed under.
  // The order here is the order of study.
  lessons: [
    ["01-introduction", "1. Introduction", "Start here"],
    ["02-kubernetes-overview", "2. Kubernetes Overview", "Start here"],
    ["03-concepts-and-architecture", "3. Concepts & Architecture", "Core objects"],
    ["04-yaml-introduction", "4. YAML Introduction", "Core objects"],
    ["05-pods-replicasets-and-deployments", "5. Pods, ReplicaSets & Deployments", "Core objects"],
    ["06-networking", "6. Networking", "Networking"],
    ["07-services", "7. Services", "Networking"],
    ["08-microservices-voting-app", "8. Microservices Voting App", "Putting it together"],
    ["09-kubernetes-on-cloud", "9. Kubernetes on Cloud", "Putting it together"],
    ["10-appendix-cheat-sheet-and-quiz", "10. Appendix, Cheat Sheet & Quiz", "Revise"],
  ],
};
