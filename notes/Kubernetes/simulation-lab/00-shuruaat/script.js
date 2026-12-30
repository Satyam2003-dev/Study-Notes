/* Live Cluster: mission-control canvas. Requests fly as particles: users -> Ingress -> Service -> Pods.
   Controls: traffic, spike, scale, HPA, deploy, kill pod, node crash, chaos monkey. */
(function(){
'use strict';
var K=window.K,host=document.getElementById('cl-root');if(!host)return;
var VC=['#3CC4BC','#ffd23f','#C29BFF','#8AD26B','#FF8FC0'];
var CAP=10; /* ek Pod 10 req/s tak 100% */
host.innerHTML='<div class="mc">'+
 '<div class="mc-top"><div class="mc-title"><span class="dot"></span>LIVE CLUSTER &middot; prod-mumbai-1 &middot; deployment/web</div><div class="mc-hud" id="cl-hud"></div></div>'+
 '<div class="mc-cvwrap"><canvas id="cl-cv" role="img" aria-label="Live cluster: requests users se Ingress, Service aur phir Pods tak udte hue"></canvas></div>'+
 '<div class="mc-ctrl">'+
  '<label for="cl-rps">Traffic <input type="range" id="cl-rps" min="2" max="90" value="16"><span id="cl-rpsv">16</span> req/s</label>'+
  '<button class="mbtn" id="cl-spike">Traffic spike x4</button>'+
  '<button class="mbtn" id="cl-minus">&minus; Pod</button><button class="mbtn" id="cl-plus">+ Pod</button>'+
  '<button class="mbtn" id="cl-hpa" aria-pressed="false">HPA: off</button>'+
  '<button class="mbtn hot" id="cl-deploy">Deploy v2</button>'+
  '<button class="mbtn danger" id="cl-kill">Pod maaro</button>'+
  '<button class="mbtn danger" id="cl-node">Node crash</button>'+
  '<button class="mbtn danger" id="cl-chaos" aria-pressed="false">Chaos monkey: off</button>'+
 '</div><div class="mc-feed" id="cl-feed" aria-live="polite"></div></div>';
var cv=document.getElementById('cl-cv'),ctx=cv.getContext('2d'),W=900,H=520;
var G={ing:{},svc:{},clients:[]};
var CP={api:{l:'kube-apiserver',f:0},etcd:{l:'etcd',f:0},sched:{l:'scheduler',f:0},ctrl:{l:'controller-mgr',f:0}};
var nodes=[],pods=[],reqs=[],parts=[],rings=[],beams=[],feed=[];
var seq=0,ver=1,desired=4,hpa=false,chaos=false,deploying=false,deployErr0=0,pending=0;
var now=0,lastCtrl=0,lastHpa=0,lastChaos=0,lastSec=0,lastHud=0,hpaLow=0,acc=0,spike=0,chaosT=0;
var stats={ok:0,err:0,win:[],hist:[],lat:18,served:0};
var flags={killWait:false,nodeWait:false},ach={};
var running=false,raf=0,lastT=0;

function rid(){var a='bcdfghjklmnpqrstvwxz2456789',s='';for(var i=0;i<5;i++)s+=a[Math.floor(Math.random()*a.length)];return s;}
function ease(k){return k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;}
function clock(){var s=Math.floor(now);return 'T+'+('0'+Math.floor(s/60)).slice(-2)+':'+('0'+s%60).slice(-2);}
function log(m,kind){feed.unshift({t:clock(),m:m,k:kind||''});feed=feed.slice(0,6);
  document.getElementById('cl-feed').innerHTML=feed.map(function(f){return '<div class="fk-'+f.k+'"><span>'+f.t+'</span> '+f.m+'</div>';}).join('');}
function achieve(id,t,s){if(ach[id])return;ach[id]=1;if(K.toast)K.toast(t,s);}
function flash(k){CP[k].f=1;}
function beam(a,b,col){beams.push({a:{x:a.x,y:a.y},b:{x:b.x,y:b.y},life:1,col:col||'#7FA2FF'});}
function ring(x,y,col,max){rings.push({x:x,y:y,r:4,max:max||30,life:1,col:col});}
function boom(x,y,col,n){for(var i=0;i<(n||22);i++){var a=Math.random()*Math.PI*2,v=60+Math.random()*200;parts.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.9+Math.random()*.4,col:col});}}

