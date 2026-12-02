# 자동 뉴스 수집·발행 운영

## 베타 1회 시험

기본 모드는 `beta-once`입니다. 정기 AI 작성과 정기 이메일 발송은 멈춰 있습니다. 운영 인증이 준비된 뒤 인증된 `POST /api/live?step=beta` 한 번으로, 승인된 최신 출처 한 건을 편집합니다. 같은 DB에서 중복 요청이 들어와도 첫 AI 요청만 시작합니다. API 요청 실패도 사용 처리하며 자동 재시도와 대체 모델 재호출을 하지 않습니다. 결과는 공개 지면에 올리지 않고 `live_runs` 또는 인증된 `/api/live?step=beta-status`에서 확인합니다.

## 정식 출시 때

운영에서 `LIVE_AI_MODE=production`을 설정한 배포를 반영하고 세 개 예약을 활성화하면 다음 일정으로 운영됩니다. 메일 설정은 별도로 확인합니다.

- 매일 한국 시간 00:05에 승인된 RSS/Atom을 읽고 편집 후보를 만듭니다. 00:25 및 05:25는 실패했을 때 재시도하는 예약입니다. 출처가 실패하거나 검증에 실패한 기사는 발행되지 않습니다.
- Vercel 서버에서 Claude Haiku 5.5를 호출합니다. 운영 Vercel의 AI Gateway 서비스 인증을 사용합니다. 직접 Anthropic 키가 설정돼 있으면 기존 직접 연결이 우선합니다. 로컬 개발은 Anthropic 또는 Gateway 키를 환경변수로 주입할 수 있습니다.
- 웹 지면은 독자의 주제·지역·콘텐츠 유형에 맞는 최신 기사를 먼저 보여줍니다. 자료가 부족하면 배경 해설을 표시합니다.
- 운영 Supabase Cron은 매시 10·30·50분에 발송을 점검합니다. `/api/dispatch`는 성공한 편집 결과가 최근 28시간 내에 있고 실제 메일 발송이 설정된 경우, 이메일을 확인하고 정기 호 수신을 켠 독자에게 발송을 시도합니다. 발송 시각은 독자의 시간대와 요일을 따릅니다. 실패한 예약 작업은 다음 점검에 재시도됩니다.
- 요청에는 자동 발송용 인증이 필요합니다. Vercel의 `NEWSROOM_SCHEDULER_SECRET`과 Supabase Vault의 `loop_newsroom_scheduler`을 같은 값으로 유지하고, `loop_newsroom_origin`에는 운영 앱 주소를 둡니다. 값을 저장소에 넣지 않습니다.
- 운영 상태는 `live_preparations`(일자·상태·시도·발행 수)와 `live_runs`(출처별 수집 상태·사용량)에서 확인합니다. 발송은 `beta_issues`의 발송 상태와 Resend 배달 이벤트로 확인합니다.
- 회원 인증과 수집 데이터베이스가 다르면 Vercel의 `NEWSROOM_STORAGE_URL`과 `NEWSROOM_STORAGE_SECRET`을 수집 전용 연결에 사용합니다. 수집 프로젝트에 `supabase/functions/loop-newsroom-storage`를 배포할 때 템플릿의 해시 자리를 연결 비밀값의 SHA-256으로 채웁니다. 이 연결의 접근 범위는 뉴스 테이블 네 개입니다.
- 실제 메일은 Resend의 검증된 발신 도메인과 `RESEND_API_KEY`, `MAIL_FROM`이 필요합니다. Resend 웹훅을 연결하면 앱에서 배달 상태를 확인할 수 있습니다. 결제의 활성화는 별도로 진행합니다.
