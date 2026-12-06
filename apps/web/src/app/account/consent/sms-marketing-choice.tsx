'use client';
import {useState} from 'react';

export function SmsMarketingChoice({selected,phone}:{selected:boolean;phone:string}){
  const [enabled,setEnabled]=useState(selected);
  return <>
    <label className="worksheet-login-check"><input type="checkbox" name="sms" checked={enabled} onChange={event=>setEnabled(event.target.checked)}/> 휴대전화 번호의 광고 목적 수집·이용 및 광고문자 수신에 동의합니다.</label>
    {enabled&&<label className="feedback-field"><span>휴대전화 번호</span><input type="tel" name="phone" autoComplete="tel" maxLength={20} defaultValue={phone} placeholder="010-1234-5678" required/></label>}
    <p className="muted">광고문자는 번호의 소유 확인이 완료된 뒤에만 받을 수 있습니다. 현재 번호 인증과 광고 발송은 제공하지 않습니다.</p>
  </>;
}