function initNodes(){nodes=[];for(var i=0;i<4;i++)nodes.push({name:'node-'+(i+1),down:false,downT:0,evicted:false,nr:false,slots:[null,null,null,null,null,null,null,null],sx:[],sy:[],f:0});}
function layout(){
  var r=cv.getBoundingClientRect(),dpr=window.devicePixelRatio||1;W=Math.max(760,Math.round(r.width||900));H=520;
  cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
  var x0=W*0.42,span=W-20-x0;
  ['api','etcd','sched','ctrl'].forEach(function(k,i){CP[k].x=x0+span*(i+.5)/4;CP[k].y=32;});
  G.ing={x:W*0.16,y:H*0.46};G.svc={x:W*0.31,y:H*0.46};
  G.clients=[];for(var c=0;c<5;c++)G.clients.push({x:34,y:H*0.18+c*(H*0.56/4)});
  var gy=72,gh=H-72-96,pad=14;
  nodes.forEach(function(n,i){var c=i%2,rw=Math.floor(i/2);n.x=x0+c*(span/2)+pad/2;n.y=gy+rw*(gh/2)+pad/2;n.w=span/2-pad;n.h=gh/2-pad;
    for(var s=0;s<8;s++){n.sx[s]=n.x+n.w*(0.14+(s%4)*0.24);n.sy[s]=n.y+44+(n.h-54)*(0.25+Math.floor(s/4)*0.5);}});
  pods.forEach(function(p){if(p.state!=='sched'){p.x=p.node.sx[p.slot];p.y=p.node.sy[p.slot];}});
}
function freeNode(){var best=null,bc=99;nodes.forEach(function(n){if(n.down)return;var c=n.slots.filter(Boolean).length;if(c<8&&c<bc){bc=c;best=n;}});return best;}
function create(v){
  var n=freeNode();if(!n){pending++;return false;}
  var slot=n.slots.indexOf(null),p={name:'web-'+rid(),ver:v,state:'sched',t:0,node:n,slot:slot,x:CP.sched.x,y:CP.sched.y,sx:CP.sched.x,sy:CP.sched.y,glow:0,load:0};
  n.slots[slot]=p;pods.push(p);
  beam(CP.ctrl,CP.api);beam(CP.api,CP.etcd);beam(CP.sched,{x:n.sx[slot],y:n.sy[slot]},'#ffd23f');
  flash('ctrl');flash('api');flash('etcd');flash('sched');
  return true;
}
function removePod(p){var i=pods.indexOf(p);if(i>=0)pods.splice(i,1);if(p.node.slots[p.slot]===p)p.node.slots[p.slot]=null;}
function terminate(p){if(p.state==='term')return;p.state='term';p.t=0;beam(CP.api,{x:p.x,y:p.y},'#FF7B7B');flash('api');}
function readyPods(){return pods.filter(function(p){return p.state==='ready'&&!p.node.down;});}
function endpoints(){return pods.filter(function(p){return (p.state==='ready')||(p.state==='lost'&&!p.node.nr);});}

