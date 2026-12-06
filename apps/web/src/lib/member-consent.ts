import 'server-only';
import {redirect} from 'next/navigation';
import {supabase} from './supabase';
import {worksheetTarget} from './worksheet';

export const consentVersion='2026-12-03.v1';
type Client=Awaited<ReturnType<typeof supabase>>;
type Consent={terms_version?:string;privacy_version?:string;email_marketing?:boolean;sms_marketing?:boolean;sms_phone?:string|null};
export function consentDestination(raw:unknown){
  if(typeof raw!=='string')return '/feed';
  const worksheet=worksheetTarget(raw);
  if(worksheet)return worksheet;
  try{
    const url=new URL(raw,'https://loop.invalid');
    if(url.origin==='https://loop.invalid'&&/^\/(feed|settings|saved|publish|operations)$/.test(url.pathname))return url.pathname+url.search;
  }catch{}
  return '/feed';
}
export function consentUrl(target:unknown,message?:string){
  const query=new URLSearchParams({next:consentDestination(target)});
  if(message)query.set('message',message);
  return '/account/consent?'+query.toString();
}
export async function consentState(client:Client){
  const {data,error}=await client.rpc('member_consent_state');
  const record=data as Consent|null;
  return {record,available:!error&&record!==null,complete:!error&&record?.terms_version===consentVersion&&record?.privacy_version===consentVersion};
}
export async function requireMemberConsent(client:Client,target='/feed'){
  const consent=await consentState(client);
  if(!consent.complete)redirect(consentUrl(target));
}
