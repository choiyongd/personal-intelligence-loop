import 'server-only';
import {randomUUID} from 'node:crypto';
import {newsroomDb} from './storage';
import {kstNow} from '../kst';
import {collect,plan,write} from './pipeline';
import {refreshLive} from './registry';

const MAX_ATTEMPTS=3;
const LEASE_MS=6*60_000;

export async function prepareNewsroom(now:Date,oidc?:string){
  const date=kstNow(now).date;
  const lease=randomUUID();
  const table=()=>newsroomDb().from('live_preparations');
  const values={lease_token:lease,lease_until:new Date(now.getTime()+LEASE_MS).toISOString(),status:'running',error:null};
  const inserted=await table().upsert({issue_date:date,attempts:1,...values},{onConflict:'issue_date',ignoreDuplicates:true}).select('status').maybeSingle();
  if(inserted.error){
    console.error('newsroom_lease_failed',inserted.status,inserted.error.code);
    throw new Error('newsroom-lease-unavailable');
  }
  if(!inserted.data){
    const {data:current,error}=await table().select('status,attempts,lease_until,published').eq('issue_date',date).single();
    if(error)throw new Error('newsroom-lease-unavailable');
    if(current.status==='ready')return {date,status:'ready',published:current.published};
    if(current.status==='running'&&Date.parse(current.lease_until)>now.getTime())return {date,status:'running',published:0};
    if(current.attempts>=MAX_ATTEMPTS)return {date,status:'held',published:0};
    const claim=await table().update({...values,attempts:current.attempts+1}).eq('issue_date',date)
      .eq('attempts',current.attempts).eq('status',current.status).select('status').maybeSingle();
    if(claim.error)throw new Error('newsroom-lease-unavailable');
    if(!claim.data)return {date,status:'running',published:0};
  }
  try{
    const collected=await collect(now);
    if(!collected.feeds.some(result=>result.ok))throw new Error('all-approved-feeds-failed');
    const planned=await plan(now,oidc);
    const first=await write(now,undefined,oidc);
    if(first.remaining)await write(now,undefined,oidc);
    const result=await newsroomDb().from('live_articles').select('id',{count:'exact',head:true})
      .eq('issue_date',date).eq('status','published');
    if(result.error)throw new Error('publication-check-failed');
    const published=result.count??0;
    if(!published&&('stories' in planned&&(planned.stories??0)>0))throw new Error('planned-stories-not-published');
    const saved=await table().update({status:'ready',finished_at:new Date().toISOString(),published})
      .eq('issue_date',date).eq('lease_token',lease).select('status').maybeSingle();
    if(saved.error||!saved.data)throw new Error('newsroom-lease-lost');
    await refreshLive(true);
    return {date,status:'ready',published,successfulFeeds:collected.feeds.filter(result=>result.ok).length};
  }catch(error){
    const reason=error instanceof Error?error.message.replace(/\s+/g,' ').slice(0,250):'preparation-failed';
    await table().update({status:'failed',error:reason,finished_at:new Date().toISOString()}).eq('issue_date',date).eq('lease_token',lease);
    throw error;
  }
}

export async function newsroomReadyForDelivery(now:Date){
  const since=new Date(now.getTime()-28*60*60_000).toISOString();
  const {data,error}=await newsroomDb().from('live_preparations').select('issue_date')
    .eq('status','ready').gt('published',0).gte('finished_at',since).order('finished_at',{ascending:false}).limit(1);
  if(error)throw new Error('newsroom-readiness-unavailable');
  return Boolean(data?.length);
}