function reconcile(){
  pending=0;
  var live=pods.filter(function(p){return p.state!=='term';}),old=live.filter(function(p){return p.ver!==ver;}),nw=live.filter(function(p){return p.ver===ver;});
  var ready=readyPods().length,nwReady=nw.filter(function(p){return p.state==='ready'&&!p.node.down;}).length;
  if(!old.length){
    if(live.length<desired){for(var i=0;i<Math.min(2,desired-live.length);i++)create(ver);}
    else if(live.length>desired){var c=live.filter(function(p){return p.state!=='ready';})[0]||live[live.length-1];terminate(c);log('Scale down: '+c.name+' terminate (replicas '+desired+')','');}
    if(deploying&&nwReady>=desired){deploying=false;var e=stats.err-deployErr0;log('Rollout complete: sab Pods v'+ver+' par. Errors during deploy: '+e,'ok');
      if(e===0)achieve('zero','Zero-downtime deploy!','Ek bhi request fail nahi hui. maxSurge 1, maxUnavailable 0 ka kamaal.');}
  }else{
    if(live.length<desired+1&&nw.length<desired){create(ver);}
    else if(ready>desired||nwReady>=desired){var o=old.filter(function(p){return p.state!=='ready';})[0]||old[0];terminate(o);log('Rolling: purana '+o.name+' (v'+o.ver+') hataya','');}
  }
}
function autoscale(){
  var r=Math.max(1,readyPods().length),util=curRps()/(r*CAP),want=Math.max(2,Math.min(24,Math.ceil(r*util/0.6)));
  if(want>desired){desired=want;hpaLow=0;log('HPA: CPU '+Math.round(util*100)+'% > 60%, scale UP -> '+want,'warn');if(want>=15)achieve('scale','Autoscaler master','HPA ne '+want+' Pods tak scale kiya.');}
  else if(want<desired){hpaLow++;if(hpaLow>=3){desired=Math.max(want,desired-2);hpaLow=0;log('HPA: load kam, stabilization ke baad scale DOWN -> '+desired,'');}}
  else hpaLow=0;
}
function killPod(tag){var c=readyPods();if(!c.length)return;var p=c[Math.floor(Math.random()*c.length)];
  boom(p.x,p.y,VC[(p.ver-1)%5]);boom(p.x,p.y,'#FF7B7B',10);ring(p.x,p.y,'#FF7B7B',44);removePod(p);
  log((tag||'kubectl delete pod')+': '+p.name+' mara gaya! ReplicaSet naya banayega','bad');flags.killWait=true;}
function crashNode(){
  var up=nodes.filter(function(n){return !n.down;});if(up.length<2||nodes.some(function(n){return n.down;}))return false;
  var n=up.sort(function(a,b){return b.slots.filter(Boolean).length-a.slots.filter(Boolean).length;})[0];
  n.down=true;n.downT=0;n.evicted=false;n.nr=false;n.f=1;
  ring(n.x+n.w/2,n.y+n.h/2,'#FF7B7B',Math.max(n.w,n.h));ring(n.x+n.w/2,n.y+n.h/2,'#FF7B7B',Math.max(n.w,n.h)*0.6);
  n.slots.forEach(function(p){if(p&&p.state!=='term'){p.state='lost';p.t=0;boom(p.x,p.y,'#5A6B7A',8);}});
  log(n.name+' CRASH! Power gaya. Cluster ko abhi pata nahi...','bad');flags.nodeWait=true;
  updNodeBtn();return true;
}
function restoreNode(){nodes.forEach(function(n){if(n.down){n.down=false;n.downT=0;n.nr=false;n.f=1;n.slots.forEach(function(p){if(p)removePod(p);});log(n.name+' wapas Ready (khali). Naye Pods yahan aa sakte hain','ok');}});updNodeBtn();}
function updNodeBtn(){document.getElementById('cl-node').textContent=nodes.some(function(n){return n.down;})?'Node wapas lao':'Node crash';}
function curRps(){return (+document.getElementById('cl-rps').value)*(1+spike*3);}

function spawn(){
  var c=G.clients[Math.floor(Math.random()*G.clients.length)];
  reqs.push({pts:[{x:c.x+10,y:c.y},G.ing,G.svc],seg:0,k:0,x:c.x,y:c.y,pod:null,fail:false,life:1,vy:0,sp:520+Math.random()*160});
}
function failReq(q,where){q.fail=true;q.vy=-40;stats.err++;boom(q.x,q.y,'#FF5252',4);}
function updReq(q,dt){
  if(q.fail){q.life-=dt*1.4;q.vy+=420*dt;q.y+=q.vy*dt;q.x+=40*dt;return;}
  var a=q.pts[q.seg],b=q.pts[q.seg+1],len=Math.hypot(b.x-a.x,b.y-a.y)||1;
  q.k+=q.sp*dt/len;
  if(q.k>=1){q.seg++;q.k=0;
    if(q.seg>=q.pts.length-1){
      if(q.pts.length===3){
        var eps=endpoints();
        if(!eps.length){q.x=b.x;q.y=b.y;failReq(q);return;}
        var rp=readyPods().length||1,util=curRps()/(rp*CAP);
        if(util>1&&Math.random()<(util-1)/util){q.x=b.x;q.y=b.y;failReq(q);return;}
        var p=eps[Math.floor(Math.random()*eps.length)];q.pod=p;q.pts.push({x:p.x,y:p.y});
      }else{
        var pd=q.pod;q.x=b.x;q.y=b.y;
        if(pd&&pd.state==='ready'&&!pd.node.down&&pods.indexOf(pd)>=0){pd.glow=1;stats.ok++;stats.served++;q.life=0;}
        else failReq(q);
        return;
      }
    }
    a=q.pts[q.seg];b=q.pts[q.seg+1];
  }
  var k=Math.min(1,q.k);q.x=a.x+(b.x-a.x)*k;q.y=a.y+(b.y-a.y)*k;
}

