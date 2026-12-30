(function(){
var K=window.K;
/* ---- quiz ---- */
(function(){
  var host=document.getElementById('quiz-root');if(!host)return;
  var Q=[
   ['Cluster ki poori state (desired + actual) kahan store hoti hai?',['kube-scheduler','etcd','kubelet','kube-proxy'],1,'etcd (Raft wala key-value store). Sirf API server hi use seedha padhta/likhta hai.'],
   ['Kaun sa component Pod ko node assign karta hai?',['kube-scheduler','kubelet','controller-manager','containerd'],0,'Scheduler sirf spec.nodeName set karta hai. Container kubelet chalata hai.'],
   ['Deployment -> ? -> Pod. Beech mein kaun hai?',['StatefulSet','Service','ReplicaSet','DaemonSet'],2,'Deployment ReplicaSet banata hai, ReplicaSet Pods. Template badle to naya ReplicaSet bante hi rolling update hota hai.'],
   ['Pod "Running" hai par traffic nahi aa raha. Sabse pehla shak?',['Liveness fail','Readiness probe fail / label mismatch','Image pull error','PVC Pending'],1,'Running != Ready. Readiness fail ya selector mismatch hone par Pod endpoints mein nahi judta.'],
   ['Liveness probe fail hone par kubelet kya karta hai?',['Pod ko traffic se hata deta hai','Container restart karta hai','Pod delete karta hai','Node drain karta hai'],1,'Liveness = restart. Traffic se hatana readiness ka kaam hai.'],
   ['CrashLoopBackOff mein restart delay kaise badhta hai?',['Fixed 30s','10s, 20s, 40s ... max 5 min','Linear +5s','Random'],1,'Exponential backoff, cap 300s. Lagatar 10 min theek chale to reset.'],
   ['Service ka ClusterIP kahan "rehta" hai?',['Ek dedicated Pod mein','kube-proxy ke rules (iptables/IPVS) mein, virtual IP','CoreDNS ke andar','etcd mein interface ban kar'],1,'ClusterIP kisi interface par nahi hota. Node ke netfilter rules packet ka destination badal dete hain.'],
   ['NodePort ki default range?',['1-1024','8000-9000','30000-32767','49152-65535'],2,'30000-32767 (badli ja sakti hai API server flag se).'],
   ['Rolling update mein default maxSurge / maxUnavailable?',['1 / 1','25% / 25%','0 / 100%','50% / 0'],1,'Default 25% / 25%. Surge upar ki taraf round up, unavailable neeche ki taraf round down.'],
   ['HPA CPU utilization kiske percent mein naapta hai?',['Node ki CPU ke','Container ke limit ke','Container ke request ke','Cluster ki total CPU ke'],2,'Request ke percent mein. Isliye requests set karna zaroori hai.'],
   ['HPA default mein scale-down ke liye kitni der wait karta hai (stabilization)?',['0 s','30 s','5 min','1 ghanta'],2,'Default 300 s window: flapping se bachne ke liye. Scale-up mein koi stabilization nahi.'],
   ['Container memory limit se zyada le to kya hota hai?',['CPU jaisa throttle','OOMKilled (exit 137)','Pod Pending','Kuch nahi'],1,'Memory compressible nahi hai: OOMKilled. CPU limit par sirf throttling hoti hai.'],
   ['Secret ki values base64 mein hoti hain. Iska matlab?',['Encrypted hain','Sirf encoded hain, koi bhi decode kar sakta hai','Hash hain','Sirf Pod padh sakta hai'],1,'Base64 encryption nahi hai. etcd encryption + RBAC alag se lagao.'],
   ['PVC delete karne par PV ka kya hota hai?',['Hamesha bacha rehta hai','reclaimPolicy par depend: Delete ya Retain','Hamesha delete','Pod ke saath chala jata hai'],1,'Dynamic provisioning ka default Delete: disk bhi jata hai. Zaroori data ke liye Retain/snapshots.'],
   ['Node achanak mar gayi. Pods default mein kitni der baad evict hote hain?',['Turant','~5 minute (tolerationSeconds: 300) + detection','1 second','Kabhi nahi'],1,'~40-50s detection ke baad taint, phir default 300s toleration, tab Pods delete aur replacement.'],
   ['Namespace "prod" ki Service "db" ka poora DNS naam?',['db.prod.svc.cluster.local','prod.db.local','db.svc.prod','db.cluster.prod'],0,'<service>.<namespace>.svc.<cluster-domain>.'],
   ['Kaun sa object bahar se host/path ke hisaab se HTTP routing karta hai?',['Ingress (+ Ingress Controller)','ConfigMap','NetworkPolicy','ServiceAccount'],0,'Ingress rules batata hai, Ingress Controller unhe lagu karta hai.']
  ];
  Q=Q.concat(window.EXTRA_Q||[]);
  var i=0,score=0,answered=false;
  function render(){
    if(i>=Q.length){
      host.innerHTML='<div class="card"><h3>Quiz khatam: '+score+' / '+Q.length+'</h3><p>'+(score>=Q.length*0.8?'Kamaal! Ab real cluster par try karo (minikube / kind).':score>=Q.length*0.5?'Accha hai. Galat jawabon wale scenes dobara dekho.':'Koi baat nahi. Architecture aur Pod tab ke scenes dobara chalao.')+'</p><button class="btn primary" id="q-again">Dobara khelo</button></div>';
      document.getElementById('q-again').onclick=function(){i=0;score=0;render();};
      if(score>=Q.length*0.8&&K.confetti){K.confetti();K.toast('Quiz champion',score+' / '+Q.length+' sahi');}return;
    }
    var q=Q[i];answered=false;
    host.innerHTML='<div class="card"><div class="q-prog"><i style="width:'+(i/Q.length*100)+'%"></i></div><div class="mcap" style="font:600 12px var(--f-mono);color:var(--muted)">Sawal '+(i+1)+' / '+Q.length+' &middot; score '+score+'</div><h3 style="margin:6px 0 10px;font-size:19px">'+q[0]+'</h3>'+
      q[1].map(function(o,j){return '<button class="q-opt" data-j="'+j+'">'+o+'</button>';}).join('')+'<div id="q-fb" style="margin-top:10px"></div></div>';
    host.querySelectorAll('.q-opt').forEach(function(b){b.onclick=function(){
      if(answered)return;answered=true;var j=+b.dataset.j;
      host.querySelectorAll('.q-opt').forEach(function(x,k){x.disabled=true;if(k===q[2])x.classList.add('right');});
      if(j===q[2])score++;else b.classList.add('wrong');
      document.getElementById('q-fb').innerHTML='<div class="callout"><b class="t">'+(j===q[2]?'Sahi':'Galat')+'</b>'+q[3]+'</div><button class="btn primary" id="q-next">'+(i+1<Q.length?'Agla sawal':'Result dekho')+'</button>';
      document.getElementById('q-next').onclick=function(){i++;render();};
    };});
  }
  render();
})();
})();
