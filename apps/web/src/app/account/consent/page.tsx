import Link from 'next/link';
import {redirect} from 'next/navigation';
import {PublicNav} from '@/components/public-nav';
import {configured} from '@/lib/env';
import {supabase} from '@/lib/supabase';
import {consentDestination,consentState,consentVersion} from '@/lib/member-consent';
import {signOut} from '../../actions';
import {saveConsents} from './actions';
import {SmsMarketingChoice} from './sms-marketing-choice';
import {getL} from '@/lib/locale';

const messagesKo:Record<string,string>={required:'서비스 이용약관과 개인정보 수집·이용에 각각 동의해 주세요.',
  phone:'광고문자 수신을 선택했다면 010으로 시작하는 휴대전화 번호를 입력해 주세요.',
  unavailable:'동의 내용을 저장하지 못했습니다. 다시 시도해 주세요.',saved:'선택하신 동의 상태를 저장했습니다. 해제한 채널의 광고 수신 동의는 철회되었습니다.'};
const messagesEn:Record<string,string>={required:'Please accept both the Terms of Service and the Privacy notice.',
  phone:'Text-message marketing is only available for Korean mobile numbers.',
  unavailable:'We could not save your choices. Please try again.',saved:'Saved. Marketing consent for any channel you unchecked has been withdrawn.'};

export default async function MemberConsent({searchParams}:{searchParams:Promise<{next?:string;message?:string}>}){
  const [query,{loc,L}]=await Promise.all([searchParams,getL()]);
  const messages=loc==='en'?messagesEn:messagesKo;
  if(!configured())redirect('/login?message=setup');
  const client=await supabase();
  const {data:{user}}=await client.auth.getUser();
  if(!user?.email_confirmed_at)redirect('/login?message=confirm');
  const state=await consentState(client);
  const next=consentDestination(query.next);
  const message=query.message&&messages[query.message];
  return <div className="site-page"><PublicNav/><main id="main" className="policy-page" lang={loc}>
    <h1>{state.complete?L('광고 수신 동의 관리','Marketing preferences'):L('이메일 인증을 마쳤어요','Your email is confirmed')}</h1>
    <p>{state.complete?L('광고를 받을 채널을 선택하거나 기존 동의를 철회할 수 있습니다.','Choose whether to hear from Loop by email, or withdraw an earlier choice.'):L('루프 계정 이용을 시작하려면 아래 내용을 읽고 필수 항목에 각각 동의해 주세요.','To start using your Loop account, please read the items below and accept each required one.')}</p>
    <p className="muted">{L('동의 문서 버전','Consent document version')} {consentVersion}</p>
    {message&&<p className="delivery-notice" role={query.message==='saved'?'status':'alert'}>{message}</p>}
    {!state.available&&<p role="alert">{L('동의 정보를 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.','We could not load your consent settings. Please refresh and try again.')}</p>}
    {state.available&&<form action={saveConsents} className="feedback-form">
      <input type="hidden" name="next" value={next}/>
      {!state.complete&&<>
        <details open><summary>{L('서비스 이용약관 · 필수','Terms of Service · Required')}</summary><p>{L('루프 계정의 이용 조건, 서비스 제공과 이용 종료에 관한 내용을 확인하세요.','The conditions for using a Loop account, how the service is provided and how it ends.')}</p><Link href="/terms" target="_blank">{L('이용약관 전문 보기 (새 창)','Read the full Terms (new window)')}</Link></details>
        <label className="worksheet-login-check"><input type="checkbox" name="terms" required/> {L('서비스 이용약관에 동의합니다.','I accept the Terms of Service.')}</label>
        <details open><summary>{L('개인정보 수집·이용 · 필수','Collection and use of personal information · Required')}</summary><p>{L('이메일, 인증 및 세션 정보, 동의 기록을 계정 확인과 서비스 제공, 동의 관리에 사용합니다. 계정 삭제 시까지 보관하며 법령에 따른 보존 의무가 있는 항목은 해당 기간에만 보관합니다. 내부 식별자와 활동지 이용 종류·날짜는 서비스 운영 집계에 사용하며 90일이 지난 뒤 다음 집계 처리 시 삭제합니다. 동의를 거부할 수 있으며 이 경우 회원 기능을 이용할 수 없습니다.','We use your email, sign-in and session details and consent records to verify your account, provide the service and manage your consent. We keep them until you delete your account, and anything the law requires us to keep only for that period. An internal ID and the type and date of worksheet use are counted for service statistics and deleted at the next count after 90 days. You may decline, but then you cannot use member features.')}</p><Link href="/privacy" target="_blank">{L('개인정보 처리방침 전문 보기 (새 창)','Read the full Privacy policy (new window)')}</Link></details>
        <label className="worksheet-login-check"><input type="checkbox" name="privacy" required/> {L('개인정보 수집·이용에 동의합니다.','I agree to the collection and use of my personal information.')}</label>
      </>}
      <fieldset><legend>{L('루프 소식과 혜택 광고 받기 · 선택','Loop news and offers · Optional')}</legend>
        <p>{L('혜택과 행사 등 루프의 광고를 선택한 채널로 안내하는 데 해당 연락처를 사용합니다. 동의 철회 또는 회원 탈퇴 시까지 사용하며, 거부해도 회원 기능을 이용할 수 있습니다. 이 화면에서 언제든 철회할 수 있습니다.','We use the contact you choose to tell you about Loop offers and events, until you withdraw or close your account. Saying no does not affect member features, and you can withdraw here at any time.')}</p>
        <label className="worksheet-login-check"><input type="checkbox" name="email" defaultChecked={state.record?.email_marketing}/> {L('이메일 주소의 광고 목적 이용 및 광고 이메일 수신에 동의합니다.','Send me Loop news and offers by email.')}</label>
        {/* Text marketing needs a Korean mobile number, so English readers are not offered it. */}
        {loc==='ko'&&<SmsMarketingChoice selected={Boolean(state.record?.sms_marketing)} phone={state.record?.sms_phone??''}/>}
      </fieldset>
      <button className="primary">{state.complete?L('수신 설정 저장','Save preferences'):L('동의하고 계속하기','Accept and continue')}</button>
    </form>}
    {state.complete?<Link className="text-link" href={next}>{L('서비스로 돌아가기','Back to Loop')}</Link>:<form action={signOut}><button className="quiet">{L('다음에 하기 · 로그아웃','Not now · Sign out')}</button></form>}
  </main></div>;
}
