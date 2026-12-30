// The labs in this lesson. Shared helpers are in ../labs.js.
(() => {
  'use strict';
  function initTrafficChart() {
    if (!window.Chart || chartInstances.trafficChart) return;
    makeChart('trafficChart', {
      type: 'line',
      data: {
        labels: ['09:00','09:05','09:10','09:15','09:20','09:25','09:30'],
        datasets: [
          { label: 'Incoming requests (hundreds/min)', data: [12,14,13,15,14,13,14], borderColor: '#85215c', backgroundColor: '#85215c22', fill: true, tension: .35, yAxisID: 'y' },
          { label: 'Ready Pod replicas', data: [2,2,2,2,2,2,2], borderColor: '#c98a00', backgroundColor: '#c98a0022', stepped: true, tension: 0, yAxisID: 'y1' }
        ]
      },
      options: { interaction: { mode: 'index', intersect: false }, scales: {
        y: { beginAtZero: true, title: { display: true, text: 'Requests' } },
        y1: { beginAtZero: true, position: 'right', min: 0, max: 8, grid: { drawOnChartArea: false }, title: { display: true, text: 'Pods' } }
      }}
    });
  }
  function simulateSpike() {
    initTrafficChart();
    const chart = chartInstances.trafficChart;
    if (!chart) { toast('The chart could not load. Check that chart.umd.js is in the topic folder.'); return; }
    chart.data.datasets[0].data = [12,14,13,16,48,72,67];
    chart.data.datasets[1].data = [2,2,2,3,5,7,7];
    chart.update();
    toast('Traffic spike simulated: capacity rises as replicas scale out');
  }
  function toggleVM(value) {
    const isVM = value === 'vm';
    $('#vmDiagram')?.classList.toggle('hide', !isVM);
    $('#containerDiagram')?.classList.toggle('hide', isVM);
    $$('.toggle [data-action="vm-toggle"]').forEach(btn => btn.classList.toggle('active', btn.dataset.value === value));
    $('#vmExplain').textContent = isVM
      ? 'Each VM normally has its own guest OS on virtual hardware. This gives a machine-level boundary, but a full guest OS uses more disk, memory and startup time.'
      : 'Containers usually share the host OS kernel while isolating processes, filesystems and resources with namespaces and cgroups. Think of several mini-kitchens sharing the same building utilities.';
  }

  document.addEventListener('click', event => {
    const actionButton = event.target.closest('[data-action]');
    if (!actionButton || actionButton.disabled) return;
    switch (actionButton.dataset.action) {
      case 'vm-toggle': toggleVM(actionButton.dataset.value); break;
      case 'spike': simulateSpike(); break;
    }
  });
  // Runs once the page is visible, because a hidden chart has no size.
  document.addEventListener('pagechange', () => {
    initTrafficChart();
  }, { once: true });
})();
