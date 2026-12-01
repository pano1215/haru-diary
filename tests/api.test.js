const test=require('node:test');
const assert=require('node:assert/strict');
const store=require('../lib/store');
const save=require('../api/gpt-save');
const entries=require('../api/entries');
function response(){return {code:0,data:null,setHeader(){},status(n){this.code=n;return this;},json(o){this.data=o;return this;}};}
test('GPT save validates credentials, dates and duplicate entries',async()=>{
 const prev=global.fetch;
 process.env.HARU_GPT_KEY='g'.repeat(32);
 const rows=new Map();
 global.fetch=async(_url,opts)=>{const [cmd,key,id,value]=JSON.parse(opts.body);assert.equal(cmd,'HSETNX');assert.equal(key,store.KEY);const exists=rows.has(id);if(!exists)rows.set(id,value);return {ok:true,json:async()=>({result:exists?0:1})};};
 process.env.UPSTASH_REDIS_REST_URL='https://example.invalid';process.env.UPSTASH_REDIS_REST_TOKEN='test';
 const payload={date:'2026-12-01',title:'Example',body:'Example body',mood:'평온'};
 const headers={authorization:'Bearer '+process.env.HARU_GPT_KEY,'content-type':'application/json'};
 try{
 let r=response();await save({method:'POST',headers:{},body:payload},r);assert.equal(r.code,401);
 r=response();await save({method:'POST',headers,body:{...payload,date:'2026-02-30'}},r);assert.equal(r.code,400);
 r=response();await save({method:'POST',headers,body:payload},r);assert.equal(r.code,200);assert.equal(r.data.duplicate,false);
 r=response();await save({method:'POST',headers,body:payload},r);assert.equal(r.data.duplicate,true);assert.equal(rows.size,1);
 }finally{global.fetch=prev;}
});
test('web API requires its own credentials',async()=>{
 process.env.HARU_WEB_KEY='w'.repeat(32);process.env.HARU_GPT_KEY='g'.repeat(32);
 const r=response();await entries({method:'GET',headers:{authorization:'Bearer '+process.env.HARU_GPT_KEY}},r);assert.equal(r.code,401);
});
