'use server';
import {redirect} from 'next/navigation';
import {supabase} from '@/lib/supabase';
import {consentDestination,consentState,consentUrl,consentVersion} from '@/lib/member-consent';

export async function saveConsents(form:FormData){
  const target=consentDestination(form.get('next'));
  const client=await supabase();
  const {data:{user}}=await client.auth.getUser();
  if(!user?.email_confirmed_at)redirect('/login?message=confirm');
  const state=await consentState(client);
  if(!state.available)redirect(consentUrl(target,'unavailable'));
  const terms=form.get('terms')==='on',privacy=form.get('privacy')==='on';
  if(!state.complete&&(!terms||!privacy))redirect(consentUrl(target,'required'));
  const sms=form.get('sms')==='on';
  const raw=sms?String(form.get('phone')??'').trim().replace(/[ -]/g,''):'';
  const phone=raw.startsWith('010')?'+82'+raw.slice(1):raw;
  if(sms&&!/^\+8210\d{8}$/.test(phone))redirect(consentUrl(target,'phone'));
  const {error}=await client.rpc('record_member_consents',{p_version:consentVersion,p_terms:terms,p_privacy:privacy,
    p_email:form.get('email')==='on',p_sms:sms,p_phone:sms?phone:null});
  if(error)redirect(consentUrl(target,'unavailable'));
  redirect(state.complete?consentUrl(target,'saved'):target);
}
