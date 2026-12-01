const { timingSafeEqual, createHash } = require('node:crypto');
const MOODS = ['감사','평온','기쁨','뿌듯','설렘','피곤','답답','슬픔','불안','아쉬움','분노','외로움','사색'];
function allowed(req, key) {
  const secret = process.env[key];
  const auth = req.headers.authorization;
  if (typeof secret !== 'string' || secret.length < 32 || typeof auth !== 'string' || !auth.startsWith('Bearer ')) return false;
  const a = Buffer.from(auth.slice(7)), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a,b);
}
function send(res, status, obj) { res.setHeader('Cache-Control','no-store'); res.setHeader('X-Content-Type-Options','nosniff'); return res.status(status).json(obj); }
// Server-only Supabase Data API. Never return or log credentials.
async function request(method,query,body,prefer) {
  const url=process.env.SUPABASE_URL;
  const secret=process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!secret||!url.startsWith('https://')) throw new Error('unconfigured');
  const target=new URL('/rest/v1/haru_entries',url);
  if(target.protocol!=='https:'||target.username||target.password) throw new Error('unconfigured');
  target.search=new URLSearchParams(query||{}).toString();
  const headers={apikey:secret,Accept:'application/json','Content-Type':'application/json'};
  if(!secret.startsWith('sb_secret_')) headers.Authorization='Bearer '+secret;
  if(prefer) headers.Prefer=prefer;
  const r=await fetch(target,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!r.ok) throw new Error('storage');
  if(r.status===204) return null;
  return r.json();
}
function toRow(id,e){return {id,date:e.date,title:e.title,body:e.body,mood:e.mood,mood_mode:e.moodMode,created_at:e.createdAt,updated_at:e.updatedAt};}
function fromRow(r){return {id:r.id,date:r.date,title:r.title,body:r.body,mood:r.mood,moodMode:r.mood_mode,createdAt:r.created_at,updatedAt:r.updated_at};}
async function listEntries(){
  const rows=[];let cursor=null;
  for(;;){
    const query={select:'id,date,title,body,mood,mood_mode,created_at,updated_at',order:'id.asc',limit:'200'};
    if(cursor!==null)query.id='gt.'+cursor;
    const page=await request('GET',query);
    if(!Array.isArray(page))throw new Error('storage');
    if(!page.length)break;
    const last=page[page.length-1].id;
    if(typeof last!=='string'||last===cursor)throw new Error('storage');
    rows.push(...page.map(fromRow));cursor=last;
  }
  return rows;
}
async function putEntry(id,e,insertOnly=false){
  const rows=await request('POST',{on_conflict:'id'},toRow(id,e),'resolution='+(insertOnly?'ignore-duplicates':'merge-duplicates')+',return=representation');
  if(!Array.isArray(rows))throw new Error('storage');
  if(!insertOnly&&rows.length!==1)throw new Error('storage');
  return {duplicate:insertOnly&&rows.length===0};
}
async function deleteEntry(id){await request('DELETE',{id:'eq.'+id},undefined,'return=minimal');}

function body(req) {
  if (!String(req.headers['content-type']||'').toLowerCase().startsWith('application/json')) throw new Error('invalid');
  const v = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  if(!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('invalid'); return v;
}
function dateOK(s) {
  if(typeof s!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d=new Date(s+'T00:00:00Z'); return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s&&s.slice(0,4)>='1900';
}
function idOK(s) { return typeof s==='string' && /^[A-Za-z0-9_-]{1,100}$/.test(s); }
function entry(v, gpt=false) {
  if(!dateOK(v.date)||typeof v.title!=='string'||typeof v.body!=='string'||v.title.length>80||v.body.length>40000||(!v.title.trim()&&!v.body.trim())||!MOODS.includes(v.mood)) throw new Error('invalid');
  const now=new Date().toISOString();
  return {date:v.date,title:v.title.trim()||v.body.trim().split('\n')[0].slice(0,24),body:v.body.trim(),mood:v.mood,moodMode:gpt?'manual':(v.moodMode==='manual'?'manual':'auto'),createdAt:!gpt&&typeof v.createdAt==='string'&&Number.isFinite(Date.parse(v.createdAt))?new Date(v.createdAt).toISOString():now,updatedAt:now};
}
function gptId(v) {return 'gpt_'+createHash('sha256').update(JSON.stringify([v.date,v.title,v.body])).digest('hex');}
module.exports={allowed,send,listEntries,putEntry,deleteEntry,body,entry,idOK,gptId,MOODS};
