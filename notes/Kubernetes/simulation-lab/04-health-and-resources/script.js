(function(){
'use strict';
var K=window.K,S=K.S,esc=K.esc;
function $(id){return document.getElementById(id);}
function opt(arr,sel){return arr.map(function(v){var val=Array.isArray(v)?v[0]:v,lab=Array.isArray(v)?v[1]:v;return '<option value="'+val+'"'+(String(val)===String(sel)?' selected':'')+'>'+lab+'</option>';}).join('');}
function kv(rows){return rows.map(function(r){return '<span>'+r[0]+'</span><span>'+r[1]+'</span>';}).join('');}
function legend(items){return items.map(function(i){return '<span><i style="background:'+i[1]+'"></i>'+i[0]+'</span>';}).join('');}

/* ================= PROBES ================= */
function initProbes(){
  var root=$('prb-root');if(!root)return;
  root.innerHTML='<div class="sim">'+
  '<div class="ctrl"><b>App ki halat:</b> <button class="btn" data-m="healthy" aria-pressed="true">Healthy</button><button class="btn" data-m="hang">Deadlock (app atak gayi)</button><button class="btn" data-m="dep">Database down</button></div>'+
  '<div class="ctrl"><label class="sel"><input type="checkbox" id="pr-slow"> Slow-start app (boot 40s)</label>'+
  '<label class="sel"><input type="checkbox" id="pr-sp"> startupProbe lagao (period 2s, failureThreshold 30)</label></div>'+
  '<div class="ctrl"><label class="sel">initialDelaySeconds <select id="pr-delay">'+opt([0,5,15,45],5)+'</select></label>'+
  '<label class="sel">periodSeconds <select id="pr-period">'+opt([2,5,10],5)+'</select></label>'+
  '<label class="sel">failureThreshold <select id="pr-thr">'+opt([1,3,5],3)+'</select></label>'+
  '<label class="sel">Speed <select id="pr-speed">'+opt([[600,'Slow'],[250,'Normal'],[80,'Fast']],250)+'</select></label>'+
  '<button class="btn ghost" id="pr-reset">Restart sim</button></div>'+
  '<div class="ctrl"><span class="sel">Taiyar experiment:</span><button class="btn ghost" data-p="loop">1. Slow app, bina startupProbe</button><button class="btn ghost" data-p="fix">2. Slow app + startupProbe</button><button class="btn ghost" data-p="dep">3. Database down</button><button class="btn ghost" data-p="hang">4. Deadlock</button></div>'+
  '<div class="svgwrap"><svg id="pr-svg"></svg></div>'+
  '<div class="banner" id="pr-ban" hidden></div>'+
  '<div class="sim-grid" style="margin-top:12px"><div class="kv" id="pr-kv"></div><pre class="term" id="pr-ev"></pre></div></div>';
  var st,timer=null,W=96;
  function boot(){return $('pr-slow').checked?40:4;}
  function pad(t){return ('    '+t).slice(-5)+'s';}
  function log(m){st.ev.unshift(pad(st.t)+'  '+m);st.ev=st.ev.slice(0,13);}
  function reset(){st={t:0,mode:st?st.mode:'healthy',c:'running',start:0,restarts:0,until:0,sdone:!$('pr-sp').checked,sfail:0,lf:0,rf:0,ready:false,hist:[],ev:[]};log('Started container app');render();}
  function kill(reason){st.restarts++;st.ready=false;st.c='waiting';var d=Math.min(300,10*Math.pow(2,st.restarts-1));st.until=st.t+d;log('Killing: '+reason+' -> container restart hoga');log('Back-off '+d+'s restarting failed container (CrashLoopBackOff)');}
  function tick(){
    st.t++;var rec={s:null,l:null,r:null,boot:false};
    if(st.c==='waiting'&&st.t>=st.until){st.c='running';st.start=st.t;st.sdone=!$('pr-sp').checked;st.sfail=0;st.lf=0;st.rf=0;
      if(st.mode==='hang'){st.mode='healthy';setMode();log('Naye process mein deadlock nahi: restart ne theek kiya');}
      log('Started container app (RESTARTS='+st.restarts+')');}
    if(st.c==='running'){
      var age=st.t-st.start,booted=age>=boot(),P=+$('pr-period').value,thr=+$('pr-thr').value,D=+$('pr-delay').value;
      rec.boot=!booted;
      var lok=booted&&st.mode!=='hang',rok=booted&&st.mode==='healthy';
      if(!st.sdone){
        if(age>0&&age%2===0){
          if(booted){st.sdone=true;rec.s='ok';log('startupProbe pass: ab liveness + readiness shuru');}
          else{st.sfail++;rec.s='fail';if(st.sfail>=30)kill('startupProbe 30 baar fail');}
        }
      }else if(age>=D&&(age-D)%P===0){
        rec.l=lok?'ok':'fail';rec.r=rok?'ok':'fail';
        if(rok){if(!st.ready)log('Readiness pass: Pod Ready, endpoints mein add');st.ready=true;st.rf=0;}
        else{st.rf++;if(st.rf===1)log('Warning Unhealthy: Readiness probe failed'+(booted?'':' (app abhi boot ho rahi)'));
          if(st.ready&&st.rf>=thr){st.ready=false;log('Readiness '+thr+'x fail: endpoints se hataya (restart NAHI)');}}
        if(lok)st.lf=0;else{st.lf++;log('Warning Unhealthy: Liveness probe failed ('+st.lf+'/'+thr+')');if(st.lf>=thr)kill('Liveness '+thr+'x fail');}
      }
    }
    rec.ready=st.ready;rec.c=st.c;st.hist.push(rec);if(st.hist.length>W)st.hist.shift();
    render();
  }
  function render(){
    var svg=$('pr-svg'),rows=[['startupProbe','s'],['livenessProbe','l'],['readinessProbe','r'],['Ready? (traffic)','ready'],['Container','c']],cw=8,x0=136,rh=30,H=rows.length*rh+34;
    svg.setAttribute('viewBox','0 0 '+(x0+W*cw+10)+' '+H);svg.style.minWidth='760px';svg.innerHTML='';
    rows.forEach(function(r,i){var y=8+i*rh;var t=S('text',{x:8,y:y+19,'class':'ch-lbl',style:'font-size:12px'},svg);t.textContent=r[0];
      S('rect',{x:x0,y:y+4,width:W*cw,height:rh-8,fill:'var(--panel2)',rx:3},svg);
      st.hist.forEach(function(h,j){var v=h[r[1]],x=x0+j*cw,col=null,full=r[1]==='ready'||r[1]==='c';
        if(r[1]==='ready')col=h.ready?'var(--ok)':'color-mix(in srgb,var(--bad) 30%,transparent)';
        else if(r[1]==='c')col=h.c==='waiting'?'var(--bad)':(h.boot?'var(--warn)':'var(--ok)');
        else if(v)col=v==='ok'?'var(--ok)':'var(--bad)';
        if(col)S('rect',{x:x+1,y:y+(full?4:7),width:cw-2,height:full?rh-8:rh-14,fill:col,rx:2},svg);});
    });
    var a=S('text',{x:x0+W*cw,y:H-6,'class':'ch-lbl','text-anchor':'end'},svg);a.textContent='1 khaana = 1 second  |  sim time '+st.t+'s  ->';
    var b=S('text',{x:x0,y:H-6,'class':'ch-lbl'},svg);b.textContent='hara = pass / chal raha, laal = fail / backoff, peela = app boot ho rahi';
    var age=st.c==='running'?st.t-st.start:0,thr=$('pr-thr').value;
    var cs=st.c==='running'?(age<boot()?'Running (app boot: '+age+'/'+boot()+'s)':'Running'):'Waiting: CrashLoopBackOff ('+(st.until-st.t)+'s baad try)';
    $('pr-kv').innerHTML=kv([['Container',cs],['App',{healthy:'Healthy',hang:'Deadlock (process zinda, jawab nahi)',dep:'Healthy par DB down'}[st.mode]],['RESTARTS',st.restarts],['READY',st.ready?'1/1: traffic aa raha':'0/1: traffic band'],['startupProbe',$('pr-sp').checked?(st.sdone?'pass ho chuka':'chal raha ('+st.sfail+'/30 fail)'):'nahi lagaya'],['Liveness fail streak',st.lf+' / '+thr],['Readiness fail streak',st.rf+' / '+thr],['Liveness budget','initialDelay '+$('pr-delay').value+'s + period '+$('pr-period').value+'s x '+thr+' = ~'+(+$('pr-delay').value+$('pr-period').value*thr)+'s']]);
    var status=st.c==='waiting'?'CrashLoopBackOff':'Running';
    $('pr-ev').textContent='$ kubectl get pod app\nNAME   READY   STATUS             RESTARTS\napp    '+(st.ready?'1/1':'0/1')+'     '+(status+'                 ').slice(0,18)+' '+st.restarts+'\n\n$ kubectl describe pod app   # Events (naya upar)\n'+st.ev.join('\n');
    var ban=$('pr-ban'),slowLoop=$('pr-slow').checked&&!$('pr-sp').checked&&st.restarts>=1;
    if(slowLoop){ban.hidden=false;ban.className='banner';ban.innerHTML='<b>Death loop!</b> App ko boot hone mein 40s chahiye, par liveness ~'+(+$('pr-delay').value+$('pr-period').value*thr)+'s mein hi maar deti hai. App kabhi start hi nahi hogi. Hal: <b>startupProbe</b> lagao (experiment 2), ya initialDelaySeconds 45 karo.';}
    else if(st.mode==='dep'){ban.hidden=false;ban.className='banner good';ban.innerHTML='<b>Sahi behaviour:</b> liveness pass (process theek hai), readiness fail. Pod traffic se hata, par <b>restart nahi hua</b>. DB wapas aate hi Ready. Agar liveness bhi DB check karti, to sab Pods ek saath restart hote rehte (cascading failure).';}
    else if(st.mode==='hang'){ban.hidden=false;ban.className='banner';ban.innerHTML='<b>Deadlock:</b> process zinda hai par jawab nahi deta. Bina liveness probe ke yeh Pod hamesha "Running" dikhta aur kuch kaam nahi karta. Liveness '+thr+' baar fail hogi, phir kubelet restart karega.';}
    else ban.hidden=true;
  }
  function setMode(){root.querySelectorAll('[data-m]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.m===st.mode?'true':'false');});}
  root.querySelectorAll('[data-m]').forEach(function(b){b.addEventListener('click',function(){st.mode=b.dataset.m;setMode();log('App ki halat: '+b.textContent);render();});});
  root.querySelectorAll('[data-p]').forEach(function(b){b.addEventListener('click',function(){
    var p=b.dataset.p;$('pr-delay').value='5';$('pr-period').value='5';$('pr-thr').value='3';
    $('pr-slow').checked=(p==='loop'||p==='fix');$('pr-sp').checked=(p==='fix');
    st.mode=p==='dep'?'dep':'healthy';reset();setMode();
    if(p==='hang'){for(var i=0;i<12;i++)tick();st.mode='hang';setMode();log('App deadlock mein chali gayi');render();}
    if(p==='dep'){st.mode='healthy';for(var j=0;j<12;j++)tick();st.mode='dep';setMode();log('Database band ho gaya');render();}
  });});
  $('pr-reset').addEventListener('click',reset);
  $('pr-speed').addEventListener('change',function(){if(timer)start();});
  function start(){stop();timer=setInterval(tick,+$('pr-speed').value);}
  function stop(){clearInterval(timer);timer=null;}
  reset();
  K.registerSim('health',{start:start,stop:stop});
}

/* ================= RESOURCES ================= */
function initRes(){
  var root=$('res-root');if(!root)return;
  var NODE_CPU=2000,OTHER_CPU_USE=600,OTHER_CPU_REQ=600,NODE_MEM=2048,OTHER_MEM=900,EVICT_AT=1948;
  root.innerHTML='<div class="sim">'+
  '<div class="ctrl"><label class="sel">CPU request <select id="rs-cr">'+opt([[0,'nahi'],250,500,1000,1600],250)+'</select> m</label>'+
  '<label class="sel">CPU limit <select id="rs-cl">'+opt([[0,'nahi'],500,1000,2000],500)+'</select> m</label>'+
  '<label class="sel">Memory request <select id="rs-mr">'+opt([[0,'nahi'],128,256,512],256)+'</select> Mi</label>'+
  '<label class="sel">Memory limit <select id="rs-ml">'+opt([[0,'nahi'],256,512,1024],512)+'</select> Mi</label></div>'+
  '<div class="ctrl"><label class="sel">App ki CPU maang <input type="range" id="rs-cpu" min="0" max="2500" step="50" value="300"><b id="rs-cpuv">300</b>m</label>'+
  '<label class="sel">App ki memory <input type="range" id="rs-mem" min="50" max="1400" step="10" value="200"><b id="rs-memv">200</b>Mi</label>'+
  '<label class="sel"><input type="checkbox" id="rs-leak"> Memory leak</label>'+
  '<button class="btn ghost" id="rs-reset">Reset</button></div>'+
  '<div class="ctrl"><span class="sel">Experiment:</span><button class="btn ghost" data-x="thr">CPU limit se zyada maango</button><button class="btn ghost" data-x="oom">Memory leak (limit ke saath)</button><button class="btn ghost" data-x="evict">Leak bina limit (node pressure)</button><button class="btn ghost" data-x="pend">Badi request (Pending)</button></div>'+
  '<div class="box"><div class="tt" id="rs-head"></div><div class="meta" id="rs-qos"></div></div>'+
  '<div class="banner" id="rs-ban" hidden></div>'+
  '<div class="chartbox"><h4>CPU (millicores): maang vs mila</h4><svg id="rs-c1"></svg><div class="legend" id="rs-l1"></div></div>'+
  '<div class="chartbox"><h4>Memory (Mi)</h4><svg id="rs-c2"></svg><div class="legend" id="rs-l2"></div></div>'+
  '<div class="sim-grid"><div class="kv" id="rs-kv"></div><pre class="term" id="rs-ev"></pre></div>'+
  '<p class="mcap" style="margin-top:8px">Node: 2 CPU (2000m), 2048Mi memory. Doosre Pods 600m CPU aur 900Mi memory pehle se le rahe hain. Eviction tab jab node par 100Mi se kam memory bache.</p></div>';
  var st,timer=null;
  function reset(){st={mem:60,leak:0,restarts:0,state:'run',cd:0,dem:[],used:[],memH:[],ev:[],tick:0};log('Pod chalu');render();}
  function log(m){st.ev.unshift('t'+st.tick+'  '+m);st.ev=st.ev.slice(0,9);}
  function cfg(){var cr=+$('rs-cr').value,cl=+$('rs-cl').value,mr=+$('rs-mr').value,ml=+$('rs-ml').value;
    var ecr=cr||cl,emr=mr||ml,q;
    if(!cr&&!cl&&!mr&&!ml)q='BestEffort';else if(cl&&ml&&ecr===cl&&emr===ml)q='Guaranteed';else q='Burstable';
    var bad=(cl&&cr>cl)||(ml&&mr>ml);
    var pend=ecr>NODE_CPU-OTHER_CPU_REQ||emr>NODE_MEM-OTHER_MEM;
    return {cr:cr,cl:cl,mr:mr,ml:ml,ecr:ecr,emr:emr,q:q,bad:bad,pend:pend};}
  function tick(){
    st.tick++;var c=cfg(),dem=+$('rs-cpu').value,used=0;
    if(c.bad||c.pend){st.state=c.bad?'invalid':'pending';}
    else if(st.state==='invalid'||st.state==='pending'){st.state='run';st.mem=60;st.leak=0;log('Pod schedule hua, chalu');}
    if(st.state==='evicted'){st.cd--;if(st.cd<=0){st.state='run';st.mem=60;st.leak=0;log('Deployment ne naya Pod banaya (doosra naam)');}}
    if(st.state==='run'){
      var cap=c.cl||(NODE_CPU-OTHER_CPU_USE);used=Math.min(dem,cap);
      if($('rs-leak').checked)st.leak+=35;
      var tgt=+$('rs-mem').value+st.leak;st.mem+=(tgt-st.mem)*0.5;
      if(c.ml&&st.mem>c.ml){st.restarts++;log('OOMKilled: memory '+Math.round(st.mem)+'Mi > limit '+c.ml+'Mi (exit 137), container restart');st.mem=60;st.leak=0;}
      else if(st.mem+OTHER_MEM>EVICT_AT){
        log('Node MemoryPressure! kubelet ne Pod evict kiya ('+c.q+', request se '+Math.round(st.mem-(c.emr||0))+'Mi zyada use)');
        st.state='evicted';st.cd=4;st.mem=0;}
    }
    st.dem.push(st.state==='run'?dem:0);st.used.push(used);st.memH.push(st.state==='run'?st.mem:0);
    ['dem','used','memH'].forEach(function(k){if(st[k].length>70)st[k].shift();});
    render();
  }
  function render(){
    var c=cfg(),dem=+$('rs-cpu').value,lastU=st.used.length?st.used[st.used.length-1]:0,thr=dem>0&&st.state==='run'?Math.max(0,(dem-lastU)/dem):0;
    $('rs-head').textContent='Pod app  |  state: '+{run:'Running',evicted:'Evicted (naya Pod aa raha)',pending:'Pending',invalid:'Invalid spec'}[st.state]+'  |  restarts: '+st.restarts;
    $('rs-qos').innerHTML='QoS class: <b>'+c.q+'</b> &middot; '+({Guaranteed:'requests = limits (CPU+memory). Sabse aakhri mein evict.',Burstable:'kuch set hai par barabar nahi. Beech mein.',BestEffort:'kuch set nahi. Pressure par SABSE PEHLE evict.'}[c.q])+(!c.cr&&c.cl?' &middot; CPU request khali thi, isliye request = limit ('+c.cl+'m) maani gayi.':'')+(!c.mr&&c.ml?' &middot; Memory request = limit ('+c.ml+'Mi).':'');
    var ban=$('rs-ban'),m='';
    if(st.state==='invalid')m='<b>API server reject karega:</b> request limit se badi nahi ho sakti.';
    else if(st.state==='pending')m='<b>Pending:</b> node par itni <i>request</i> ki jagah nahi (free: '+(NODE_CPU-OTHER_CPU_REQ)+'m CPU, '+(NODE_MEM-OTHER_MEM)+'Mi memory). Scheduler sirf requests dekhta hai, asli use nahi. <code>0/1 nodes are available: Insufficient cpu</code>';
    else if(thr>0.05)m='<b>CPU throttling '+Math.round(thr*100)+'%:</b> app '+dem+'m maang rahi, mil raha '+lastU+'m. Pod maara nahi jata, bas <b>dheema</b> chalta hai (latency ~'+(1/(1-thr)).toFixed(1)+'x). CPU "compressible" hai.';
    else if(st.state==='evicted')m='<b>Evicted:</b> memory limit nahi thi, Pod badhta gaya aur poori node ki memory khatam karne laga. kubelet ne node bachane ke liye Pod nikal diya (BestEffort/Burstable pehle).';
    if(m){ban.hidden=false;ban.className='banner';ban.innerHTML=m;}else ban.hidden=true;
    var h1=[];if(c.ecr)h1.push({y:c.ecr,label:'request '+c.ecr+'m (guarantee)',color:'var(--ok)'});if(c.cl)h1.push({y:c.cl,label:'limit '+c.cl+'m (yahan throttle)',color:'var(--bad)'});
    K.drawChart($('rs-c1'),{series:[{data:st.used,color:'var(--accent)',fill:true},{data:st.dem,color:'var(--ink)',dash:true}],ymax:2500,n:70,h:180,hlines:h1,xlabel:'1 tick = 1s'});
    $('rs-l1').innerHTML=legend([['app ko jitna CPU mila','var(--accent)'],['app jitna maang rahi','var(--ink)']]);
    var h2=[];if(c.emr)h2.push({y:c.emr,label:'request '+c.emr+'Mi',color:'var(--ok)'});if(c.ml)h2.push({y:c.ml,label:'limit '+c.ml+'Mi (OOMKill)',color:'var(--bad)'});h2.push({y:EVICT_AT-OTHER_MEM,label:'node pressure (eviction)',color:'var(--warn)'});
    K.drawChart($('rs-c2'),{series:[{data:st.memH,color:'var(--c3)',fill:true}],ymax:1400,n:70,h:180,hlines:h2});
    $('rs-l2').innerHTML=legend([['container memory use','var(--c3)']]);
    $('rs-kv').innerHTML=kv([['CPU maang / mila',dem+'m / '+lastU+'m'],['Memory',Math.round(st.memH.length?st.memH[st.memH.length-1]:0)+'Mi'],['CPU limit par','throttle (cgroup cpu.max)'],['Memory limit par','OOMKilled (cgroup memory.max)'],['Scheduler dekhta hai','sirf requests: '+(c.ecr||0)+'m, '+(c.emr||0)+'Mi']]);
    $('rs-ev').textContent='# Events\n'+st.ev.join('\n')+'\n\n$ kubectl top pod app\nNAME  CPU(cores)  MEMORY(bytes)\napp   '+lastU+'m'+'        '+Math.round(st.memH.length?st.memH[st.memH.length-1]:0)+'Mi';
  }
  function setv(){$('rs-cpuv').textContent=$('rs-cpu').value;$('rs-memv').textContent=$('rs-mem').value;}
  ['rs-cpu','rs-mem'].forEach(function(id){$(id).addEventListener('input',setv);});
  ['rs-cr','rs-cl','rs-mr','rs-ml'].forEach(function(id){$(id).addEventListener('change',render);});
  root.querySelectorAll('[data-x]').forEach(function(b){b.addEventListener('click',function(){
    var x=b.dataset.x;$('rs-leak').checked=false;
    if(x==='thr'){$('rs-cr').value='250';$('rs-cl').value='500';$('rs-cpu').value='1200';$('rs-mem').value='200';}
    if(x==='oom'){$('rs-ml').value='512';$('rs-mr').value='256';$('rs-cpu').value='300';$('rs-mem').value='200';$('rs-leak').checked=true;}
    if(x==='evict'){$('rs-ml').value='0';$('rs-mr').value='0';$('rs-cr').value='0';$('rs-cl').value='0';$('rs-cpu').value='300';$('rs-mem').value='200';$('rs-leak').checked=true;}
    if(x==='pend'){$('rs-cr').value='1600';$('rs-cl').value='2000';$('rs-mr').value='512';$('rs-ml').value='1024';$('rs-cpu').value='300';}
    setv();reset();
  });});
  $('rs-reset').addEventListener('click',reset);
  function start(){stop();timer=setInterval(tick,450);}
  function stop(){clearInterval(timer);timer=null;}
  reset();
  K.registerSim('health',{start:start,stop:stop});
}

initProbes();initRes();
})();
