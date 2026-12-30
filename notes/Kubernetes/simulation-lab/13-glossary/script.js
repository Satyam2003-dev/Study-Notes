/* The searchable list. The words themselves are in ../glossary.js. */
(function(){
'use strict';
var G=window.GLOSSARY;
var host=document.getElementById('gl-root');if(!host)return;
host.innerHTML='<input class="gl-in" id="gl-q" placeholder="Shabd dhoondo, jaise: probe, taint, PVC" aria-label="Glossary search"><div class="mcap" id="gl-n"></div><div class="gl" id="gl-list"></div>';
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function render(){var q=document.getElementById('gl-q').value.trim().toLowerCase();
  var L=G.filter(function(g){return !q||(g.join(' ').toLowerCase().indexOf(q)>=0);});
  document.getElementById('gl-n').textContent=L.length+' / '+G.length+' shabd';
  document.getElementById('gl-list').innerHTML=L.map(function(g){return '<div class="card"><h3>'+esc(g[0])+'</h3><p>'+esc(g[1])+'</p><p class="ex">Udaharan: '+esc(g[2])+'</p></div>';}).join('');}
document.getElementById('gl-q').addEventListener('input',render);render();
var w=saved.get('lab-word','');if(w){saved.set('lab-word','');document.getElementById('gl-q').value=w;render();}
})();
