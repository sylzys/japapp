// Synchronisation optionnelle. Sans configuration, tout reste local.
(() => {
 const {url='',key=''}=window.KOTOBA_SYNC||{};
 const ready=/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)&&key.startsWith('sb_publishable_');
 const scope='kotoba:'+url+location.pathname.replace(/index\.html$/,'');
 let session=null, busy=false, conflict=false, remote=null, timer, pending=false;
 let status=ready?'Se connecter':'Local';
 const trigger=document.createElement('button');
 trigger.className='btn tiny';trigger.id='syncButton';
 document.querySelector('.topright').prepend(trigger);
 const panel=document.createElement('dialog');
 panel.id='syncPanel';panel.className='modal';
 panel.style.cssText='color:var(--ink);max-width:94vw;padding:18px';
 panel.innerHTML='<div class="spread"><h2>Progression</h2><button class="btn" id="dismissSync">Fermer</button></div>'+
 '<p id="syncState" role="status"></p><p id="syncInfo"></p>'+
 '<form id="syncLogin"><label>E-mail<input type="email" required autocomplete="username"></label><label>Mot de passe<input type="password" required autocomplete="current-password"></label><button class="btn primary">Se connecter</button></form>'+
 '<div class="flex"><button class="btn" id="checkSync">Synchroniser</button><button class="btn" id="keepLocal">Envoyer cet appareil</button><button class="btn" id="keepCloud">Charger le cloud</button><button class="btn" id="endSync">Déconnexion</button></div>';
 document.body.append(panel);
 const get=id=>panel.querySelector('#'+id);
 const form=get('syncLogin');
 const style=document.createElement('style');
 style.textContent='#syncPanel input{display:block;width:100%;margin:4px 0 16px;padding:12px;border:1px solid var(--line);border-radius:8px;font-size:16px}#syncPanel::backdrop{background:#071d17a6}#syncPanel [hidden]{display:none!important}#syncPanel p{overflow-wrap:anywhere} @media(max-width:540px){.brand small,.topright .smalltag{display:none}.topright{gap:4px}#syncButton,#settingsBtn{padding:6px;min-width:42px;font-size:12px}.brand{gap:5px}.brand strong{font-size:14px}}';
 document.head.append(style);
 function show(s=status){
  status=s;
  trigger.textContent=conflict?'⚠ Choix':busy?'Envoi…':session?(s==='À jour'?'☁ ✓':'☁ …'):'☁';
  trigger.title='Progression · '+status;
  trigger.setAttribute('aria-label',trigger.title);
  get('syncState').textContent=(session?session.user.email+' · ':'')+s;
  get('syncInfo').textContent=!ready?'Sauvegarde locale. Renseigne le projet et la clé publique dans config.js.':conflict?'Les versions diffèrent. Cloud du '+new Date(remote.updated_at).toLocaleString('fr-FR')+'. Choisis la version à conserver. Une copie de secours sera téléchargée avant remplacement.':session?'Enregistrement automatique des changements. Synchronise avant de changer d’appareil. La déconnexion conserve les données locales.':'Utilise ton compte Supabase sur tes appareils personnels. Chaque appareil conserve une copie locale.';
  form.hidden=!!session||!ready;
  for(const id of ['keepCloud','keepLocal'])get(id).hidden=!conflict;
  get('checkSync').hidden=get('endSync').hidden=!session;
  panel.querySelectorAll('button:not(#dismissSync)').forEach(b=>b.disabled=busy);
 }
 trigger.onclick=()=>{show();panel.showModal()};
 get('dismissSync').onclick=()=>panel.close();
 const serial=o=>JSON.stringify(o,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
 const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
 const baseKey=()=>scope+':'+session.user.id;
 async function auth(grant,data){
  const res=await fetch(url+'/auth/v1/token?grant_type='+grant,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(data)});
  if(!res.ok)throw Error('Connexion refusée ou expirée. Reconnecte-toi.');
  session=await res.json();
  sessionStorage.setItem(scope,JSON.stringify(session));
 }
 async function request(method,filter,body){
  if(session.expires_at<Date.now()/1000+90)await auth('refresh_token',{refresh_token:session.refresh_token});
  const res=await fetch(url+'/rest/v1/kotoba_progress'+filter,{method,headers:{apikey:key,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json',Prefer:'return=representation'},body:body&&JSON.stringify(body)});
  if(res.status===409)return [];
  if(!res.ok)throw Error('Supabase '+res.status+' · vérifie la connexion et supabase.sql.');
  return res.json();
 }
 async function sync(){
  const id=session.user.id,filter='?user_id=eq.'+id;
  const [row]=await request('GET',filter);
  const local=serial(state), hash=await digest(local);
  const base=JSON.parse(localStorage.getItem(baseKey())||'null');
  if(row&&serial(row.snapshot)===local){
   localStorage.setItem(baseKey(),JSON.stringify({revision:row.revision,hash}));
   conflict=false;show('À jour');return;
  }
  if(row&&(!base||base.revision!==row.revision||conflict)){
   remote=row;conflict=true;show('Choix nécessaire');
   if(!panel.open)panel.showModal();
   return;
  }
  await upload(row,local,hash);
 }
 async function upload(row,local,hash){
  const id=session.user.id,revision=crypto.randomUUID();
  const result=await request(row?'PATCH':'POST',row?'?user_id=eq.'+id+'&revision=eq.'+row.revision:'',{user_id:id,revision,snapshot:JSON.parse(local),updated_at:new Date().toISOString()});
  if(result[0]?.revision!==revision){pending=true;conflict=false;return}
  localStorage.setItem(baseKey(),JSON.stringify({revision,hash}));
  conflict=false;show('À jour');
 }
 async function run(fn){
  if(busy){pending=true;return}
  busy=true;show();
  try{await fn()}catch(err){show(err.message||'Connexion impossible')}
  finally{busy=false;show();if(pending){pending=false;schedule()}}
 }
 function schedule(){
  clearTimeout(timer);
  if(session&&!conflict){show('En attente');timer=setTimeout(()=>run(sync),900)}
 }
 const originalSave=save;
 save=function(){originalSave();schedule()};
 form.onsubmit=e=>{e.preventDefault();run(async()=>{
  await auth('password',{email:form.elements[0].value.trim(),password:form.elements[1].value});
  form.reset();await sync();
 })};
 get('checkSync').onclick=()=>run(sync);
 function backup(data){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  link.download='kotoba-secours-'+Date.now()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 }
 get('keepLocal').onclick=()=>run(async()=>{
  if(!confirm('Remplacer la progression distante par celle de cet appareil ?'))return;
  backup(remote.snapshot);
  const local=serial(state);
  await upload(remote,local,await digest(local));
 });
 get('keepCloud').onclick=()=>run(async()=>{
  if(!confirm('Remplacer la progression de cet appareil par la sauvegarde distante et recharger ?'))return;
  if(remote.snapshot?.v!==1||!remote.snapshot.prefs||!remote.snapshot.words)throw Error('Sauvegarde invalide');
  const hash=await digest(serial(remote.snapshot));
  backup(state);
  localStorage.setItem(STORE,JSON.stringify(remote.snapshot));
  localStorage.setItem(baseKey(),JSON.stringify({revision:remote.revision,hash}));
  location.reload();
 });
 get('endSync').onclick=()=>{
  clearTimeout(timer);sessionStorage.removeItem(scope);session=null;conflict=false;remote=null;show('Déconnecté');
 };
 if(ready){
  try{session=JSON.parse(sessionStorage.getItem(scope)||'null')}catch{}
  if(session)run(sync);
  window.addEventListener('online',schedule);
  document.addEventListener('visibilitychange',()=>{
   if(session&&!conflict&&!busy){clearTimeout(timer);run(sync)}
  });
 }
 show();
})();