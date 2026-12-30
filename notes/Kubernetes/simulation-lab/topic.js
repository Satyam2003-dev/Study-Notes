// What the library needs to know about this topic.
window.topic = {
  title: "Kubernetes simulation lab",
  subject: "Kubernetes",
  summary: "Animated scenes and live simulations of a cluster in Hinglish, with a glossary, incident drill and quiz.",
  colour: "#0f5f63",
  cover: "images/cover.svg",
  logo: "../images/logo.svg",
  logoWidth: 42,
  tags: ["k8s","kubectl","hinglish","simulation"],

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
    ["00-shuruaat", "0. Shuruaat", "Shuruaat"],
    ["01-containers", "1. Containers", "Shuruaat"],
    ["02-architecture", "2. Architecture", "Cluster aur Pods"],
    ["03-pod", "3. Pod", "Cluster aur Pods"],
    ["04-health-and-resources", "4. Health + Resources", "Cluster aur Pods"],
    ["05-deployment-and-labels", "5. Deployment + Labels", "Workloads"],
    ["06-statefulset-daemonset-job", "6. StatefulSet / DaemonSet / Job", "Workloads"],
    ["07-scheduler-and-drain", "7. Scheduler + Drain", "Workloads"],
    ["08-network", "8. Network", "Network, storage aur security"],
    ["09-autoscaling", "9. Autoscaling", "Network, storage aur security"],
    ["10-storage-and-config", "10. Storage + Config", "Network, storage aur security"],
    ["11-security", "11. Security", "Network, storage aur security"],
    ["12-cheat-sheet", "12. Cheat sheet", "Revise"],
    ["13-glossary", "13. Glossary", "Revise"],
    ["14-incident-drill", "14. Incident drill", "Revise"],
    ["15-quiz", "15. Quiz", "Revise"],
  ],
};
