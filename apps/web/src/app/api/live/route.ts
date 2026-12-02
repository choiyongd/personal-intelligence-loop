import 'server-only';
import {NextResponse,type NextRequest} from 'next/server';
import {collect,liveConfigured,plan,write} from '@/lib/live/pipeline';
import {refreshLive} from '@/lib/live/registry';
import {notifyNewStories} from '@/lib/push';
import {cronAuthorized} from '@/lib/cron-auth';
import {prepareNewsroom} from '@/lib/live/preparation';
import {admin} from '@/lib/beta-store';

export const dynamic='force-dynamic';
// Writing several stories with Claude takes minutes; the scheduler calls `write` again until nothing remains.
export const maxDuration=300;
// Run near Korea: the Korean government feeds are on the list.
export const preferredRegion='icn1';

async function run(req:NextRequest){
  if(!cronAuthorized(req))return NextResponse.json({error:'unauthorized'},{status:401});
  const oidc=req.headers.get('x-vercel-oidc-token')??undefined;
  const now=new Date();
  if(!liveConfigured(oidc))return NextResponse.json({error:'live-not-configured'},{status:503});
  const step=req.nextUrl.searchParams.get('step');
  try{
    if(step==='status'){
      const url=process.env.NEXT_PUBLIC_SUPABASE_URL??'';
      const probe=await admin().from('live_preparations').select('issue_date',{head:true}).limit(1);
      return NextResponse.json({newsroomDatabase:new URL(url).hostname,
        reachable:!probe.error,databaseStatus:probe.status,code:probe.error?.code??null,
        aiAuthenticated:liveConfigured(oidc)},{status:probe.error?503:200});
    }
    if(step==='prepare')return NextResponse.json(await prepareNewsroom(now,oidc));
    if(step==='collect')return NextResponse.json(await collect(now));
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
