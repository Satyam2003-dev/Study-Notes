// The labs in this lesson. Shared helpers are in ../labs.js.
(() => {
  'use strict';
  function setServiceType(type) {
    const configs = {
      ClusterIP: { description: 'Internal-only virtual IP. Other Pods in this cluster can reach the Service; this is the default Service type.', client: 'Pod client', external: 'Internal cluster traffic', bottom: 'ClusterIP: internal reachability only', port: '—' },
      NodePort: { description: 'Exposes the Service on a port on each node IP. Clients can reach 192.0.2.10:30080; kube-proxy/networking forwards to the Service and selected Pod.', client: 'External client', external: 'Node IP : 30080', bottom: 'NodePort: node address + port', port: '30080' },
      LoadBalancer: { description: 'Requests an external load balancer from a supported environment/provider. The load balancer forwards traffic toward the Service; provisioning and cost depend on the platform.', client: 'Internet client', external: 'External load balancer', bottom: 'LoadBalancer: cloud/provider entry point', port: 'Usually allocated by a Service/NodePort implementation' }
    };
    const conf = configs[type] || configs.ClusterIP;
    $('#serviceName').textContent = type;
    $('#serviceDescription').textContent = conf.description;
    $('#svcClientLabel').textContent = conf.client;
    $('#svcExternalText').textContent = conf.external;
    $('#svcBottomText').textContent = conf.bottom;
    $('#nodePortRow').innerHTML = `<span>nodePort</span><b>${escapeHtml(conf.port)}</b>`;
    $$('.toggle [data-action="service-type"]').forEach(btn => btn.classList.toggle('active', btn.dataset.value === type));
    const svg = $('#serviceName')?.closest('.panel')?.querySelector('svg');
    if (svg) svg.classList.remove('flow-pulse');
    void svg?.getBoundingClientRect();
    if (svg) svg.classList.add('flow-pulse');
    toast(`${type} packet path selected`);
  }

  document.addEventListener('click', event => {
    const actionButton = event.target.closest('[data-action]');
    if (!actionButton || actionButton.disabled) return;
    switch (actionButton.dataset.action) {
      case 'service-type': setServiceType(actionButton.dataset.value); break;
    }
  });
})();
