import 'server-only';
import {NextResponse,type NextRequest} from 'next/server';
import {collect,liveConfigured,plan,write} from '@/lib/live/pipeline';
import {refreshLive} from '@/lib/live/registry';
import {notifyNewStories} from '@/lib/push';
import {cronAuthorized} from '@/lib/cron-auth';
import {prepareNewsroom} from '@/lib/live/preparation';
import {newsroomDb,newsroomStorageHost} from '@/lib/live/storage';
import {betaReviewStatus,betaTrialStatus,reviewBetaTrial,runBetaTrial} from '@/lib/live/beta-trial';
import {sendBetaTestMail} from '@/lib/live/beta-test-mail';
import {liveAiMode} from '@/lib/live/mode';

export const dynamic='force-dynamic';
// Writing several stories with Claude takes minutes; the scheduler calls `write` again until nothing remains.
export const maxDuration=300;
// Run near Korea: the Korean government feeds are on the list.
export const preferredRegion='icn1';

async function run(req:NextRequest){
  if(!cronAuthorized(req))return NextResponse.json({error:'unauthorized'},{status:401});
  const oidc=req.headers.get('x-vercel-oidc-token')??undefined;
  const now=new Date();
  const step=req.nextUrl.searchParams.get('step');
  const mode=liveAiMode();
  try{
    if(step==='status'){
      const probe=await newsroomDb().from('live_preparations').select('issue_date').limit(1);
      return NextResponse.json({newsroomDatabase:newsroomStorageHost(),
        reachable:!probe.error,databaseStatus:probe.status,code:probe.error?.code??null,
        credentialsPresent:liveConfigured(oidc),mode},{status:probe.error?503:200});
    }
    if(step==='beta-status')return NextResponse.json(await betaTrialStatus());
    if(step==='beta-review'||step==='beta-mail'){
      if(req.method!=='POST')return NextResponse.json({error:'post-required'},{status:405});
      if(mode!=='beta-once')return NextResponse.json({error:'beta-trial-disabled'},{status:423});
      if(step==='beta-mail'){
        const result=await sendBetaTestMail(now);
        return NextResponse.json({status:result},{status:result==='provider-accepted'?200:result==='mail-provider-failed'?502:409});
      }
      const decision=req.nextUrl.searchParams.get('decision');
      if(decision!=='approved'&&decision!=='held')return NextResponse.json({error:'invalid-review-decision'},{status:400});
      if(!await reviewBetaTrial(decision,now))return NextResponse.json({error:'no-reviewable-preview'},{status:409});
      return NextResponse.json(await betaReviewStatus());
    }
    if(step==='collect')return NextResponse.json(await collect(now));
    if(step==='beta'){
      if(req.method!=='POST')return NextResponse.json({error:'post-required'},{status:405});
      if(mode!=='beta-once')return NextResponse.json({error:'beta-trial-disabled'},{status:423});
      if(!liveConfigured(oidc))return NextResponse.json({error:'live-not-configured'},{status:503});
      const result=await runBetaTrial(now,oidc);
      return NextResponse.json(result,{status:result.status==='failed'?502:200});
    }
    if(mode!=='production')return NextResponse.json({error:'scheduled-ai-disabled',mode},{status:423});
    if(!liveConfigured(oidc))return NextResponse.json({error:'live-not-configured'},{status:503});
    if(step==='prepare')return NextResponse.json(await prepareNewsroom(now,oidc));
    if(step==='plan')return NextResponse.json(await plan(now,oidc));
    if(step==='write'){const out=await write(now,undefined,oidc);await refreshLive(true);return NextResponse.json(out);}
    // After the day's stories are written: one push notice per subscribed browser (needs the VAPID keys).
    if(step==='notify')return NextResponse.json(await notifyNewStories());
    return NextResponse.json({error:'unknown-step'},{status:400});
  }catch(e){
    console.error('newsroom_failed',step,e instanceof Error?e.name:'unknown');
    return NextResponse.json({error:'newsroom-preparation-failed'},{status:500});
  }
}
export const GET=run,POST=run;
