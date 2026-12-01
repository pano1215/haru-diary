const s = require('../lib/store');
const {syncNotion} = require('../lib/notion');
module.exports = async function(req,res) {
  if(!s.allowed(req,'HARU_WEB_KEY')) return s.send(res,401,{ok:false,error:'Unauthorized'});
  try {
    if(req.method==='GET') {const notionSync=await syncNotion();const rows=s.hashEntries(await s.redis('HGETALL',s.KEY)); return s.send(res,200,{ok:true,entries:rows,notionSync});}
    if(!['POST','PUT','DELETE'].includes(req.method)) return s.send(res,405,{ok:false,error:'Method not allowed'});
    const v=s.body(req); if(!s.idOK(v.id)) return s.send(res,400,{ok:false,error:'Invalid id'});
    if(req.method==='DELETE'){await s.redis('HDEL',s.KEY,v.id);return s.send(res,200,{ok:true});}
    const e=s.entry(v.entry||{});
    const result=await s.redis(req.method==='POST'?'HSETNX':'HSET',s.KEY,v.id,JSON.stringify(e));
    return s.send(res,200,{ok:true,duplicate:req.method==='POST'&&Number(result)===0});
  } catch(e) {return s.send(res,e.message==='invalid'||e instanceof SyntaxError?400:503,{ok:false,error:e.message==='invalid'||e instanceof SyntaxError?'Invalid entry':'Storage unavailable'});}
};
