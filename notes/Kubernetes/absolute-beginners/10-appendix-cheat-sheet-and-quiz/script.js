// The labs in this lesson. Shared helpers are in ../labs.js.
(() => {
  'use strict';
  let quizIndex = 0;
  let quizScore = 0;
  let quizAnswered = false;
  async function copyText(text, button) {
    try { await navigator.clipboard.writeText(text); }
    catch (_) {
      const helper = document.createElement('textarea');
      helper.value = text; helper.style.cssText = 'position:fixed;opacity:0';
      document.body.append(helper); helper.select(); document.execCommand('copy'); helper.remove();
    }
    button.textContent = 'Copied';
    window.setTimeout(() => { button.textContent = 'Copy'; }, 1400);
  }
  const cloudCommands = [
    ['Inspect nodes','kubectl get nodes'], ['List Pods','kubectl get pods'], ['Pods in all namespaces','kubectl get pods -A'],
    ['Detailed Pod information','kubectl describe pod nginx-pod'], ['Container logs','kubectl logs nginx-pod'],
    ['Follow logs','kubectl logs -f nginx-pod'], ['Apply a manifest','kubectl apply -f deployment.yaml'],
    ['Delete a manifest resource','kubectl delete -f deployment.yaml'], ['List Deployments','kubectl get deployments'],
    ['List Services','kubectl get services'], ['List ReplicaSets','kubectl get replicasets'],
    ['Show labels','kubectl get pods --show-labels'], ['Filter by label','kubectl get pods -l app=web'],
    ['Describe a node','kubectl describe node worker-1'], ['Show cluster information','kubectl cluster-info'],
    ['List API resources','kubectl api-resources'], ['Explain a Deployment field','kubectl explain deployment.spec'],
    ['Set current namespace','kubectl config set-context --current --namespace=default'],
    ['Show current context','kubectl config current-context'], ['Watch Pods','kubectl get pods --watch']
  ];
  function renderCheatSheet() {
    const list = $('#cheatList');
    if (!list) return;
    const query = ($('#cheatSearch')?.value || '').trim().toLowerCase();
    const matches = cloudCommands.filter(item => `${item[0]} ${item[1]}`.toLowerCase().includes(query));
    list.innerHTML = '';
    if (!matches.length) { list.innerHTML = '<p class="muted">No matching command. Try “pods”, “logs” or “apply”.</p>'; return; }
    matches.forEach(([label, command]) => {
      const box = document.createElement('figure');
      box.className = 'code';
      box.innerHTML = `<figcaption><span>${escapeHtml(label)}</span><button type="button">Copy</button></figcaption><pre><code>${escapeHtml(command)}</code></pre>`;
      box.querySelector('button').onclick = event => copyText(command, event.target);
      list.appendChild(box);
    });
  }
  const quizQuestions = [
    { q: 'What is the smallest deployable object in Kubernetes?', a: ['A Node','A Pod','A Cluster','A Dockerfile'], correct: 1, why: 'A Pod is the smallest deployable unit. It contains one or more tightly coupled containers that share a network identity.' },
    { q: 'Which component exposes the Kubernetes API?', a: ['kubelet','etcd','kube-apiserver','containerd'], correct: 2, why: 'kube-apiserver is the API front door. kubectl and control-plane components communicate with the cluster through it.' },
    { q: 'What does a ReplicaSet try to maintain?', a: ['A desired number of matching Pods','A fixed NodePort','A backup of etcd','A Docker image'], correct: 0, why: 'A ReplicaSet continuously reconciles the actual number of matching Pods toward the desired replica count.' },
    { q: 'Which field says what kind of Kubernetes object a YAML document defines?', a: ['metadata','spec','kind','labels'], correct: 2, why: 'kind identifies the resource type, for example Pod, Service, ReplicaSet or Deployment.' },
    { q: 'What does a Service provide to clients?', a: ['A stable network endpoint','A new container image','A replacement Node','A YAML formatter'], correct: 0, why: 'Pods can be replaced and their IPs can change. A Service provides a stable virtual IP/DNS name and forwards traffic to matching endpoints.' },
    { q: 'What is the usual default NodePort range?', a: ['1–1024','5000–5999','30000–32767','40000–65535'], correct: 2, why: 'The common default range is 30000–32767. A cluster administrator can configure a different range.' },
    { q: 'What does declarative configuration describe?', a: ['Every exact command to run','The desired end state','Only the node IP address','The container log output'], correct: 1, why: 'A declarative manifest describes the desired state. Kubernetes controllers keep reconciling the cluster toward it.' },
    { q: 'Which command is commonly used to inspect why a Pod is not starting?', a: ['kubectl describe pod nginx-pod','docker build','kubectl version --short','gcloud billing'], correct: 0, why: 'kubectl describe pod shows conditions, events, scheduling details and container status reasons that often explain startup problems.' }
  ];
  function renderQuiz() {
    const q = quizQuestions[quizIndex];
    if (!q) return;
    $('#quizCounter').textContent = `QUESTION ${quizIndex + 1} OF 8`;
    $('#quizScore').textContent = `Score: ${quizScore} / 8`;
    $('#quizProgress').style.width = `${(quizIndex / 8) * 100}%`;
    $('#quizQuestion').textContent = q.q;
    $('#quizFeedback').classList.add('hide');
    $('#quizFeedback').textContent = '';
    $('#quizOptions').innerHTML = '';
    $('#quizResult').classList.add('hide');
    q.a.forEach((answer, index) => {
      const button = document.createElement('button');
      button.className = 'quiz-option';
      button.textContent = `${String.fromCharCode(65 + index)}. ${answer}`;
      button.dataset.answer = String(index);
      $('#quizOptions').appendChild(button);
    });
    const next = $('[data-action="quiz-next"]');
    next.disabled = true;
    next.textContent = quizIndex === 7 ? 'See result →' : 'Next question →';
    quizAnswered = false;
  }
  function answerQuiz(index) {
    if (quizAnswered) return;
    quizAnswered = true;
    const q = quizQuestions[quizIndex];
    const correct = index === q.correct;
    if (correct) quizScore++;
    $$('.quiz-option').forEach((button, i) => {
      button.disabled = true;
      if (i === q.correct) button.classList.add('correct');
      else if (i === index) button.classList.add('wrong');
    });
    const feedback = $('#quizFeedback');
    feedback.classList.remove('hide');
    feedback.innerHTML = `<b class="${correct ? 'goodtxt' : 'warntxt'}">${correct ? 'Correct!' : 'Not quite.'}</b><p>${escapeHtml(q.why)}</p>`;
    $('#quizScore').textContent = `Score: ${quizScore} / 8`;
    $('[data-action="quiz-next"]').disabled = false;
  }
  function nextQuiz() {
    if (!quizAnswered) return;
    if (quizIndex < 7) { quizIndex++; renderQuiz(); return; }
    $('#quizProgress').style.width = '100%';
    $('#quizResult').classList.remove('hide');
    $('#quizOptions').innerHTML = '';
    $('#quizFeedback').classList.add('hide');
    $('#quizFinalScore').textContent = `${quizScore} / 8`;
    const passed = quizScore >= 6;
    $('#quizFinalTitle').textContent = passed ? 'Great work — foundation unlocked!' : 'Good start — review and try again';
    $('#quizFinalMessage').textContent = passed
      ? 'You reached 6 or more correct answers. Revisit the chapters, then practise the commands on a real cluster.'
      : 'Aim for at least 6 correct answers. Review Pods, API components, YAML and Services, then restart the quiz.';
    $('[data-action="quiz-next"]').disabled = true;
    $('[data-action="quiz-next"]').textContent = 'Quiz finished';
  }
  function restartQuiz() {
    quizIndex = 0; quizScore = 0; quizAnswered = false;
    renderQuiz();
    toast('Quiz restarted');
  }

  document.addEventListener('click', event => {
    const answerButton = event.target.closest('[data-answer]');
    if (answerButton) { answerQuiz(Number(answerButton.dataset.answer)); return; }
    const actionButton = event.target.closest('[data-action]');
    if (!actionButton || actionButton.disabled) return;
    switch (actionButton.dataset.action) {
      case 'quiz-next': nextQuiz(); break;
      case 'quiz-restart': restartQuiz(); break;
    }
  });
  $('#cheatSearch').addEventListener('input', renderCheatSheet);
  // Runs once the page is visible, because a hidden chart has no size.
  document.addEventListener('pagechange', () => {
    renderCheatSheet();
    renderQuiz();
  }, { once: true });
})();
