const s = require('../lib/store');
module.exports = async function(req,res) {
  if(!s.allowed(req,'HARU_WEB_KEY')) return s.send(res,401,{ok:false,error:'Unauthorized'});
  try {
    if(req.method==='GET') {const rows=await s.listEntries(); return s.send(res,200,{ok:true,entries:rows});}
    if(!['POST','PUT','DELETE'].includes(req.method)) return s.send(res,405,{ok:false,error:'Method not allowed'});
    const v=s.body(req); if(!s.idOK(v.id)) return s.send(res,400,{ok:false,error:'Invalid id'});
    if(req.method==='DELETE'){await s.deleteEntry(v.id);return s.send(res,200,{ok:true});}
    const e=s.entry(v.entry||{});
    const result=await s.putEntry(v.id,e,req.method==='POST');
    return s.send(res,200,{ok:true,duplicate:result.duplicate});
  } catch(e) {return s.send(res,e.message==='invalid'||e instanceof SyntaxError?400:503,{ok:false,error:e.message==='invalid'||e instanceof SyntaxError?'Invalid entry':'Storage unavailable'});}
};
