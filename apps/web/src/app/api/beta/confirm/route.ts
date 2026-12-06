import {NextResponse,type NextRequest} from 'next/server';
import {z} from 'zod';
import {admin,currentReader,deliveryConfigured,hash,readerById} from '@/lib/beta-store';
import {betaReader,savedOrDefaultSelection} from '@/lib/beta';
import {inboxIssues,readInbox} from '@/lib/inbox';
import {mailEdition} from '@/lib/edition-mail';
import {appOrigin} from '@/lib/env';
import {newsletterSelectionSchema} from '@/lib/newsletter';

export const dynamic='force-dynamic';
const CONFIRM_TTL_MS=1000*60*60*48;
const back=(state:string)=>NextResponse.redirect(new URL(`/my?mail=${state}#delivery`,appOrigin()),303);
const validToken=(token:string)=>/^[a-zA-Z0-9_-]{20,80}$/.test(token);

export async function GET(req:NextRequest){
  const id=req.nextUrl.searchParams.get('r')||'',token=req.nextUrl.searchParams.get('t')||'';
  if(!deliveryConfigured()||!z.uuid().safeParse(id).success||!validToken(token))return back('invalid');
  const {data}=await admin().from('beta_readers').select('confirm_token_hash,confirm_sent_at,selection').eq('id',id).maybeSingle();
  if(!data?.confirm_token_hash||data.confirm_token_hash!==hash(token))return back('invalid');
  if(!data.confirm_sent_at||Date.now()-new Date(data.confirm_sent_at).getTime()>CONFIRM_TTL_MS)return back('expired');
  const en=newsletterSelectionSchema.safeParse(data.selection).data?.lang==='en';
  const text=en?{title:'Confirm newsletter delivery',summary:'We use your email address to send requested newsletters, manage unsubscribes and troubleshoot delivery. We keep it until you delete the address or request deletion. If you decline, you can still read in your mailbox.',privacy:'Read the privacy policy',agree:'I agree to this use of my email address and to receive my newsletters.',measure:'Optional: count my edition opens and returns using my internal reader ID and dates. I can withdraw in My newsletter.',button:'Confirm and receive'}
    :{title:'뉴스레터 이메일 수신 확인',summary:'입력한 이메일 주소는 요청하신 뉴스레터 발송, 발송 오류 확인 및 수신 거부 처리에 이용됩니다. 메일 주소를 삭제하거나 삭제를 요청할 때까지 보관합니다. 동의하지 않으면 메일함에서 계속 읽을 수 있습니다.',privacy:'개인정보 처리방침 읽기',agree:'이메일 주소 수집·이용 및 뉴스레터 수신에 동의합니다.',measure:'선택 · 독자 식별자와 열람 날짜를 이용한 맞춤 호 열람·재방문 집계에 동의합니다. 나의 뉴스레터에서 철회할 수 있습니다.',button:'동의하고 메일 받기'};
  const body=`<!doctype html><html lang="${en?'en':'ko'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${text.title}</title><body style="font:17px/1.65 system-ui,sans-serif;background:#17171a;color:#f4f4f7;padding:24px"><main style="max-width:38rem;margin:4vh auto"><h1>${text.title}</h1><p>${text.summary}</p><p><a style="color:#afd0ff" href="/privacy">${text.privacy}</a></p><form method="post" action="/api/beta/confirm"><input type="hidden" name="reader" value="${id}"><input type="hidden" name="token" value="${token}"><p><label><input type="checkbox" name="delivery" required> ${text.agree}</label></p><p><label><input type="checkbox" name="measurement"> ${text.measure}</label></p><button type="submit" style="padding:.6rem 1rem;font:inherit">${text.button}</button></form></main></body></html>`;
  return new NextResponse(body,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','referrer-policy':'no-referrer'}});
}

export async function POST(req:NextRequest){
  const origin=req.headers.get('origin');
  if(req.headers.get('sec-fetch-site')==='cross-site'||(origin&&origin!=='null'&&origin!==appOrigin())||!deliveryConfigured())return back('invalid');
  const form=await req.formData().catch(()=>null);
  const id=z.uuid().safeParse(form?.get('reader')),token=form?.get('token');
  if(!id.success||typeof token!=='string'||!validToken(token)||form?.get('delivery')!=='on')return back('invalid');
  const {data,error}=await admin().rpc('confirm_reader_delivery',{p_reader:id.data,p_token_hash:hash(token),p_measurement:form?.get('measurement')==='on'});
  if(error)return back('error');
  if(!data)return back('invalid');
  // An edition made while the address was waiting for confirmation is sent now, so asking for mail while making it is enough.
  try{
    if((await currentReader())?.id!==id.data)return back('confirmed');
    const reader=await readerById(id.data),selection=await savedOrDefaultSelection();
    const pending=inboxIssues(selection,await readInbox()).find(i=>i.kind==='manual'&&Date.now()-i.at<CONFIRM_TTL_MS);
    if(reader&&pending&&await mailEdition(reader,(await betaReader())?.name||reader.name,selection,pending.articleIds,pending.key))return back('confirmed-sent');
  }catch{/* the address is confirmed either way */}
  return back('confirmed');
}
