// What the library needs to know about this topic.
window.topic = {
  title: "AWS DevOps Engineer Professional",
  subject: "AWS",
  summary: "Seven lessons and 33 topics for the DOP exam: CI/CD, infrastructure as code, monitoring, policy, incident response and high availability.",
  colour: "#17466e",
  cover: "images/cover.svg",
  logo: "../images/logo.svg",
  logoWidth: 54,
  tags: ["dop-c02","codepipeline","cicd","devops","iac"],

  // Files you add to images/ and books/ here. They appear on the Overview page.
  images: [
    // { file: "diagram.png", caption: "What it shows" },
  ],
  books: [
    // { file: "book.pdf", title: "Book title", author: "Author" },
  ],

  // Every lesson: its folder, its title and the heading it is listed under.
  // The order here is the order of study.
  flashcards: true,
  lessons: [
    ["01-1-overview-of-the-certification", "1.1 Overview of the certification", "Lesson 1: Certification and exam prep"],
    ["01-2-exam-study-resources", "1.2 Exam study resources", "Lesson 1: Certification and exam prep"],
    ["01-3-review-the-exam-guide", "1.3 Review the exam guide", "Lesson 1: Certification and exam prep"],
    ["01-4-exam-strategy", "1.4 Exam strategy", "Lesson 1: Certification and exam prep"],
    ["01-5-best-practices-of-devops-on-aws", "1.5 Best practices of DevOps on AWS", "Lesson 1: Certification and exam prep"],
    ["01-6-accelerate-hands-on-practice", "1.6 Accelerate hands-on practice", "Lesson 1: Certification and exam prep"],
    ["01-7-important-devops-related-services", "1.7 Important DevOps-related services", "Lesson 1: Certification and exam prep"],
    ["02-1-automate-a-ci-cd-pipeline", "2.1 Automate a CI/CD pipeline", "Lesson 2: SDLC automation"],
    ["02-2-source-control-strategies", "2.2 Source control strategies", "Lesson 2: SDLC automation"],
    ["02-3-hands-on-cloud9-and-github-and-circleci", "2.3 Hands-on: Cloud9 + GitHub + CircleCI", "Lesson 2: SDLC automation"],
    ["02-4-build-and-manage-artifacts-securely", "2.4 Build and manage artifacts securely", "Lesson 2: SDLC automation"],
    ["02-5-deployment-strategies-on-aws", "2.5 Deployment strategies on AWS", "Lesson 2: SDLC automation"],
    ["03-1-deployment-services-vs-deployment-needs", "3.1 Deployment services vs deployment needs", "Lesson 3: Configuration management and IaC"],
    ["03-2-deployment-models-by-business-needs", "3.2 Deployment models by business needs", "Lesson 3: Configuration management and IaC"],
    ["03-3-security-in-resource-provisioning", "3.3 Security in resource provisioning", "Lesson 3: Configuration management and IaC"],
    ["03-4-lifecycle-hooks-on-a-deployment", "3.4 Lifecycle hooks on a deployment", "Lesson 3: Configuration management and IaC"],
    ["03-5-aws-configuration-management-tools", "3.5 AWS configuration management tools", "Lesson 3: Configuration management and IaC"],
    ["04-1-aggregate-store-and-analyse-logs-and-metrics", "4.1 Aggregate, store and analyse logs and metrics", "Lesson 4: Monitoring and logging"],
    ["04-2-automate-monitoring-and-event-management", "4.2 Automate monitoring and event management", "Lesson 4: Monitoring and logging"],
    ["04-3-audit-log-and-monitor-os-infrastructure", "4.3 Audit, log and monitor OS, infrastructure and apps", "Lesson 4: Monitoring and logging"],
    ["04-4-tagging-and-metadata-strategies", "4.4 Tagging and metadata strategies", "Lesson 4: Monitoring and logging"],
    ["05-1-standards-for-logging-metrics-monitoring-testing", "5.1 Standards for logging, metrics, monitoring, testing and security", "Lesson 5: Policies and standards automation"],
    ["05-2-optimise-cost-through-automation", "5.2 Optimise cost through automation", "Lesson 5: Policies and standards automation"],
    ["05-3-governance-strategies", "5.3 Governance strategies", "Lesson 5: Policies and standards automation"],
    ["06-1-troubleshoot-and-restore-operations", "6.1 Troubleshoot and restore operations", "Lesson 6: Incident and event response"],
    ["06-2-automate-event-management-and-alerting", "6.2 Automate event management and alerting", "Lesson 6: Incident and event response"],
    ["06-3-automated-healing", "6.3 Automated healing", "Lesson 6: Incident and event response"],
    ["06-4-event-driven-automated-actions", "6.4 Event-driven automated actions", "Lesson 6: Incident and event response"],
    ["07-1-multi-az-vs-multi-region", "7.1 Multi-AZ vs multi-region", "Lesson 7: HA, fault tolerance and disaster recovery"],
    ["07-2-high-availability-scalability-and-fault-tolerance", "7.2 High availability, scalability and fault tolerance", "Lesson 7: HA, fault tolerance and disaster recovery"],
    ["07-3-right-services-for-business-needs-rto", "7.3 Right services for business needs: RTO and RPO", "Lesson 7: HA, fault tolerance and disaster recovery"],
    ["07-4-design-and-automate-disaster-recovery", "7.4 Design and automate disaster recovery", "Lesson 7: HA, fault tolerance and disaster recovery"],
    ["07-5-evaluate-a-deployment-for-points-of-failure", "7.5 Evaluate a deployment for points of failure", "Lesson 7: HA, fault tolerance and disaster recovery"],
  ],
};
