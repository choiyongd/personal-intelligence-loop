'use server';
import {cookies} from 'next/headers';
import {z} from 'zod';
import {currentReader,getIssue} from '@/lib/beta-store';
import {draftSelection} from '@/lib/beta';
import {inboxIssues,readInbox} from '@/lib/inbox';
import {configured} from '@/lib/env';
import {supabase} from '@/lib/supabase';
import {consentState} from '@/lib/member-consent';
import {worksheetAdultCookie} from '@/lib/worksheet';
import {recordUsage} from '@/lib/product-usage';

export async function trackEditionOpen(key:string){
  try{
    if(typeof key!=='string'||key.length>80)return;
    const reader=await currentReader();
    if(!reader?.email_confirmed_at||!reader.usage_measurement)return;
    if(z.uuid().safeParse(key).success){if(!await getIssue(reader.id,key))return;}
    else{
      const selection=await draftSelection();
      if(!selection||!inboxIssues(selection,await readInbox()).some(issue=>issue.key===key&&issue.articleIds.length>0))return;
    }
    await recordUsage('edition_opened',{reader:reader.id});
  }catch{}
}

export async function trackWorksheet(event:'generated'|'reused'|'print'){
  try{
    if(!configured()||!['generated','reused','print'].includes(event))return;
    const client=await supabase();
    const {data:{user}}=await client.auth.getUser();
    if(!user?.email_confirmed_at||(await cookies()).get(worksheetAdultCookie)?.value!==user.id||!(await consentState(client)).complete)return;
    const type=event==='print'?'worksheet_print_clicked':event==='reused'?'worksheet_reused':'worksheet_generated';
    await recordUsage(type,{member:user.id});
  }catch{}
}
