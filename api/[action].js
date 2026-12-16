import {get,put,del} from '@vercel/blob'
import {scrypt,randomBytes,createHash,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
const hash=x=>createHash('sha256').update(x).digest('hex')
const random=()=>randomBytes(32).toString('hex')
const priv={access:'private',useCache:false}
const dest={access:'private',addRandomSuffix:false}
const save=(id,data,tag)=>put('accounts/'+id+'.json',JSON.stringify(data),{...dest,...(tag?{ifMatch:tag,allowOverwrite:true}:{})})
async function load(id){
 const r=await get('accounts/'+id+'.json',priv)
 if(!r)return []
 // Compressed GETs mark the same storage ETag as weak; conditional PUT requires its original quoted value.
 const tag=r.blob.etag?.replace(/^W\//,'')
 if(!tag)throw Error('Missing ETag')
 return [await new Response(r.stream).json(),tag]
}
const summary=u=>({name:u.name,email:u.email,rows:u.rows,rev:u.rev,applied:u.applied||[]})
const attempts=new Map()
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store, private')
 const fail=(status,msg)=>res.status(status).json(msg)
 const conflict=()=>fail(409,'Houve outra alteração. Recarregue a página antes de salvar.')
 let uploadedPath
 const route=req.url.split('?')[0].split('/').pop()
 const cookie=(v,age)=>res.setHeader('Set-Cookie','__Host-mg='+v+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age)
 try{
 if(req.method!==(route==='me'||route==='photo'?'GET':'POST'))return fail(405,'Método inválido')
 if(req.method==='POST'&&(req.headers['x-app']!=='mg'||!req.headers['content-type']?.startsWith('application/json')))return fail(403,'Acesso negado')
 const v=req.body||{}
 const now=Date.now()
 if(route==='auth'){
 const {email,password,name,signup,invite}=v
 const ip=req.headers['x-real-ip']||'unknown'
 for(const [k,a] of attempts)if(a.until<now)attempts.delete(k)
 if(!attempts.has(ip))attempts.set(ip,{until:now+600000,n:0})
 if(++attempts.get(ip).n>25)return fail(429,'Tente novamente em 10 minutos.')
 if(typeof email!=='string'||email.length>200||!/^\S+@\S+\.\S+$/.test(email)||typeof password!=='string'||password.length<8||password.length>200)return fail(400,'Confira o e-mail e a senha.')
 if(signup&&(!process.env.MARMITA_INVITE||invite!==process.env.MARMITA_INVITE.trim()))return fail(403,'Confira o código de convite.')
 const id=hash(email)
 let [u,tag]=await load(id)
 const salt=u?.salt||random()
 const pass=await promisify(scrypt)(password,salt,64)
 if(signup){
 if(u)return fail(409,'Conta existente. Entre com sua senha.')
 if(typeof name!=='string'||!name.trim()||name.length>80)return fail(400,'Informe o nome da marmitaria.')
 u={name,email,salt,pass:pass.toString('hex'),sessions:[],rev:0,rows:[]}
 }else if(!u||!timingSafeEqual(pass,Buffer.from(u.pass,'hex')))return fail(401,'E-mail ou senha incorretos.')
 const token=random()
 u.sessions=[...u.sessions.filter(s=>s.exp>now).slice(-9),{key:hash(token),exp:now+2592000000}]
 await save(id,u,tag)
 cookie(id+'.'+token,2592000)
 return res.json(summary(u))
 }
 const [,id,token]=req.headers.cookie?.match(/(?:^|; )__Host-mg=([0-9a-f]{64})\.([0-9a-f]{64})/)||[]
 const [u,tag]=id?await load(id):[]
 if(!u?.sessions.some(s=>s.exp>now&&s.key===hash(token)))return route==='me'||route==='logout'?res.json(null):fail(401,'Entre novamente.')
 if(route==='me')return res.json(summary(u))
 if(route==='logout'){
 u.sessions=u.sessions.filter(s=>s.key!==hash(token))
 await save(id,u,tag);cookie('',0);return res.json(null)
 }
 if(route==='photo'){
 const key=new URL(req.url,'https://localhost').searchParams.get('key')
 if(!key||!u.rows.some(r=>r.photo==='/api/photo?key='+key))return fail(404,'Sem foto.')
 const file=await get('photos/'+id+'/'+key+'.jpg',priv)
 if(!file)return fail(404,'Sem foto.')
 res.setHeader('Content-Type','image/jpeg')
 return res.end(Buffer.from(await new Response(file.stream).arrayBuffer()))
 }
 if(route!=='save'||v.email!==u.email||v.rev!==u.rev)return conflict()
 const rows=v.rows
 if(!Array.isArray(rows)||rows.some(r=>!r||typeof r.id!=='string'||!Number.isSafeInteger(r.amount)||r.amount<0||!['in','out','prod'].includes(r.type)||!/^\d{4}-\d\d-\d\d$/.test(r.date)||r.due&&!/^\d{4}-\d\d-\d\d$/.test(r.due)||r.qty!==undefined&&!Number.isSafeInteger(r.qty)))return fail(400,'Registro inválido.')
 const old=new Set(u.rows.map(r=>r.photo).filter(Boolean))
 let added
 for(const r of rows)if(r.photo){
 if(old.has(r.photo))continue
 if(added||typeof r.photo!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.photo))return fail(400,'Foto inválida.')
 const key=random()
 added={key,data:Buffer.from(r.photo.split(',')[1],'base64')}
 r.photo='/api/photo?key='+key
 }
 if(Buffer.byteLength(JSON.stringify(rows))>3500000)return fail(413,'Limite de registros atingido.')
 if(added){uploadedPath='photos/'+id+'/'+added.key+'.jpg';await put(uploadedPath,added.data,{...dest,contentType:'image/jpeg'})}
 if(typeof v.operation==='string'&&/^[0-9-]{1,60}$/.test(v.operation))
  u.applied=[...(u.applied||[]).slice(-255),v.operation]
 u.rows=rows;u.rev++
 await save(id,u,tag)
 const keep=new Set(rows.map(r=>r.photo))
 for(const path of old)if(!keep.has(path))await del('photos/'+id+'/'+path.split('=')[1]+'.jpg').catch(()=>{})
 return res.json(summary(u))
 }catch(e){
 if(e.name?.includes('Precondition')||e.message?.includes('ETag mismatch')){if(uploadedPath)await del(uploadedPath).catch(()=>{});return conflict()}
 console.error(e.name,e.code)
 return fail(503,'Não foi possível concluir. Atualize a página e tente de novo.')
 }
}
