// Helpers the labs in every lesson share: messages and charts. Loaded before the lesson's script.js.

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
let chartInstances = {};
function toast(message) {
  let holder = $('.toasts');
  if (!holder) { holder = document.createElement('div'); holder.className = 'toasts'; holder.setAttribute('aria-live', 'polite'); document.body.append(holder); }
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = message;
  holder.appendChild(node);
  window.setTimeout(() => node.remove(), 2600);
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
const isDark = () => document.documentElement.dataset.theme === 'dark';
function recolourCharts() {
  Object.values(chartInstances).forEach(chart => {
    if (!chart) return;
    const color = chartTextColor();
    chart.options.plugins.legend.labels.color = color;
    Object.values(chart.options.scales || {}).forEach(axis => {
      if (axis.ticks) axis.ticks.color = color;
      if (axis.title) axis.title.color = color;
      if (axis.grid) axis.grid.color = chartGridColor();
    });
    chart.update('none');
  });
}
function chartTextColor() { return isDark() ? '#bfa9b5' : '#65505e'; }
function chartGridColor() { return isDark() ? '#432c3a' : '#e6dce3'; }
function makeChart(id, config) {
  const canvas = document.getElementById(id);
  if (!canvas || !window.Chart) return null;
  if (chartInstances[id]) return chartInstances[id];
  const color = chartTextColor();
  config.options = config.options || {};
  config.options.responsive = true;
  config.options.maintainAspectRatio = false;
  config.options.animation = config.options.animation || { duration: 700 };
  config.options.plugins = config.options.plugins || {};
  config.options.plugins.legend = config.options.plugins.legend || {};
  config.options.plugins.legend.labels = Object.assign({ color, usePointStyle: true, boxWidth: 9 }, config.options.plugins.legend.labels || {});
  if (config.options.scales) Object.values(config.options.scales).forEach(axis => {
    axis.ticks = Object.assign({ color }, axis.ticks || {});
    axis.grid = Object.assign({ color: chartGridColor() }, axis.grid || {});
    if (axis.title) axis.title.color = color;
  });
  chartInstances[id] = new Chart(canvas, config);
  return chartInstances[id];
}
document.addEventListener('themechange', recolourCharts);
