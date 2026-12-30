(function(){
'use strict';
var K=window.K,S=K.S,esc=K.esc;
function $(id){return document.getElementById(id);}
function rnd(n,set){var s='',a=set||'bcdfghjklmnpqrstvwxz2456789';for(var i=0;i<n;i++)s+=a[Math.floor(Math.random()*a.length)];return s;}
function pick(a){return a[Math.floor(Math.random()*a.length)];}
function colorVar(i){return 'var(--c'+(i%8)+')';}
function legend(items){return items.map(function(i){return '<span><i style="background:'+i[1]+(i[2]?';opacity:.7':'')+'"></i>'+i[0]+'</span>';}).join('');}

/* ================= DEPLOYMENT ================= */
function initDeploy(){
  var root=$('dep-root');if(!root)return;
  root.innerHTML=
  '<div class="sim">'+
  '<div class="ctrl">'+
   '<label class="sel">Replicas <input type="range" id="dep-n" min="0" max="10" value="4" aria-label="replicas"><b id="dep-nv">4</b></label>'+
   '<label class="sel">maxSurge <select id="dep-surge"><option>25%</option><option>1</option><option>50%</option><option>0</option></select></label>'+
   '<label class="sel">maxUnavailable <select id="dep-unav"><option>25%</option><option>0</option><option>1</option><option>50%</option></select></label>'+
   '<label class="sel">Speed <select id="dep-speed"><option value="1500">Slow</option><option value="900" selected>Normal</option><option value="450">Fast</option></select></label>'+
  '</div>'+
  '<div class="ctrl">'+
   '<button class="btn primary" id="dep-v">Naya version deploy karo</button>'+
   '<button class="btn warn" id="dep-bad">Kharab image deploy karo</button>'+
   '<button class="btn" id="dep-undo">Rollback (rollout undo)</button>'+
   '<button class="btn" id="dep-kill">Ek Pod maaro</button>'+
   '<button class="btn" id="dep-kill3">Node crash (3 Pods)</button>'+
   '<button class="btn ghost" id="dep-reset">Reset</button>'+
  '</div>'+
  '<div class="sim-grid"><div>'+
   '<div class="box"><div class="tt">Deployment: web</div><div class="meta" id="dep-meta"></div></div>'+
   '<div class="rs-row" id="dep-rs"></div>'+
   '<div class="pods" id="dep-pods"></div>'+
   '<div class="banner" id="dep-banner" hidden></div>'+
  '</div><pre class="term" id="dep-term"></pre></div>'+
  '<div class="chartbox"><h4>Pods vs time (1 tick = 1 reconcile)</h4><svg id="dep-chart"></svg><div class="legend" id="dep-legend"></div></div>'+
  '<div class="evlog" id="dep-ev"></div></div>';

  var st,timer=null,maxVer=1;
  function pct(v,N,up){if(String(v).indexOf('%')>0){var x=parseFloat(v)/100*N;return up?Math.ceil(x):Math.floor(x);}return +v;}
  function name(p){return 'web-'+st.hash[p.ver]+'-'+p.id;}
  function ev(m){st.ev.unshift('<b>t'+st.tick+'</b> '+m);st.ev=st.ev.slice(0,8);}
  function reset(){
    maxVer=1;st={n:4,tick:0,ver:1,hist:[1],bad:{},hash:{1:rnd(9)},pods:[],ev:[],ser:{o:[],n:[],t:[]},since:0,warned:false};
    $('dep-n').value=4;$('dep-nv').textContent='4';
    for(var i=0;i<4;i++)st.pods.push({ver:1,st:'ready',age:9,id:rnd(5)});
    ev('Deployment web bana, 4/4 Ready (v1)');render();
  }
  function add(ver){st.pods.push({ver:ver,st:'starting',age:0,id:rnd(5)});}
  function term(p){p.st='term';p.age=0;}
  function live(){return st.pods.filter(function(p){return p.st!=='term';});}
  function reconcile(){
    var N=st.n,tgt=st.ver,surge=pct($('dep-surge').value,N,true),unav=pct($('dep-unav').value,N,false);
    if(surge===0&&unav===0)unav=1;
    var all=live(),nw=all.filter(function(p){return p.ver===tgt;}),old=all.filter(function(p){return p.ver!==tgt;});
    function cnt(v){return live().filter(function(p){return p.ver===v;}).length;}
    if(!old.length){
      if(nw.length<N){var d=N-nw.length;for(var i=0;i<d;i++)add(tgt);ev('Created '+d+' pod(s); ReplicaSet web-'+st.hash[tgt]+' -> '+cnt(tgt));}
      else if(nw.length>N){var ex=nw.slice().sort(function(a,b){return (a.st==='ready')-(b.st==='ready');}).slice(0,nw.length-N);ex.forEach(term);ev('Scaled down web-'+st.hash[tgt]+' to '+N);}
      return;
    }
    var up=Math.min(N+surge-all.length,N-nw.length);
    if(up>0){for(var j=0;j<up;j++)add(tgt);ev('Scaled up replica set web-'+st.hash[tgt]+' to '+cnt(tgt));}
    var a2=live(),n2=a2.filter(function(p){return p.ver===tgt;}),o2=a2.filter(function(p){return p.ver!==tgt;});
    if(n2.length>N){n2.slice(0,n2.length-N).forEach(term);}
    var newUn=n2.filter(function(p){return p.st!=='ready';}).length,minAvail=N-unav;
    var bad=o2.filter(function(p){return p.st!=='ready';});bad.forEach(term);
    var afterBad=live().length,readyOld=o2.filter(function(p){return p.st==='ready';});
    var canDown=afterBad-minAvail-newUn;
    if(canDown>0&&readyOld.length){
      var k=Math.min(canDown,readyOld.length);
      readyOld.slice(0,k).forEach(term);
      var byVer={};readyOld.slice(0,k).forEach(function(p){byVer[p.ver]=1;});
      Object.keys(byVer).forEach(function(v){ev('Scaled down replica set web-'+st.hash[v]+' to '+cnt(v));});
    }
  }
  function tick(){
    st.tick++;
    st.pods.forEach(function(p){
      p.age++;
      if(p.st==='starting'&&p.age>=2)p.st=st.bad[p.ver]?'failing':'ready';
    });
    st.pods=st.pods.filter(function(p){return !(p.st==='term'&&p.age>=2);});
    reconcile();
    var tgt=st.ver,l=live();
    st.ser.o.push(l.filter(function(p){return p.st==='ready'&&p.ver!==tgt;}).length);
    st.ser.n.push(l.filter(function(p){return p.st==='ready'&&p.ver===tgt;}).length);
    st.ser.t.push(l.length);
    ['o','n','t'].forEach(function(k){if(st.ser[k].length>60)st.ser[k].shift();});
    if(st.bad[tgt]){st.since++;if(st.since===12&&!st.warned){st.warned=true;ev('<b>ProgressDeadlineExceeded</b>: rollout atka (real mein 600s ke baad)');}}
    render();
  }
  function render(){
    var N=st.n,tgt=st.ver,l=live(),surge=pct($('dep-surge').value,N,true),unav=pct($('dep-unav').value,N,false);
    if(surge===0&&unav===0){unav=1;}
    var ready=l.filter(function(p){return p.st==='ready';}).length,upd=l.filter(function(p){return p.ver===tgt;}).length,oldN=l.length-upd;
    $('dep-meta').innerHTML='replicas: <b>'+N+'</b> &middot; strategy: RollingUpdate &middot; maxSurge: '+$('dep-surge').value+' (= '+surge+' pod) &middot; maxUnavailable: '+(surge===0&&pct($('dep-unav').value,N,false)===0?'0 -> 1 (dono 0 nahi ho sakte)':$('dep-unav').value+' (= '+unav+' pod)')+' &middot; revision: '+st.hist.length+' (image v'+tgt+')';
    var vs={};st.pods.forEach(function(p){vs[p.ver]=1;});vs[tgt]=1;
    $('dep-rs').innerHTML=Object.keys(vs).map(Number).sort(function(a,b){return a-b;}).map(function(v){
      var lv=l.filter(function(p){return p.ver===v;}),rd=lv.filter(function(p){return p.st==='ready';}).length;
      return '<span class="rs'+(v===tgt?' active':'')+'" style="--vc:'+colorVar(v-1)+'">ReplicaSet web-'+st.hash[v]+' (v'+v+') &middot; pods '+lv.length+' &middot; ready '+rd+(st.bad[v]?' &middot; BAD':'')+'</span>';
    }).join('');
    $('dep-pods').innerHTML=st.pods.slice().sort(function(a,b){return a.ver-b.ver;}).map(function(p){
      var s={ready:'Running 1/1',starting:'ContainerCreating',failing:'ImagePullBackOff',term:'Terminating'}[p.st];
      return '<div class="pod '+p.st+(p.age===0?' new':'')+'" style="--vc:'+colorVar(p.ver-1)+'"><b>'+p.id+'</b>v'+p.ver+' &middot; '+s+'</div>';
    }).join('')||'<span class="evlog">Koi Pod nahi (replicas 0)</span>';
    var msg;
    if(upd<N)msg='Waiting for deployment "web" rollout to finish: '+upd+' out of '+N+' new replicas have been updated...';
    else if(oldN>0)msg='Waiting for deployment "web" rollout to finish: '+oldN+' old replicas are pending termination...';
    else if(ready<upd)msg='Waiting for deployment "web" rollout to finish: '+ready+' of '+upd+' updated replicas are available...';
    else msg='deployment "web" successfully rolled out';
    var newReady=l.filter(function(p){return p.ver===tgt&&p.st==='ready';}).length;
    $('dep-term').textContent='$ kubectl get deploy web\nNAME   READY   UP-TO-DATE   AVAILABLE\nweb    '+ready+'/'+N+'    '+upd+'            '+ready+'\n\n$ kubectl rollout status deploy/web\n'+msg+'\n\n$ kubectl get pods\n'+st.pods.map(function(p){return name(p).padEnd(22)+({ready:'1/1  Running',starting:'0/1  ContainerCreating',failing:'0/1  ImagePullBackOff',term:'1/1  Terminating'}[p.st]);}).join('\n');
    var b=$('dep-banner');
    if(st.warned&&st.bad[tgt]){b.hidden=false;b.className='banner';b.innerHTML='<b>Rollout atak gaya.</b> Naye Pods ImagePullBackOff mein hain, lekin <b>purane '+ready+' Pods abhi bhi traffic sambhal rahe hain</b>. Yehi rolling update ka bachav hai (maxUnavailable ki wajah se purane Pods tab tak nahi hatte jab tak naye Ready na hon). Hal: <code>kubectl rollout undo deploy/web</code>, jo upar ka Rollback button karta hai.';}
    else if(msg.indexOf('success')>0&&st.tick>1&&st.hist.length>1){b.hidden=false;b.className='banner good';b.innerHTML='Rollout poora: sab '+N+' Pods naye version ke aur Ready.';}
    else b.hidden=true;
    $('dep-ev').innerHTML=st.ev.join('<br>')||'Events yahan dikhenge';
    K.drawChart($('dep-chart'),{series:[
      {data:st.ser.o,color:'var(--c7)',step:true,fill:true},{data:st.ser.n,color:'var(--accent)',step:true,fill:true},{data:st.ser.t,color:'var(--ink)',step:true,dash:true}],
      ymax:Math.max(8,N+Math.max(2,surge)+1),n:60,hlines:[{y:Math.max(0,N-unav),label:'minAvailable = '+Math.max(0,N-unav),color:'var(--warn)'},{y:N+surge,label:'max total = '+(N+surge),color:'var(--info)'}],xlabel:'time (ticks)'});
    $('dep-legend').innerHTML=legend([['purane Ready pods','var(--c7)'],['naye Ready pods','var(--accent)'],['total pods (non-terminating)','var(--ink)']]);
  }
  function startT(){stopT();timer=setInterval(tick,+$('dep-speed').value);}
  function stopT(){clearInterval(timer);timer=null;}
  $('dep-n').addEventListener('input',function(e){st.n=+e.target.value;$('dep-nv').textContent=st.n;ev('kubectl scale deploy web --replicas='+st.n);render();});
  $('dep-speed').addEventListener('change',function(){if(timer)startT();});
  $('dep-surge').addEventListener('change',render);$('dep-unav').addEventListener('change',render);
  function deploy(bad){maxVer++;st.hash[maxVer]=rnd(9);if(bad)st.bad[maxVer]=1;st.ver=maxVer;st.hist.push(maxVer);st.since=0;st.warned=false;ev('Image badli: web:v'+maxVer+(bad?' (galat tag!)':'')+' -> naya ReplicaSet web-'+st.hash[maxVer]);render();}
  $('dep-v').addEventListener('click',function(){deploy(false);});
  $('dep-bad').addEventListener('click',function(){deploy(true);});
  $('dep-undo').addEventListener('click',function(){
    if(st.hist.length<2){ev('Koi purani revision nahi hai');render();return;}
    st.hist.pop();st.ver=st.hist[st.hist.length-1];st.since=0;st.warned=false;ev('rollout undo -> v'+st.ver);render();});
  $('dep-kill').addEventListener('click',function(){var c=live().filter(function(p){return p.st==='ready';});if(!c.length)return;var p=pick(c);term(p);ev('Pod '+name(p)+' maara gaya (kubectl delete pod)');render();});
  $('dep-kill3').addEventListener('click',function(){var c=live().filter(function(p){return p.st==='ready';}).sort(function(){return Math.random()-.5;}).slice(0,3);c.forEach(term);ev('Node crash: '+c.length+' Pods ek saath gaye');render();});
  $('dep-reset').addEventListener('click',reset);
  reset();
  K.registerSim('deployment',{start:startT,stop:stopT});
}

initDeploy();
})();

