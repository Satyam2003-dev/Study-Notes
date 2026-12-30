// The labs in this lesson. Shared helpers are in ../labs.js.
(() => {
  'use strict';
  const yamlSamples = {
    pod: `apiVersion: v1
kind: Pod
metadata:
  name: nginx-pod
  labels:
    app: nginx
spec:
  containers:
    - name: nginx
      image: nginx:1.27
      ports:
        - containerPort: 80`,
    replicaset: `apiVersion: apps/v1
kind: ReplicaSet
metadata:
  name: nginx-rs
  labels:
    app: nginx
spec:
  replicas: 3
  selector:
    matchLabels:
      app: nginx
  template:
    metadata:
      labels:
        app: nginx
    spec:
      containers:
        - name: nginx
          image: nginx:1.27
          ports:
            - containerPort: 80`,
    deployment: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-deployment
  labels:
    app: nginx
spec:
  replicas: 3
  selector:
    matchLabels:
      app: nginx
  template:
    metadata:
      labels:
        app: nginx
    spec:
      containers:
        - name: nginx
          image: nginx:1.27
          ports:
            - containerPort: 80`
  };
  function validateYaml(showToast = true) {
    const input = $('#yamlInput');
    if (!input) return;
    const source = input.value.replace(/\r/g, '');
    const lines = source.split('\n');
    const errors = [];
    if (!source.trim()) errors.push('The manifest is empty. Add a Kubernetes object.');
    if (/\t/.test(source)) errors.push('A tab character was found. YAML indentation must use spaces, not tabs.');
    lines.forEach((line, i) => {
      if (!line.trim() || line.trim().startsWith('#')) return;
      const indent = (line.match(/^ */) || [''])[0].length;
      if (indent % 2 !== 0) errors.push(`Line ${i + 1}: indentation is ${indent} spaces. Use pairs of spaces.`);
      const body = line.trim();
      if (/^[A-Za-z0-9_.-]+:\S/.test(body)) errors.push(`Line ${i + 1}: put a space after the colon (example: name: nginx).`);
    });
    const topLevel = key => new RegExp(`^${key}:\\s*\\S`, 'm').test(source);
    ['apiVersion','kind','metadata','spec'].forEach(key => {
      if (!new RegExp(`^${key}:`, 'm').test(source)) errors.push(`Missing required top-level field: ${key}.`);
    });
    const kind = (source.match(/^kind:\s*([^\s#]+)/m) || [,''])[1];
    const apiVersion = (source.match(/^apiVersion:\s*([^\s#]+)/m) || [,''])[1];
    const expectedVersion = ({ Pod: 'v1', ReplicaSet: 'apps/v1', Deployment: 'apps/v1' })[kind];
    if (expectedVersion && apiVersion && expectedVersion !== apiVersion) errors.push(`${kind} normally uses apiVersion: ${expectedVersion}, not ${apiVersion}.`);
    const nameMatch = source.match(/^  name:\s*([^\s#]+)/m);
    const name = nameMatch ? nameMatch[1] : '';
    if (topLevel('metadata') && !name) errors.push('metadata.name is missing. Add a name under metadata.');
    if (kind === 'Pod' && !/^\s+containers:\s*$/m.test(source)) errors.push('A Pod spec needs a containers list.');
    if ((kind === 'Deployment' || kind === 'ReplicaSet') && !/^\s+template:\s*$/m.test(source)) errors.push(`${kind} spec needs a Pod template.`);
    if (kind && !['Pod','ReplicaSet','Deployment'].includes(kind)) errors.push('This interactive preview is preset for Pod, ReplicaSet and Deployment objects.');
    const status = $('#yamlStatus');
    const errorBox = $('#yamlErrors');
    const preview = $('#yamlPreview');
    if (errors.length) {
      status.textContent = `${errors.length} issue${errors.length === 1 ? '' : 's'}`;
      status.style.color = 'var(--bad)';
      errorBox.innerHTML = `<ul>${errors.map(e => `<li>${escapeHtml(e)}</li>`).join('')}</ul><p class="muted">This is a small teaching checker, not a complete YAML parser or server-side Kubernetes validation.</p>`;
    } else {
      status.textContent = 'Looks structurally OK';
      status.style.color = 'var(--ok)';
      errorBox.innerHTML = '<p class="goodtxt">No common beginner formatting problems found.</p><p class="muted">A real cluster can still reject the file for schema, permissions, API-version or policy reasons.</p>';
    }
    preview.innerHTML = `<div class="grid"><div><span class="muted">apiVersion</span><b class="title">${escapeHtml(apiVersion || '—')}</b></div><div><span class="muted">kind</span><b class="title">${escapeHtml(kind || '—')}</b></div><div><span class="muted">metadata.name</span><b class="title">${escapeHtml(name || '—')}</b></div><div><span class="muted">image</span><b class="title">${escapeHtml((source.match(/^\s+image:\s*([^\s#]+)/m) || [,'—'])[1])}</b></div></div>`;
    if (showToast) toast(errors.length ? `YAML check found ${errors.length} issue(s)` : 'YAML structure looks good');
  }
  function setYamlPreset(key) {
    const sample = yamlSamples[key] || yamlSamples.pod;
    $('#yamlInput').value = sample;
    validateYaml(false);
  }

  document.addEventListener('click', event => {
    const actionButton = event.target.closest('[data-action]');
    if (!actionButton || actionButton.disabled) return;
    switch (actionButton.dataset.action) {
      case 'validate-yaml': validateYaml(true); break;
      case 'format-yaml': setYamlPreset($('#yamlPreset').value); toast('Preset restored'); break;
    }
  });
  $('#yamlPreset').addEventListener('change', event => setYamlPreset(event.target.value));
  $('#yamlInput').addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') validateYaml(true);
  });
  // Runs once the page is visible, because a hidden chart has no size.
  document.addEventListener('pagechange', () => {
    setYamlPreset('pod');
  }, { once: true });
})();
