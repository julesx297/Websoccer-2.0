/* Supabase-Anbindung: stellt claude.use('user') und claude.use('db') bereit */
(function(){
const SB_URL='https://xewbfpaufqenztvclxyq.supabase.co',SB_KEY='sb_publishable_KdNox1K2q3G9bejDl_Iv8A_8xxYny6K';
const DOM='websoccer.app';
const cp=x=>x===undefined?x:JSON.parse(JSON.stringify(x));
let sb=null;const mk=()=>{if(!sb)sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true}});return sb};
const colOf=p=>p.split('/')[0],idOf=p=>p.split('/').slice(1).join('/');
const E=e=>{const x=new Error((e&&e.message)||'Fehler');x.code=(e&&e.code)||'';return x};
const snapOf=(id,row)=>({exists:!!row,id,data:()=>cp(row?row.data:{})});
const qsnap=rows=>({docs:rows.map(r=>({id:r.id,data:()=>cp(r.data)}))});

/* ---------- Live-Updates: Realtime + Abfrage-Fallback ---------- */
const subs=new Set();let chan=null,poll=null,tmr=null;
const fire=path=>{subs.forEach(s=>{if(!path||s.match(path))s.run()})};
function startLive(){
  if(chan)return;
  try{chan=mk().channel('docs-live').on('postgres_changes',{event:'*',schema:'public',table:'docs'},pl=>{
    const p=(pl.new&&pl.new.path)||(pl.old&&pl.old.path)||'';
    clearTimeout(tmr);
    if(p){fire(p)}else{tmr=setTimeout(()=>fire(''),150)}
  }).subscribe()}catch(e){}
  poll=setInterval(()=>{if(!document.hidden)fire('')},20000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)fire('')});
}
function listen(match,load,cb,err){
  const s={match,run:async()=>{if(s.dead)return;if(s.busy){s.again=1;return}s.busy=1;try{cb(await load())}catch(e){if(err)err(E(e))}finally{s.busy=0;if(s.again){s.again=0;s.run()}}}};
  subs.add(s);startLive();s.run();
  return()=>{s.dead=1;subs.delete(s)};
}

/* ---------- Datenbank ---------- */
const docRef=path=>{
  const get=async()=>{const{data,error}=await mk().from('docs').select('data').eq('path',path).maybeSingle();if(error)throw E(error);return snapOf(idOf(path),data)};
  return{
    get,
    set:async v=>{const{error}=await mk().from('docs').upsert({path,col:colOf(path),id:idOf(path),data:cp(v),updated_at:new Date().toISOString()});if(error)throw E(error)},
    update:async v=>{const{error}=await mk().rpc('doc_merge',{p:path,c:colOf(path),i:idOf(path),patch:cp(v)});if(error)throw E(error)},
    delete:async()=>{const{error}=await mk().from('docs').delete().eq('path',path);if(error)throw E(error)},
    acquire:async o=>{const{data,error}=await mk().rpc('acquire_lock',{p:path,h:String(o.holder),ttl_ms:o.ttlMs||15000});if(error)throw E(error);return{acquired:!!data}},
    onSnapshot:(cb,err)=>listen(p=>p===path,get,cb,err)
  };
};
const collRef=(c,ord,lim)=>{
  const load=async()=>{let q=mk().from('docs').select('id,data').eq('col',c);/* Chat-Limit zählt nur echte Nachrichten, nicht alte Liga-Ticker. */if(c==='chat')q=q.neq('data->>uid','sys').neq('data->>uid','u_serverbot');if(ord)q=q.order('data->'+ord[0],{ascending:ord[1]!=='desc'});if(lim)q=q.limit(lim);const{data,error}=await q;if(error)throw E(error);return qsnap(data||[])};
  const q={
    get:load,
    orderBy:(f,d)=>collRef(c,[f,d||'asc'],lim),
    limit:n=>collRef(c,ord,n),
    where:()=>q,
    add:async v=>{const id=Math.random().toString(36).slice(2,8)+Date.now().toString(36);const path=c+'/'+id;const{error}=await mk().from('docs').insert({path,col:c,id,data:cp(v)});if(error)throw E(error);return{id}},
    onSnapshot:(cb,err)=>listen(p=>colOf(p)===c,load,cb,err)
  };
  return q;
};
const dbObj={doc:docRef,collection:c=>collRef(c),
  installmentOffer:async(bid,sid,pid,fee)=>{const{data,error}=await mk().rpc('hc_installment_offer',{bid,sid,pid,fee});if(error)throw E(error);return data},
  installmentClose:async(oid,reject_offer)=>{const{error}=await mk().rpc('hc_installment_close',{oid,reject_offer});if(error)throw E(error)},
  installmentAccept:async(oid)=>{const{data,error}=await mk().rpc('hc_installment_accept',{oid});if(error)throw E(error);return data},
  scoutTaken:async()=>{const{data,error}=await mk().rpc('hc_scout_taken');if(error)throw E(error);return data||[]},
  scoutSign:async(bid,pid)=>{const{data,error}=await mk().rpc('hc_scout_sign',{bid,pid});if(error)throw E(error);return data},
  installmentSettle:async()=>{const{data,error}=await mk().rpc('hc_installment_settle');if(error)throw E(error);return data},

  adminLogAdd:async entry=>{const{error}=await mk().from('admin_action_log').insert(cp(entry));if(error)throw E(error)},
  adminLogList:async()=>{const{data,error}=await mk().from('admin_action_log').select('ts,action,target,detail').order('ts',{ascending:false}).limit(100);if(error)throw E(error);return data||[]}
};

