(function(){
'use strict';
var K=window.K,S=K.S,esc=K.esc;
function $(id){return document.getElementById(id);}
function opt(arr,sel){return arr.map(function(v){var val=Array.isArray(v)?v[0]:v,lab=Array.isArray(v)?v[1]:v;return '<option value="'+val+'"'+(String(val)===String(sel)?' selected':'')+'>'+lab+'</option>';}).join('');}
function kv(rows){return rows.map(function(r){return '<span>'+r[0]+'</span><span>'+r[1]+'</span>';}).join('');}
function legend(items){return items.map(function(i){return '<span><i style="background:'+i[1]+'"></i>'+i[0]+'</span>';}).join('');}

/* ================= DAEMONSET ================= */
function initDS(){
  var root=$('ds-root');if(!root)return;
  root.innerHTML='<div class="sim"><div class="ctrl"><button class="btn primary" id="ds-add">+ Nayi node jodo</button><button class="btn" id="ds-rm">Aakhri node hatao</button>'+
  '<label class="sel"><input type="checkbox" id="ds-tol"> control-plane taint tolerate karo</label>'+
  '<label class="sel"><input type="checkbox" id="ds-sel"> nodeSelector: disk=ssd</label></div>'+
  '<div class="nodes" id="ds-nodes"></div><pre class="term" id="ds-term" style="min-height:90px"></pre></div>';
  var nodes,seq,timer=null;
  function reset(){seq=2;nodes=[{n:'cp-1',cp:true,disk:'ssd',p:'none',a:0},{n:'node-1',disk:'hdd',p:'none',a:0},{n:'node-2',disk:'ssd',p:'none',a:0}];}
  function elig(n){if(n.cp&&!$('ds-tol').checked)return [false,'taint node-role.kubernetes.io/control-plane:NoSchedule (toleration nahi)'];
    if($('ds-sel').checked&&n.disk!=='ssd')return [false,'nodeSelector disk=ssd match nahi (yeh disk='+n.disk+')'];return [true,'eligible'];}
  function tick(){nodes.forEach(function(n){var e=elig(n)[0];n.a++;
    if(e&&n.p==='none'){n.p='starting';n.a=0;}
    else if(n.p==='starting'&&n.a>=2)n.p='running';
    else if(!e&&(n.p==='running'||n.p==='starting')){n.p='term';n.a=0;}
    else if(n.p==='term'&&n.a>=2)n.p='none';});render();}
  function render(){
    $('ds-nodes').innerHTML=nodes.map(function(n){var e=elig(n);
      return '<div class="dsnode"><h4>'+n.n+'</h4><span class="chip">disk='+n.disk+'</span>'+(n.cp?'<span class="chip warn">control-plane taint</span>':'')+
      (n.p==='none'?'<div class="why">Koi Pod nahi: '+e[1]+'</div>':'<div class="pod '+({starting:'starting',term:'term',running:''}[n.p])+'" style="--vc:var(--c3)"><b>log-agent-'+n.n.replace(/\W/g,'').slice(-3)+'</b>'+({starting:'ContainerCreating',running:'Running',term:'Terminating'}[n.p])+'</div>')+'</div>';}).join('');
    var des=nodes.filter(function(n){return elig(n)[0];}).length,cur=nodes.filter(function(n){return n.p!=='none';}).length,rdy=nodes.filter(function(n){return n.p==='running';}).length;
    $('ds-term').textContent='$ kubectl get daemonset log-agent\nNAME        DESIRED   CURRENT   READY   NODE SELECTOR\nlog-agent   '+des+'         '+cur+'         '+rdy+'       '+($('ds-sel').checked?'disk=ssd':'<none>')+'\n\n# DESIRED = kitni nodes eligible hain. replicas field hota hi nahi.';
  }
  $('ds-add').addEventListener('click',function(){seq++;nodes.push({n:'node-'+seq,disk:seq%2?'hdd':'ssd',p:'none',a:0});render();});
  $('ds-rm').addEventListener('click',function(){if(nodes.length>1)nodes.pop();render();});
  $('ds-tol').addEventListener('change',render);$('ds-sel').addEventListener('change',render);
  reset();render();
  K.registerSim('workloads',{start:function(){clearInterval(timer);timer=setInterval(tick,700);},stop:function(){clearInterval(timer);timer=null;}});
}

initDS();
})();
