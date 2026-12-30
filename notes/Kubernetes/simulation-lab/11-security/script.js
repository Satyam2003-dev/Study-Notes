(function(){
'use strict';
var K=window.K,S=K.S,esc=K.esc;
function $(id){return document.getElementById(id);}
function opt(arr,sel){return arr.map(function(v){var val=Array.isArray(v)?v[0]:v,lab=Array.isArray(v)?v[1]:v;return '<option value="'+val+'"'+(String(val)===String(sel)?' selected':'')+'>'+lab+'</option>';}).join('');}
function kv(rows){return rows.map(function(r){return '<span>'+r[0]+'</span><span>'+r[1]+'</span>';}).join('');}
function legend(items){return items.map(function(i){return '<span><i style="background:'+i[1]+'"></i>'+i[0]+'</span>';}).join('');}

/* ================= RBAC ================= */
function initRBAC(){
  var root=$('rbac-root');if(!root)return;
  var ROLES={
    'Role dev/pod-reader':[{r:['pods'],v:['get','list','watch']}],
    'Role prod/deployer':[{r:['deployments'],v:['get','list','watch','create','update']},{r:['pods'],v:['get','list','watch']}],
    'ClusterRole view':[{r:['pods','deployments','services','configmaps'],v:['get','list','watch']}],
    'ClusterRole edit':[{r:['pods','deployments','services','configmaps','secrets'],v:['get','list','watch','create','update','delete']}],
    'ClusterRole node-reader':[{r:['nodes'],v:['get','list','watch']}],
    'ClusterRole cluster-admin':[{r:['*'],v:['*']}]};
  var BIND=[
    {n:'RoleBinding dev/ravi-read',ns:'dev',sub:'User ravi',role:'Role dev/pod-reader'},
    {n:'RoleBinding staging/ravi-edit',ns:'staging',sub:'User ravi',role:'ClusterRole edit'},
    {n:'RoleBinding prod/ci-deploy',ns:'prod',sub:'ServiceAccount ci/deployer',role:'Role prod/deployer'},
    {n:'ClusterRoleBinding auditors-view',ns:null,sub:'Group auditors',role:'ClusterRole view'},
    {n:'ClusterRoleBinding auditors-nodes',ns:null,sub:'Group auditors',role:'ClusterRole node-reader'},
    {n:'ClusterRoleBinding neha-admin',ns:null,sub:'User neha',role:'ClusterRole cluster-admin'}];
  var SUBJ={ravi:{label:'ravi (developer)',ids:['User ravi'],as:'ravi'},priya:{label:'priya (group: auditors)',ids:['User priya','Group auditors'],as:'priya --as-group=auditors'},neha:{label:'neha (platform admin)',ids:['User neha'],as:'neha'},sa:{label:'ServiceAccount ci/deployer',ids:['ServiceAccount ci/deployer'],as:'system:serviceaccount:ci:deployer'}};
  root.innerHTML='<div class="sim"><div class="sim-grid"><div>'+
  '<div class="sc-form"><label class="sel">Kaun <select id="rb-s">'+opt(Object.keys(SUBJ).map(function(k){return [k,SUBJ[k].label];}),'ravi')+'</select></label>'+
  '<label class="sel">Verb <select id="rb-v">'+opt(['get','list','watch','create','update','delete'],'delete')+'</select></label>'+
  '<label class="sel">Resource <select id="rb-r">'+opt(['pods','deployments','services','configmaps','secrets','nodes'],'pods')+'</select></label>'+
  '<label class="sel">Namespace <select id="rb-n">'+opt(['dev','staging','prod'],'dev')+'</select></label></div>'+
  '<div class="ctrl"><button class="btn primary" id="rb-go">kubectl auth can-i</button></div>'+
  '<div id="rb-res"></div></div>'+
  '<div><h4 style="margin:4px 0 8px">Cluster mein maujood bindings</h4><div id="rb-list"></div></div></div></div>';
  $('rb-list').innerHTML=BIND.map(function(b,i){var rl=ROLES[b.role].map(function(x){return x.r.join(',')+': '+x.v.join(',');}).join(' | ');
    return '<div class="policy" id="rb-b'+i+'"><div><b>'+b.n+'</b><br><small>'+b.sub+' &rarr; '+b.role+'<br><code>'+rl+'</code></small></div></div>';}).join('');
  var busy=false;
  function sleep(ms){return new Promise(function(r){setTimeout(r,ms);});}
  async function check(){
    if(busy)return;busy=true;
    var s=SUBJ[$('rb-s').value],v=$('rb-v').value,r=$('rb-r').value,ns=r==='nodes'?null:$('rb-n').value,allow=null,rows=[];
    BIND.forEach(function(b,i){$('rb-b'+i).style.borderColor='';});
    for(var i=0;i<BIND.length;i++){
      var b=BIND[i],why,ok=false;
      if(s.ids.indexOf(b.sub)<0)why='subject alag ('+b.sub+')';
      else if(b.ns&&ns===null)why='RoleBinding cluster-scoped resource (nodes) par kabhi nahi lagti';
      else if(b.ns&&b.ns!==ns)why='yeh binding sirf namespace "'+b.ns+'" mein hai';
      else{var rule=ROLES[b.role].filter(function(x){return (x.r.indexOf('*')>=0||x.r.indexOf(r)>=0)&&(x.v.indexOf('*')>=0||x.v.indexOf(v)>=0);})[0];
        if(rule){ok=true;why='MATCH: '+b.role+' mein "'+v+' '+r+'" hai';}else why='subject match, par '+b.role+' mein "'+v+' '+r+'" nahi';}
      rows.push([b.n,ok,why]);
      $('rb-b'+i).style.borderColor=ok?'var(--ok)':(why.indexOf('subject alag')===0?'var(--line)':'var(--warn)');
      $('rb-res').innerHTML=table(rows,null,s,v,r,ns);
      await sleep(320);
      if(ok){allow=b;break;}
    }
    $('rb-res').innerHTML=table(rows,allow?'yes':'no',s,v,r,ns,allow);
    busy=false;
  }
  function table(rows,verdict,s,v,r,ns,allow){
    var h='<table class="dtbl"><tr><th>Binding</th><th>Nateeja</th></tr>'+rows.map(function(x){return '<tr><td>'+x[0]+'</td><td class="'+(x[1]?'pass':'')+'">'+esc(x[2])+'</td></tr>';}).join('')+'</table>';
    if(!verdict)return h;
    return h+'<div class="verdict '+verdict+'">'+(verdict==='yes'?'ALLOW: yes':'DENY: no (403 Forbidden)')+'</div>'+
      '<pre class="term" style="min-height:0">$ kubectl auth can-i '+v+' '+r+(ns?' -n '+ns:'')+' --as='+s.as+'\n'+verdict+'</pre>'+
      '<p class="mcap">'+(verdict==='yes'?'Pehli matching binding mili, check yahin ruka. RBAC mein sirf "allow" rules hote hain, "deny" rule hota hi nahi.':'Koi binding allow nahi karti. RBAC default mein sab <b>deny</b> hai.')+(allow&&allow.ns&&allow.role.indexOf('ClusterRole')===0?' Dhyan: RoleBinding ne ClusterRole ko refer kiya, to permission sirf namespace '+allow.ns+' tak.':'')+'</p>';
  }
  $('rb-go').addEventListener('click',check);
  $('rb-r').addEventListener('change',function(){$('rb-n').disabled=$('rb-r').value==='nodes';});
}

initRBAC();
})();
