import {NextResponse,type NextRequest} from 'next/server';
import {deliveryConfigured} from '@/lib/beta-store';
import {mailConfigured} from '@/lib/mailer';
import {dispatchDue} from '@/lib/dispatch';
import {renewDue} from '@/lib/billing';
import {cronAuthorized} from '@/lib/cron-auth';
import {newsroomReadyForDelivery} from '@/lib/live/preparation';
import {liveAiMode} from '@/lib/live/mode';

export const dynamic='force-dynamic';
export const maxDuration=300;
async function run(req:NextRequest){
  if(!cronAuthorized(req))return NextResponse.json({error:'unauthorized'},{status:401});
  if(liveAiMode()!=='production')return NextResponse.json({status:'scheduled-delivery-disabled'},{status:423});
  if(!deliveryConfigured())return NextResponse.json({error:'delivery-not-configured'},{status:503});
  if(!mailConfigured())return NextResponse.json({status:'awaiting-mail-provider'},{status:202});
  const now=new Date();
  if(!await newsroomReadyForDelivery(now))return NextResponse.json({status:'waiting-for-newsroom'},{status:202});
  // Renewals first, so a reader whose subscription just ended gets no more scheduled mail.
  const billing=await renewDue().catch(e=>({error:(e instanceof Error?e.message:String(e)).slice(0,200)}));
  return NextResponse.json({...await dispatchDue(now),billing});
}
export const GET=run,POST=run;
