const { timingSafeEqual, createHash } = require('node:crypto');
const MOODS = ['감사','평온','기쁨','뿌듯','설렘','피곤','답답','슬픔','불안','아쉬움','분노','외로움','사색'];
const KEY = 'haru:diary:v1:entries';
function allowed(req, key) {
  const secret = process.env[key];
  const auth = req.headers.authorization;
  if (typeof secret !== 'string' || secret.length < 32 || typeof auth !== 'string' || !auth.startsWith('Bearer ')) return false;
  const a = Buffer.from(auth.slice(7)), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a,b);
}
function send(res, status, obj) { res.setHeader('Cache-Control','no-store'); res.setHeader('X-Content-Type-Options','nosniff'); return res.status(status).json(obj); }
async function redis(...args) {
  const url = process.env.UPSTASH_REDIS_REST_URL, token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token || !url.startsWith('https://')) throw new Error('unconfigured');
  const r = await fetch(url.replace(/\/$/, ''), {method:'POST', headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(12000)});
  if (!r.ok) throw new Error('storage');
  const j = await r.json(); if(j.error) throw new Error('storage'); return j.result;
}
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
function hashEntries(raw) { const out=[]; if(Array.isArray(raw)) {for(let i=0;i<raw.length;i+=2){out.push({id:raw[i],...JSON.parse(raw[i+1])});}} else if(raw&&typeof raw==='object'){for(const [id,val] of Object.entries(raw))out.push({id,...(typeof val==='string'?JSON.parse(val):val)});} return out; }
module.exports={allowed,send,redis,body,entry,idOK,gptId,hashEntries,KEY,MOODS};
