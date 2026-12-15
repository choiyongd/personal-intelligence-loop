import Link from 'next/link';
import {signIn,signUp,startBeta} from '../actions';
import {mailLogin} from '../beta-actions';
import {accountsReady} from '@/lib/account';
import {Notice} from '@/components/notice';
import {PublicNav} from '@/components/public-nav';
import {getL} from '@/lib/locale';
import {lx,type Locale} from '@/lib/i18n';
import {worksheetHref,type WorksheetParams} from '@/lib/worksheet';

function AccountForm({message,worksheet,lang='ko'}:{message?:string;worksheet?:string;lang?:Locale}){
  const L=lx(lang);
  const englishNotice:Record<string,string>={setup:'Account access is temporarily unavailable.',invalid:'Check your email and password. Passwords need at least 10 characters.',auth:'Check your sign-in details and whether you verified your email.',confirm:'Open the verification link in your email, then sign in.'};
  return <>{message==='adult'?<p className="notice" role="alert">{L('성인 교사 또는 보호자임을 확인해 주세요.','Confirm that you are an adult teacher or caregiver.')}</p>
    :message==='verification-consent'?<p className="notice" role="alert">{L('가입하려면 이메일 인증을 위한 수집·이용 안내를 확인하고 동의해 주세요.','Review and agree to the use of your information for email verification to sign up.')}</p>
    :lang==='ko'?<Notice message={message}/>:message&&Object.hasOwn(englishNotice,message)?<p className="notice" role="status">{englishNotice[message]}</p>:null}<form action={signIn}>
    {worksheet&&<input type="hidden" name="returnTo" value={worksheet}/>}
    <label htmlFor="email">{L('이메일','Email')}</label><input id="email" name="email" type="email" placeholder="you@example.com" autoComplete="email" required maxLength={254}/>
    <label htmlFor="password">{L('비밀번호','Password')}</label><input id="password" name="password" type="password" placeholder={L('10자 이상 입력해 주세요','At least 10 characters')} autoComplete="current-password" required minLength={10} maxLength={128}/>
    {worksheet&&<label className="worksheet-login-check"><input type="checkbox" name="adult" required/> {L('저는 성인 교사 또는 보호자입니다.','I am an adult teacher or caregiver.')}</label>}
    <button className="primary">{L('로그인','Sign in')} <span>→</span></button>
    <div className="auth-divider"><span>{L('처음 오셨나요?','New to Loop?')}</span></div>
    <p className="auth-fine-print">{L('이메일과 인증 정보는 인증 메일 발송과 계정 확인에 사용됩니다. 가입을 완료하거나 가입 취소·삭제를 요청할 때까지 가입 인증 목적으로 보관합니다. 동의하지 않으면 가입 인증을 요청할 수 없습니다.','We use your email and verification information to send a verification message and confirm your account. We keep verification information until you complete sign-up or request cancellation or deletion. You need to agree before requesting verification.')} <Link href="/privacy#account-verification">{L('수집·이용 안내','How we use this information')}</Link></p>
    <label className="worksheet-login-check"><input type="checkbox" name="verificationConsent"/> {L('가입 시 이메일 인증을 위한 개인정보 수집·이용에 동의합니다.','I agree to the use of my information for email verification when I sign up.')}</label>
    <button className="secondary" formAction={signUp}>{L('이메일로 시작하기','Sign up with email')}</button>
  </form><p className="auth-fine-print">{worksheet?L('교사 또는 보호자 본인의 이메일 주소를 사용해 주세요.','Use your own email address as a teacher or caregiver.'):'팀 작업 공간과 수집 자료 연결은 계정이 필요합니다.'} {L('이메일 인증을 마치면 이용약관과 개인정보 동의 화면이 열립니다.','After verifying your email, you can review the terms and privacy consent.')}</p></>;
}

