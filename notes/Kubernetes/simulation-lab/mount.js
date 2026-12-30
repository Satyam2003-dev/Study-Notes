/* Puts each scene where the lesson has a place for it, and runs a simulation only while its page is open. */
(function(){
'use strict';
var K=window.K,SC=window.SCENES||{};
K.mount('arch-scenes',[SC.A1,SC.A2,SC.A3,SC.A4]);
K.mount('cont-scene',[SC.C1]);
K.mount('wl-scenes',[SC.W1,SC.W3]);
K.mount('drain-scene',[SC.D1]);
K.mount('sa-scene',[SC.SA1]);
K.mount('pod-scene',[SC.P1]);
K.mount('net-scenes',[SC.N1,SC.N2]);
K.mount('sto-scenes',[SC.S1,SC.S2]);

/* ---- pages: a simulation runs only while its page is open ---- */
document.addEventListener('pagechange',function(e){K.activate(e.detail);});
K.showTab=function(n,q){saved.set('lab-word',q);location.href='../'+(window.topic.lessons.find(function(l){return /glossary$/.test(l[0]);})||[''])[0]+'/index.html';};
})();
