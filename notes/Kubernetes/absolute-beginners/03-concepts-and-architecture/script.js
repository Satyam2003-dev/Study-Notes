// The labs in this lesson. Shared helpers are in ../labs.js.
(() => {
  'use strict';
  let kubectlStep = 0;
  const architectureInfo = {
    kubectl: ['kubectl · command-line client', 'You type a command or apply a YAML file. kubectl sends an HTTPS request to the Kubernetes API server; it does not directly start a container on a worker.', 'Hotel analogy: a guest speaks to the front desk.'],
    apiserver: ['kube-apiserver · API front door', 'The API server authenticates requests, checks permissions and admission rules, validates objects, and exposes the Kubernetes API. Other control-plane components communicate with it.', 'Hotel analogy: receptionist checks identity and records the request.'],
    etcd: ['etcd · cluster data store', 'A consistent key-value database stores Kubernetes cluster state and configuration. It is important to protect it and back it up.', 'Hotel analogy: the official room-and-reservation ledger.'],
    scheduler: ['kube-scheduler · node chooser', 'The scheduler finds a suitable node for Pods that do not yet have one. It considers resource requests, constraints, affinity and other scheduling rules.', 'Hotel analogy: the room-allocation desk chooses a suitable room.'],
    controller: ['kube-controller-manager · reconciliation loops', 'It runs controllers that watch objects and compare desired state with actual state. When they differ, controllers take actions to close the gap.', 'Hotel analogy: supervisors regularly compare the guest list with occupied rooms.'],
    kubelet: ['kubelet · worker-node agent', 'The kubelet runs on each worker node. It watches for Pods assigned to that node, asks the container runtime to make them run, and reports status.', 'Hotel analogy: the floor manager makes sure the assigned room is ready.'],
    proxy: ['kube-proxy · Service networking', 'On many clusters it programs node networking rules so traffic to Service virtual IPs reaches healthy backend endpoints. Some CNIs replace or reduce this function.', 'Hotel analogy: a switchboard routes calls to a currently available room.'],
    runtime: ['containerd · container runtime', 'The runtime pulls container images and manages container lifecycle. Kubernetes normally talks to runtimes through CRI, the Container Runtime Interface.', 'Hotel analogy: the kitchen equipment that prepares the order after it is assigned.'],
    pod: ['Pod · smallest deployable unit', 'A Pod groups one or more tightly coupled containers. They share the Pod network identity and can share volumes; a Pod is scheduled as a unit.', 'Hotel analogy: a shared cabin for the main worker and a helper.']
  };
  function selectArchitecture(component) {
    const info = architectureInfo[component];
    if (!info) return;
    $$('.svg-node').forEach(node => node.classList.toggle('selected', node.dataset.component === component));
    const holder = $('#componentInfo');
    holder.innerHTML = `<b>${escapeHtml(info[0])}</b><p class="muted">${escapeHtml(info[1])}</p><p class="analogy">${escapeHtml(info[2])}</p>`;
  }
  const flowSteps = [
    ['You submit a command', 'You run <code>kubectl run demo --image=nginx</code>. kubectl builds an API request and sends it to the API server over HTTPS.'],
    ['API request is checked', 'The API server authenticates who you are, checks authorisation and admission, validates the object and accepts or rejects the request.'],
    ['Desired state is stored', 'The accepted API object is persisted in <code>etcd</code>. The API server remains the normal interface for reading and writing cluster state.'],
    ['Scheduler selects a node', 'The scheduler notices the unscheduled Pod, evaluates eligible nodes and records a binding to the chosen worker node.'],
    ['Kubelet starts the Pod', 'The node kubelet sees the assigned Pod, asks the runtime (for example containerd) to pull the image and start its containers.'],
    ['Controllers keep reconciling', 'Controllers continue watching state. If the Pod is managed by a Deployment/ReplicaSet and disappears, the controller creates a replacement.']
  ];
  function showKubectlStep(index) {
    kubectlStep = Math.max(0, Math.min(5, index));
    $$('.flowstep').forEach(btn => btn.classList.toggle('active', Number(btn.dataset.step) === kubectlStep));
    $('#kubectlStepTag').textContent = `STEP ${kubectlStep + 1} OF 6`;
    $('#kubectlStepTitle').textContent = flowSteps[kubectlStep][0];
    $('#kubectlStepText').innerHTML = flowSteps[kubectlStep][1];
  }

  document.addEventListener('click', event => {
    const component = event.target.closest('[data-component]');
    if (component) { selectArchitecture(component.dataset.component); return; }
    const actionButton = event.target.closest('[data-action]');
    if (!actionButton || actionButton.disabled) return;
    switch (actionButton.dataset.action) {
      case 'kubectl-step': showKubectlStep(Number(actionButton.dataset.step)); break;
      case 'kubectl-prev': showKubectlStep(kubectlStep - 1); break;
      case 'kubectl-next': showKubectlStep(kubectlStep + 1); break;
    }
  });
  // Runs once the page is visible, because a hidden chart has no size.
  document.addEventListener('pagechange', () => {
    showKubectlStep(0);
  }, { once: true });
})();