function update(dt){
  now+=dt;spike=Math.max(0,spike-dt/14);
  Object.keys(CP).forEach(function(k){CP[k].f=Math.max(0,CP[k].f-dt*1.8);});
  pods.slice().forEach(function(p){
    p.t+=dt;p.glow=Math.max(0,p.glow-dt*3);
    if(p.state==='sched'){var k=Math.min(1,p.t/0.75),e=ease(k),tx=p.node.sx[p.slot],ty=p.node.sy[p.slot];
      p.x=p.sx+(tx-p.sx)*e;p.y=p.sy+(ty-p.sy)*e-Math.sin(k*Math.PI)*50;
      if(k>=1){p.state='creating';p.t=0;p.x=tx;p.y=ty;ring(tx,ty,VC[(p.ver-1)%5],26);}}
    else if(p.state==='creating'&&p.t>=1.6){p.state='ready';p.t=0;ring(p.x,p.y,VC[(p.ver-1)%5],34);beam({x:p.x,y:p.y},G.svc,'#3CC4BC');}
    else if(p.state==='term'&&p.t>=1.1)removePod(p);
  });
  nodes.forEach(function(n){n.f=Math.max(0,n.f-dt*1.5);
    if(n.down){n.downT+=dt;
      if(n.downT>=3&&!n.nr){n.nr=true;flash('ctrl');beam(CP.ctrl,{x:n.x+n.w/2,y:n.y},'#FF7B7B');log(n.name+' NotReady (Lease ~40s se nahi aaya). Endpoints se Pods hataye','warn');}
      if(n.downT>=7&&!n.evicted){n.evicted=true;n.slots.forEach(function(p){if(p)removePod(p);});log('Eviction (asal mein ~5 min): '+n.name+' ke Pods delete, ReplicaSet replace kar raha','warn');}
      if(n.downT>=18)restoreNode();}});
  if(now-lastCtrl>0.35){lastCtrl=now;reconcile();}
  if(hpa&&now-lastHpa>2){lastHpa=now;autoscale();}
  if(chaos){chaosT+=dt;if(now-lastChaos>2.4){lastChaos=now;if(Math.random()<0.12)crashNode();else killPod('Chaos monkey');}}
  acc+=curRps()*dt;while(acc>=1){acc-=1;spawn();}
  reqs.forEach(function(q){updReq(q,dt);});reqs=reqs.filter(function(q){return q.life>0;});
  parts.forEach(function(p){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=0.96;p.vy=p.vy*0.96+60*dt;});parts=parts.filter(function(p){return p.life>0;});
  rings.forEach(function(r){r.life-=dt*1.6;r.r=r.max*(1-r.life*r.life);});rings=rings.filter(function(r){return r.life>0;});
  beams.forEach(function(b){b.life-=dt*1.8;});beams=beams.filter(function(b){return b.life>0;});
  if(now-lastSec>=1){lastSec=now;
    stats.win.push({ok:stats.ok,err:stats.err});if(stats.win.length>11)stats.win.shift();
    var w0=stats.win[0],w1=stats.win[stats.win.length-1],dOk=w1.ok-w0.ok,dErr=w1.err-w0.err;
    stats.rate=dOk+dErr?dOk/(dOk+dErr):1;
    var last=stats.win.length>1?stats.win[stats.win.length-2]:w0;
    stats.hist.push({rps:curRps(),err:w1.err-last.err,ready:readyPods().length});if(stats.hist.length>90)stats.hist.shift();
    var rp=Math.max(1,readyPods().length),u=curRps()/(rp*CAP);stats.lat=Math.round(18*(1+Math.max(0,u-0.6)*7)+Math.random()*6);
    var full=readyPods().length>=desired&&!pods.some(function(p){return p.state!=='ready';});
    if(flags.killWait&&full){flags.killWait=false;log('Self-healing: ReplicaSet ne Pod wapas bana diya ('+readyPods().length+'/'+desired+')','ok');achieve('heal','Self-healing dekha!','Pod mara, controller ne bina kisi insaan ke naya bana diya.');}
    if(flags.nodeWait&&full&&nodes.some(function(n){return n.evicted||!n.down;})&&!nodes.some(function(n){return n.down&&!n.evicted;})){flags.nodeWait=false;achieve('node','Node failure survived','Poori machine gayi, app phir bhi chalti rahi.');}
    if(chaos&&chaosT>45&&stats.rate>=0.97)achieve('chaos','Chaos survivor','45 second chaos monkey, phir bhi 97%+ success.');
  }
  if(now-lastHud>0.25){lastHud=now;hud();}
}
function hud(){
  var r=readyPods().length,rate=stats.rate===undefined?1:stats.rate,vers={};pods.forEach(function(p){if(p.state!=='term')vers[p.ver]=(vers[p.ver]||0)+1;});
  var vb=Object.keys(vers).map(function(v){return '<i style="flex:'+vers[v]+';background:'+VC[(v-1)%5]+'"></i>';}).join('');
  document.getElementById('cl-hud').innerHTML=
   '<div class="hud"><small>PODS READY</small><b class="'+(r<desired?'warn':'ok')+'">'+r+'/'+desired+'</b></div>'+
   '<div class="hud"><small>TRAFFIC</small><b>'+Math.round(curRps())+'<span> rps</span></b></div>'+
   '<div class="hud"><small>SUCCESS 10s</small><b class="'+(rate<0.97?'bad':'ok')+'">'+(rate*100).toFixed(1)+'%</b></div>'+
   '<div class="hud"><small>P95 LATENCY</small><b class="'+(stats.lat>60?'bad':'')+'">'+stats.lat+'<span> ms</span></b></div>'+
   '<div class="hud"><small>SERVED / FAILED</small><b>'+stats.served+'<span> / </span><span class="bad">'+stats.err+'</span></b></div>'+
   '<div class="hud" style="min-width:120px"><small>VERSIONS'+(pending?' &middot; PENDING '+pending:'')+'</small><div class="vbar">'+vb+'</div></div>';
}