export default async function Login({searchParams}:{searchParams:Promise<WorksheetParams>}){
  const [params,{loc,L}]=await Promise.all([searchParams,getL()]);
  const {next,level,article,edition}=params;
  const message=typeof params.message==='string'?params.message:undefined;
  const login=typeof params.login==='string'?params.login:undefined;
  const worksheetLang=params.sheetLang==='en'?'en':'ko',W=lx(worksheetLang);
  if(next==='classroom')return <div className="site-page"><PublicNav active="classroom"/>
    <main id="main" className="login-layout" lang={worksheetLang}>
      <section className="login-story"><p className="eyebrow">{W('루프 교육용 · 베타','Loop Classroom · Beta')}</p><h1>{W('교사·보호자 로그인','Teacher and caregiver sign-in')}</h1>
        <p className="hero-description">{W('성인 교사와 보호자는 로그인 후 활동지를 만들고 배포할 수 있어요.','Adult teachers and caregivers can sign in to create and share worksheets.')}</p>
        <Link className="text-link" href={`/classroom?sheetLang=${worksheetLang}#sample`}>{W('로그인 없이 예시 활동지 보기 →','View a sample without signing in →')}</Link>
      </section>
      <section className="auth-form" aria-label={W('교육용 로그인','Classroom sign-in')}><AccountForm message={message} worksheet={worksheetHref(level,article,edition,params)} lang={worksheetLang}/></section>
    </main>
  </div>;
  const loginNotice:Record<string,string>=loc==='en'
    ?{sent:'If that address belongs to a confirmed reader, we sent a sign-in link. Press the button in the mail within 30 minutes.',wait:'We just sent a link. Please try again in a minute.','bad-email':'Please check the email address.',expired:'The link has expired or was already used. Please ask for a new one.',unavailable:'Sign-in by email opens once mail delivery is set up.'}
    :{sent:'메일 주소가 확인된 독자라면 로그인 링크를 보냈어요. 30분 안에 메일의 버튼을 눌러 주세요.',wait:'방금 링크를 보냈어요. 1분 뒤에 다시 시도해 주세요.','bad-email':'메일 주소 형식을 확인해 주세요.',expired:'링크가 만료됐거나 이미 쓰였어요. 다시 요청해 주세요.',unavailable:'메일 로그인은 운영 메일 설정이 끝나면 열립니다.'};
  return <div className="site-page"><PublicNav/><main id="main" className="login-layout"><section className="login-story"><p className="eyebrow">A LITTLE CURIOSITY. A WIDER WORLD.</p>
    <h1>{L(<>당신의 관심이,<br/>하나의 지면으로.</>,<>Your interests,<br/>on one page.</>)}</h1>
    <p className="hero-description">{L(<>흩어진 정보 사이에서 나의 맥락을 찾는 시간.<br/>오늘의 읽기를 내일의 생각으로 연결하세요.</>,<>Time to find your own context in scattered information.<br/>Connect today’s reading to tomorrow’s thinking.</>)}</p>
    <div className="login-reading-note"><span>THE DAILY RITUAL</span><p>{L(<>“더 많이 읽기보다,<br/>나에게 필요한 것을 깊이 읽기.”</>,<>“Not reading more,<br/>but reading what you need, deeply.”</>)}</p><i>{L('나만의 뉴스레터, 나만의 시선.','Your newsletter, your point of view.')}</i></div><Link className="text-link" href="/demo">{L('먼저 둘러보기 →','Take a look first →')}</Link></section>
    <section className="auth-form"><div className="beta-entry" id="beta"><p className="eyebrow">{L('OPEN BETA · 가입 없이','OPEN BETA · NO SIGN-UP')}</p><h2>{L('바로 읽기 시작하세요.','Start reading right away.')}</h2><p className="muted">{L('베타 기간에는 이메일 없이 들어올 수 있어요. 관심사는 이 브라우저에 저장됩니다.','During the beta you can come in without an email. Your interests are saved in this browser.')}</p><form action={startBeta}><label htmlFor="nickname">{L('부를 이름','What should we call you?')} <small>{L('선택','Optional')}</small></label><input id="nickname" name="nickname" placeholder={L('예: 민지','e.g. Alex')} maxLength={20} autoComplete="nickname"/><button className="primary">{L('베타로 바로 시작','Start the beta')} <span>→</span></button></form></div>
    {accountsReady()&&<div className="beta-entry mail-login" id="mail-login"><p className="eyebrow">CONTINUE ON ANOTHER DEVICE</p><h2>{L('메일로 로그인','Sign in by email')}</h2><p className="muted">{L('메일로 받기를 확인한 주소를 넣으면, 다른 기기에서도 내 관심사와 구독을 그대로 이어서 볼 수 있어요.','Enter the address you confirmed for mail delivery to pick up your interests and plan on another device.')}</p>{login&&loginNotice[login]&&<p className="delivery-notice" role="status">{loginNotice[login]}</p>}<form action={mailLogin}><label htmlFor="login-email">{L('메일 주소','Email address')}</label><input id="login-email" name="email" type="email" required maxLength={254} placeholder="you@example.com" autoComplete="email"/><button className="secondary">{L('로그인 링크 받기','Email me a sign-in link')} <span>→</span></button></form></div>}
    {loc==='ko'&&<details className="account-login" open={Boolean(message)}><summary>계정이 있다면 이메일로 로그인</summary><AccountForm message={message}/></details>}
    </section></main><footer className="site-footer"><span>PERSONAL INTELLIGENCE LOOP</span><span>{L('근거에서 다음 생각까지.','From evidence to your next thought.')} · <a href="/privacy">{L('개인정보 처리방침','Privacy policy')}</a></span></footer></div>;
}
