import 'server-only';
import {z} from 'zod';
import {admin,deliveryConfigured,readerById} from '../beta-store';
import {unsubscribeUrl} from '../dispatch';
import {mailConfigured,sendMail} from '../mailer';
import {betaReviewStatus,betaTrialStatus} from './beta-trial';
import {newsroomDb} from './storage';

const escape=(value:string)=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]??c));

// An existing dedicated test subscriber is required so the real unsubscribe path can be exercised.
export async function sendBetaTestMail(now:Date){
  const address=z.email().safeParse(process.env.NEWSROOM_TEST_RECIPIENT?.toLowerCase());
  if(!address.success||!deliveryConfigured()||!mailConfigured())return 'mail-not-configured';
  if((await betaReviewStatus()).review!=='approved')return 'review-required';
  const {result,status}=await betaTrialStatus();
  const preview=z.object({title:z.string(),summary:z.string(),source:z.url().refine(s=>s.startsWith('https://'))}).safeParse(result);
  if(status!=='complete'||!preview.success)return 'no-reviewable-preview';
  const lookup=await admin().from('beta_readers').select('id').eq('email',address.data).eq('delivery_enabled',true)
    .not('email_confirmed_at','is',null).limit(2);
  if(lookup.error||lookup.data?.length!==1)return 'confirm-test-subscriber';
  const reader=await readerById(lookup.data[0].id);
  if(!reader?.email_confirmed_at||!reader.delivery_enabled||reader.email!==address.data)return 'confirm-test-subscriber';
  const db=newsroomDb().from('live_runs');
  const timestamp=now.toISOString();
  const claim=await db.insert({step:'beta_mail_claim',started_at:timestamp});
  if(claim.error?.code==='23505')return 'already-used';
  if(claim.error?.code==='23514')return 'review-required';
  if(claim.error)throw new Error('beta-mail-claim-failed');
  const {title,summary,source}=preview.data,unsubscribe=unsubscribeUrl(reader);
  let mailId:string|null=null,failure:string|null=null;
  try{
    const mail=await sendMail({to:address.data,subject:`[루프 발행 테스트] ${title}`,idempotencyKey:'loop/newsroom-beta-mail/v1',
      html:`<p>발행 검증용 메일입니다.</p><h1>${escape(title)}</h1><p>${escape(summary)}</p><p><a href="${escape(source)}">원문</a></p><p><a href="${escape(unsubscribe)}">수신 거부</a></p>`,
      text:`발행 검증용 메일입니다.\n${title}\n${summary}\n원문 ${source}\n수신 거부 ${unsubscribe}`,
      headers:{'List-Unsubscribe':`<${unsubscribe}>`,'List-Unsubscribe-Post':'List-Unsubscribe=One-Click'}});
    mailId=mail.id;
  }catch{failure='mail-provider-failed';}
  const saved=await db.insert({step:'beta_mail_result',started_at:timestamp,finished_at:new Date().toISOString(),stats:{mailId},error:failure});
  if(saved.error)throw new Error('beta-mail-result-storage-failed');
  return failure??'provider-accepted';
}
