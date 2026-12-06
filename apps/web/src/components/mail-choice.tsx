import type {MailState} from '@/lib/edition-mail';

// "Also by mail" inside the make form. A confirmed address needs nothing more; a new one is typed right here
// and confirmed once by mail. The address field shows only while the box is ticked (CSS :has).
export function MailChoice({mail,loc='ko'}:{mail:MailState;loc?:'ko'|'en'}){
  const L=<T,>(ko:T,en:T)=>loc==='en'?en:ko;
  if(!mail.available)return <p className="mail-choice-off">{L('메일로 받기는 운영 메일 설정이 연결되면 열려요. 지금은 메일함에 저장됩니다.','Email delivery opens once mail is set up. For now, issues are saved to your mailbox.')}</p>;
  const ready=mail.confirmed;
  return <div className="mail-choice">
    <label className="mail-choice-toggle"><input type="checkbox" name="mail" defaultChecked={mail.enabled||!ready}/><span>{L('메일로도 받기','Email it to me too')}</span>{ready&&<small>{mail.email}</small>}</label>
    {!ready&&<div className="mail-choice-address"><label htmlFor="make-email" className="sr-only">{L('받을 메일 주소','Email address')}</label><input id="make-email" name="email" type="email" maxLength={254} placeholder={L('받을 메일 주소','Your email address')} autoComplete="email" defaultValue={mail.email}/><small>{L('확인 메일을 열고 수신 안내에 동의하면 이 호를 메일로 받을 수 있어요.','Open the confirmation email and agree to delivery to receive this issue.')}</small><p className="mail-privacy">{L('메일 주소는 뉴스레터 발송과 수신 관리에 쓰며, 언제든 수신 거부·삭제할 수 있어요.','We use your address for delivery and subscription management. Unsubscribe or delete it any time.')} <a href="/privacy">{L('개인정보 처리방침','Privacy policy')}</a></p></div>}
  </div>;
}