/* ---------- drawing ---------- */
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function txt(s,x,y,font,col,al){ctx.font=font;ctx.fillStyle=col;ctx.textAlign=al||'center';ctx.fillText(s,x,y);}
function draw(){
  ctx.globalCompositeOperation='source-over';ctx.shadowBlur=0;
  ctx.fillStyle='#26111e';ctx.fillRect(0,0,W,H);
  ctx.fillStyle='rgba(127,166,196,.10)';for(var gx=14;gx<W;gx+=28)for(var gy=14;gy<H;gy+=28)ctx.fillRect(gx,gy,1.5,1.5);
  /* control plane */
  txt('CONTROL PLANE',CP.api.x-70,14,'600 10px "IBM Plex Mono",monospace','#a78a9a','left');
  Object.keys(CP).forEach(function(k){var c=CP[k],w=124,h=30;
    ctx.save();if(c.f>0){ctx.shadowColor='#7FA2FF';ctx.shadowBlur=18*c.f;}
    rr(c.x-w/2,c.y-h/2,w,h,15);ctx.fillStyle='#351a2b';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle=c.f>0?'rgba(127,162,255,'+(0.4+c.f*0.6)+')':'#5d3a4e';ctx.stroke();ctx.restore();
    txt(c.l,c.x,c.y+4,'600 12px "IBM Plex Mono",monospace',c.f>0?'#FFFFFF':'#cdb4c1');});
  /* static wiring */
  ctx.lineWidth=1;ctx.strokeStyle='rgba(127,166,196,.16)';
  G.clients.forEach(function(c){ctx.beginPath();ctx.moveTo(c.x+10,c.y);ctx.lineTo(G.ing.x,G.ing.y);ctx.stroke();});
  ctx.beginPath();ctx.moveTo(G.ing.x,G.ing.y);ctx.lineTo(G.svc.x,G.svc.y);ctx.stroke();
  nodes.forEach(function(n){ctx.beginPath();ctx.moveTo(G.svc.x+34,G.svc.y);ctx.bezierCurveTo(G.svc.x+120,G.svc.y,n.x-60,n.y+n.h/2,n.x,n.y+n.h/2);ctx.stroke();});
  /* clients */
  G.clients.forEach(function(c){ctx.fillStyle='#47263a';ctx.beginPath();ctx.arc(c.x,c.y-5,6,0,7);ctx.fill();rr(c.x-9,c.y+2,18,10,5);ctx.fill();});
  txt('USERS',G.clients[0].x,G.clients[0].y-22,'600 10px "IBM Plex Mono",monospace','#a78a9a');
  /* ingress hexagon */
  var ig=G.ing;ctx.save();ctx.shadowColor='#ffd23f';ctx.shadowBlur=14;ctx.beginPath();for(var i=0;i<6;i++){var a=Math.PI/3*i+Math.PI/6;ctx.lineTo(ig.x+32*Math.cos(a),ig.y+32*Math.sin(a));}ctx.closePath();
  ctx.fillStyle='#1A0F08';ctx.fill();ctx.strokeStyle='#ffd23f';ctx.lineWidth=2;ctx.stroke();ctx.restore();
  txt('Ingress',ig.x,ig.y+4,'700 12px "IBM Plex Sans",sans-serif','#ffd23f');txt('app.example.com',ig.x,ig.y+52,'500 10px "IBM Plex Mono",monospace','#b799aa');
  /* service */
  var sv=G.svc,eps=endpoints().length;ctx.save();ctx.shadowColor='#7FA2FF';ctx.shadowBlur=eps?16:4;
  ctx.beginPath();ctx.arc(sv.x,sv.y,34,0,7);ctx.fillStyle='#351a2b';ctx.fill();ctx.strokeStyle=eps?'#7FA2FF':'#FF7B7B';ctx.lineWidth=2;ctx.stroke();ctx.restore();
  ctx.save();ctx.setLineDash([4,6]);ctx.lineDashOffset=-now*30;ctx.beginPath();ctx.arc(sv.x,sv.y,42,0,7);ctx.strokeStyle='rgba(127,162,255,.5)';ctx.stroke();ctx.restore();
  txt('svc/web',sv.x,sv.y+1,'700 12px "IBM Plex Sans",sans-serif','#DDE7FA');txt(eps+' endpoints',sv.x,sv.y+15,'500 9.5px "IBM Plex Mono",monospace',eps?'#b799aa':'#FF9B9B');
  txt('ClusterIP 10.96.12.34',sv.x,sv.y+60,'500 10px "IBM Plex Mono",monospace','#b799aa');
  /* nodes */
  nodes.forEach(function(n){
    ctx.save();var bad=n.down;
    if(n.f>0){ctx.shadowColor=bad?'#FF5252':'#3CC4BC';ctx.shadowBlur=30*n.f;}
    rr(n.x,n.y,n.w,n.h,12);ctx.fillStyle=bad?'#1E0E12':'#301726';ctx.fill();ctx.lineWidth=1.6;ctx.strokeStyle=bad?'#FF5252':'#5d3a4e';ctx.stroke();ctx.restore();
    if(bad){ctx.save();rr(n.x,n.y,n.w,n.h,12);ctx.clip();ctx.strokeStyle='rgba(255,82,82,.12)';ctx.lineWidth=6;for(var hx=-n.h;hx<n.w;hx+=22){ctx.beginPath();ctx.moveTo(n.x+hx,n.y+n.h);ctx.lineTo(n.x+hx+n.h,n.y);ctx.stroke();}ctx.restore();}
    txt(n.name,n.x+12,n.y+20,'700 13px "IBM Plex Mono",monospace','#DDE7FA','left');
    var stt=!bad?'Ready':(n.nr?(n.evicted?'NotReady, Pods evicted':'NotReady, eviction '+Math.max(0,Math.ceil(7-n.downT))+'s'):'Lease missing...');
    txt('\u25CF '+stt,n.x+n.w-12,n.y+20,'600 11px "IBM Plex Mono",monospace',!bad?'#3CC4BC':(n.nr?'#FF7B7B':'#E5A33B'),'right');
    txt('kubelet \u00B7 kube-proxy \u00B7 containerd',n.x+12,n.y+34,'500 9.5px "IBM Plex Mono",monospace','#8f7081','left');
    for(var s=0;s<8;s++){ctx.beginPath();ctx.arc(n.sx[s],n.sy[s],14,0,7);ctx.strokeStyle='rgba(127,166,196,.13)';ctx.setLineDash([3,4]);ctx.lineWidth=1;ctx.stroke();ctx.setLineDash([]);}
  });
  /* beams */
  beams.forEach(function(b){ctx.save();ctx.globalAlpha=b.life;ctx.strokeStyle=b.col;ctx.lineWidth=2;ctx.shadowColor=b.col;ctx.shadowBlur=10;ctx.setLineDash([6,6]);ctx.lineDashOffset=-b.life*60;ctx.beginPath();ctx.moveTo(b.a.x,b.a.y);ctx.lineTo(b.b.x,b.b.y);ctx.stroke();ctx.restore();});
  /* pods */
  pods.forEach(function(p){var col=VC[(p.ver-1)%5],r=13,al=1;
    ctx.save();
    if(p.state==='lost'){col='#5A6B7A';}
    if(p.state==='term'){var k=Math.min(1,p.t/1.1);al=1-k;r=13*(1-k*0.5);}
    ctx.globalAlpha=al;
    if(p.state==='creating'){var pr=Math.min(1,p.t/1.6);
      ctx.beginPath();ctx.arc(p.x,p.y,r,0,7);ctx.fillStyle=col+'33';ctx.fill();
      ctx.beginPath();ctx.arc(p.x,p.y,r+4,-Math.PI/2,-Math.PI/2+pr*Math.PI*2);ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke();
      ctx.save();ctx.setLineDash([3,5]);ctx.lineDashOffset=now*-40;ctx.beginPath();ctx.arc(p.x,p.y,r+9,0,7);ctx.strokeStyle=col+'88';ctx.lineWidth=1.2;ctx.stroke();ctx.restore();
    }else{
      if(p.state==='ready'||p.state==='sched'){ctx.shadowColor=col;ctx.shadowBlur=8+p.glow*26;}
      ctx.beginPath();ctx.arc(p.x,p.y,r+p.glow*2.5,0,7);ctx.fillStyle=col;ctx.fill();ctx.shadowBlur=0;
      ctx.beginPath();ctx.arc(p.x,p.y,r-4,0,7);ctx.fillStyle='rgba(7,17,26,.55)';ctx.fill();
      if(p.state==='lost'&&Math.floor(now*3)%2===0){ctx.strokeStyle='#FF5252';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x-6,p.y-6);ctx.lineTo(p.x+6,p.y+6);ctx.moveTo(p.x+6,p.y-6);ctx.lineTo(p.x-6,p.y+6);ctx.stroke();}
    }
    if(p.state!=='lost')txt('v'+p.ver,p.x,p.y+4,'700 10px "IBM Plex Mono",monospace','#FFFFFF');
    ctx.restore();
    if(p.state==='ready')txt(p.name.slice(4),p.x,p.y+27,'500 9px "IBM Plex Mono",monospace','#8f7081');
  });
  /* requests */
  ctx.save();ctx.globalCompositeOperation='lighter';
  reqs.forEach(function(q){var c=q.fail?'255,82,82':'127,219,255';ctx.globalAlpha=Math.max(0,q.life);
    ctx.fillStyle='rgba('+c+',.18)';ctx.beginPath();ctx.arc(q.x,q.y,7,0,7);ctx.fill();
    ctx.fillStyle='rgba('+c+',1)';ctx.beginPath();ctx.arc(q.x,q.y,2.6,0,7);ctx.fill();});
  parts.forEach(function(p){ctx.globalAlpha=Math.max(0,Math.min(1,p.life));ctx.fillStyle=p.col;ctx.fillRect(p.x-2,p.y-2,4,4);});
  ctx.restore();
  rings.forEach(function(r){ctx.save();ctx.globalAlpha=Math.max(0,r.life);ctx.strokeStyle=r.col;ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(r.x,r.y,r.r,0,7);ctx.stroke();ctx.restore();});
  /* sparkline */
  var sx=20,sy=H-82,sw=W-40,sh=58,hs=stats.hist;
  rr(sx,sy,sw,sh+18,8);ctx.fillStyle='rgba(13,28,40,.85)';ctx.fill();
  txt('PICHHLE 90s:  req/s (neela)   errors/s (laal)   ready pods (peela)',sx+10,sy+14,'600 9.5px "IBM Plex Mono",monospace','#a78a9a','left');
  if(hs.length>1){var mx=Math.max(20,Math.max.apply(null,hs.map(function(h){return h.rps;}))),X=function(i){return sx+10+(sw-20)*i/89;};
    function line(get,col,max,fill){ctx.beginPath();hs.forEach(function(h,i){var y=sy+sh+12-(get(h)/max)*(sh-16);i?ctx.lineTo(X(i),y):ctx.moveTo(X(i),y);});ctx.strokeStyle=col;ctx.lineWidth=1.8;ctx.stroke();}
    line(function(h){return h.rps;},'#7FDBFF',mx);line(function(h){return h.err;},'#FF5252',mx);line(function(h){return h.ready;},'#ffd23f',26);}
}

