const messages:Record<string,string>={setup:'환경변수를 설정하고 로컬 Supabase를 시작해 주세요. README에 실행 방법이 있습니다.',invalid:'입력값을 확인해 주세요. 비밀번호는 10자 이상입니다.',auth:'인증을 완료하지 못했습니다. 입력값과 이메일 인증 상태를 확인해 주세요.',confirm:'이메일의 인증 링크를 열고 로그인해 주세요. 로컬 메일함: http://localhost:54324',access:'이 워크스페이스에 대한 권한이 없습니다.',save:'저장하지 못했습니다. 권한과 출처 이용 정책을 확인해 주세요.',ok:'변경사항을 저장했습니다.',queue:'수집 요청을 등록하지 못했습니다. 구독 상태·권한·출처 검토 기한 또는 재요청 대기 시간을 확인해 주세요.',queued:'수집 요청을 등록했습니다. 실행 중인 워커가 처리합니다.'};
// English for the messages a teacher can meet on the classroom sign-in; workspace messages stay Korean.
const messagesEn:Record<string,string>={setup:'Sign-in is not set up on this server yet.',invalid:'Please check what you entered. Passwords are at least 10 characters.',auth:'We could not sign you in. Check your details and whether you have confirmed your email.',confirm:'Open the confirmation link in your email, then sign in.'};
export function Notice({message,loc='ko'}:{message?:string;loc?:'ko'|'en'}) {
  const text=message&&(loc==='en'?messagesEn[message]??messages[message]:messages[message]);
  return text?<p className="notice" role="status">{text}</p>:null;
}
