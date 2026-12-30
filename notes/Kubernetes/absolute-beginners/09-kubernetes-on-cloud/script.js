// The labs in this lesson. Shared helpers are in ../labs.js.
(() => {
  'use strict';
  function initManagedChart() {
    if (!window.Chart || chartInstances.managedChart) return;
    makeChart('managedChart', {
      type: 'bar',
      data: {
        labels: ['Self-managed', 'Managed Kubernetes'],
        datasets: [
          { label: 'Control plane operations', data: [40, 5], backgroundColor: '#5162e2', stack: 'ops' },
          { label: 'Node lifecycle operations', data: [30, 20], backgroundColor: '#c98a00', stack: 'ops' },
          { label: 'Workloads, access & security', data: [30, 35], backgroundColor: '#1a7346', stack: 'ops' }
        ]
      },
      options: {
        indexAxis: 'y',
        scales: { x: { stacked: true, beginAtZero: true, title: { display: true, text: 'Illustrative relative effort index' } }, y: { stacked: true } },
        plugins: { legend: { position: 'bottom' } }
      }
    });
  }

  // Runs once the page is visible, because a hidden chart has no size.
  document.addEventListener('pagechange', () => {
    initManagedChart();
  }, { once: true });
})();
