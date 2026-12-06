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
  const status:'failed'|'complete'|'claimed'|'available'=result?(result.error?'failed':'complete'):claim?'claimed':'available';
  return {
    status,
    ...(result?{result:result.stats,error:result.error}:{})
  };
}

export async function betaReviewStatus(){
  const [{status,result},reviews,mail]=await Promise.all([betaTrialStatus(),
    db().select('stats,finished_at').eq('step','beta_review').order('id',{ascending:false}).limit(1).maybeSingle(),
    db().select('step,stats,error').in('step',['beta_mail_claim','beta_mail_result']).order('id',{ascending:false}).limit(1).maybeSingle()]);
  if(reviews.error||mail.error)throw new Error('beta-review-status-unavailable');
  const review=reviews.data?.stats?.decision;
  const preview=result&&typeof result.title==='string'&&typeof result.summary==='string'&&typeof result.source==='string'
    ?{title:result.title,summary:result.summary,source:result.source}:null;
  return {trial:status,review:review==='approved'||review==='held'?review:'pending',preview,
    mail:mail.data?.step==='beta_mail_result'?(mail.data.error?'failed':'provider-accepted'):mail.data?'claimed':'not-sent',
    mailId:typeof mail.data?.stats?.mailId==='string'?mail.data.stats.mailId:null};
}

export async function reviewBetaTrial(decision:'approved'|'held',now:Date){
  if((await betaTrialStatus()).status!=='complete')return false;
  const timestamp=now.toISOString();
  const {error}=await db().insert({step:'beta_review',started_at:timestamp,finished_at:timestamp,stats:{decision}});
  if(error)throw new Error('beta-review-storage-failed');
  return true;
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
