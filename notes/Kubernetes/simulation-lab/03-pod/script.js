/* ---- CrashLoopBackOff demo ---- */
(function(){
  var host=document.getElementById('bo-list');if(!host)return;
  var delays=[10,20,40,80,160,300,300,300],timers=[];
  host.innerHTML='<div class="st" id="bo-st">Status: Running</div>'+delays.map(function(d,i){return '<div class="r"><span>Restart #'+(i+1)+'</span><div class="tr"><i id="bo-b'+i+'"></i></div><span>'+d+'s</span></div>';}).join('');
  function run(){
    timers.forEach(clearTimeout);timers=[];
    var st=document.getElementById('bo-st');
    delays.forEach(function(d,i){document.getElementById('bo-b'+i).style.width='0';});
    st.textContent='Status: Running (container chal raha hai)';st.style.color='var(--ok)';
    function at(ms,fn){timers.push(setTimeout(fn,ms));}
    at(600,function(){st.textContent='Status: Error (exit code 1) -> kubelet restart karne wala hai';st.style.color='var(--bad)';});
    delays.forEach(function(d,i){
      at(1500+i*1300,function(){
        document.getElementById('bo-b'+i).style.width=(d/300*100)+'%';
        st.textContent='Status: CrashLoopBackOff (agla restart '+d+' second baad)';st.style.color='var(--warn)';});
    });
    at(1500+delays.length*1300,function(){st.textContent='Status: ab har ~5 minute mein ek restart. 10 minute tak theek chala to delay reset.';st.style.color='var(--ink)';});
  }
  document.getElementById('bo-play').addEventListener('click',run);
  run();
})();
