// The labs in this lesson. Shared helpers are in ../labs.js.
(() => {
  'use strict';
  let voteTotals = { cats: 0, dogs: 0 };
  function initVoteChart() {
    if (!window.Chart || chartInstances.voteChart) return;
    makeChart('voteChart', {
      type: 'bar',
      data: { labels: ['Cats','Dogs'], datasets: [{ label: 'Votes in this demo', data: [voteTotals.cats,voteTotals.dogs], backgroundColor: ['#5162e2','#c98a00'], borderRadius: 7 }] },
      options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
    });
  }
  function updateVotes() {
    $('#catCount').textContent = String(voteTotals.cats);
    $('#dogCount').textContent = String(voteTotals.dogs);
    if (chartInstances.voteChart) {
      chartInstances.voteChart.data.datasets[0].data = [voteTotals.cats, voteTotals.dogs];
      chartInstances.voteChart.update();
    }
  }
  function castVote(type) {
    if (type === 'cats') voteTotals.cats += 1;
    else voteTotals.dogs += 1;
    updateVotes();
    const labels = ['Vote accepted by voting-app', 'Message queued in Redis', 'Worker reads queue item', 'Worker writes vote to PostgreSQL', 'result-app reads updated total'];
    const steps = $$('[data-pipe]');
    steps.forEach(node => node.classList.remove('active'));
    $('#voteMessage').textContent = `${type === 'cats' ? 'Cats' : 'Dogs'} vote received. Following the five service hops…`;
    steps.forEach((node, index) => window.setTimeout(() => {
      steps.forEach(other => other.classList.toggle('active', Number(other.dataset.pipe) <= index));
      $('#voteMessage').textContent = labels[index];
      if (index === 4) $('#voteMessage').textContent = `${labels[index]}. Totals updated in this browser demo.`;
    }, index * 300));
    toast(`Vote for ${type} recorded in the local demo`);
  }
  function resetVotes() {
    voteTotals = { cats: 0, dogs: 0 };
    $$('[data-pipe]').forEach(node => node.classList.remove('active'));
    $('#voteMessage').textContent = 'Choose a vote to light up the pipeline.';
    updateVotes();
    toast('Voting demo reset');
  }

  document.addEventListener('click', event => {
    const actionButton = event.target.closest('[data-action]');
    if (!actionButton || actionButton.disabled) return;
    switch (actionButton.dataset.action) {
      case 'vote': castVote(actionButton.dataset.vote); break;
      case 'vote-reset': resetVotes(); break;
    }
  });
  // Runs once the page is visible, because a hidden chart has no size.
  document.addEventListener('pagechange', () => {
    initVoteChart();
    updateVotes();
  }, { once: true });
})();
