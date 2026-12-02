import 'server-only';
import {writeStory,citationProblems,LiveCallError} from './ai';
import {feedById} from './feeds';
import {isNotice,thinMaterial} from './quality';
import {collect,sourcesFor} from './pipeline';
import {newsroomDb} from './storage';
import {kstNow} from '../kst';

const db=()=>newsroomDb().from('live_runs');

export async function betaTrialStatus(){
  const {data,error}=await db().select('step,started_at,finished_at,stats,error').in('step',['beta_claim','beta_result']).order('id');
  if(error)throw new Error('beta-history-unavailable');
  const claim=data?.find(row=>row.step==='beta_claim'),result=data?.find(row=>row.step==='beta_result');
  return {
    status:result?(result.error?'failed':'complete'):claim?'claimed':'available',
    ...(result?{result:result.stats,error:result.error}:{})
  };
}

export async function runBetaTrial(now:Date,oidc?:string){
  if((await betaTrialStatus()).status!=='available')return {status:'already-used'};

  const since=new Date(now.getTime()-4*864e5).toISOString();
  const latest=()=>newsroomDb().from('live_items').select('id,feed_id,title,summary')
    .gte('published_at',since).order('published_at',{ascending:false}).limit(30);
  let items=await latest();
  if(items.error)throw new Error('beta-input-unavailable');
  if(!items.data?.length){
    await collect(now);
    items=await latest();
    if(items.error)throw new Error('beta-input-unavailable');
  }
  const candidates=(items.data??[]).filter(row=>feedById(row.feed_id)&&!isNotice(row.title));
  const ranked=[...candidates.filter(row=>row.summary?.length>=400),...candidates.filter(row=>!(row.summary?.length>=400))];
  let sources:Awaited<ReturnType<typeof sourcesFor>>=[];
  for(const candidate of ranked.slice(0,6)){
    const material=await sourcesFor([candidate.id]);
    if(material.length&&!thinMaterial(material)){sources=material;break;}
  }
  if(!sources.length)return {status:'no-eligible-source'};
  const start=now.toISOString();
  const claim=await db().insert({step:'beta_claim',started_at:start,stats:{source:sources[0].publisher}});
  if(claim.error?.code==='23505')return {status:'already-used'};
  if(claim.error)throw new Error('beta-claim-unavailable');

  let usage=null;
  let failure:string|null=null;
  let preview:Record<string,unknown>={};
  try{
    const result=await writeStory('발표가 바꾼 점과 독자가 확인할 원문 근거를 짧게 소개합니다.',sources,kstNow(now).date,oidc,true);
    usage=result.usage;
    if(citationProblems(result.article,sources.length).length)throw new Error('beta-citations-invalid');
    preview={title:result.article.title,summary:result.article.dek,source:sources[0].url};
  }catch(error){
    if(error instanceof LiveCallError)usage=error.usage;
    const message=error instanceof Error?error.message:'';
    failure=message.includes('customer_verification_required')?'provider-verification-required'
      :error instanceof LiveCallError?message.slice(0,100)
      :message==='beta-citations-invalid'?message:'beta-provider-request-failed';
  }
  const saved=await db().insert({step:'beta_result',started_at:start,finished_at:new Date().toISOString(),stats:{...preview,usage},error:failure});
  if(saved.error)throw new Error('beta-result-storage-failed');
  return {status:failure?'failed':'complete',...preview,usage,error:failure};
}
