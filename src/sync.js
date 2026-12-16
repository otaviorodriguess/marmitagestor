// Each acknowledged server snapshot is kept apart from the durable local outbox.
let state, syncing=false, conflict, statusText='', stale=false, signingOut=false
const database = new Promise((resolve,reject)=>{
 const request=indexedDB.open('marmitagestor-offline',1)
 request.onupgradeneeded=()=>request.result.createObjectStore('accounts')
 request.onerror=()=>reject(Error('Ative o armazenamento do navegador para usar o aplicativo.'))
 request.onsuccess=()=>resolve(request.result)
})
async function readLocal(key){
 const db=await database
 return new Promise((resolve,reject)=>{
  const r=db.transaction('accounts').objectStore('accounts').get(key)
  r.onsuccess=()=>resolve(r.result)
  r.onerror=()=>reject(r.error)
 })
}
async function persist(snapshot,previous,remove=false){
 const db=await database
 const next={...snapshot,stamp:uid()}
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('accounts','readwrite')
  const store=tx.objectStore('accounts'),email=next.profile.email
  const req=store.get(email)
  req.onsuccess=()=>{
   if(req.result?.stamp!==previous?.stamp){stale=true;tx.abort();return}
   if(remove){store.delete(email);store.delete('active')}
   else {store.put(next,email);store.put(email,'active')}
  }
  tx.oncomplete=()=>resolve(next)
  tx.onabort=()=>reject(Error(stale?'Dados alterados em outra aba. Recarregue antes de continuar.':'Não foi possível salvar no aparelho. Verifique o espaço livre.'))
 })
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const findRow=(list,id)=>list.find(item=>item.id===id)
function applyChange(list,op){
 if(!op.after)return list.filter(item=>item.id!==op.id)
 if(!findRow(list,op.id))return [op.after,...list]
 return list.map(item=>item.id===op.id?op.after:item)
}
function projected(s){return s.queue.reduce(applyChange,s.profile.rows)}
function showState(next,initial=false){
 state=next
 const current={...next.profile,rows:projected(next)}
 if(initial)setUser(current)
 else{user=current;rows=current.rows;render()}
 indicator()
}
function indicator(){
 const bar=$('#network')
 if(!user){bar.textContent='';return}
 const count=state.queue.length
 const waiting=count+' '+(count===1?'alteração pendente':'alterações pendentes')
 const label=stale?'Outra aba atualizou os dados · Recarregar':conflict?'Conflito · Revisar alterações':
 !navigator.onLine?'Sem internet · '+(count?waiting:'Modo offline'):
 statusText?statusText:count?(syncing?'Sincronizando · ':'Salvo no aparelho · ')+waiting:''
 bar.innerHTML=label?btn('sync',esc(label),'syncAction'):''
 const chip=$('#syncChip')
 if(chip)chip.textContent=label?'Ver sincronização':'Sincronizado · Atualizar'
}
async function validateAndSave(next){
 validate(next)
 if(stale)throw Error('Recarregue a página antes de continuar.')
 const after=next.find(r=>!rows.includes(r))
 const before=after?findRow(rows,after.id):rows.find(r=>!next.includes(r))
 if(!after&&!before)throw Error('Registro não encontrado. Atualize a página.')
 const change={key:uid(),id:(after||before).id,before,after}
 const updated=await persist({...state,queue:[...state.queue,change]},state)
 showState(updated)
 navigator.storage?.persist?.().catch(()=>{})
}
async function activate(profile){
 const local=await readLocal(profile.email)
 const saved=local?.queue.length?local:{profile,queue:[]}
 const next=await persist({...saved,last:Date.now()},local)
 conflict=null;statusText='';stale=false
 showState(next,true)
 if(next.queue.length)setTimeout(sync,150)
}
async function start(){
 const email=await readLocal('active')
 const saved=email&&await readLocal(email)
 let profile
 try{profile=await api('me')}
 catch(err){
  if(!saved||Date.now()-saved.last>30*86400000)throw err
  statusText='Modo offline · Tentar sincronizar'
  showState(saved,true);return
 }
 if(profile)await activate(profile)
 else{
  if(email)await forgetActive()
  setUser(null);indicator()
 }
}
async function forgetActive(){
 const db=await database
 await new Promise((resolve,reject)=>{
  const tx=db.transaction('accounts','readwrite')
  tx.objectStore('accounts').delete('active')
  tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error)
 })
}
async function logout(){
 if(state.queue.length){dialog.close();toast('Sincronize suas alterações antes de sair.');return}
 signingOut=true
 try{
  await api('logout',{})
  await persist(state,state,true)
  dialog.close();state=null;conflict=null;setUser(null);indicator()
  localStorage.setItem('mg-logout',uid())
 }finally{signingOut=false}
}
function validateRelations(list){
 validate(list)
 for(const r of list)if(r.parent){
  const debt=findRow(list,r.parent)
  if(!debt||debt.method!=='Fiado'||r.date<debt.date||debt.client!==r.client)
   throw Error('O fiado vinculado foi alterado em outro aparelho.')
 }
}
function resolvePhoto(queue,op,remote){
 if(!op.after?.photo?.startsWith('data:')||!remote?.photo)return queue
 const update=r=>r?.photo===op.after.photo?{...r,photo:remote.photo}:r
 return queue.map(q=>q.id!==op.id?q:{...q,before:update(q.before),after:update(q.after)})
}
async function sync(force=false){
 if(!user||stale||syncing||busy||dialog.open||signingOut||!navigator.onLine||conflict)return
 if(!force&&!state.queue.length&&!statusText)return
 const original=state
 const paused=()=>state!==original||dialog.open||busy||signingOut||!user
 syncing=true;statusText='';indicator()
 try{
  let remote=await api('me')
  if(paused())return
  if(!remote||remote.email!==original.profile.email){
   await forgetActive()
   state=null;setUser(null);toast('Entre na mesma conta para sincronizar as pendências.');return
  }
  let queue=original.queue,changed=queue.length>0
  while(queue.length){
   if(paused())return
   const [op,...tail]=queue
   const current=findRow(remote.rows,op.id)
   const ack=remote.applied?.includes(op.key)
   if(!ack&&!same(current,op.after)){
    if(!same(current,op.before)){conflict={op,current};break}
    const batch=applyChange(remote.rows,op)
    try{validateRelations(batch)}catch(e){conflict={op,current,reason:e.message};break}
    remote=await api('save',{email:remote.email,rev:remote.rev,rows:batch,operation:op.key})
   }
   queue=resolvePhoto(tail,op,findRow(remote.rows,op.id))
  }
  if(paused())return
  if(!changed&&remote.rev===original.profile.rev){if(force)toast('Dados atualizados.');return}
  const next=await persist({profile:remote,queue,last:Date.now()},original)
  if(paused()){
   stale=true;return
  }
  showState(next)
  if(changed&&!queue.length)toast('Sincronizado com a nuvem.')
 }catch(err){
  if(!paused())statusText=err.status===409?'Atualizando alterações de outro aparelho…':(err.status===400||err.status===413?err.message:'Sem conexão com a nuvem · Tentar novamente')
 }finally{
  syncing=false;indicator()
 }
}
function describeRecord(r){
 if(!r)return 'Registro ausente ou excluído'
 return esc([title(r),br(r.date),r.type==='prod'?r.qty+' un.':money(r.amount),r.client,r.method,r.note,r.photo?'Com foto':''].filter(Boolean).join(' · '))
}
function review(){
 if(stale){location.reload();return}
 if(!conflict){
  dialog.close()
  if(!navigator.onLine){toast('Os dados serão enviados quando a conexão voltar.');return}
  return sync(true)
 }
 const {op,current,reason}=conflict
 modal('Revisar alteração','<p>'+esc(reason||'O mesmo registro mudou em dois aparelhos. Escolha a versão que deseja manter.')+'</p><b>Neste aparelho</b><p>'+describeRecord(op.after)+'</p><b>Na nuvem</b><p>'+describeRecord(current)+'</p>'+
 (!reason?btn('preferLocal','Usar versão deste aparelho','primary wide'):'')+
 btn('preferCloud','Descartar esta alteração local','soft wide')+'<p>As demais pendências serão verificadas em seguida.</p>')
}
async function resolveConflict(local){
 const {op,current}=conflict
 if(state.queue[0].key!==op.key)throw Error('Atualize a página.')
 const queue=state.queue.slice(1)
 if(local){
  let after=op.after
  if(after?.photo?.startsWith('/api/')&&after.photo!==current?.photo)after={...after,photo:current?.photo||null}
  queue.unshift({...op,after,before:current,key:uid()})
 }
 const next=await persist({...state,queue},state)
 conflict=null;dialog.close();showState(next);setTimeout(()=>sync(true),50)
}
window.addEventListener('online',()=>{indicator();if(!user&&$('[data-a=retry]'))init();else sync(true)})
window.addEventListener('offline',indicator)
window.addEventListener('storage',e=>{if(e.key==='mg-logout')location.reload()})
window.addEventListener('pageshow',e=>{if(e.persisted)sync(true)})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync(true)})
dialog.addEventListener('close',()=>setTimeout(sync,80))
setInterval(()=>{
 if(document.hidden||!navigator.onLine)return
 if(!user&&$('[data-a=retry]'))init()
 else sync()
},7000)
init().then(()=>{if(invite&&!user)document.querySelector('[data-a="signup"]')?.click()})
