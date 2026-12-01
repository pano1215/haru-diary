const test=require('node:test');
const assert=require('node:assert/strict');
const save=require('../api/gpt-save');
const entries=require('../api/entries');
function response(){return {code:0,data:null,setHeader(){},status(n){this.code=n;return this;},json(o){this.data=o;return this;}};}
test('Supabase adapter: auth, date validation, duplicate, CRUD, pagination and failures',async()=>{
 const prev=global.fetch;
 Object.assign(process.env,{HARU_GPT_KEY:'g'.repeat(32),HARU_WEB_KEY:'w'.repeat(32),SUPABASE_URL:'https://example.invalid',SUPABASE_SECRET_KEY:'sb_secret_mock'});
 const rows=new Map();
 let fail=false,calls=0;
 global.fetch=async(url,opts)=>{
   calls++;assert.equal(opts.headers.apikey,'sb_secret_mock');assert.equal(opts.headers.Authorization,undefined);
   assert.equal(url.pathname,'/rest/v1/haru_entries');
   if(fail)return {ok:false,status:500};
   if(opts.method==='POST'){
     const row=JSON.parse(opts.body), exists=rows.has(row.id),ignore=opts.headers.Prefer.includes('ignore-duplicates');
     if(exists&&ignore)return {ok:true,status:200,json:async()=>[]};
     rows.set(row.id,row);return {ok:true,status:201,json:async()=>[row]};
   }
   if(opts.method==='GET'){
     const cursor=url.searchParams.get('id')?.slice(3);
     const page=[...rows.values()].sort((a,b)=>a.id.localeCompare(b.id)).filter(r=>!cursor||r.id>cursor).slice(0,1);
     return {ok:true,status:200,json:async()=>page};
   }
   if(opts.method==='DELETE'){rows.delete(url.searchParams.get('id').slice(3));return {ok:true,status:204};}
   throw new Error('unexpected');
 };
 const headers={authorization:'Bearer '+process.env.HARU_GPT_KEY,'content-type':'application/json'};
 const web={authorization:'Bearer '+process.env.HARU_WEB_KEY,'content-type':'application/json'};
 const payload={date:'2026-12-01',title:'Example',body:'Example body',mood:'평온'};
 try{
 let r=response();await save({method:'POST',headers:{},body:payload},r);assert.equal(r.code,401);assert.equal(calls,0);
 r=response();await save({method:'POST',headers,body:{...payload,date:'2026-02-30'}},r);assert.equal(r.code,400);
 r=response();await save({method:'POST',headers,body:payload},r);assert.equal(r.code,200);assert.equal(r.data.duplicate,false);const id=r.data.id;
 r=response();await save({method:'POST',headers,body:payload},r);assert.equal(r.data.duplicate,true);
 r=response();await entries({method:'GET',headers},r);assert.equal(r.code,401);
 r=response();await entries({method:'PUT',headers:web,body:{id:'second',entry:{...payload,title:'Second'}}},r);assert.equal(r.code,200);
 r=response();await entries({method:'GET',headers:web},r);assert.equal(r.code,200);assert.equal(r.data.entries.length,2);assert.equal(r.data.entries.find(x=>x.id===id).moodMode,'manual');
 r=response();await entries({method:'DELETE',headers:web,body:{id:'second'}},r);assert.equal(r.code,200);assert.equal(rows.size,1);
 fail=true;r=response();await entries({method:'GET',headers:web},r);assert.equal(r.code,503);
 }finally{global.fetch=prev;}
});
