const keys={
  live_items:['GET','HEAD','POST','PATCH'],
  live_articles:['GET','HEAD','POST','PATCH'],
  live_runs:['GET','HEAD','POST'],
  live_preparations:['GET','HEAD','POST','PATCH'],
} as const;
const expected='__NEWSROOM_STORAGE_SHA256__';
const error=(status:number,code:string)=>Response.json({code,message:code},{status});

Deno.serve(async request=>{
  const token=request.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if(!token)return error(401,'newsroom-storage-unauthorized');
  const sha=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
  const digest=Array.from(new Uint8Array(sha),byte=>byte.toString(16).padStart(2,'0')).join('');
  let mismatch=0;
  for(let index=0;index<digest.length;index++)mismatch|=digest.charCodeAt(index)^expected.charCodeAt(index);
  if(expected.length!==64||mismatch)return error(401,'newsroom-storage-unauthorized');

  const input=new URL(request.url);
  const table=input.searchParams.get('_resource')??'';
  if(!Object.hasOwn(keys,table))return error(404,'newsroom-table-unavailable');
  const allowed:readonly string[]=keys[table as keyof typeof keys];
  if(!allowed.includes(request.method))return error(405,'newsroom-method-unavailable');
  const base=Deno.env.get('SUPABASE_URL'),secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!base||!secret)return error(503,'newsroom-storage-not-configured');
  const target=new URL('/rest/v1/'+table,base);
  input.searchParams.delete('_resource');
  target.search=input.search;
  const headers=new Headers({apikey:secret,authorization:'Bearer '+secret});
  for(const key of ['accept','content-type','prefer','range','range-unit']){
    const value=request.headers.get(key);
    if(value)headers.set(key,value);
  }
  const data=request.body?await request.arrayBuffer():undefined;
  if(data&&data.byteLength>2*1024*1024)return error(413,'newsroom-payload-too-large');
  const upstream=await fetch(target,{method:request.method,headers,body:data,redirect:'error',signal:AbortSignal.timeout(20_000)});
  const resultHeaders=new Headers();
  for(const key of ['content-type','content-range','preference-applied']){
    const value=upstream.headers.get(key);
    if(value)resultHeaders.set(key,value);
  }
  return new Response(upstream.body,{status:upstream.status,headers:resultHeaders});
});
