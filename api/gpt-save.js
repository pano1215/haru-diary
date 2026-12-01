const s=require('../lib/store');
module.exports=async function(req,res){
  if(req.method!=='POST')return s.send(res,405,{ok:false,error:'Method not allowed'});
  if(!s.allowed(req,'HARU_GPT_KEY'))return s.send(res,401,{ok:false,error:'Unauthorized'});
  try {
    const e=s.entry(s.body(req),true), id=s.gptId(e);
    const result=await s.redis('HSETNX',s.KEY,id,JSON.stringify(e));
    return s.send(res,200,{ok:true,id,date:e.date,title:e.title,mood:e.mood,duplicate:Number(result)===0});
  }catch(e){return s.send(res,e.message==='invalid'||e instanceof SyntaxError?400:503,{ok:false,error:e.message==='invalid'||e instanceof SyntaxError?'Invalid entry':'Storage unavailable'});}
};
