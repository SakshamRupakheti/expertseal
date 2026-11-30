export const MAX_PROVIDER_BYTES=512000;
export async function readProviderJson(response) {
  const reader=response.body?.getReader();
  if(!reader)throw new Error('Provider returned an unreadable response.');
  const chunks=[];let size=0;
  try {
    const advertised=Number(response.headers?.get('content-length'));
    if(Number.isFinite(advertised)&&advertised>MAX_PROVIDER_BYTES)throw new Error('Provider response exceeds the size limit.');
    while(true) {
      const {done,value}=await reader.read();if(done)break;
      size+=value.byteLength;
      if(size>MAX_PROVIDER_BYTES)throw new Error('Provider response exceeds the size limit.');
      chunks.push(value);
    }
    const bytes=new Uint8Array(size);let offset=0;
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
    try {return JSON.parse(new TextDecoder().decode(bytes));}
    catch {throw new Error('Provider returned unreadable JSON. No report was saved.');}
  } catch(error) {await reader.cancel().catch(()=>{});throw error;}
  finally {reader.releaseLock();}
}
export function providerCooldown(response,now=Date.now()) {
  const retry=response.headers?.get('retry-after')?.trim();
  const parsed=retry && /^\d+$/.test(retry) ? now+Number(retry)*1000 : Date.parse(retry || '');
  const fallback=now+([432,433].includes(response.status) ? 86400000 : 900000);
  return Math.min(8640000000000000,Math.max(now+60000,Number.isFinite(parsed) ? parsed : fallback));
}
