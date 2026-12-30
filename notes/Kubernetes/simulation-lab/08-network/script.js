(function(){
'use strict';
var K=window.K,S=K.S,esc=K.esc;
function $(id){return document.getElementById(id);}
function rnd(n,set){var s='',a=set||'bcdfghjklmnpqrstvwxz2456789';for(var i=0;i<n;i++)s+=a[Math.floor(Math.random()*a.length)];return s;}
function pick(a){return a[Math.floor(Math.random()*a.length)];}
function colorVar(i){return 'var(--c'+(i%8)+')';}
function legend(items){return items.map(function(i){return '<span><i style="background:'+i[1]+(i[2]?';opacity:.7':'')+'"></i>'+i[0]+'</span>';}).join('');}

/* ================= SERVICE ================= */
function initService(){
  var root=$('svc-root');if(!root)return;
  root.innerHTML=
  '<div class="sim"><div class="ctrl">'+
  '<label class="sel">Traffic <input type="range" id="sv-rate" min="1" max="12" value="5"><b id="sv-ratev">5</b> req/s</label>'+
  '<label class="sel">Service type <select id="sv-type"><option value="ClusterIP">ClusterIP</option><option value="NodePort">NodePort</option><option value="LoadBalancer">LoadBalancer</option></select></label></div>'+
  '<div class="ctrl"><button class="btn" id="sv-add">+ Pod jodo</button><button class="btn" id="sv-kill">Pod maaro</button><button class="btn warn" id="sv-unready">Readiness fail karo</button><button class="btn warn" id="sv-label">Label typo karo</button><button class="btn ghost" id="sv-heal">Sab theek karo</button></div>'+
  '<div class="callout" id="sv-path" style="margin:6px 0"></div>'+
  '<div class="svgwrap"><svg id="sv-svg" viewBox="0 0 760 390" style="min-width:700px"></svg></div>'+
  '<div class="sim-grid" style="margin-top:12px"><div class="chartbox" style="margin:0"><h4>Har Pod ko requests/sec</h4><svg id="sv-chart"></svg><div class="legend" id="sv-leg"></div></div><pre class="term" id="sv-ep" style="min-height:200px"></pre></div></div>';
  var pods,timer=null,alive=false,acc=0,secT=0,served,failed,series,bucket,uid,layer,svg=$('sv-svg'),tickN;
  var TYPES={ClusterIP:['Pod (cluster ke andar)','Client Pod -> ClusterIP 10.96.12.34:80 -> Pod IP:8080'],NodePort:['Bahar ka user','User -> NodeIP:30080 -> ClusterIP 10.96.12.34:80 -> Pod IP:8080'],LoadBalancer:['Internet user','User -> LB 34.x.x.x:80 -> NodeIP:30080 -> ClusterIP -> Pod IP:8080']};
  function ip(){return '10.244.'+(1+Math.floor(Math.random()*2))+'.'+(3+Math.floor(Math.random()*200));}
  function mk(slot,start){return {slot:slot,name:'web-'+rnd(5),ip:ip(),st:start?'ready':'starting',age:0,lab:true,hits:0};}
  function reset(){pods=[];for(var i=0;i<3;i++)pods.push(mk(i,true));served=0;failed=0;bucket={};series=[[],[],[],[],[]];acc=0;secT=0;uid=0;tickN=0;draw();}
  function eligible(p){return p.st==='ready'&&p.lab;}
  function slotPod(i){return pods.filter(function(p){return p.slot===i;})[0];}
  function geom(i){return {x:560,y:14+i*74,w:180,h:58};}
  function draw(){
    var t=$('sv-type').value;svg.innerHTML='';
    $('sv-path').innerHTML='<b class="t">Raasta</b>'+TYPES[t][1];
    var cl={x:14,y:150,w:130,h:70},sv={x:270,y:130,w:190,h:110};
    function box(b,cls,l1,l2,l3){var g=S('g',{'class':'sv-box '+cls},svg);S('rect',{x:b.x,y:b.y,width:b.w,height:b.h,rx:9},g);
      var t1=S('text',{'class':'sv-t1',x:b.x+b.w/2,y:b.y+b.h/2-(l3?8:2)},g);t1.textContent=l1;
      var t2=S('text',{'class':'sv-t2',x:b.x+b.w/2,y:b.y+b.h/2+(l3?8:12)},g);t2.textContent=l2;
      if(l3){var t3=S('text',{'class':'sv-t2',x:b.x+b.w/2,y:b.y+b.h/2+22},g);t3.textContent=l3;}}
    S('line',{'class':'sv-link',x1:144,y1:185,x2:270,y2:185},svg);
    box(cl,'k-user',TYPES[t][0],'(client)');
    box(sv,'k-cp','Service: web',t+' 10.96.12.34:80','kube-proxy: random pick');
    for(var i=0;i<5;i++){
      var g=geom(i),p=slotPod(i);
      if(!p){var e=S('rect',{x:g.x,y:g.y,width:g.w,height:g.h,rx:9,fill:'none',stroke:'var(--line)','stroke-dasharray':'4 4'},svg);continue;}
      var el=eligible(p);
      S('line',{'class':'sv-link'+(el?'':' dead'),x1:460,y1:185,x2:g.x,y2:g.y+g.h/2,style:el?'':'opacity:.25'},svg);
      var cls='k-pod '+(el?'st-ok':(p.st==='starting'?'st-pending':'st-bad'));
      var lab=!p.lab?'label typo':(p.st==='ready'?'Ready':p.st==='starting'?'Creating':p.st==='unready'?'Not Ready':'Terminating');
      box(g,cls,p.name,p.ip+':8080',lab+' | hits '+p.hits);
    }
    layer=S('g',{},svg);
    var ep=pods.filter(eligible);
    $('sv-ep').textContent='$ kubectl get endpointslices\nweb-abcde   ENDPOINTS\n'+(ep.map(function(p){return '            '+p.ip+':8080   ready';}).join('\n')||'            <none>')+'\n\n$ kubectl get pods --show-labels\n'+pods.map(function(p){return p.name.padEnd(11)+({ready:'Running ',starting:'Creating',unready:'Running ',term:'Terminat'}[p.st])+' '+(p.st==='unready'?'0/1':p.st==='ready'?'1/1':'0/1')+' app='+(p.lab?'web':'wbe');}).join('\n')+'\n\nserved: '+served+'   failed (no endpoints): '+failed+(ep.length?'':'\n# Service ke paas koi Ready endpoint nahi\n# -> connection refused / timeout');
  }
  function send(){
    var ep=pods.filter(eligible),t=$('sv-type').value;
    var from=[144,185],mid=[270,185];
    var ok=ep.length>0,p=ok?pick(ep):null;
    K.fly(layer,from,mid,'',ok?null:'var(--bad)',350,0,function(){return alive;});
    if(ok){var g=geom(p.slot);p.hits++;served++;bucket[p.slot]=(bucket[p.slot]||0)+1;
      K.fly(layer,[460,185],[g.x,g.y+g.h/2],'',null,450,330,function(){return alive;});}
    else failed++;
  }
  function tick(){
    tickN++;
    acc+=(+$('sv-rate').value)/10;
    while(acc>=1){acc-=1;send();}
    pods.forEach(function(p){if(p.st==='starting'){p.age+=100;if(p.age>=2000)p.st='ready';}if(p.st==='term'){p.age+=100;}});
    var gone=pods.filter(function(p){return p.st==='term'&&p.age>=1500;});
    gone.forEach(function(p){pods.splice(pods.indexOf(p),1);pods.push(mk(p.slot,false));});
    secT+=100;
    if(secT>=1000){secT=0;for(var i=0;i<5;i++){series[i].push(bucket[i]||0);if(series[i].length>40)series[i].shift();}bucket={};
      K.drawChart($('sv-chart'),{series:series.map(function(s,i){return {data:s,color:colorVar(i)};}),ymax:14,n:40,xlabel:'seconds',h:200});
      $('sv-leg').innerHTML=legend(series.map(function(s,i){return ['Pod slot '+(i+1),colorVar(i)];}).slice(0,Math.max(3,pods.length)));}
    if(tickN%5===0)draw();
  }
  function start(){if(timer)return;alive=true;timer=setInterval(tick,100);}
  function stop(){alive=false;clearInterval(timer);timer=null;}
  function freeSlot(){for(var i=0;i<5;i++)if(!slotPod(i))return i;return -1;}
  $('sv-add').addEventListener('click',function(){var s=freeSlot();if(s>=0){pods.push(mk(s,false));draw();}});
  $('sv-kill').addEventListener('click',function(){var c=pods.filter(function(p){return p.st==='ready'||p.st==='unready';});if(c.length){var p=pick(c);p.st='term';p.age=0;draw();}});
  $('sv-unready').addEventListener('click',function(){var c=pods.filter(function(p){return p.st==='ready';});if(c.length){pick(c).st='unready';draw();}});
  $('sv-label').addEventListener('click',function(){var c=pods.filter(function(p){return p.lab;});if(c.length){pick(c).lab=false;draw();}});
  $('sv-heal').addEventListener('click',function(){pods.forEach(function(p){if(p.st==='unready')p.st='ready';p.lab=true;});draw();});
  $('sv-rate').addEventListener('input',function(e){$('sv-ratev').textContent=e.target.value;});
  $('sv-type').addEventListener('change',draw);
  reset();
  K.registerSim('network',{start:start,stop:stop});
}

initService();
})();

