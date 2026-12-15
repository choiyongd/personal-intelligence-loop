import {PublicNav} from '@/components/public-nav';
import {operator,type Operator} from '@/lib/operator';
import {getLocale} from '@/lib/locale';

export async function generateMetadata(){return {title:`${await getLocale()==='en'?'Privacy policy':'개인정보 처리방침'} · Personal Intelligence Loop`};}
export const dynamic='force-dynamic';
export default async function Privacy(){
  const o=operator();
  if(await getLocale()==='en')return <PrivacyEn o={o}/>;
  return <div className="site-page"><PublicNav/><main id="main" className="policy-page">
    <p className="eyebrow">PRIVACY</p><h1>개인정보 처리방침</h1>
    <p className="muted">{o.name}(이하 ‘loop.’)는 뉴스레터, 계정 및 교육용 활동지 서비스를 제공하는 데 필요한 정보를 처리합니다. 시행일 {o.effective}.</p>
    {!o.complete&&<p className="delivery-notice" role="status">운영자 이름과 연락처가 아직 설정되지 않았습니다. 정식 운영 전에 채워야 합니다.</p>}
    <h2>1. 처리하는 개인정보와 목적</h2>
    <table className="policy-table"><thead><tr><th scope="col">항목</th><th scope="col">목적</th><th scope="col">보유 기간</th></tr></thead><tbody>
      <tr><td>메일 주소</td><td>수신 확인 메일과 뉴스레터 발송, 수신 거부 처리</td><td>메일 주소 삭제를 누르거나 삭제를 요청할 때까지</td></tr>
      <tr><td>회원 이메일, 인증 정보, 세션, 동의 버전·시각·선택 내역</td><td>계정 확인·로그인, 교사·보호자 활동지 이용 및 동의 증빙</td><td>계정 삭제 시까지. 활동지 제작 이용 확인은 세션 쿠키에 저장</td></tr>
      <tr><td>선택 동의한 이메일 주소, 선택 입력한 휴대전화 번호</td><td>루프 자체 혜택 및 행사 광고의 채널별 수신 동의 관리. 문자 발송 전 번호 소유 확인 필요</td><td>광고 수신 동의 철회 또는 계정 삭제 시까지. 철회 시 광고용 휴대전화 번호는 삭제하며 동의·철회 이력은 계정 삭제 시까지 보관</td></tr>
      <tr><td>집계에 선택 동의한 뉴스레터 독자 또는 성인 계정의 내부 식별자, 기능 이용 종류·날짜</td><td>맞춤 호 재방문과 활동지 생성·재사용·인쇄 버튼 이용 집계</td><td>90일이 지나면 다음 집계 처리 시 삭제. 독자 집계 동의 철회 또는 계정·독자 기록 삭제 시 함께 삭제</td></tr>
      <tr><td>표시 이름, 관심 분야·주제·지역, 읽는 수준, 받는 시간</td><td>나만의 뉴스레터 편집</td><td>베타 종료 또는 삭제 요청 시까지</td></tr>
      <tr><td>발송 기록(날짜, 보낸 기사 목록, 성공 여부)</td><td>중복 발송 방지와 오류 확인</td><td>독자 정보와 함께 삭제</td></tr>
      <tr><td>초대 코드, 초대해 준 독자(친구 초대 링크로 들어온 경우)</td><td>친구 초대 링크 제공, 초대한 독자에게 함께한 친구 수 표시</td><td>독자 정보와 함께 삭제</td></tr>
      <tr><td>기사 토론에 남긴 답(표시 이름과 함께 공개), 신고 기록</td><td>독자 토론 운영과 부적절한 글 관리</td><td>답을 지우거나 삭제를 요청할 때까지, 독자 정보를 지우면 함께 삭제</td></tr>
    </tbody></table>
    <p>뉴스레터 체험은 가입 없이 이용할 수 있습니다. 뉴스레터는 수신에 동의하고 이메일을 확인한 독자에게 보냅니다. 루프의 광고는 별도로 선택한 채널에 한해 수신 동의를 관리하며, 제3자 마케팅을 위해 연락처를 제공하지 않습니다.</p>
    <h3 id="account-verification">가입 이메일 인증을 위한 수집·이용</h3><p>이메일과 인증 정보를 인증 요청 처리에 사용합니다. 가입을 완료하거나 가입 취소·계정 삭제를 요청할 때까지 가입 인증 목적으로 보관합니다. 동의를 거부할 수 있으며, 거부하면 가입 인증을 요청할 수 없습니다.</p>
    <h3>교육용 활동지</h3>
    <p>활동지 제작은 성인 교사·보호자가 본인 계정으로 이용합니다. 학생 가입, 이름 입력, 답안 제출 기능은 제공하지 않습니다. 공개 학생용 링크에는 기사 식별자와 활동 설정이 들어가며, 아래에 안내한 일반 웹사이트 접속 기록은 발생할 수 있습니다. 인쇄하거나 복사한 활동지와 답안은 루프 서버에 저장하지 않습니다. 학교가 Google Classroom, Google Docs, Microsoft Teams에서 활동지를 배포하면 해당 학교 계정의 권한과 설정이 적용됩니다. 과거 학급 이용 기록에 관한 열람이나 삭제는 아래 연락처로 요청할 수 있습니다.</p>
    <h2>2. 브라우저에 저장하는 정보</h2>
    <p>베타 이용 여부, 고른 관심사, 메일함(직접 만든 호와 읽음 표시), 읽은 기사 기록(추천용: 글 번호·주제·날짜, 최근 120편), 플랜은 이 브라우저의 쿠키에 저장됩니다. 읽은 기사 기록은 개인 설정에서 끄거나 지울 수 있습니다. 친구의 초대 링크로 들어오면 누가 초대했는지를 가리키는 초대 코드가 30일 동안 쿠키에 남습니다. 브라우저에서 쿠키를 지우면 함께 사라집니다.</p>
    <p>저장을 선택한 활동지 구성과 직접 표시한 이슈 읽기 위치는 이 브라우저에 저장됩니다. 사이트 데이터를 지우면 삭제됩니다.</p>
    <h2>3. 처리 위탁과 국외 이전</h2>
    <table className="policy-table"><thead><tr><th scope="col">받는 곳</th><th scope="col">맡기는 일</th><th scope="col">이전되는 항목 · 국가</th></tr></thead><tbody>
      <tr><td>Supabase Inc.</td><td>회원 인증, 독자 정보와 발송 기록 저장</td><td>이메일·인증 정보 및 서버에 저장하는 독자 정보 · 데이터베이스가 있는 지역</td></tr>
      <tr><td>Resend (Plus Five Five, Inc.)</td><td>메일 발송</td><td>메일 주소, 메일 본문 · 미국</td></tr>
      <tr><td>Vercel Inc.</td><td>웹사이트 운영</td><td>접속 기록(IP 주소 등) · 미국 등</td></tr>
    </tbody></table>
    <p>이전은 서비스를 이용할 때 네트워크로 이루어지며, 각 회사는 위의 일에만 정보를 씁니다. 국외 이전을 원하지 않으면 메일로 받기를 켜지 않고 화면에서만 읽을 수 있습니다.</p>
    <h2>4. 독자의 권리</h2>
    <p><a href="/account/consent">광고 수신 동의 관리</a>에서 채널별 동의를 철회할 수 있습니다.</p>
    <ul><li>모든 메일 아래의 ‘수신 거부’를 누르면 즉시 발송이 멈춥니다.</li><li>‘나의 뉴스레터 → 메일로 받기’에서 <b>메일 주소 삭제</b>를 누르면 저장된 메일 주소가 바로 지워집니다.</li><li>그 밖의 열람·정정·삭제·처리 정지는 아래 연락처로 요청하면 지체 없이 처리합니다.</li></ul>
    <h2>5. 파기</h2>
    <p>보유 기간이 끝나거나 삭제를 요청하면 데이터베이스에서 바로 지우며, 복구할 수 없게 처리합니다.</p>
    <h2>6. 안전성 확보 조치</h2>
    <p>독자 정보는 서버 전용 키로만 접근할 수 있는 표에 저장하고, 브라우저용 키로는 읽을 수 없게 막아 둡니다. 확인·수신 거부 링크는 추측할 수 없는 임의 값으로 만들고, 모든 통신은 HTTPS로 암호화합니다.</p>
    <h2>7. 개인정보 보호책임자</h2>
    <p>{o.officer}{o.contact&&<> · <a href={o.contact.includes('@')?`mailto:${o.contact}`:undefined}>{o.contact}</a></>}{o.bizNo&&<> · 사업자등록번호 {o.bizNo}</>}{o.address&&<> · {o.address}</>}</p>
    <p className="muted">개인정보 침해 신고·상담: 개인정보침해신고센터(privacy.kisa.or.kr, 국번 없이 118), 개인정보분쟁조정위원회(kopico.go.kr, 1833-6972).</p>
    <h2>8. 바뀌는 경우</h2>
    <p>이 방침을 바꾸면 시행 7일 전에 이 화면에 알립니다.</p>
  </main><footer className="site-footer"><span>loop.</span><span>읽는 만큼, 연결됩니다.</span></footer></div>;
}

