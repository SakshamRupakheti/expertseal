const KEY='requestBudgetV1';
const PROVIDERS=['tavily','gemini','openai','perplexity','local'];
// Conservative reservations, not a measurement of provider billing. Failed or
// interrupted checks keep their reservation because upstream work may have run.
export function createRequestBudget(storage,now=Date.now) {
  let queue=Promise.resolve();
  const serial=fn=>{const task=queue.then(fn);queue=task.catch(()=>{});return task;};
  async function read() {
    const day=new Date(now()).toISOString().slice(0,10),saved=(await storage.get(KEY))[KEY];
    if(!saved)return {day,limit:100,used:0,paused:false};
    if(!Number.isInteger(saved.limit)||saved.limit<5||saved.limit>1000||!Number.isInteger(saved.used)||saved.used<0||typeof saved.paused!=='boolean'||!/^\d{4}-\d{2}-\d{2}$/.test(saved.day)) throw new Error('Research budget is invalid. Check extension storage before continuing.');
    if(saved.cooldowns!==undefined && (!saved.cooldowns || typeof saved.cooldowns!=='object' || Array.isArray(saved.cooldowns) || Object.entries(saved.cooldowns).some(([key,value])=>!PROVIDERS.includes(key)||!Number.isFinite(value)||value<0||value>8640000000000000)))throw new Error('Research cooldown data is invalid.');
    return saved.day===day ? saved : {...saved,day,used:0,paused:true};
  }
  const write=async b=>{await storage.set({[KEY]:b});return {...b,stopAt:Math.floor(b.limit*0.8)};};
  return {
    status:()=>serial(async()=>{const b=await read();return {...b,stopAt:Math.floor(b.limit*0.8)};}),
    configure:(limit,resume=false)=>serial(async()=>{
      if(!Number.isInteger(limit)||limit<5||limit>1000)throw new Error('Choose a daily allowance from 5 to 1000 units.');
      const b=await read();b.limit=limit;if(resume)b.paused=false;return write(b);
    }),
    cooldown:(provider,until)=>serial(async()=>{
      if(!PROVIDERS.includes(provider)||!Number.isFinite(until)||until<=now()||until>8640000000000000)return;
      const b=await read();b.cooldowns={...b.cooldowns,[provider]:Math.max(b.cooldowns?.[provider] || 0,until)};await write(b);
    }),
    reserve:provider=>serial(async()=>{
      if(!PROVIDERS.includes(provider))throw new Error('Invalid research provider.');
      const b=await read(),units=provider==='tavily'?4:1;
      if(b.cooldowns?.[provider]>now())throw new Error('This provider is cooling down after a quota or rate-limit response. Check the allowance status in settings. Saved reports remain available.');
      if(b.paused || b.used+units>Math.floor(b.limit*0.8)) {b.paused=true;await write(b);throw new Error('Research allowance paused. Review the daily allowance in ExpertSeal settings and explicitly resume. Saved reports remain available.');}
      b.used+=units;return write(b);
    })
  };
}
