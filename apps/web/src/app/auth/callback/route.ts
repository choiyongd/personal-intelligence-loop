import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { appOrigin } from '@/lib/env';
import {worksheetAdultCookie,worksheetCookieOptions,worksheetReturnCookie,worksheetTarget} from '@/lib/worksheet';
import {cookies} from 'next/headers';
import {consentState,consentUrl} from '@/lib/member-consent';
export async function GET(request:Request) {
  const code=new URL(request.url).searchParams.get('code');
  const jar=await cookies();
  const worksheet=worksheetTarget(jar.get(worksheetReturnCookie)?.value??'');
  if(code) { const client=await supabase(); const {data,error}=await client.auth.exchangeCodeForSession(code);
    if(!error&&data.user?.email_confirmed_at){
      if(worksheet&&data.user){
        jar.delete(worksheetReturnCookie);
        jar.set(worksheetAdultCookie,data.user.id,worksheetCookieOptions);
      }
      const next=worksheet??'/feed';
      const consent=await consentState(client);
      return NextResponse.redirect(new URL(consent.complete?next:consentUrl(next),appOrigin()));
    }
  }
  if(worksheet){
    const next=new URLSearchParams(worksheet.split('?')[1]);
    next.delete('make');next.set('next','classroom');next.set('message','auth');
    return NextResponse.redirect(new URL('/login?'+next.toString(),appOrigin()));
  }
  return NextResponse.redirect(new URL('/login?message=auth',appOrigin()));
}