function loop(t){if(!running)return;var dt=Math.min(0.05,(t-(lastT||t))/1000);lastT=t;update(dt);draw();raf=requestAnimationFrame(loop);}
function start(){if(running)return;running=true;lastT=0;layout();raf=requestAnimationFrame(loop);}
function stop(){running=false;cancelAnimationFrame(raf);}

/* controls */
var $=function(id){return document.getElementById(id);};
$('cl-rps').addEventListener('input',function(e){$('cl-rpsv').textContent=e.target.value;});
$('cl-spike').addEventListener('click',function(){spike=1;log('TRAFFIC SPIKE! Load 4 guna. '+(hpa?'HPA dekh raha hai...':'HPA off hai: Pods overload honge'),'warn');});
$('cl-plus').addEventListener('click',function(){desired=Math.min(32,desired+1);log('kubectl scale deploy web --replicas='+desired,'');});
$('cl-minus').addEventListener('click',function(){desired=Math.max(0,desired-1);log('kubectl scale deploy web --replicas='+desired,'');});
$('cl-hpa').addEventListener('click',function(e){hpa=!hpa;e.target.setAttribute('aria-pressed',hpa);e.target.textContent='HPA: '+(hpa?'on (target 60%)':'off');log('HPA '+(hpa?'chalu: min 2, max 24, target CPU 60%':'band'),'');});
$('cl-deploy').addEventListener('click',function(e){ver++;deploying=true;deployErr0=stats.err;e.target.textContent='Deploy v'+(ver+1);log('kubectl set image deploy/web web=web:v'+ver+'  (rolling update shuru)','warn');});
$('cl-kill').addEventListener('click',function(){killPod();});
$('cl-node').addEventListener('click',function(){if(nodes.some(function(n){return n.down;}))restoreNode();else if(!crashNode())log('Kam se kam 2 nodes chalu honi chahiye','');});
$('cl-chaos').addEventListener('click',function(e){chaos=!chaos;chaosT=0;e.target.setAttribute('aria-pressed',chaos);e.target.textContent='Chaos monkey: '+(chaos?'ON':'off');log(chaos?'Chaos monkey chhoda gaya! Random Pods (aur kabhi node) maarega':'Chaos monkey band',chaos?'bad':'');});
window.addEventListener('resize',function(){if(running)layout();});

initNodes();layout();
for(var i=0;i<desired;i++){create(1);}
pods.forEach(function(p){p.state='ready';p.x=p.node.sx[p.slot];p.y=p.node.sy[p.slot];});beams=[];
log('Cluster ready: 4 nodes, deployment/web 4 replicas. Kuch todo-phodo!','ok');
hud();draw();
K.registerSim('overview',{start:start,stop:stop});
})();
