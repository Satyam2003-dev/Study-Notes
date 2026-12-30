// The labs in this lesson. Shared helpers are in ../labs.js.
(() => {
  'use strict';
  let actualPods = [];
  let podSerial = 3;
  let rollPhase = 0;
  function renderReplicaPods(reconcile = true) {
    const box = $('#replicaPods');
    if (!box) return;
    const desired = Number($('#replicaSlider')?.value || 3);
    $('#desiredCount').textContent = String(desired);
    if (reconcile) {
      while (actualPods.length < desired) actualPods.push(++podSerial);
    }
    if (actualPods.length > desired) actualPods = actualPods.slice(0, desired);
    box.innerHTML = actualPods.map((id, index) => `<div class="card pod"><b>Pod ${index + 1}</b><span class="goodtxt">Ready</span><span class="muted">#${id}</span></div>`).join('');
    const health = $('#replicaHealth');
    if (health) health.textContent = actualPods.length === desired ? `${actualPods.length} / ${desired} Ready` : `${actualPods.length} / ${desired} · reconciling`;
  }
  function killReplicaPod() {
    if (!actualPods.length) { toast('No simulated Pod is available to remove'); return; }
    const removed = actualPods.pop();
    renderReplicaPods(false);
    $('#replicaHealth').textContent = `${actualPods.length} / ${$('#replicaSlider').value} · reconciling`;
    toast(`Pod #${removed} stopped. ReplicaSet is checking desired state…`);
    window.setTimeout(() => {
      const desired = Number($('#replicaSlider').value);
      if (actualPods.length < desired) actualPods.push(++podSerial);
      renderReplicaPods();
      toast('Replacement Pod created: desired replica count restored');
    }, 1100);
  }
  function initRollChart() {
    if (!window.Chart || chartInstances.rollChart) return;
    makeChart('rollChart', {
      type: 'doughnut',
      data: { labels: ['Old v1', 'New v2'], datasets: [{ data: [100,0], backgroundColor: ['#b799aa','#5162e2'], borderWidth: 0 }] },
      options: { cutout: '68%', plugins: { legend: { position: 'bottom' } } }
    });
  }
  function updateRollout() {
    const oldShare = [100,75,50,25,0][rollPhase];
    const newShare = 100 - oldShare;
    $('#rollVersion').textContent = rollPhase === 0 ? 'Running v1 · 4 replicas' : (rollPhase === 4 ? 'Running v2 · 4 replicas' : `Rolling update · stage ${rollPhase}/4`);
    $('#oldTraffic').textContent = `${oldShare}%`;
    $('#newTraffic').textContent = `${newShare}%`;
    $('#oldBar').style.width = `${oldShare}%`;
    $('#newBar').style.width = `${newShare}%`;
    $('#rollMessage').textContent = rollPhase === 0 ? 'All traffic served by v1. Deploy v2 to begin.' : (rollPhase === 4 ? 'All simulated traffic now reaches v2. Rollback remains available.' : `Illustrative rollout stage ${rollPhase}: new replicas are becoming ready before old replicas are removed.`);
    if (chartInstances.rollChart) {
      chartInstances.rollChart.data.datasets[0].data = [oldShare, newShare];
      chartInstances.rollChart.update();
    }
  }
  function rolloutStep() { rollPhase = Math.min(4, rollPhase + 1); updateRollout(); toast(rollPhase === 4 ? 'Rollout complete: v2 is active' : 'Rolling update advanced one step'); }
  function rollback() { rollPhase = 0; updateRollout(); toast('Rollback simulated: v1 restored'); }

  document.addEventListener('click', event => {
    const actionButton = event.target.closest('[data-action]');
    if (!actionButton || actionButton.disabled) return;
    switch (actionButton.dataset.action) {
      case 'kill-pod': killReplicaPod(); break;
      case 'roll-step': rolloutStep(); break;
      case 'roll-rollback': rollback(); break;
      case 'roll-reset': rollPhase = 0; updateRollout(); toast('Rollout simulator reset'); break;
    }
  });
  $('#replicaSlider').addEventListener('input', () => renderReplicaPods());
  // Runs once the page is visible, because a hidden chart has no size.
  document.addEventListener('pagechange', () => {
    actualPods = [1, 2, 3];
    renderReplicaPods();
    initRollChart();
    updateRollout();
  }, { once: true });
})();