(function(){
'use strict';
var K=window.K,S=K.S,esc=K.esc;
function $(id){return document.getElementById(id);}
function opt(arr,sel){return arr.map(function(v){var val=Array.isArray(v)?v[0]:v,lab=Array.isArray(v)?v[1]:v;return '<option value="'+val+'"'+(String(val)===String(sel)?' selected':'')+'>'+lab+'</option>';}).join('');}
function kv(rows){return rows.map(function(r){return '<span>'+r[0]+'</span><span>'+r[1]+'</span>';}).join('');}
function legend(items){return items.map(function(i){return '<span><i style="background:'+i[1]+'"></i>'+i[0]+'</span>';}).join('');}

/* ================= NETWORK POLICY ================= */
function initNP(){
  var root=$('np-root');if(!root)return;
  var P={fe:{x:40,y:70,w:160,h:64,l:'frontend',lab:'app=frontend',ns:'shop'},be:{x:360,y:70,w:160,h:64,l:'backend',lab:'app=backend',ns:'shop'},db:{x:360,y:270,w:160,h:64,l:'db',lab:'app=db',ns:'shop'},dbg:{x:40,y:270,w:160,h:64,l:'debug-pod',lab:'app=debug',ns:'shop'},prom:{x:680,y:170,w:180,h:64,l:'prometheus',lab:'app=prometheus',ns:'monitoring'}};
  var E=[['fe','be',8080],['be','db',5432],['fe','db',5432],['dbg','be',8080],['dbg','db',5432],['prom','be',9090],['prom','db',9090]];
  var POL=[
   {id:'deny',name:'default-deny-ingress',sel:function(){return true;},from:[],txt:'namespace shop ke <b>saare</b> Pods select, koi ingress rule nahi = sab andar aana band'},
   {id:'fb',name:'backend-allow-frontend',sel:function(p){return p==='be';},from:[{src:function(s){return s==='fe';},port:8080}],txt:'app=backend ko select; sirf app=frontend se port 8080 allow'},
   {id:'bd',name:'db-allow-backend',sel:function(p){return p==='db';},from:[{src:function(s){return s==='be';},port:5432}],txt:'app=db ko select; sirf app=backend se port 5432 allow'},
   {id:'mon',name:'allow-monitoring',sel:function(){return true;},from:[{src:function(s){return P[s].ns==='monitoring';},port:9090}],txt:'saare Pods; namespace monitoring se port 9090 (metrics) allow'}];
  root.innerHTML='<div class="sim"><div class="svgwrap"><svg id="np-svg" viewBox="0 0 900 370" style="min-width:640px"></svg></div><div class="grid2" style="margin-top:10px">'+
  POL.map(function(p){return '<label class="policy"><input type="checkbox" id="np-'+p.id+'"><span><code>'+p.name+'</code><br><small>'+p.txt+'</small></span></label>';}).join('')+
  '</div><div class="ctrl"><button class="btn ghost" id="np-all">Production setup (sab on)</button><button class="btn ghost" id="np-none">Sab off</button></div>'+
  '<div class="tblwrap"><table class="dtbl" id="np-tbl"></table></div></div>';
  var layer,timer=null,alive=false,res=[];
  function evalE(e){
    var on=POL.filter(function(p){return $('np-'+p.id).checked&&P[e[1]].ns==='shop'&&p.sel(e[1]);});
    if(!on.length)return [true,'koi policy '+P[e[1]].l+' ko select nahi karti: default sab allow'];
    var m=on.filter(function(p){return p.from.some(function(f){return f.src(e[0])&&f.port===e[2];});})[0];
    if(m)return [true,'"'+m.name+'" allow karti hai'];
    return [false,P[e[1]].l+' isolated hai ('+on.map(function(p){return p.name;}).join(', ')+'), koi rule match nahi'];
  }
  function cen(b){return [b.x+b.w/2,b.y+b.h/2];}
  function draw(){
    var svg=$('np-svg');svg.innerHTML='';res=E.map(evalE);
    S('rect',{'class':'sv-panel',x:10,y:10,width:590,height:350,rx:12},svg);var t=S('text',{'class':'sv-ptitle',x:22,y:30},svg);t.textContent='NAMESPACE shop';
    S('rect',{'class':'sv-panel',x:630,y:10,width:260,height:350,rx:12},svg);t=S('text',{'class':'sv-ptitle',x:642,y:30},svg);t.textContent='NAMESPACE monitoring';
    E.forEach(function(e,i){var a=cen(P[e[0]]),b=cen(P[e[1]]),ok=res[i][0];
      S('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:ok?'var(--ok)':'var(--bad)','stroke-width':2,'stroke-dasharray':ok?'':'5 5',opacity:.7},svg);
      var mx=a[0]+(b[0]-a[0])*.38,my=a[1]+(b[1]-a[1])*.38;
      var tx=S('text',{x:mx,y:my-6,'class':'hl','text-anchor':'middle',fill:ok?'var(--ok)':'var(--bad)',style:'paint-order:stroke;stroke:var(--bg);stroke-width:4px'},svg);tx.textContent=(ok?'':'X ')+':'+e[2];});
    Object.keys(P).forEach(function(k){var b=P[k],g=S('g',{'class':'sv-box k-pod'},svg);S('rect',{x:b.x,y:b.y,width:b.w,height:b.h,rx:9},g);
      var a=S('text',{'class':'sv-t1',x:b.x+b.w/2,y:b.y+26},g);a.textContent=b.l;var c=S('text',{'class':'sv-t2',x:b.x+b.w/2,y:b.y+44},g);c.textContent=b.lab;});
    layer=S('g',{},svg);
    $('np-tbl').innerHTML='<tr><th>Kahan se</th><th>Kahan</th><th>Port</th><th>Nateeja</th><th>Kyun</th></tr>'+E.map(function(e,i){return '<tr><td>'+P[e[0]].l+'</td><td>'+P[e[1]].l+'</td><td>'+e[2]+'</td><td class="'+(res[i][0]?'pass':'fail')+'">'+(res[i][0]?'ALLOW':'BLOCK')+'</td><td>'+esc(res[i][1])+'</td></tr>';}).join('');
  }
  function shoot(){E.forEach(function(e,i){var a=P[e[0]],b=P[e[1]],ca=cen(a),cb=cen(b),ok=res[i][0];
    var to=ok?cb:[ca[0]+(cb[0]-ca[0])*.55,ca[1]+(cb[1]-ca[1])*.55];
    K.fly(layer,ca,to,'',ok?'var(--ok)':'var(--bad)',900,i*90,function(){return alive;});});}
  POL.forEach(function(p){$('np-'+p.id).addEventListener('change',draw);});
  $('np-all').addEventListener('click',function(){POL.forEach(function(p){$('np-'+p.id).checked=true;});draw();});
  $('np-none').addEventListener('click',function(){POL.forEach(function(p){$('np-'+p.id).checked=false;});draw();});
  draw();
  K.registerSim('network',{start:function(){alive=true;clearInterval(timer);timer=setInterval(shoot,1600);},stop:function(){alive=false;clearInterval(timer);timer=null;}});
}

initNP();
})();
