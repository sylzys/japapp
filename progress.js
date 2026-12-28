// Synchronisation optionnelle. Sans configuration, tout reste local.
(() => {
 const {projectId}=window.KOTOBA_FIREBASE;
 const scope='kotoba:firebase:'+projectId+':'+location.pathname.replace(/index\.html$/,'');
 let key='';
 try{ key=localStorage.getItem(scope+':webkey')||'' }catch{}
 let session=null, busy=false, conflict=false, remote=null, timer, pending=false;
 let status='Se connecter';
 const trigger=document.createElement('button');
 trigger.className='btn tiny';trigger.id='syncButton';
 document.querySelector('.topright').prepend(trigger);
 const panel=document.createElement('dialog');
 panel.id='syncPanel';panel.className='modal';
 panel.style.cssText='color:var(--ink);max-width:94vw;padding:18px';
 panel.innerHTML='<div class="spread"><h2>Progression</h2><button class="btn" id="dismissSync">Fermer</button></div>'+
 '<p id="syncState" role="status"></p><p id="syncInfo"></p>'+
 '<form id="syncLogin"><label id="keyLabel">Clé API Web Firebase · première connexion<input type="password" id="webKey" autocomplete="off" placeholder="Clé Web du projet"></label><label>E-mail<input type="email" required autocomplete="username"></label><label>Mot de passe<input type="password" required autocomplete="current-password"></label><button class="btn primary">Se connecter</button></form><button class="btn" id="forgetKey">Oublier la clé sur cet appareil</button>'+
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
  get('syncInfo').textContent=conflict?'Les versions diffèrent. Cloud du '+new Date(remote.updated_at).toLocaleString('fr-FR')+'. Choisis la version à conserver. Une copie de secours sera téléchargée avant remplacement.':session?'Enregistrement automatique des changements. Synchronise avant de changer d’appareil. La déconnexion conserve les données locales.':'Ta progression reste disponible hors ligne. Utilise ton compte Firebase sur tes appareils personnels. La clé Web est mémorisée dans ce navigateur après connexion.';
  form.hidden=!!session;
  get('keyLabel').hidden=!!key;
  get('webKey').required=!key;
  get('forgetKey').hidden=!!session||!key;
  for(const id of ['keepCloud','keepLocal'])get(id).hidden=!conflict;
  get('checkSync').hidden=get('endSync').hidden=!session;
  panel.querySelectorAll('button:not(#dismissSync)').forEach(b=>b.disabled=busy);
 }
 trigger.onclick=()=>{show();panel.showModal()};
 get('dismissSync').onclick=()=>panel.close();
 const serial=o=>JSON.stringify(o,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
 const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
 const baseKey=()=>scope+':'+session.user.id;
 get('forgetKey').onclick=()=>{localStorage.removeItem(scope+':webkey');key='';show('Clé oubliée')};
 async function auth(grant,data){
  const login=grant==='password';
  const endpoint=login?'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword':'https://securetoken.googleapis.com/v1/token';
  const res=await fetch(endpoint+'?key='+encodeURIComponent(key),{
   method:'POST',referrerPolicy:'strict-origin-when-cross-origin',
   headers:{'Content-Type':login?'application/json':'application/x-www-form-urlencoded'},
   body:login?JSON.stringify({...data,returnSecureToken:true}):new URLSearchParams({grant_type:'refresh_token',refresh_token:session.refreshToken})
  });
  const reply=await res.json();
  if(!res.ok){
   if(!login){session=null;sessionStorage.removeItem(scope);conflict=false;remote=null}
   throw Error(login?'Connexion refusée. Vérifie la clé Web, le compte et le fournisseur E-mail/Mot de passe.':'Session expirée. Reconnecte-toi.');
  }
  const token=reply.idToken||reply.id_token;
  const claims=JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
  if(claims.aud!==projectId)throw Error('Clé associée à un autre projet Firebase.');
  session={user:{id:claims.sub,email:claims.email},expires:claims.exp,token,refreshToken:reply.refreshToken||reply.refresh_token};
  sessionStorage.setItem(scope,JSON.stringify(session));
  localStorage.setItem(scope+':webkey',key);
 }
 async function request(row,local){
  if(session.expires<Date.now()/1000+120)await auth('refresh');
  const writing=local!==undefined;
  const url='https://firestore.googleapis.com/v1/projects/'+projectId+'/databases/(default)/documents/kotoba_progress/'+encodeURIComponent(session.user.id);
  const condition=!writing?'':row?'?currentDocument.updateTime='+encodeURIComponent(row.revision):'?currentDocument.exists=false';
  if(writing&&new Blob([local]).size>1000000)throw Error('Sauvegarde trop volumineuse pour le cloud. Exporte la copie locale.');
  const res=await fetch(url+condition,{method:writing?'PATCH':'GET',cache:'no-store',
   headers:{Authorization:'Bearer '+session.token,'Content-Type':'application/json'},
   body:writing?JSON.stringify({fields:{version:{integerValue:'1'},snapshot:{stringValue:local}}}):undefined});
  const doc=await res.json();
  if(!writing&&res.status===404&&doc.error?.status==='NOT_FOUND')return null;
  if(!res.ok){
   if(writing&&['FAILED_PRECONDITION','ALREADY_EXISTS','ABORTED'].includes(doc.error?.status)){
    throw Error('Modification simultanée. Relance « Synchroniser » avant de choisir la copie à conserver.');
   }
   throw Error('Firestore '+res.status+' · vérifie la base (default) et ses règles.');
  }
  const snapshot=JSON.parse(doc.fields.snapshot.stringValue);
  if(snapshot?.v!==1||!snapshot.words||!snapshot.prefs||!Array.isArray(snapshot.custom))throw Error('Sauvegarde distante invalide.');
  return {revision:doc.updateTime,updated_at:doc.updateTime,snapshot};
 }
 async function sync(){
  const row=await request();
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
  if(!row&&!base&&!confirm('Créer la première sauvegarde Firebase de cet appareil pour '+session.user.email+' ?')){
   get('endSync').onclick();return
  }
  await upload(row,local,hash);
 }
 async function upload(row,local,hash){
  const {revision}=await request(row,local);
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
  key=key||get('webKey').value.trim();
  try{await auth('password',{email:form.elements[1].value.trim(),password:form.elements[2].value})}
  catch(e){if(!session)key=localStorage.getItem(scope+':webkey')||'';throw e}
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
 {
  try{session=JSON.parse(sessionStorage.getItem(scope)||'null')}catch{}
  if(session&&key)run(sync);else session=null;
  window.addEventListener('online',schedule);
  document.addEventListener('visibilitychange',()=>{
   if(session&&!conflict&&!busy){clearTimeout(timer);run(sync)}
  });
 }
 show();
})();