// English policy for US readers, including the disclosures California law (CCPA/CPRA) asks for.
function PrivacyEn({o}:{o:Operator}){
  const mail=o.contact.includes('@')?`mailto:${o.contact}`:undefined;
  return <div className="site-page"><PublicNav/><main id="main" className="policy-page" lang="en">
    <p className="eyebrow">PRIVACY</p><h1>Privacy policy</h1>
    <p className="muted">{o.nameEn} (“loop.”, “we”) processes information needed to provide newsletters, accounts, and the worksheet builder. Effective {o.effective}.</p>
    {!o.complete&&<p className="delivery-notice" role="status">The operator name and contact are not set yet. They must be filled in before taking real readers.</p>}
    <h2>1. What we collect and why</h2>
    <table className="policy-table"><thead><tr><th scope="col">Information</th><th scope="col">Purpose</th><th scope="col">How long we keep it</th></tr></thead><tbody>
      <tr><td>Email address</td><td>Confirmation email, newsletter delivery and unsubscribe handling</td><td>Until you press “Delete my email address” or ask us to delete it</td></tr>
      <tr><td>Account email, authentication data and consent records</td><td>Sign-in, adult worksheet access and consent management</td><td>Until account deletion or the end of any required retention period</td></tr>
      <tr><td>Email address and optional mobile number</td><td>Manage separately selected consent for Loop promotions by email or SMS</td><td>Until withdrawal or deletion. Consent history is kept until account deletion.</td></tr>
      <tr><td>Internal reader or adult account identifier, event type and date</td><td>Measure edition returns and worksheet use</td><td>Removed during event processing after 90 days, or on account or reader deletion</td></tr>
      <tr><td>Display name; chosen fields, topics and regions; reading level; delivery time and time zone; language</td><td>Building your personal newsletter</td><td>Until the beta ends or you ask us to delete it</td></tr>
      <tr><td>Delivery records (date, stories sent, success or failure)</td><td>Preventing duplicate mail and fixing errors</td><td>Deleted together with your reader record</td></tr>
      <tr><td>Your invite code, and who invited you (if you came from a friend’s invite link)</td><td>Giving you an invite link and showing the inviter how many friends joined</td><td>Deleted together with your reader record</td></tr>
      <tr><td>Feedback you send, and an optional reply address</td><td>Improving the service and replying to you</td><td>Until you ask us to delete it</td></tr>
      <tr><td>Answers you post in article discussions (shown publicly with your display name), and reports you make</td><td>Running reader discussions and handling inappropriate posts</td><td>Until you delete the answer or ask us to; deleted with your reader record</td></tr>
    </tbody></table>
    <p>You can try the newsletter without an account. Confirmed readers can separately choose whether to receive Loop promotions and can withdraw that choice on the consent settings page. Contact details are not provided for third-party marketing. The worksheet builder is for adult teachers and caregivers. Public student links contain article identifiers and activity settings. Standard website access logs can apply as described below. Students do not register or submit work in Loop. When schools distribute materials in Google Classroom, Google Docs or Microsoft Teams, the school account’s sharing settings apply.</p>
    <h2>2. What stays in your browser</h2>
    <p>Whether you joined the beta, your chosen interests, your mailbox (editions you made and what you have read), your reading history for recommendations (story number, topic and date, last 120 stories; you can turn it off or erase it in Settings), your plan and your language are stored in cookies in this browser. Clearing your cookies removes them. If you arrive from a friend’s invite link, an invite code pointing to that friend stays in a cookie for 30 days. We use no advertising or cross-site tracking cookies.</p>
    <h2>3. Service providers</h2>
    <table className="policy-table"><thead><tr><th scope="col">Provider</th><th scope="col">What they do for us</th><th scope="col">Information · Location</th></tr></thead><tbody>
      <tr><td>Supabase Inc.</td><td>Account authentication and storage of reader records and delivery logs</td><td>Account and server-side reader data · the region where our database runs</td></tr>
      <tr><td>Resend (Plus Five Five, Inc.)</td><td>Sends email</td><td>Email address and message content · United States</td></tr>
      <tr><td>Vercel Inc.</td><td>Hosts the website</td><td>Access logs such as IP address · United States and elsewhere</td></tr>
    </tbody></table>
    <p>Each provider processes information only to do the work above for us. The service is operated from the Republic of Korea, so your information may be processed in Korea and the United States.</p>
    <h2>4. Your choices and rights</h2>
    <p>Members can change their choices on the <a href="/account/consent">consent settings page</a>.</p>
    <ul><li>Every email has an <b>Unsubscribe</b> link; it stops delivery at once, and mail clients’ one-click unsubscribe works too.</li><li>In <b>My newsletter → Email delivery</b>, <b>Delete my email address</b> erases your stored address immediately.</li><li>You can ask us to tell you what we hold about you, to correct it, or to delete it by writing to the contact below. We answer within 45 days.</li></ul>
    <h2>5. California residents (CCPA/CPRA)</h2>
    <ul>
      <li><b>Categories collected in the last 12 months:</b> identifiers (email address, display name), internet activity on our site (access logs, which stories you were sent), and inferences from your chosen interests and reading level. Sources: you, and your use of the site.</li>
      <li><b>Business purposes:</b> providing the newsletter you asked for, security and debugging, and improving the service.</li>
      <li><b>No sale or sharing:</b> we do not sell your personal information, and we do not share it for cross-context behavioral advertising. We do not knowingly collect information from anyone under 16. We do not use sensitive personal information.</li>
      <li><b>Your rights:</b> to know and access, to delete, to correct, and to opt out of sale or sharing (which we do not do). You will not be treated differently for using these rights. You may use an authorized agent; we may ask to verify your request through the email address on file.</li>
    </ul>
    <h2>6. Security</h2>
    <p>Reader records sit in tables that only a server-side key can reach; the browser key cannot read them. Confirmation and unsubscribe links use random values that cannot be guessed, and all traffic is encrypted with HTTPS.</p>
    <h2>7. Contact</h2>
    <p>{o.nameEn}{o.addressEn&&<> · {o.addressEn}</>}{o.contact&&<> · <a href={mail}>{o.contact}</a></>}</p>
    <h2>8. Changes</h2>
    <p>If we change this policy, we will post the change on this page at least 7 days before it takes effect, and email you if the change is material.</p>
  </main><footer className="site-footer"><span>loop.</span><span>The more you read, the more it connects.</span></footer></div>;
}
