import 'server-only';
import {createClient,type SupabaseClient} from '@supabase/supabase-js';
import {admin,deliveryConfigured} from '../beta-store';

function relay(){
  const raw=process.env.NEWSROOM_STORAGE_URL,token=process.env.NEWSROOM_STORAGE_SECRET;
  if(!raw||!token)return null;
  const url=new URL(raw);
  if(url.protocol!=='https:'||url.username||url.password||!url.pathname.endsWith('/loop-newsroom-storage')||!/^[a-f0-9]{64}$/.test(token)){
    throw new Error('newsroom-storage-configuration-invalid');
  }
  return {url,token};
}
export function newsroomStorageConfigured(){return Boolean(relay()||deliveryConfigured());}
export function newsroomStorageHost(){return relay()?.url.hostname??new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname;}
let db:SupabaseClient|null=null;

export function newsroomDb(){
  const config=relay();
  if(!config)return admin();
  db??=createClient(config.url.origin,'loop-newsroom-relay',{
    auth:{persistSession:false,autoRefreshToken:false},
    global:{fetch:async(input,init)=>{
      const request=new Request(input,init);
      const endpoint=new URL(request.url);
      const table=/^\/rest\/v1\/(live_(?:items|articles|runs|preparations))$/.exec(endpoint.pathname)?.[1];
      if(!table)throw new Error('newsroom-storage-path-not-allowed');
      const url=new URL(config.url);
      url.search=endpoint.search;
      url.searchParams.set('_resource',table);
      const headers=new Headers(request.headers);
      headers.delete('apikey');
      headers.set('authorization','Bearer '+config.token);
      return fetch(url,{method:request.method,headers,body:request.body?await request.text():undefined,cache:'no-store',signal:request.signal});
    }},
  });
  return db;
}
