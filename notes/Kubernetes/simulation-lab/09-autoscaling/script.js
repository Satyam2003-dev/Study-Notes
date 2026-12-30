(function(){
'use strict';
var K=window.K,S=K.S,esc=K.esc;
function $(id){return document.getElementById(id);}
function rnd(n,set){var s='',a=set||'bcdfghjklmnpqrstvwxz2456789';for(var i=0;i<n;i++)s+=a[Math.floor(Math.random()*a.length)];return s;}
function pick(a){return a[Math.floor(Math.random()*a.length)];}
function colorVar(i){return 'var(--c'+(i%8)+')';}
function legend(items){return items.map(function(i){return '<span><i style="background:'+i[1]+(i[2]?';opacity:.7':'')+'"></i>'+i[0]+'</span>';}).join('');}

/* ================= HPA ================= */
function initHPA(){
  var root=$('hpa-root');if(!root)return;
  root.innerHTML=
  '<div class="sim"><div class="ctrl">'+
  '<label class="sel">Load <input type="range" id="hp-load" min="0" max="600" step="10" value="100"><b id="hp-loadv">100</b> rps</label>'+
  '<button class="btn" id="hp-spike">Spike (450)</button><button class="btn" id="hp-calm">Raat (30)</button><button class="btn" id="hp-norm">Normal (120)</button></div>'+
  '<div class="ctrl"><label class="sel">Target CPU <select id="hp-target"><option>30</option><option>50</option><option selected>60</option><option>80</option></select> %</label>'+
  '<label class="sel">minReplicas <input type="number" id="hp-min" min="1" max="10" value="2" style="width:56px"></label>'+
  '<label class="sel">maxReplicas <input type="number" id="hp-max" min="1" max="20" value="10" style="width:56px"></label>'+
  '<label class="sel">Speed <select id="hp-speed"><option value="1000">Slow</option><option value="600" selected>Normal</option><option value="250">Fast</option></select></label>'+
  '<button class="btn ghost" id="hp-reset">Reset</button></div>'+
  '<div class="box"><div class="tt" id="hp-head"></div><div class="meta" id="hp-formula"></div></div>'+
  '<div class="pods" id="hp-pods" style="margin:10px 0"></div><div class="banner" id="hp-warn" hidden></div>'+
  '<div class="chartbox"><h4>Load (requests/sec)</h4><svg id="hp-c1"></svg></div>'+
  '<div class="chartbox"><h4>Average CPU utilization (request ka %)</h4><svg id="hp-c2"></svg></div>'+
  '<div class="chartbox"><h4>Replicas</h4><svg id="hp-c3"></svg><div class="legend" id="hp-leg"></div></div>'+
  '<div class="evlog" id="hp-ev"></div></div>';
  var CAP=50,timer=null,st;
  function reset(){st={tick:0,pods:[],rec:[],load:[],util:[],rep:[],des:[],ev:[]};for(var i=0;i<2;i++)st.pods.push({st:'ready',age:9});$('hp-load').value=100;$('hp-loadv').textContent=100;render(null);}
  function clock(){var s=st.tick*15;return Math.floor(s/60)+'m'+('0'+s%60).slice(-2)+'s';}
  function tick(){
    st.tick++;
    var load=+$('hp-load').value,target=+$('hp-target').value,mn=+$('hp-min').value,mx=Math.max(mn,+$('hp-max').value);
    st.pods.forEach(function(p){p.age++;if(p.st==='starting'&&p.age>=2)p.st='ready';});
    var ready=st.pods.filter(function(p){return p.st==='ready';}).length,cur=st.pods.length;
    var util=ready?load/(ready*CAP)*100:400;util=Math.min(util,400);
    var ratio=util/target,desired;
    if(Math.abs(ratio-1)<=0.1)desired=cur;else desired=Math.ceil(ratio*Math.max(ready,1));
    desired=Math.max(mn,Math.min(mx,desired));
    st.rec.push(desired);if(st.rec.length>20)st.rec.shift();
    var next=cur,why='';
    if(desired>cur){next=Math.min(desired,cur+Math.max(4,cur),mx);why='scale UP: cpu '+Math.round(util)+'% > target '+target+'%';}
    else if(desired<cur){var stab=Math.max.apply(null,st.rec);if(stab<cur){next=Math.max(stab,mn);why='scale DOWN: cpu '+Math.round(util)+'% < target '+target+'% (5 min window ke baad)';}else why='scale-down ruka: pichle 5 min mein '+stab+' replicas ki zaroorat dikhi (stabilization window)';}
    if(next>cur){for(var i=cur;i<next;i++)st.pods.push({st:'starting',age:0});}
    else if(next<cur){var rem=cur-next;st.pods.sort(function(a,b){return (a.st==='ready')-(b.st==='ready');});st.pods.splice(0,rem);}
    if(next!==cur)st.ev.unshift('<b>'+clock()+'</b> New size: '+next+'; reason: '+why);
    st.ev=st.ev.slice(0,6);
    st.load.push(load);st.util.push(util);st.rep.push(st.pods.length);st.des.push(desired);
    ['load','util','rep','des'].forEach(function(k){if(st[k].length>80)st[k].shift();});
    render({util:util,ratio:ratio,desired:desired,ready:ready,cur:cur,why:why,target:target,load:load});
  }
  function render(m){
    var load=+$('hp-load').value,ready=st.pods.filter(function(p){return p.st==='ready';}).length;
    $('hp-head').textContent='HPA web: '+st.pods.length+' replicas ('+ready+' Ready) &middot; sim time '+clock();
    $('hp-head').innerHTML=esc('HPA web: '+st.pods.length+' replicas ('+ready+' Ready)  |  sim time '+clock());
    if(m){
      $('hp-formula').innerHTML='desired = ceil( Ready pods x (current% / target%) ) = ceil( '+m.ready+' x ('+Math.round(m.util)+' / '+m.target+') ) = <b>'+Math.ceil(m.ready*m.ratio)+'</b>'+(Math.abs(m.ratio-1)<=0.1?' &nbsp;(ratio 0.9-1.1 ke andar: tolerance, koi badlav nahi)':'')+' &nbsp; -> clamp [min,max] = <b>'+m.desired+'</b>';
    }else $('hp-formula').textContent='Har 15 second mein HPA metrics dekhta hai. (1 tick = 15s simulated)';
    $('hp-pods').innerHTML=st.pods.map(function(p){
      var u=p.st==='ready'&&ready?Math.min(100,load/(ready*CAP)*100):0;
      return '<div class="pod '+(p.st==='starting'?'starting':'')+(p.age===0?' new':'')+'" style="--vc:var(--c1)"><b>'+(p.st==='ready'?'Ready':'Starting')+'</b>cpu '+Math.round(u)+'%<div class="bar"><i style="width:'+u+'%"></i></div></div>';}).join('');
    var over=ready&&load>ready*CAP,w=$('hp-warn');
    if(over||(!ready&&load>0)){w.hidden=false;w.innerHTML='<b>Overload:</b> load ('+load+' rps) Pods ki capacity ('+ready*CAP+' rps) se zyada hai. Real mein latency badhti, requests fail hoti. HPA reaction mein ~15s + Pod start hone ka time lagta hai.';}else w.hidden=true;
    $('hp-ev').innerHTML=st.ev.join('<br>')||'HPA events yahan aayenge';
    var tg=+$('hp-target').value;
    K.drawChart($('hp-c1'),{series:[{data:st.load,color:'var(--info)',fill:true}],ymax:600,n:80,h:150,ticks:3});
    K.drawChart($('hp-c2'),{series:[{data:st.util,color:'var(--accent)',fill:true}],ymax:300,n:80,h:170,unit:'%',hlines:[{y:tg,label:'target '+tg+'%',color:'var(--ok)'}]});
    K.drawChart($('hp-c3'),{series:[{data:st.des,color:'var(--c3)',step:true,dash:true},{data:st.rep,color:'var(--ok)',step:true,fill:true}],ymax:Math.max(10,+$('hp-max').value+1),n:80,h:170,xlabel:'1 tick = 15s',hlines:[{y:+$('hp-max').value,label:'max',color:'var(--bad)'}]});
    $('hp-leg').innerHTML=legend([['asli replicas','var(--ok)'],['HPA ki desired recommendation','var(--c3)']]);
  }
  function startT(){stopT();timer=setInterval(tick,+$('hp-speed').value);}
  function stopT(){clearInterval(timer);timer=null;}
  $('hp-load').addEventListener('input',function(e){$('hp-loadv').textContent=e.target.value;});
  $('hp-spike').addEventListener('click',function(){$('hp-load').value=450;$('hp-loadv').textContent=450;});
  $('hp-calm').addEventListener('click',function(){$('hp-load').value=30;$('hp-loadv').textContent=30;});
  $('hp-norm').addEventListener('click',function(){$('hp-load').value=120;$('hp-loadv').textContent=120;});
  $('hp-speed').addEventListener('change',function(){if(timer)startT();});
  $('hp-reset').addEventListener('click',reset);
  reset();
  K.registerSim('autoscale',{start:startT,stop:stopT});
}

initHPA();
})();
