const s=require('./store');
const marker=s.KEY+':notion-imported';
// Atomically import once, including if user later deletes the entry in HARU.
const IMPORT='if redis.call("HEXISTS",KEYS[2],ARGV[1])==1 then return 0 end; redis.call("HSETNX",KEYS[1],ARGV[1],ARGV[2]); redis.call("HSET",KEYS[2],ARGV[1],"1"); return 1';
const text=(items)=>Array.isArray(items)?items.map(x=>x.plain_text??x.text?.content??'').join(''):'';
function fromPage(p){const q=p.properties||{};if(p.archived||p.in_trash||!p.id)return null;return s.entry({date:q['일자']?.date?.start,title:text(q['제목']?.title),body:text(q['본문']?.rich_text),mood:q['감정']?.select?.name,moodMode:'manual',createdAt:p.created_time});}
async function syncNotion(){
 const token=process.env.HARU_NOTION_TOKEN, source=process.env.HARU_NOTION_DATA_SOURCE_ID;
 if(!token&&!source)return {state:'disabled'};
 if(!token||!source||!s.idOK(source))return {state:'error'};
 try{
   let cursor=null, count=0, skipped=0, pages=0;
   // MVP: scan the private inbox. The imported ID marker prevents duplicate or resurrected records.
   do{
     const body={page_size:100};if(cursor)body.start_cursor=cursor;
     const r=await fetch('https://api.notion.com/v1/data_sources/'+encodeURIComponent(source)+'/query',{method:'POST',headers:{Authorization:'Bearer '+token,'Notion-Version':'2026-03-11','Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
     if(!r.ok)throw new Error('notion');const j=await r.json();
     if(!Array.isArray(j.results))throw new Error('notion');
     const marks=await s.redis('HGETALL',marker);const seen=new Set(Array.isArray(marks)?marks.filter((_,i)=>i%2===0):Object.keys(marks||{}));
     for(const p of j.results){const id='notion_'+p.id;if(!s.idOK(id)||seen.has(id))continue;let e;try{e=fromPage(p);}catch(_){skipped++;continue;}if(!e){skipped++;continue;}
       count+=Number(await s.redis('EVAL',IMPORT,'2',s.KEY,marker,id,JSON.stringify(e)))||0;
     }
     cursor=j.has_more?j.next_cursor:null;pages++;
   }while(cursor&&pages<20);
   return {state:cursor?'partial':'ok',count,skipped};
 }catch(_){return {state:'error'};}
}
module.exports={syncNotion,fromPage};
