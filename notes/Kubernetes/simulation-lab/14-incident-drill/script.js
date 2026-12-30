/* Incident Drill: on-call game. Alert aata hai, symptoms padho, sahi fix chuno, ghadi chal rahi hai. */
(function(){
'use strict';
var K=window.K,host=document.getElementById('drill-root');if(!host)return;
var T=40;
var I=[
 {sev:'SEV2',title:'checkout-api: CrashLoopBackOff',alert:'checkout-api ke 3/3 Pods crash ho rahe hain. Checkout page 502 de raha hai.',
  term:'$ kubectl get pods -l app=checkout-api\nNAME                     READY  STATUS             RESTARTS\ncheckout-api-6f9c-2kq8p  0/1    CrashLoopBackOff   6\ncheckout-api-6f9c-9xv4t  0/1    CrashLoopBackOff   6\n\n$ kubectl logs checkout-api-6f9c-2kq8p --previous\nStarting checkout-api v4.2.0...\nFATAL: environment variable DATABASE_URL is not set\nprocess exited with code 1',
  opts:['Memory limit 2Gi kar do','Missing env DATABASE_URL Secret se jodo (secretKeyRef)','Node drain karke doosri node par bhejo','Replicas 3 se 10 kar do'],ok:1,
  fix:'$ kubectl set env deploy/checkout-api --from=secret/checkout-db\ndeployment.apps/checkout-api env updated\n$ kubectl rollout status deploy/checkout-api\ndeployment "checkout-api" successfully rolled out',
  why:'Log saaf bata raha hai: config missing. Exit code 1 = app ka apna error. Memory, node ya replicas se kuch nahi badlega. Hamesha pehle <code>kubectl logs --previous</code>.'},
 {sev:'SEV2',title:'report-worker baar baar restart',alert:'report-worker har ~4 minute mein restart ho raha hai. Reports adhoori.',
  term:'$ kubectl describe pod report-worker-7b5d-q2m1x\n    Last State:   Terminated\n      Reason:     OOMKilled\n      Exit Code:  137\n    Limits:\n      memory:     256Mi\n\n$ kubectl top pod report-worker-7b5d-q2m1x\nNAME                       CPU    MEMORY\nreport-worker-7b5d-q2m1x   210m   251Mi',
  opts:['CPU limit badhao','Liveness probe hatao','Memory limit badhao (aur leak check karo)','Image tag latest kar do'],ok:2,
  fix:'$ kubectl set resources deploy/report-worker --limits=memory=768Mi --requests=memory=512Mi\ndeployment.apps/report-worker resource requirements updated',
  why:'OOMKilled + 137 = memory limit paar. CPU limit sirf throttle karta hai, maarta nahi. Limit badhao, phir dekho memory badhti hi to nahi ja rahi (leak).'},
 {sev:'SEV3',title:'ml-trainer Pending hai',alert:'Naya ml-trainer 20 minute se Pending hai.',
  term:'$ kubectl describe pod ml-trainer-0\nEvents:\n  Warning  FailedScheduling  0/3 nodes are available:\n  3 Insufficient cpu. preemption: 0/3 nodes are available.\n\n$ kubectl get pod ml-trainer-0 -o jsonpath="{..resources}"\n{"requests":{"cpu":"16","memory":"8Gi"}}\n# har node: 8 CPU',
  opts:['Pod delete karke dobara banao','CPU request node size ke andar lao, ya badi node pool jodo','imagePullPolicy Always karo','Readiness probe theek karo'],ok:1,
  fix:'$ kubectl patch statefulset ml-trainer --type merge -p \\\n  \'{"spec":{"template":{"spec":{"containers":[{"name":"t","resources":{"requests":{"cpu":"6"}}}]}}}}\'\npod/ml-trainer-0 Scheduled -> Running',
  why:'Scheduler sirf requests dekhta hai. 16 CPU maangoge aur sabse badi node 8 ki hai to kabhi schedule nahi hoga. Dobara banane se kuch nahi badlega.'},
 {sev:'SEV2',title:'Deploy ke baad naye Pods start hi nahi',alert:'v2.1 deploy kiya, rollout atka hua hai.',
  term:'$ kubectl get pods -l app=web\nNAME                   READY  STATUS\nweb-5c7d8-4mh2s        1/1    Running        # v2.0\nweb-6a1f3-p9x7k        0/1    ImagePullBackOff\n\n$ kubectl describe pod web-6a1f3-p9x7k\n  Failed to pull image "ghcr.io/acme/web:v2.1":\n  manifest unknown: manifest not found',
  opts:['Node restart karo','Image tag sahi karo (registry mein v2.1 push hua hi nahi)','maxUnavailable 100% karo','Service delete karke banao'],ok:1,
  fix:'$ kubectl rollout undo deploy/web       # pehle users bachao\n$ docker push ghcr.io/acme/web:v2.1     # CI theek karo\n$ kubectl set image deploy/web web=ghcr.io/acme/web:v2.1',
  why:'"manifest not found" = registry mein woh tag hai hi nahi. Rolling update ki wajah se purana v2.0 Pod abhi bhi traffic sambhal raha hai: koi outage nahi. maxUnavailable 100% karna to sab purane bhi hata deta.'},
 {sev:'SEV1',title:'payments Service: connection refused',alert:'Saare Pods Running aur Ready hain, phir bhi payments.svc par connection refused!',
  term:'$ kubectl get svc payments -o jsonpath="{.spec.selector}"\n{"app":"payment"}\n\n$ kubectl get pods --show-labels | grep pay\npayments-7c9d-x1  1/1  Running  app=payments,pod-template-hash=7c9d\n\n$ kubectl get endpointslices -l kubernetes.io/service-name=payments\nNAME             ENDPOINTS\npayments-8fk2l   <unset>',
  opts:['Pods restart karo','Service selector app=payments karo (typo)','CoreDNS restart karo','NodePort mein badlo'],ok:1,
  fix:'$ kubectl patch svc payments -p \'{"spec":{"selector":{"app":"payments"}}}\'\n$ kubectl get endpointslices -l kubernetes.io/service-name=payments\npayments-8fk2l   10.244.1.17:8080,10.244.2.9:8080',
  why:'Endpoints khali = Service ka selector kisi Pod se match nahi karta. "payment" vs "payments". DNS theek hai (IP mil raha hai), problem selector mein.'},
 {sev:'SEV2',title:'Java app har 30s mein restart',alert:'Naya spring-app kabhi Ready nahi hota, RESTARTS badhte ja rahe hain.',
  term:'$ kubectl describe pod spring-app-55f-k2\n  Liveness:  http-get :8080/actuator/health delay=10s period=10s #failure=2\n  Warning  Unhealthy  Liveness probe failed: connection refused\n  Normal   Killing    Container failed liveness probe, will be restarted\n\n$ kubectl logs spring-app-55f-k2\n... Started SpringApplication in 47.3 seconds   (pichli baar)',
  opts:['Liveness probe ka path badlo','startupProbe lagao (jaise failureThreshold 30, period 2s)','Memory limit kam karo','restartPolicy Never karo'],ok:1,
  fix:'startupProbe:\n  httpGet: {path: /actuator/health, port: 8080}\n  periodSeconds: 2\n  failureThreshold: 30     # 60s tak boot ki mohlat\n$ kubectl apply -f spring-app.yaml',
  why:'App 47s mein boot hoti hai, liveness ~30s mein maar deti hai: death loop. startupProbe pass hone tak liveness band rehti hai. Path sahi hai (connection refused = abhi port khula hi nahi).'},
 {sev:'SEV3',title:'CI pipeline: deploy step fail',alert:'GitLab runner ka deploy job 403 de raha hai.',
  term:'$ kubectl set image deploy/web web=web:v9 -n prod\nError from server (Forbidden): deployments.apps "web" is forbidden:\nUser "system:serviceaccount:ci:deployer" cannot patch resource\n"deployments" in API group "apps" in the namespace "prod"\n\n$ kubectl get rolebinding -n prod | grep deployer\n(kuch nahi)',
  opts:['deployer ko cluster-admin de do','prod mein Role (deployments: get, patch) + RoleBinding deployer SA ke liye','API server restart karo','Token naya banao'],ok:1,
  fix:'$ kubectl create role deployer -n prod --verb=get,list,patch --resource=deployments\n$ kubectl create rolebinding ci-deploy -n prod --role=deployer \\\n    --serviceaccount=ci:deployer\n$ kubectl auth can-i patch deploy -n prod --as=system:serviceaccount:ci:deployer\nyes',
  why:'403 = pehchaan sahi, permission nahi (401 hota to token ki problem). cluster-admin bhi chalega, par woh poore cluster ki chaabi hai. Least privilege: sirf jo chahiye.'},
 {sev:'SEV1',title:'Policy lagate hi sab apps tooti',alert:'Security team ne default-deny lagaya. Ab apps "could not resolve host" de rahi hain.',
  term:'$ kubectl exec web-1 -- nslookup orders\n;; connection timed out; no servers could be reached\n\n$ kubectl get networkpolicy -n shop\nNAME                 POD-SELECTOR   AGE\ndefault-deny-all     <none>         4m\n# policyTypes: [Ingress, Egress]',
  opts:['CoreDNS ke replicas badhao','Egress allow karo kube-dns (kube-system) ki taraf UDP/TCP 53','NetworkPolicy wale namespace ko delete karo','Pods ka hostNetwork true karo'],ok:1,
  fix:'kind: NetworkPolicy\nmetadata: {name: allow-dns, namespace: shop}\nspec:\n  podSelector: {}\n  policyTypes: [Egress]\n  egress:\n  - to:\n    - namespaceSelector: {matchLabels: {kubernetes.io/metadata.name: kube-system}}\n      podSelector: {matchLabels: {k8s-app: kube-dns}}\n    ports: [{protocol: UDP, port: 53},{protocol: TCP, port: 53}]',
  why:'Egress deny ne DNS bhi rok diya. Har egress-deny ke saath DNS allow rule chahiye. CoreDNS theek chal raha hai, Pods use tak pahunch hi nahi pa rahe.'},
 {sev:'SEV3',title:'Node upgrade atka: drain khatam nahi hota',alert:'kubectl drain node-4 20 minute se chal raha hai.',
  term:'$ kubectl drain node-4 --ignore-daemonsets\nevicting pod prod/api-7f9-a1\nerror when evicting pods/"api-7f9-a1" (will retry after 5s):\nCannot evict pod as it would violate the pod\'s disruption budget.\n\n$ kubectl get pdb api -n prod\nNAME  MIN AVAILABLE  ALLOWED DISRUPTIONS\napi   3              0\n$ kubectl get deploy api -n prod   # replicas: 3',
  opts:['--force --grace-period=0 lagao','PDB minAvailable 3 se maxUnavailable 1 karo (ya replicas badhao)','Node ko reboot kar do','PDB delete hone tak intezaar'],ok:1,
  fix:'$ kubectl patch pdb api -n prod --type merge \\\n    -p \'{"spec":{"minAvailable":null,"maxUnavailable":1}}\'\n$ kubectl drain node-4 --ignore-daemonsets\nnode/node-4 drained',
  why:'minAvailable = replicas matlab ALLOWED DISRUPTIONS hamesha 0: drain kabhi poora nahi hoga. --force PDB ko bypass nahi karta Eviction API mein, aur zabardasti karne se downtime ho sakta hai.'},
 {sev:'SEV2',title:'Black Friday: latency 2 second',alert:'p95 latency 40ms se 2s. HPA 10/10 par atka.',
  term:'$ kubectl get hpa web\nNAME  REFERENCE       TARGETS    MINPODS  MAXPODS  REPLICAS\nweb   Deployment/web  187%/60%   3        10       10\n\n$ kubectl get pods -l app=web | grep Pending\n(kuch nahi)\n$ kubectl top nodes\nnode-1  41%  node-2  38%  node-3  44%',
  opts:['HPA delete karo','HPA maxReplicas badhao (nodes mein jagah hai)','CPU limit hatao saare Pods se','Service ko LoadBalancer banao'],ok:1,
  fix:'$ kubectl patch hpa web -p \'{"spec":{"maxReplicas":40}}\'\nhorizontalpodautoscaler.autoscaling/web patched\n# 30s baad: REPLICAS 24, TARGETS 61%/60%, p95 48ms',
  why:'HPA apni max (10) par atka hai aur nodes khali hain. Ceiling badhao. Agar nodes bhi full hote to Cluster Autoscaler/Karpenter chahiye hota.'}
];
var st;
function shuffle(a){return a.map(function(x){return [Math.random(),x];}).sort(function(p,q){return p[0]-q[0];}).map(function(p){return p[1];});}
function startScreen(){
  host.innerHTML='<div class="pager"><div class="alert resolved"><span class="siren"></span><div><b>On-call shift shuru hone wali hai</b><br><small>'+I.length+' incidents. Har ek ke liye '+T+' second. Jaldi aur sahi = zyada points. Lagatar sahi = streak bonus.</small></div></div>'+
  '<div class="drill-start"><div class="big">PAGER</div><p>Asli production jaisi problems: logs, describe output, events. Tumhe padhna hai aur sahi fix chunna hai. Har jawab ke baad poori wajah aur fix command milegi.</p>'+
  '<button class="mbtn hot" id="dr-go" style="font-size:16px;padding:12px 22px">Shift shuru karo</button></div></div>';
  document.getElementById('dr-go').onclick=function(){st={i:0,score:0,streak:0,best:0,right:0,list:shuffle(I.slice())};next();};
}
function type(el,text,cb){
  if(K.reduce){el.textContent=text;if(cb)cb();return;}
  var i=0;el.textContent='';var iv=setInterval(function(){i+=4;el.textContent=text.slice(0,i);el.scrollTop=el.scrollHeight;if(i>=text.length){clearInterval(iv);if(cb)cb();}},14);st.iv=iv;
}
function next(){
  clearInterval(st.timer);clearInterval(st.iv);
  if(st.i>=st.list.length)return end();
  var q=st.list[st.i],order=shuffle([0,1,2,3]);st.left=T;st.done=false;
  host.innerHTML='<div class="pager">'+
   '<div class="drill-hud"><span>Incident <b>'+(st.i+1)+'/'+st.list.length+'</b></span><span>Score <b id="dr-sc">'+st.score+'</b></span><span>Streak <b>'+st.streak+'</b></span><span>Time <b id="dr-t">'+T+'s</b></span></div>'+
   '<div class="tbar"><i id="dr-bar"></i></div>'+
   '<div class="alert" id="dr-al"><span class="siren"></span><div><small class="sev">'+q.sev+' &middot; FIRING</small><br><b>'+q.title+'</b><br><small>'+q.alert+'</small></div></div>'+
   '<pre class="term drill-term" id="dr-term"></pre>'+
   '<div class="drill-q">Tum kya karoge?</div><div id="dr-opts">'+order.map(function(o){return '<button class="dopt" data-o="'+o+'">'+K.esc(q.opts[o])+'</button>';}).join('')+'</div>'+
   '<div id="dr-fb"></div></div>';
  type(document.getElementById('dr-term'),q.term);
  host.querySelectorAll('.dopt').forEach(function(b){b.onclick=function(){answer(+b.dataset.o,b);};});
  st.timer=setInterval(function(){st.left-=.1;var bar=document.getElementById('dr-bar'),t=document.getElementById('dr-t');if(!bar){clearInterval(st.timer);return;}
    bar.style.width=Math.max(0,st.left/T*100)+'%';t.textContent=Math.ceil(Math.max(0,st.left))+'s';if(st.left<=0)answer(-1,null);},100);
}
function answer(o,btn){
  if(st.done)return;st.done=true;clearInterval(st.timer);clearInterval(st.iv);
  var q=st.list[st.i],ok=o===q.ok,pts=0;
  document.getElementById('dr-term').textContent=q.term;
  host.querySelectorAll('.dopt').forEach(function(b){b.disabled=true;if(+b.dataset.o===q.ok)b.classList.add('right');});
  var pager=host.querySelector('.pager');
  if(ok){st.streak++;st.right++;st.best=Math.max(st.best,st.streak);pts=100+Math.round(st.left*4)+(st.streak>1?st.streak*25:0);st.score+=pts;
    var al=document.getElementById('dr-al');al.classList.add('resolved');al.querySelector('.sev').textContent=q.sev+' \u00B7 RESOLVED';}
  else{st.streak=0;if(btn)btn.classList.add('wrong');pager.classList.add('shake');}
  document.getElementById('dr-sc').textContent=st.score;
  document.getElementById('dr-fb').innerHTML='<div class="drill-res '+(ok?'good':'bad')+'"><b>'+(ok?'Sahi! +'+pts+' points'+(st.streak>1?' (streak x'+st.streak+')':''):(o<0?'Time khatam!':'Galat. Incident abhi bhi firing hai.'))+'</b><p>'+q.why+'</p></div>'+
   '<pre class="term drill-term ok" id="dr-fix"></pre><button class="mbtn hot" id="dr-next">'+(st.i+1<st.list.length?'Agla incident':'Shift report dekho')+'</button>';
  type(document.getElementById('dr-fix'),'# Fix:\n'+q.fix);
  document.getElementById('dr-next').onclick=function(){st.i++;next();};
}
function end(){
  var n=st.list.length,r=st.right,rank=r>=9?'Kubernetes Ninja':r>=7?'Senior SRE':r>=5?'SRE':r>=3?'Junior SRE':'Intern (koi baat nahi, dobara khelo)';
  host.innerHTML='<div class="pager"><div class="alert resolved"><span class="siren"></span><div><b>Shift khatam</b><br><small>Saare incidents handle ho gaye.</small></div></div>'+
   '<div class="drill-start"><div class="big">'+st.score+'</div><p><b>Rank: '+rank+'</b><br>Sahi: '+r+'/'+n+' &middot; Sabse lambi streak: '+st.best+'</p><button class="mbtn hot" id="dr-again">Nayi shift (incidents shuffle)</button></div></div>';
  document.getElementById('dr-again').onclick=function(){st={i:0,score:0,streak:0,best:0,right:0,list:shuffle(I.slice())};next();};
  if(r>=7&&K.confetti){K.confetti();if(K.toast)K.toast(rank,'Incident drill mein '+r+'/'+n+' sahi.');}
}
startScreen();
})();