/* ---------- Login ---------- */
const uname=s=>String(s||'').trim().toLowerCase().replace(/[^a-z0-9_]/g,'');
function loginUI(){
  return new Promise(res=>{
    const o=document.createElement('div');
    o.className='hc-login';
    o.innerHTML=`<div class="hc-login-card"><div class="hc-login-hero"><span><img class="brand-9001" src="icons/wordmark-9001.svg" alt="90:01" width="420" height="116"></span><small>DEIN VEREIN. DEINE ENTSCHEIDUNGEN.</small></div><div class="hc-login-form"><h1>Willkommen, Coach</h1><p>Melde dich an oder lege einen Zugang an.</p><label for="lgn">Benutzername</label>
    <input id="lgn" placeholder="Benutzername" autocapitalize="none" autocomplete="username" style="width:100%;box-sizing:border-box;margin-bottom:10px">
    <label for="lgp">Passwort</label><input id="lgp" type="password" placeholder="Passwort (mind. 6 Zeichen)" autocomplete="current-password" style="width:100%;box-sizing:border-box;margin-bottom:12px">
    <div id="lge" role="status" aria-live="polite"></div>
    <div style="display:flex;gap:8px"><button class="pri" id="lgi" style="flex:1">Anmelden</button><button id="lgr" style="flex:1">Registrieren</button></div></div></div>`;
    document.body.appendChild(o);
    const $=s=>o.querySelector(s),msg=t=>{$('#lge').textContent=t};
    const run=async reg=>{
      const n=uname($('#lgn').value),p=$('#lgp').value;
      if(n.length<3){msg('Benutzername: mindestens 3 Zeichen (Buchstaben, Zahlen, _).');return}
      if(p.length<6){msg('Passwort: mindestens 6 Zeichen.');return}
      msg('');$('#lgi').disabled=$('#lgr').disabled=true;
      try{
        const a=mk().auth,email=n+'@'+DOM;
        let r=reg?await a.signUp({email,password:p}):await a.signInWithPassword({email,password:p});
        if(r.error)throw r.error;
        if(!r.data.session){r=await a.signInWithPassword({email,password:p});if(r.error)throw r.error}
        o.remove();res(r.data.session);
      }catch(e){
        const m=String(e.message||e);
        msg(/already|registered/i.test(m)?'Dieser Name ist vergeben. Bitte anmelden.':/invalid login/i.test(m)?'Name oder Passwort falsch.':m);
        $('#lgi').disabled=$('#lgr').disabled=false;
      }
    };
    $('#lgi').onclick=()=>run(false);$('#lgr').onclick=()=>run(true);
    $('#lgp').addEventListener('keydown',e=>{if(e.key==='Enter')run(false)});
  });
}
async function ensureSession(){
  const a=mk().auth;let{data}=await a.getSession();
  if(!data||!data.session)data={session:await loginUI()};
  return data.session;
}
window.sbLogout=async()=>{try{await mk().auth.signOut()}catch(e){}location.reload()};
const userObj=s=>({id:async()=>'u_'+String((s.user.email||'').split('@')[0]),name:async()=>String((s.user.email||'').split('@')[0])});

async function seed(){
  try{
    const{data}=await mk().from('docs').select('path').eq('path','game/state').maybeSingle();
    if(data)return;
    const r=await fetch('seed.json?v='+Date.now());if(!r.ok)return;
    const rows=(await r.json()).map(x=>({path:x.path,col:x.col,id:x.id,data:x.data}));
    for(let i=0;i<rows.length;i+=40){
      const{error}=await mk().from('docs').upsert(rows.slice(i,i+40),{ignoreDuplicates:true});
      if(error)throw error;
    }
  }catch(e){console.error('Seed',e)}
}
/* Private player portraits: only signed, time-limited URLs leave Storage. */
/* List portrait filenames only; RLS restricts this to known player IDs. */
window.sbPlayerPhotoFiles=async()=>{
  const bucket=mk().storage.from('Spielerbilder'),names=[],limit=500;
  for(let offset=0;;offset+=limit){
    const {data,error}=await bucket.list('',{limit,offset,sortBy:{column:'name',order:'asc'}});
    if(error)throw E(error);
    const rows=data||[];
    for(const row of rows)if(row.id&&typeof row.name==='string'&&/^(face_)?\d+\.png$/.test(row.name))names.push(row.name);
    if(rows.length<limit)break;
  }
  return names;
};
window.sbPlayerPhotos=async(paths,ttl)=>{
  if(!paths.length)return [];
  const {data,error}=await mk().storage.from('Spielerbilder').createSignedUrls(paths,ttl);
  if(error)throw E(error);
  return data||[];
};
window.claude={use:async k=>{
  if(k==='db'){return dbObj}
  if(k==='user'){const s=await ensureSession();await seed();return userObj(s)}
  throw new Error('unbekannt: '+k);
}};
})();