(function(){
'use strict';
var K=window.K,S=K.S,esc=K.esc;
function $(id){return document.getElementById(id);}
function opt(arr,sel){return arr.map(function(v){var val=Array.isArray(v)?v[0]:v,lab=Array.isArray(v)?v[1]:v;return '<option value="'+val+'"'+(String(val)===String(sel)?' selected':'')+'>'+lab+'</option>';}).join('');}
function kv(rows){return rows.map(function(r){return '<span>'+r[0]+'</span><span>'+r[1]+'</span>';}).join('');}
function legend(items){return items.map(function(i){return '<span><i style="background:'+i[1]+'"></i>'+i[0]+'</span>';}).join('');}

/* ================= LABELS ================= */
function initLabels(){
  var root=$('lbl-root');if(!root)return;
  var PODS=[['web-1',{app:'web',env:'prod',tier:'frontend',version:'v2'}],['web-2',{app:'web',env:'prod',tier:'frontend',version:'v1'}],['web-3',{app:'web',env:'dev',tier:'frontend',version:'v2'}],['api-1',{app:'api',env:'prod',tier:'backend',version:'v1'}],['api-2',{app:'api',env:'dev',tier:'backend'}],['db-0',{app:'db',env:'prod',tier:'database'}],['cache-1',{app:'redis',env:'prod',tier:'backend',team:'payments'}],['report-x',{batch:'nightly',env:'prod'}]];
  var PRE=['app=web','app=web,env=prod','env!=dev','tier in (frontend,backend)','env notin (dev)','team','!version','app=web,version=v2'];
  root.innerHTML='<div class="sim"><label class="sel" for="lb-in" style="display:block;margin-bottom:6px">Label selector likho:</label><input class="lbl-in" id="lb-in" value="app=web,env=prod" spellcheck="false" autocomplete="off">'+
  '<div class="pills" style="margin-top:10px">'+PRE.map(function(p){return '<button data-s="'+esc(p)+'"><code style="background:none">'+esc(p)+'</code></button>';}).join('')+'</div>'+
  '<div id="lb-out" class="callout"></div><div class="pgrid" id="lb-grid"></div></div>';
  function parse(s){
    var parts=[],depth=0,cur='';
    for(var i=0;i<s.length;i++){var ch=s[i];if(ch==='(')depth++;if(ch===')')depth--;if(ch===','&&depth===0){parts.push(cur);cur='';}else cur+=ch;}
    if(cur.trim())parts.push(cur);
    return parts.map(function(p){var m;p=p.trim();if(!p)return null;
      if((m=p.match(/^([\w./-]+)\s+(in|notin)\s*\(([^)]*)\)$/)))return {k:m[1],op:m[2],v:m[3].split(',').map(function(x){return x.trim();}).filter(Boolean)};
      if((m=p.match(/^!\s*([\w./-]+)$/)))return {k:m[1],op:'!exists'};
      if((m=p.match(/^([\w./-]+)\s*(==|!=|=)\s*([\w.-]*)$/)))return {k:m[1],op:m[2]==='!='?'!=':'=',v:m[3]};
      if((m=p.match(/^([\w./-]+)$/)))return {k:m[1],op:'exists'};
      throw new Error('Samajh nahi aaya: "'+p+'"');});
  }
  function test(l,t){var has=Object.prototype.hasOwnProperty.call(l,t.k),v=l[t.k];
    switch(t.op){case '=':return has&&v===t.v;case '!=':return !has||v!==t.v;case 'in':return has&&t.v.indexOf(v)>=0;case 'notin':return !has||t.v.indexOf(v)<0;case 'exists':return has;case '!exists':return !has;}}
  function run(){
    var s=$('lb-in').value,terms;
    try{terms=parse(s).filter(Boolean);}catch(e){$('lb-out').innerHTML='<b class="t">Error</b>'+esc(e.message)+' &middot; Format: <code>key=value</code>, <code>key!=value</code>, <code>key in (a,b)</code>, <code>key notin (a)</code>, <code>key</code>, <code>!key</code>';return;}
    var hit=0;
    $('lb-grid').innerHTML=PODS.map(function(p){var ok=terms.every(function(t){return test(p[1],t);});if(ok)hit++;
      var keys={};terms.forEach(function(t){keys[t.k]=1;});
      return '<div class="pcard '+(ok?'on':'off')+'"><b>'+p[0]+'</b><div>'+Object.keys(p[1]).map(function(k){return '<span class="chip'+(keys[k]?' hit':'')+'">'+k+'='+p[1][k]+'</span>';}).join('')+'</div></div>';}).join('');
    var eqOnly=terms.every(function(t){return t.op==='=';});
    $('lb-out').innerHTML='<b class="t">'+hit+' / '+PODS.length+' Pods match</b><code>kubectl get pods -l \''+esc(s.trim())+'\'</code><br><small>Har term AND se judta hai (sab sach hone chahiye). '+(eqOnly?'Yeh selector Service ke <code>spec.selector</code> mein bhi chal sakta hai.':'Service selector sirf <code>key=value</code> samajhta hai; set-based (in, notin, exists) Deployment/ReplicaSet ke <code>matchExpressions</code> mein chalta hai.')+' Dhyan: <code>!=</code> aur <code>notin</code> un Pods ko bhi match karte hain jinme woh label hai hi nahi.</small>';
  }
  $('lb-in').addEventListener('input',run);
  root.querySelectorAll('[data-s]').forEach(function(b){b.addEventListener('click',function(){$('lb-in').value=b.dataset.s;run();});});
  run();
}

initLabels();
})();
