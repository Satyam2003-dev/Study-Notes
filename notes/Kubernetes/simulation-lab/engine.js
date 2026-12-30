/* The simulation engine that every lesson here shares. A lesson's own simulation is in its script.js. */
/* Engine v4: cinematic step-by-step SVG scenes (camera, spotlight, beats, typewriter, predict-questions,
   clickable boxes, voice) + chart helper + tab-aware sim registry. */
(function(){
'use strict';
var NS='http://www.w3.org/2000/svg';
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function S(tag,attrs,parent){var e=document.createElementNS(NS,tag);if(attrs)for(var k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e;}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function ease(k){return k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;}
var scenes=[],sceneTab={};
var VIEW={cam:true,spot:true,ask:true,voice:false};
try{var sv=JSON.parse(localStorage.getItem('k8slab-view'));if(sv)for(var k in sv)VIEW[k]=sv[k];}catch(e){}

function edgePt(b,tx,ty){
  var cx=b.x+b.w/2,cy=b.y+b.h/2,dx=tx-cx,dy=ty-cy;
  if(!dx&&!dy)return [cx,cy];
  var sx=dx?(b.w/2)/Math.abs(dx):Infinity,sy=dy?(b.h/2)/Math.abs(dy):Infinity,s=Math.min(sx,sy);
  return [cx+dx*s,cy+dy*s];
}
function seg(a,b){var ca=[a.x+a.w/2,a.y+a.h/2],cb=[b.x+b.w/2,b.y+b.h/2];return [edgePt(a,cb[0],cb[1]),edgePt(b,ca[0],ca[1])];}

function fly(layer,p1,p2,text,color,dur,delay,alive,cb){
  if(reduce){if(cb){if(cb.start)cb.start();if(cb.end)cb.end();}return;}
  var dx=p2[0]-p1[0],dy=p2[1]-p1[1],len=Math.hypot(dx,dy)||1,bend=Math.min(40,len*0.14);
  var cx=(p1[0]+p2[0])/2-dy/len*bend,cy=(p1[1]+p2[1])/2+dx/len*bend;
  function at(t){var u=1-t;return [u*u*p1[0]+2*u*t*cx+t*t*p2[0],u*u*p1[1]+2*u*t*cy+t*t*p2[1]];}
  var g=S('g',{'class':'sv-pkt'},layer),path=S('path',{d:'M'+p1[0]+' '+p1[1]+' Q'+cx+' '+cy+' '+p2[0]+' '+p2[1],'class':'pkt-path'},g),trail=[];
  if(color)path.style.stroke=color;
  var plen=path.getTotalLength?path.getTotalLength():len;path.style.strokeDasharray=plen;path.style.strokeDashoffset=plen;
  for(var i=0;i<5;i++){var tc=S('circle',{r:4.5-i*0.7,cx:p1[0],cy:p1[1],opacity:0,'class':'trail'},g);if(color)tc.style.fill=color;trail.push(tc);}
  var hg=S('g',{opacity:0},g),halo=S('circle',{r:11,'class':'halo'},hg),c=S('circle',{r:6,'class':'head'},hg);
  if(color){c.style.fill=color;halo.style.fill=color;}
  var t=S('text',{y:-14},hg);t.textContent=text||'';
  var t0=performance.now()+delay,hist=[],started=false;
  function frame(now){
    if(!alive()){g.remove();return;}
    var k=(now-t0)/dur;
    if(k<0){requestAnimationFrame(frame);return;}
    if(!started){started=true;if(cb&&cb.start)cb.start();}
    if(k>=1){hg.remove();trail.forEach(function(tc){tc.remove();});if(cb&&cb.end)cb.end();ripple();return;}
    var e=ease(k),pt=at(e);
    path.style.strokeDashoffset=plen*(1-e);
    hist.unshift(pt);if(hist.length>12)hist.pop();
    hg.setAttribute('opacity',Math.min(1,k*8));hg.setAttribute('transform','translate('+pt[0]+','+pt[1]+')');
    trail.forEach(function(tc,i){var h=hist[Math.min(hist.length-1,(i+1)*2)];tc.setAttribute('cx',h[0]);tc.setAttribute('cy',h[1]);tc.setAttribute('opacity',(0.45-i*0.08)*Math.min(1,k*6));});
    requestAnimationFrame(frame);
  }
  function ripple(){
    var r=S('circle',{cx:p2[0],cy:p2[1],r:6,'class':'ripple'},g);if(color)r.style.stroke=color;var r0=performance.now();
    (function rf(n){if(!alive()){g.remove();return;}var q=(n-r0)/550;if(q>=1){g.remove();return;}
      r.setAttribute('r',6+ease(q)*20);r.setAttribute('opacity',0.8*(1-q));path.style.opacity=1-q;requestAnimationFrame(rf);})(r0);
  }
  requestAnimationFrame(frame);
}
function fmtTerm(t){
  return esc(t).split('\n').map(function(l){
    if(l.indexOf('$ ')===0)return '<span class="c-cmd">'+l+'</span>';
    if(l.charAt(0)==='#')return '<span class="c-mut">'+l+'</span>';
    if(/^(Warning|Error)/.test(l))return '<span class="c-bad">'+l+'</span>';
    return l;
  }).join('\n');
}
function key(a,b){return [a,b].sort().join('|');}
function strip(h){var d=document.createElement('div');d.innerHTML=h;return d.textContent;}
function englishVoices(){try{return (window.speechSynthesis.getVoices()||[]).filter(function(v){return /^en(-|_|$)/i.test(v.lang);});}catch(e){return [];}}
function pickVoice(){
  var vs=englishVoices();if(!vs.length)return null;
  if(VIEW.voiceName){var m=vs.filter(function(v){return v.name===VIEW.voiceName;})[0];if(m)return m;}
  var pref=['en-IN','en-GB','en-US'];for(var i=0;i<pref.length;i++){var f=vs.filter(function(v){return v.lang.replace('_','-')===pref[i];})[0];if(f)return f;}
  return vs[0];
}
function speak(t){
  try{var s=window.speechSynthesis;if(!s)return;s.cancel();if(!t)return;
    var u=new SpeechSynthesisUtterance(t),v=pickVoice();
    if(v){u.voice=v;u.lang=v.lang;}else u.lang='en-US';u.rate=VIEW.rate||1;s.speak(u);}catch(e){}
}
function fillVoiceSelects(){
  var vs=englishVoices();
  document.querySelectorAll('.vsel').forEach(function(sel){
    var cur=(pickVoice()||{}).name;
    sel.innerHTML=vs.length?vs.map(function(v){return '<option value="'+esc(v.name)+'"'+(v.name===cur?' selected':'')+'>'+esc(v.name)+' ('+v.lang+')</option>';}).join(''):'<option>English voice nahi mili</option>';
    sel.hidden=!VIEW.voice;});
}
if(window.speechSynthesis){try{speechSynthesis.onvoiceschanged=fillVoiceSelects;}catch(e){}}
function info(label){
  var l=String(label).toLowerCase(),I=window.BOX_INFO||[],i;
  for(i=0;i<I.length;i++)if(l.indexOf(I[i][0])>=0)return {t:I[i][1],d:I[i][2],g:I[i][3]||''};
  var G=window.GLOSSARY||[];
  for(i=0;i<G.length;i++){var term=G[i][0].toLowerCase();if(term.length>2&&l.indexOf(term)>=0)return {t:G[i][0],d:G[i][1],g:G[i][0]};}
  return null;
}
function saveView(){try{localStorage.setItem('k8slab-view',JSON.stringify(VIEW));}catch(e){}}
function paintChips(){document.querySelectorAll('.vchip').forEach(function(c){c.setAttribute('aria-pressed',VIEW[c.dataset.v]?'true':'false');});fillVoiceSelects();}

function Scene(host,def){
  var me=this;
  this.def=def;this.i=0;this.timer=null;this.token=0;this.speed=1;this.playing=false;this.asked={};this.camTok=0;
  this.cam=[0,0,def.vb[0],def.vb[1]];this.lastTerm=null;
  this.byId={};def.boxes.forEach(function(b){me.byId[b.id]=b;});
  var r=this.root=document.createElement('div');r.className='scene';
  r.innerHTML='<div class="scene-head"><h3>'+esc(def.title)+'</h3><p>'+(def.lead||'')+'</p></div>'+
   '<div class="ctrl" role="group" aria-label="Scene controls">'+
   '<button class="btn" data-a="prev" title="Left arrow">&lsaquo; Pichla</button>'+
   '<button class="btn primary" data-a="play" title="Space">&#9654; Auto-play</button>'+
   '<button class="btn" data-a="next" title="Right arrow">Agla &rsaquo;</button>'+
   '<button class="btn ghost" data-a="reset">Shuru se</button>'+
   '<label class="sel">Speed <select data-a="speed"><option value="0.6">Slow</option><option value="1" selected>Normal</option><option value="1.8">Fast</option></select></label>'+
   '<span class="count" aria-live="polite"></span></div>'+
   '<div class="vrow" role="group" aria-label="View options"><span>View:</span>'+
   '<button class="vchip" data-v="cam" title="Camera kaam wali jagah par zoom karega">Camera zoom</button>'+
   '<button class="vchip" data-v="spot" title="Baaki cheezein dhundhli">Spotlight</button>'+
   '<button class="vchip" data-v="ask" title="Agle step se pehle sawaal">Socho mode</button>'+
   '<button class="vchip" data-v="voice" title="Har step English mein bol kar samjhayega">Voice (English)</button>'+
   '<select class="vsel" aria-label="English voice" hidden></select>'+
   '<span class="vhint">Diagram ke kisi bhi box par click karo</span></div>'+
   '<div class="sprog"><i></i></div>'+
   '<div class="svgwrap"><svg role="img" aria-label="'+esc(def.title)+'"></svg><div class="pop" hidden></div></div>'+
   '<div class="story"><div class="narr"><div class="kicker"></div><h4></h4><div class="easy" hidden></div><ol class="beats" hidden></ol><div class="txt"></div><div class="tip" hidden></div><div class="askbox" hidden></div></div><pre class="term" aria-label="terminal output"></pre></div>'+
   '<ol class="steps"></ol>';
  host.appendChild(r);
  this.svg=r.querySelector('svg');this.svg.setAttribute('viewBox',this.cam.join(' '));this.pop=r.querySelector('.pop');
  var ol=r.querySelector('.steps');
  def.steps.forEach(function(s,i){var li=document.createElement('li');li.innerHTML='<button data-a="go" data-i="'+i+'"><span class="n">'+(i+1)+'</span>'+esc(s.title.replace(/<[^>]+>/g,''))+(s.ask?' <span class="q">?</span>':'')+'</button>';ol.appendChild(li);});
  r.addEventListener('click',function(e){
    var b=e.target.closest('[data-a]');
    if(b){var a=b.getAttribute('data-a');
      if(a==='next')me.next(true);else if(a==='prev')me.go(me.i-1);else if(a==='play')me.toggle();
      else if(a==='reset'){me.pause();me.asked={};me.go(0);}else if(a==='go'){me.pause();me.go(+b.getAttribute('data-i'));}
      return;}
    var v=e.target.closest('.vchip');
    if(v){VIEW[v.dataset.v]=!VIEW[v.dataset.v];saveView();paintChips();
      if(v.dataset.v==='voice'){if(VIEW.voice)speak(me.sayText());else speak('');}
      me.render(false);return;}
    var box=e.target.closest('.sv-box');
    if(box){me.showPop(box.getAttribute('data-id'),e);return;}
    if(!e.target.closest('.pop'))me.pop.hidden=true;
  });
  r.addEventListener('keydown',function(e){
    if(e.target.tagName==='SELECT')return;
    if(e.key==='Escape'){me.pop.hidden=true;return;}
    var box=e.target.closest&&e.target.closest('.sv-box');
    if(box&&(e.key==='Enter'||e.key===' ')){e.preventDefault();me.showPop(box.getAttribute('data-id'),null,box);return;}
    if(e.target.tagName==='BUTTON'&&(e.key===' '||e.key==='Enter'))return;
    if(e.key==='ArrowRight'){e.preventDefault();me.next(true);}
    else if(e.key==='ArrowLeft'){e.preventDefault();me.go(me.i-1);}
    else if(e.key===' '){e.preventDefault();me.toggle();}
  });
  r.tabIndex=-1;
  r.querySelector('select[data-a="speed"]').addEventListener('change',function(e){me.speed=+e.target.value;if(me.playing)me.schedule();});
  r.querySelector('.vsel').addEventListener('change',function(e){VIEW.voiceName=e.target.value;saveView();fillVoiceSelects();speak(me.sayText());});
  scenes.push(this);paintChips();
  this.go(0,false);
}
Scene.prototype.sayText=function(){var st=this.def.steps[this.i];return st.say||st.easy||strip(st.text).slice(0,280);};
Scene.prototype.last=function(){return this.def.steps.length-1;};
Scene.prototype.go=function(i,anim){
  i=Math.max(0,Math.min(this.last(),i));this.i=i;this.token++;this.pop.hidden=true;
  this.root.querySelector('.narr').classList.remove('asking');this.root.querySelector('.askbox').hidden=true;
  this.render(anim!==false);
  if(this.playing)this.schedule();
  if(i===this.last()&&window.K&&window.K.sceneDone)window.K.sceneDone(this.def.title);
};
Scene.prototype.next=function(user){
  if(this.i>=this.last()){this.pause();return;}
  var n=this.i+1,st=this.def.steps[n];
  if(user&&VIEW.ask&&st.ask&&!this.asked[n]){this.pause();this.showAsk(n);return;}
  this.go(n);
};
Scene.prototype.toggle=function(){
  if(this.playing){this.pause();return;}
  if(this.i>=this.last())this.go(0,false);
  this.playing=true;this.root.querySelector('[data-a="play"]').innerHTML='&#10074;&#10074; Pause';this.schedule();
};
Scene.prototype.pause=function(){
  this.playing=false;clearTimeout(this.timer);
  var b=this.root.querySelector('[data-a="play"]');if(b)b.innerHTML='&#9654; Auto-play';
};
Scene.prototype.schedule=function(){
  var me=this;clearTimeout(this.timer);
  var st=this.def.steps[this.i];
  var ms=(7500+(st.packets?st.packets.length*700:0)+(VIEW.voice?Math.max(0,(st.say||'').split(' ').length*380-5000):0))/this.speed;
  this.timer=setTimeout(function(){if(me.i>=me.last()){me.pause();return;}me.go(me.i+1);},ms);
};
Scene.prototype.showAsk=function(n){
  var me=this,q=this.def.steps[n].ask,box=this.root.querySelector('.askbox'),narr=this.root.querySelector('.narr');
  narr.classList.add('asking');box.hidden=false;
  box.innerHTML='<div class="kicker">Socho! Step '+(n+1)+' se pehle</div><h4>'+q.q+'</h4>'+
    q.o.map(function(o,j){return '<button class="ask-opt" data-j="'+j+'">'+o+'</button>';}).join('')+
    '<div class="ask-fb"></div><button class="btn ghost ask-skip">Seedha dekho &rsaquo;</button>';
  box.querySelectorAll('.ask-opt').forEach(function(b){b.onclick=function(){
    var j=+b.dataset.j,ok=j===q.a;
    box.querySelectorAll('.ask-opt').forEach(function(x,k){x.disabled=true;if(k===q.a)x.classList.add('right');});
    if(!ok)b.classList.add('wrong');
    box.querySelector('.ask-fb').innerHTML='<div class="callout"><b class="t">'+(ok?'Bilkul sahi!':'Nahi, dekho kyun')+'</b>'+q.why+'</div>';
    box.querySelector('.ask-skip').textContent='Ab animation dekho \u203A';box.querySelector('.ask-skip').classList.add('primary');
    if(window.K&&window.K.onAsk)window.K.onAsk(ok);
  };});
  box.querySelector('.ask-skip').onclick=function(){me.asked[n]=true;me.go(n);};
  var first=box.querySelector('.ask-opt');if(first)first.focus({preventScroll:true});
};
Scene.prototype.state=function(i){
  var vis=new Set(),ov={},term='';
  this.def.boxes.forEach(function(b){if(!b.hidden)vis.add(b.id);});
  for(var k=0;k<=i;k++){
    var s=this.def.steps[k];
    (s.show||[]).forEach(function(id){vis.add(id);});
    (s.hide||[]).forEach(function(id){vis.delete(id);});
    if(s.set)for(var id in s.set)ov[id]=Object.assign(ov[id]||{},s.set[id]);
    if(s.term!==undefined)term=s.term;
  }
  return {vis:vis,ov:ov,term:term};
};
Scene.prototype.boxText=function(id){
  var st=this.state(this.i),b=this.byId[id],o=st.ov[id]||{};
  return {l:o.l!==undefined?o.l:b.l,s:o.s!==undefined?o.s:(b.s||''),st:o.st||b.st||''};
};
Scene.prototype.showPop=function(id,e,el){
  var b=this.byId[id];if(!b)return;
  var bt=this.boxText(id),inf=info(bt.l.split('\n')[0])||info(b.l);
  var stName={ok:'Theek / Running',pending:'Chal raha / intezaar',bad:'Problem / band'}[bt.st]||'';
  this.pop.innerHTML='<button class="pop-x" aria-label="Band karo">&times;</button><b>'+esc(bt.l.replace(/\n/g,' '))+'</b>'+
    (inf?'<p>'+esc(inf.d)+'</p>':'')+
    (bt.s?'<div class="pop-now"><small>IS STEP MEIN</small>'+esc(bt.s).replace(/\n/g,'<br>')+'</div>':'')+
    (stName?'<div class="pop-st st-'+bt.st+'">'+stName+'</div>':'')+
    (inf&&inf.g&&window.K&&window.K.showTab?'<button class="btn ghost pop-g">Glossary mein "'+esc(inf.g)+'"</button>':'');
  var wrap=this.pop.parentNode,wr=wrap.getBoundingClientRect(),x,y;
  if(e){x=e.clientX-wr.left+wrap.scrollLeft;y=e.clientY-wr.top;}else{var r2=el.getBoundingClientRect();x=r2.left-wr.left+r2.width/2+wrap.scrollLeft;y=r2.bottom-wr.top;}
  this.pop.hidden=false;
  var pw=this.pop.offsetWidth;x=Math.max(8+wrap.scrollLeft,Math.min(wrap.scrollLeft+wrap.clientWidth-pw-8,x-pw/2));
  this.pop.style.left=x+'px';this.pop.style.top=Math.min(y+12,wrap.clientHeight-40)+'px';
  var me=this;this.pop.querySelector('.pop-x').onclick=function(){me.pop.hidden=true;};
  var g=this.pop.querySelector('.pop-g');if(g)g.onclick=function(){window.K.showTab('glossary',inf.g);};
};
Scene.prototype.camTarget=function(ids){
  var vb=this.def.vb,full=[0,0,vb[0],vb[1]],me=this;
  if(!VIEW.cam||!ids.length)return full;
  var x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;
  ids.forEach(function(id){var b=me.byId[id];if(!b)return;x1=Math.min(x1,b.x);y1=Math.min(y1,b.y);x2=Math.max(x2,b.x+b.w);y2=Math.max(y2,b.y+b.h);});
  if(x1>x2)return full;
  x1-=50;y1-=60;x2+=50;y2+=50;
  var w=x2-x1,h=y2-y1,ar=vb[0]/vb[1];
  w=Math.max(w,vb[0]*0.7);h=Math.max(h,vb[1]*0.7);
  if(w/h>ar)h=w/ar;else w=h*ar;
  if(w>=vb[0]*0.92||h>=vb[1]*0.92)return full;
  var cx=(x1+x2)/2,cy=(y1+y2)/2,x=Math.max(0,Math.min(vb[0]-w,cx-w/2)),y=Math.max(0,Math.min(vb[1]-h,cy-h/2));
  return [x,y,w,h];
};
Scene.prototype.camTo=function(t,anim){
  var me=this,from=this.cam.slice(),t0=performance.now(),tok=++this.camTok;
  if(!anim||reduce){this.cam=t;this.svg.setAttribute('viewBox',t.join(' '));return;}
  (function f(n){if(tok!==me.camTok)return;var k=Math.min(1,(n-t0)/800),e=ease(k);
    me.cam=from.map(function(v,i){return v+(t[i]-v)*e;});me.svg.setAttribute('viewBox',me.cam.join(' '));
    if(k<1)requestAnimationFrame(f);})(t0);
};
Scene.prototype.typeTerm=function(text,anim){
  var me=this,el=this.root.querySelector('.term'),tok=this.token;
  if(!anim||reduce||text===this.lastTerm){el.innerHTML=fmtTerm(text);this.lastTerm=text;return;}
  this.lastTerm=text;var i=0,stepN=Math.max(3,Math.ceil(text.length/70));
  (function f(){if(tok!==me.token){return;}i+=stepN;
    el.innerHTML=fmtTerm(text.slice(0,i))+'<span class="caret"></span>';el.scrollTop=el.scrollHeight;
    if(i<text.length)requestAnimationFrame(f);else el.innerHTML=fmtTerm(text);})();
};
Scene.prototype.build=function(){
  var me=this,def=this.def,svg=this.svg;svg.innerHTML='';
  this.gP=S('g',{},svg);this.gL=S('g',{},svg);this.gD=S('g',{},svg);this.gB=S('g',{},svg);this.gK=S('g',{},svg);
  this.panelEls=(def.panels||[]).map(function(p){var g=S('g',{'class':'sv-pnl'},me.gP);S('rect',{'class':'sv-panel',x:p.x,y:p.y,width:p.w,height:p.h,rx:12},g);var t=S('text',{'class':'sv-ptitle',x:p.x+12,y:p.y+18},g);t.textContent=p.t;return g;});
  this.linkEls=(def.links||[]).map(function(l){var A=me.byId[l[0]],B=me.byId[l[1]];if(!A||!B)return null;var q=seg(A,B);
    return {a:l[0],b:l[1],k:key(l[0],l[1]),el:S('line',{'class':'sv-link gone',x1:q[0][0],y1:q[0][1],x2:q[1][0],y2:q[1][1]},me.gL)};}).filter(Boolean);
  this.boxEls={};
  def.boxes.forEach(function(b){
    var g=S('g',{'class':'sv-box gone','data-id':b.id,role:'button',tabindex:-1},me.gB);
    S('rect',{x:b.x,y:b.y,width:b.w,height:b.h,rx:9},g);
    var tg=S('g',{'class':'sv-txt'},g),dot=S('circle',{'class':'sv-dot',cx:b.x+b.w-9,cy:b.y+9,r:4},g);
    me.boxEls[b.id]={g:g,tg:tg,dot:dot,sig:null};
  });
};
Scene.prototype.render=function(anim){
  var me=this,def=this.def,step=def.steps[this.i],st=this.state(this.i),token=this.token;
  if(!this.gB)this.build();
  if(reduce)anim=false;
  var focus=new Set(step.focus||[]),pk=new Set();(step.packets||[]).forEach(function(p){pk.add(p[0]);pk.add(p[1]);});
  var lit=new Set();focus.forEach(function(x){lit.add(x);});pk.forEach(function(x){lit.add(x);});
  var spot=VIEW.spot&&lit.size>0;
  (def.panels||[]).forEach(function(p,i){me.panelEls[i].setAttribute('class','sv-pnl'+((p.from||0)>me.i?' gone':''));});
  var act=new Set((step.packets||[]).map(function(p){return key(p[0],p[1]);})),drawn=new Set();
  this.linkEls.forEach(function(L){drawn.add(L.k);var vis=st.vis.has(L.a)&&st.vis.has(L.b),isAct=act.has(L.k),dim=spot&&!isAct&&!(lit.has(L.a)&&lit.has(L.b));
    L.el.setAttribute('class','sv-link'+(vis?'':' gone')+(isAct?' act':'')+(dim?' dim':''));});
  this.gD.innerHTML='';
  act.forEach(function(k){if(drawn.has(k))return;var ab=k.split('|'),A=me.byId[ab[0]],B=me.byId[ab[1]];if(!A||!B||!st.vis.has(ab[0])||!st.vis.has(ab[1]))return;
    var q=seg(A,B);S('line',{'class':'sv-link act'+(anim?' draw':''),x1:q[0][0],y1:q[0][1],x2:q[1][0],y2:q[1][1]},me.gD);});
  def.boxes.forEach(function(b){
    var E=me.boxEls[b.id],vis=st.vis.has(b.id),o=st.ov[b.id]||{},label=o.l!==undefined?o.l:b.l,sub=o.s!==undefined?o.s:(b.s||''),state=o.st||b.st||'';
    var sig=label+'|'+sub+'|'+state,chg=anim&&vis&&E.sig!==null&&E.wasVis&&E.sig!==sig;
    if(E.sig!==sig||!E.built){E.built=true;
      E.tg.innerHTML='';var L=String(label).split('\n'),Sb=sub?String(sub).split('\n'):[],total=15*L.length+13*Sb.length,y=b.y+b.h/2-total/2,cx=b.x+b.w/2;
      L.forEach(function(line,j){var t=S('text',{'class':'sv-t1',x:cx,y:y+15*(j+1)-3},E.tg);t.textContent=line;});
      Sb.forEach(function(line,j){var t=S('text',{'class':'sv-t2',x:cx,y:y+15*L.length+13*(j+1)-3},E.tg);t.textContent=line;});
      if(chg){E.tg.classList.remove('swap');void E.g.getBoundingClientRect();E.tg.classList.add('swap');}}
    E.sig=sig;E.wasVis=vis;
    var cls='sv-box k-'+(b.k||'pod')+(state?' st-'+state:'')+(focus.has(b.id)?' focus':'')+(spot&&!lit.has(b.id)?' dim':'')+(vis?'':' gone')+(chg?' chg':'');
    if(chg&&E.g.classList.contains('chg')){E.g.classList.remove('chg');void E.g.getBoundingClientRect();}
    E.g.setAttribute('class',cls);E.g.setAttribute('tabindex',vis?0:-1);
    E.g.setAttribute('aria-label',String(label).replace(/\n/g,' ')+' (jaankari ke liye click)');
    E.dot.setAttribute('class','sv-dot'+(state?' sd-'+state:' none'));
  });
  this.gK.innerHTML='';var layer=this.gK,svg=this.svg;
  /* narration */
  var r=this.root,narr=r.querySelector('.narr');
  r.querySelector('.kicker').textContent='Step '+(this.i+1)+' / '+def.steps.length;
  r.querySelector('h4').textContent=step.title.replace(/<[^>]+>/g,'');
  r.querySelector('.txt').innerHTML=step.text;
  var ez=r.querySelector('.easy');if(step.easy){ez.hidden=false;ez.innerHTML='<b>Saral bhasha mein:</b> '+step.easy;}else ez.hidden=true;
  var tip=r.querySelector('.tip');if(step.tip){tip.hidden=false;tip.innerHTML='<b>Yaad rakho:</b> '+step.tip;}else tip.hidden=true;
  var beats=r.querySelector('.beats'),P=step.packets||[];
  if(P.length){beats.hidden=false;beats.innerHTML=P.map(function(p){var A=me.byId[p[0]],B=me.byId[p[1]];
      return '<li><span class="bt-from">'+esc((A?A.l:p[0]).split('\n')[0])+'</span><span class="bt-arr"></span><span class="bt-to">'+esc((B?B.l:p[1]).split('\n')[0])+'</span><code>'+esc(p[2]||'')+'</code></li>';}).join('');}
  else{beats.hidden=true;beats.innerHTML='';}
  var lis=beats.querySelectorAll('li');
  if(anim){narr.classList.remove('rev');void narr.offsetWidth;narr.classList.add('rev');}
  if(anim)P.forEach(function(p,idx){
    var A=me.byId[p[0]],B=me.byId[p[1]];if(!A||!B)return;var q=seg(A,B),li=lis[idx];
    fly(layer,q[0],q[1],p[2],p[3],1250/me.speed,(450+idx*950)/me.speed,function(){return me.token===token;},
      {start:function(){if(li)li.classList.add('on');},end:function(){if(li){li.classList.remove('on');li.classList.add('done');}}});
  });
  else lis.forEach(function(li){li.classList.add('done');});
  r.querySelector('.count').textContent=(this.i+1)+' / '+def.steps.length;
  r.querySelector('.sprog i').style.width=((this.i+1)/def.steps.length*100)+'%';
  this.typeTerm(st.term||'# is step mein koi command nahi\n# upar diagram mein kisi box par click karke uski detail dekho',anim);
  r.querySelectorAll('.steps li').forEach(function(li,j){li.className=j<me.i?'done':(j===me.i?'cur':'');});
  var ids=Array.from(lit).filter(function(x){return st.vis.has(x);}),tg=this.camTarget(ids);this.camTo(tg,anim);
  var wrap=svg.parentNode;if(ids.length&&wrap.scrollWidth>wrap.clientWidth+4){var x1=1e9,x2=-1e9;ids.forEach(function(id){var b=me.byId[id];x1=Math.min(x1,b.x);x2=Math.max(x2,b.x+b.w);});
    var f=((x1+x2)/2-tg[0])/tg[2];wrap.scrollTo({left:f*wrap.scrollWidth-wrap.clientWidth/2,behavior:anim?'smooth':'auto'});}
  if(anim&&VIEW.voice)speak(this.sayText());
};

function mount(hostId,defs){
  var host=document.getElementById(hostId);if(!host)return;
  var tab=host.closest('.page');defs.forEach(function(d){sceneTab[d.title]=tab?tab.id:'';});
  var nav=null,holders=[],inst=[];
  if(defs.length>1){nav=document.createElement('div');nav.className='pills';host.appendChild(nav);}
  defs.forEach(function(d,idx){
    var h=document.createElement('div');h.hidden=idx!==0;host.appendChild(h);holders.push(h);
    if(nav){var b=document.createElement('button');b.textContent=d.pill||d.title;b.dataset.title=d.title;b.setAttribute('aria-pressed',idx===0?'true':'false');
      b.addEventListener('click',function(){show(idx);});nav.appendChild(b);}
  });
  function show(idx){
    scenes.forEach(function(s){s.pause();});
    holders.forEach(function(h,j){h.hidden=j!==idx;});
    if(nav)Array.prototype.forEach.call(nav.children,function(b,j){b.setAttribute('aria-pressed',j===idx?'true':'false');});
    if(!inst[idx])inst[idx]=new Scene(holders[idx],defs[idx]);
  }
  show(0);
}

function drawChart(svg,o){
  var W=o.w||640,H=o.h||190,pl=42,pr=14,pt=14,pb=22,ymin=o.ymin||0,ymax=o.ymax||1;
  svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.innerHTML='';
  var n=o.n||60;
  function X(i){return pl+(W-pl-pr)*i/Math.max(1,n-1);}
  function Y(v){return pt+(H-pt-pb)*(1-(v-ymin)/(ymax-ymin));}
  var ticks=o.ticks||4;
  for(var t=0;t<=ticks;t++){
    var v=ymin+(ymax-ymin)*t/ticks,y=Y(v);
    S('line',{'class':'ch-grid',x1:pl,x2:W-pr,y1:y,y2:y},svg);
    var lb=S('text',{'class':'ch-lbl',x:pl-6,y:y+3,'text-anchor':'end'},svg);lb.textContent=(Math.round(v*10)/10)+(o.unit||'');
  }
  (o.hlines||[]).forEach(function(h){
    var y=Y(h.y);S('line',{x1:pl,x2:W-pr,y1:y,y2:y,stroke:h.color||'var(--bad)','stroke-width':1.6,'stroke-dasharray':'6 4'},svg);
    var t2=S('text',{'class':'hl',x:W-pr-2,y:y-4,'text-anchor':'end',fill:h.color||'var(--bad)'},svg);t2.textContent=h.label;
  });
  if(o.xlabel){var xl=S('text',{'class':'ch-lbl',x:W-pr,y:H-5,'text-anchor':'end'},svg);xl.textContent=o.xlabel;}
  o.series.forEach(function(s){
    var d=s.data;if(!d.length)return;var p='';
    d.forEach(function(v,i){
      var x=X(i),y=Y(Math.min(ymax,Math.max(ymin,v)));
      if(i===0)p+='M'+x+' '+y;
      else if(s.step){var py=Y(Math.min(ymax,Math.max(ymin,d[i-1])));p+=' L'+x+' '+py+' L'+x+' '+y;}
      else p+=' L'+x+' '+y;
    });
    if(s.fill){S('path',{d:p+' L'+X(d.length-1)+' '+Y(ymin)+' L'+X(0)+' '+Y(ymin)+' Z',fill:s.color,opacity:.13},svg);}
    var path=S('path',{'class':'ch-line',d:p,stroke:s.color},svg);if(s.dash)path.setAttribute('stroke-dasharray','6 4');
    var lx=X(d.length-1),ly=Y(Math.min(ymax,Math.max(ymin,d[d.length-1])));
    S('circle',{cx:lx,cy:ly,r:4,fill:s.color,'class':'ch-end'},svg);
  });
}

var sims={};
function registerSim(tab,obj){(sims[tab]=sims[tab]||[]).push(obj);}
function activate(tab){
  scenes.forEach(function(s){s.pause();});speak('');
  Object.keys(sims).forEach(function(t){sims[t].forEach(function(o){if(t===tab)o.start();else o.stop();});});
}
window.K={S:S,esc:esc,fly:fly,mount:mount,drawChart:drawChart,reduce:reduce,registerSim:registerSim,activate:activate,sceneTab:sceneTab,VIEW:VIEW};
})();


/* FX: achievement toasts, confetti, animated header network. */
(function(){
'use strict';
var K=window.K;
var th=document.createElement('div');th.className='toast-host';th.setAttribute('aria-live','polite');document.body.appendChild(th);
K.toast=function(title,sub,tag){
  var d=document.createElement('div');d.className='toast';
  d.innerHTML='<small>'+(tag||'Shabash')+'</small><b>'+K.esc(title)+'</b>'+(sub?'<span>'+K.esc(sub)+'</span>':'');
  th.appendChild(d);setTimeout(function(){d.classList.add('out');setTimeout(function(){d.remove();},500);},4600);
};
K.confetti=function(){
  if(K.reduce)return;
  var c=document.createElement('canvas');c.className='confetti';document.body.appendChild(c);
  var x=c.getContext('2d'),W=c.width=innerWidth,H=c.height=innerHeight,cols=['#ffd23f','#3CC4BC','#7FA2FF','#C29BFF','#E5A33B','#FF8FC0'],P=[];
  for(var i=0;i<180;i++)P.push({x:W/2+(Math.random()-.5)*200,y:H*0.35,vx:(Math.random()-.5)*14,vy:-Math.random()*14-4,r:Math.random()*Math.PI,vr:(Math.random()-.5)*.3,c:cols[i%cols.length],w:6+Math.random()*6,h:3+Math.random()*5});
  var t0=performance.now();
  (function f(t){x.clearRect(0,0,W,H);P.forEach(function(p){p.vy+=.35;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.fillRect(-p.w/2,-p.h/2,p.w,p.h);x.restore();});
    if(t-t0<3200)requestAnimationFrame(f);else c.remove();})(t0);
};
})();


/* Remembers which scenes were watched to the end and ticks them. */
(function(){
'use strict';
var K=window.K,P=saved.get('k8slab',{scenes:{},ok:0});
function paint(){document.querySelectorAll('.pills button[data-title]').forEach(function(b){b.classList.toggle('done',!!P.scenes[b.dataset.title]);});}
K.sceneDone=function(t){if(P.scenes[t])return;P.scenes[t]=1;saved.set('k8slab',P);paint();
  K.toast(t,'Saare steps dekh liye. Agla scene ya page try karo.','Scene poora');};
K.onAsk=function(ok){if(!ok)return;P.ok++;saved.set('k8slab',P);if(P.ok===5)K.toast('Predictor','5 baar pehle se sahi andaaza lagaya.');};
setTimeout(paint,0);
})();

