(function(){
'use strict';
var K=window.K,S=K.S,esc=K.esc;
function $(id){return document.getElementById(id);}
function rnd(n,set){var s='',a=set||'bcdfghjklmnpqrstvwxz2456789';for(var i=0;i<n;i++)s+=a[Math.floor(Math.random()*a.length)];return s;}
function pick(a){return a[Math.floor(Math.random()*a.length)];}
function colorVar(i){return 'var(--c'+(i%8)+')';}
function legend(items){return items.map(function(i){return '<span><i style="background:'+i[1]+(i[2]?';opacity:.7':'')+'"></i>'+i[0]+'</span>';}).join('');}

/* ================= SCHEDULER ================= */
function initSched(){
  var root=$('sch-root');if(!root)return;
  var NODES=[
    {id:'node-1',cpu:4000,mem:8192,labels:{disk:'hdd'},taint:null},
    {id:'node-2',cpu:2000,mem:4096,labels:{disk:'ssd'},taint:null},
    {id:'node-3',cpu:8000,mem:16384,labels:{gpu:'true'},taint:{k:'gpu',v:'true',e:'NoSchedule'}}];
  root.innerHTML=
  '<div class="sim"><div class="sc-form">'+
  '<label class="sel">CPU request <select id="sc-cpu"><option>100</option><option>250</option><option selected>500</option><option>1000</option><option>2000</option><option>4000</option></select> m</label>'+
  '<label class="sel">Memory request <select id="sc-mem"><option>128</option><option>256</option><option selected>512</option><option>1024</option><option>2048</option><option>4096</option></select> Mi</label>'+
  '<label class="sel">nodeSelector <select id="sc-sel"><option value="">(koi nahi)</option><option value="disk=ssd">disk=ssd</option><option value="gpu=true">gpu=true</option></select></label>'+
  '<label class="sel"><input type="checkbox" id="sc-tol"> gpu taint tolerate kare</label>'+
  '</div><div class="ctrl"><button class="btn primary" id="sc-go">Pod schedule karo</button><button class="btn" id="sc-demo">Demo: 6 Pods</button><button class="btn ghost" id="sc-reset">Cluster reset</button></div>'+
  '<div class="nodes" id="sc-nodes"></div>'+
  '<div class="sim-grid"><div><h4 style="margin:6px 0">Scheduler ka faisla (Filter -> Score -> Bind)</h4><div id="sc-dec" class="tblwrap"></div></div><div><h4 style="margin:6px 0">Events / Pending Pods</h4><pre class="term" id="sc-ev" style="min-height:120px"></pre></div></div></div>';
  var pods,busy,seq,evs;
  function reset(){pods=[];busy=false;seq=0;evs=[];$('sc-dec').innerHTML='<p class="lead">Pod ke resources chuno aur "Pod schedule karo" dabao.</p>';render();}
  function used(n){var c=0,m=0;pods.forEach(function(p){if(p.node===n.id){c+=p.cpu;m+=p.mem;}});return {cpu:c,mem:m};}
  function taintStr(n){return n.taint?n.taint.k+'='+n.taint.v+':'+n.taint.e:'';}
  function render(win,lose){
    $('sc-nodes').innerHTML=NODES.map(function(n){
      var u=used(n),cp=pods.filter(function(p){return p.node===n.id;});
      var segs=function(key,cap){return cp.map(function(p){return '<i style="width:'+(p[key]/cap*100)+'%;background:'+colorVar(p.idx)+'" title="'+p.name+'"></i>';}).join('');};
      return '<div class="ncard'+(win===n.id?' win':'')+(lose&&lose[n.id]?' no':'')+'"><h4>'+n.id+'</h4>'+
        '<div>'+Object.keys(n.labels).map(function(k){return '<span class="chip">'+k+'='+n.labels[k]+'</span>';}).join('')+(n.taint?'<span class="chip warn">taint '+taintStr(n)+'</span>':'')+'</div>'+
        '<div class="mcap">CPU requests '+u.cpu+'m / '+n.cpu+'m ('+Math.round(u.cpu/n.cpu*100)+'%)</div><div class="meter">'+segs('cpu',n.cpu)+'</div>'+
        '<div class="mcap">Memory requests '+u.mem+'Mi / '+n.mem+'Mi ('+Math.round(u.mem/n.mem*100)+'%)</div><div class="meter">'+segs('mem',n.mem)+'</div>'+
        '<div style="margin-top:6px">'+cp.map(function(p){return '<span class="chip" style="border:1.5px solid '+colorVar(p.idx)+'">'+p.name+'</span>';}).join('')+'</div></div>';
    }).join('');
    $('sc-ev').textContent=evs.slice(-9).join('\n')||'# abhi koi event nahi';
  }
  function sleep(ms){return new Promise(function(r){setTimeout(r,ms);});}
  async function schedule(spec,fast){
    if(busy)return;busy=true;$('sc-go').disabled=true;$('sc-demo').disabled=true;
    var pod={name:'pod-'+(++seq),idx:seq-1,cpu:spec.cpu,mem:spec.mem,sel:spec.sel,tol:spec.tol};
    var rows=NODES.map(function(n){
      var u=used(n),reasons=[],k;
      if(n.taint&&!pod.tol)reasons.push('node(s) had untolerated taint {'+n.taint.k+': '+n.taint.v+'}');
      else if(pod.sel){k=pod.sel.split('=');if(n.labels[k[0]]!==k[1])reasons.push("node(s) didn't match Pod's node affinity/selector");}
      if(!reasons.length){
        if(u.cpu+pod.cpu>n.cpu)reasons.push('Insufficient cpu');
        if(u.mem+pod.mem>n.mem)reasons.push('Insufficient memory');
      }
      var fc=(n.cpu-u.cpu-pod.cpu)/n.cpu*100,fm=(n.mem-u.mem-pod.mem)/n.mem*100;
      return {n:n,ok:!reasons.length,reasons:reasons,score:Math.round((fc+fm)/2),fc:fc,fm:fm};
    });
    var d=fast?120:450;
    function table(stage,win){
      return '<table class="dtbl"><tr><th>Node</th><th>1. Filter</th><th>2. Score (LeastAllocated)</th></tr>'+rows.map(function(r,i){
        var f=stage>i?(r.ok?'<span class="pass">pass</span>':'<span class="fail">fail</span>: '+esc(r.reasons.join(', '))):'jaanch rahe...';
        var sc=(stage>=10+i&&r.ok)?'<span class="scorebar" style="width:'+Math.max(2,r.score)+'px"></span>'+r.score+(win===r.n.id?' &#9733;':''):(stage>=10+i&&!r.ok?'-':'');
        return '<tr><td>'+r.n.id+'</td><td>'+f+'</td><td>'+sc+'</td></tr>';}).join('')+'</table>'+
        (stage>=10?'<p class="mcap">Score = (free CPU% + free Memory%) / 2, Pod rakhne ke <b>baad</b>. Zyada free bacha = zyada score.</p>':'');
    }
    $('sc-dec').innerHTML='<p class="mcap"><b>'+pod.name+'</b>: cpu '+pod.cpu+'m, mem '+pod.mem+'Mi'+(pod.sel?', nodeSelector '+pod.sel:'')+(pod.tol?', tolerates gpu taint':'')+'</p>'+table(0);
    for(var i=1;i<=NODES.length;i++){await sleep(d);$('sc-dec').querySelector('table').outerHTML=table(i);}
    await sleep(d);
    var okRows=rows.filter(function(r){return r.ok;}),lose={};rows.forEach(function(r){if(!r.ok)lose[r.n.id]=1;});
    if(!okRows.length){
      var cnt={};rows.forEach(function(r){r.reasons.forEach(function(x){cnt[x]=(cnt[x]||0)+1;});});
      evs.push('$ kubectl describe pod '+pod.name);
      evs.push('Warning FailedScheduling: 0/'+NODES.length+' nodes are available: '+Object.keys(cnt).map(function(k){return cnt[k]+' '+k;}).join(', ')+'.');
      evs.push('# Pod Pending rehta hai. Koi node feasible nahi.');
      $('sc-dec').querySelector('table').outerHTML=table(NODES.length);
      $('sc-dec').insertAdjacentHTML('beforeend','<div class="banner">Pod <b>Pending</b>: koi node filter paar nahi kar saka. Hal: requests kam karo, node jodo, taint tolerate karo ya selector sahi karo.</div>');
      render(null,lose);
    }else{
      for(var j=NODES.length+1;j<=NODES.length+10;j++){}
      var best=okRows.reduce(function(a,b){return b.score>a.score?b:a;});
      $('sc-dec').querySelector('table').outerHTML=table(10+NODES.length,best.n.id);
      await sleep(d*1.5);
      pod.node=best.n.id;pods.push(pod);
      evs.push('Normal Scheduled: Successfully assigned default/'+pod.name+' to '+best.n.id);
      render(best.n.id,lose);
    }
    busy=false;$('sc-go').disabled=false;$('sc-demo').disabled=false;
  }
  function spec(){return {cpu:+$('sc-cpu').value,mem:+$('sc-mem').value,sel:$('sc-sel').value,tol:$('sc-tol').checked};}
  $('sc-go').addEventListener('click',function(){schedule(spec());});
  $('sc-reset').addEventListener('click',function(){if(!busy)reset();});
  $('sc-demo').addEventListener('click',async function(){
    if(busy)return;reset();
    var list=[{cpu:500,mem:512,sel:'',tol:false},{cpu:1000,mem:1024,sel:'',tol:false},{cpu:250,mem:256,sel:'disk=ssd',tol:false},{cpu:2000,mem:2048,sel:'',tol:false},{cpu:4000,mem:4096,sel:'',tol:false},{cpu:500,mem:512,sel:'gpu=true',tol:true}];
    for(var i=0;i<list.length;i++){await schedule(list[i],true);await sleep(400);}
  });
  reset();
}

initSched();
})();
