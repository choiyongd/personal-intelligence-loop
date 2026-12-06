import Link from 'next/link';
import {signIn,signUp,startBeta} from '../actions';
import {mailLogin} from '../beta-actions';
import {accountsReady} from '@/lib/account';
import {Notice} from '@/components/notice';
import {PublicNav} from '@/components/public-nav';
import {getL} from '@/lib/locale';
import {worksheetHref,type WorksheetParams} from '@/lib/worksheet';

function AccountForm({message,worksheet}:{message?:string;worksheet?:string}){
  return <>{message==='adult'?<p className="notice" role="alert">성인 교사 또는 보호자임을 확인해 주세요.</p>:message==='verification-consent'?<p className="notice" role="alert">가입하려면 이메일 인증을 위한 수집·이용 안내를 확인하고 동의해 주세요.</p>:<Notice message={message}/>}<form action={signIn}>
    {worksheet&&<input type="hidden" name="returnTo" value={worksheet}/>}
    <label htmlFor="email">이메일</label><input id="email" name="email" type="email" placeholder="you@example.com" autoComplete="email" required maxLength={254}/>
    <label htmlFor="password">비밀번호</label><input id="password" name="password" type="password" placeholder="10자 이상 입력해 주세요" autoComplete="current-password" required minLength={10} maxLength={128}/>
    {worksheet&&<label className="worksheet-login-check"><input type="checkbox" name="adult" required/> 저는 성인 교사 또는 보호자입니다.</label>}
    <button className="primary">로그인 <span>→</span></button>
    <div className="auth-divider"><span>처음 오셨나요?</span></div>
    <p className="auth-fine-print">이메일과 인증 정보는 인증 메일 발송과 계정 확인에 사용됩니다. 가입을 완료하거나 가입 취소·삭제를 요청할 때까지 가입 인증 목적으로 보관합니다. 동의하지 않으면 가입 인증을 요청할 수 없습니다. <Link href="/privacy#account-verification">수집·이용 안내</Link></p>
    <label className="worksheet-login-check"><input type="checkbox" name="verificationConsent"/> 가입 시 이메일 인증을 위한 개인정보 수집·이용에 동의합니다.</label>
    <button className="secondary" formAction={signUp}>이메일로 시작하기</button>
  </form><p className="auth-fine-print">{worksheet?'교사 또는 보호자 본인의 이메일 주소를 사용해 주세요.':'팀 작업 공간과 수집 자료 연결은 계정이 필요합니다.'} 이메일 인증을 마치면 이용약관과 개인정보 동의 화면이 열립니다.</p></>;
}

export default async function Login({searchParams}:{searchParams:Promise<WorksheetParams>}){
  const [params,{loc,L}]=await Promise.all([searchParams,getL()]);
  const {next,level,article,edition}=params;
  const message=typeof params.message==='string'?params.message:undefined;
  const login=typeof params.login==='string'?params.login:undefined;
  if(next==='classroom')return <div className="site-page"><PublicNav active="classroom"/>
    <main id="main" className="login-layout" lang="ko">
      <section className="login-story"><p className="eyebrow">루프 교육용 · 베타</p><h1>교사·보호자 로그인</h1>
        <p className="hero-description">성인 교사와 보호자는 로그인 후 활동지를 만들고 인쇄할 수 있어요.</p>
        <Link className="text-link" href="/classroom#sample">로그인 없이 예시 활동지 보기 →</Link>
      </section>
      <section className="auth-form" aria-label="교육용 로그인"><AccountForm message={message} worksheet={worksheetHref(level,article,edition,params)}/></section>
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
