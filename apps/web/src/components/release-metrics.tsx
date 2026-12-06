import {admin,deliveryConfigured} from '@/lib/beta-store';
import {loadProductUsage} from '@/lib/product-usage';
import {betaReviewStatus} from '@/lib/live/beta-trial';
import {liveAiMode} from '@/lib/live/mode';
import {reviewNewsroomSample} from '@/app/admin/actions';

export async function ReleaseMetrics({review}:{review?:string}){
  const [usage,news]=await Promise.all([loadProductUsage().catch(()=>null),betaReviewStatus().catch(()=>null)]);
  const mailStatus=news?.mailId&&deliveryConfigured()?await admin().from('mail_events').select('type').eq('mail_id',news.mailId)
    .in('type',['email.delivered','email.bounced']).limit(10):null;
  const mailEvents=mailStatus?.data?.map(event=>event.type)??[];
  const mail=mailEvents.includes('email.bounced')?'반송':mailEvents.includes('email.delivered')?'배달 완료'
    :news?.mail==='provider-accepted'?'발송 서비스 접수 · 배달 이벤트 대기':news?.mail==='failed'?'발송 실패':news?.mail==='claimed'?'발송 결과 미확인':'발송 전';
  const trial={available:'미실행',claimed:'결과 미확인',complete:'초안 완성',failed:'실패'};
  return <>
    <section className="panel" id="newsroom-trial"><h2>베타 발행 검증</h2>
      {review&&<p role="status">{review==='saved'?'검수 결정을 저장했습니다.':'검수 결정을 저장할 수 없습니다.'}</p>}
      {news?<><p>AI 시험 {trial[news.trial]} · 검수 {news.review==='approved'?'승인':news.review==='held'?'보류':'대기'} · 메일 {mail}</p>
        {news.preview&&<><h3>{news.preview.title}</h3><p>{news.preview.summary}</p>
          {news.preview.source.startsWith('https://')&&<a href={news.preview.source} target="_blank" rel="noopener noreferrer">검수 대상 원문 ↗</a>}
          {liveAiMode()==='beta-once'&&news.mail==='not-sent'&&<form action={reviewNewsroomSample}><p>제목, 수치, 날짜와 원문 연결을 확인한 뒤 검수 결정을 남겨 주세요.</p>
            <button name="decision" value="approved">시험 발송 가능으로 표시</button> <button name="decision" value="held">보류</button>
          </form>}
        </>}
      </>:<p>베타 발행 검증 기록을 불러올 수 없습니다.</p>}
    </section>
    <section className="panel" id="launch-usage"><h2>출시 지표 · 최근 30일</h2>
      {usage?<dl>
        <dt>열람 집계에 동의한 독자의 첫 맞춤 호 열람</dt><dd>{usage.firstOpens}명</dd>
        <dt>첫 열람 후 7일 이내 재방문</dt><dd>{usage.returnCohort?`${usage.returned} / ${usage.returnCohort}명 (${Math.round(usage.returned/usage.returnCohort*100)}%)`:'관찰 기간을 마친 독자가 아직 없습니다.'}</dd>
        <dt>활동지 생성</dt><dd>{usage.generated} 계정·일</dd>
        <dt>저장한 활동지 구성으로 다시 생성</dt><dd>{usage.reused} 계정·일</dd>
        <dt>활동지 인쇄 버튼 클릭</dt><dd>{usage.printClicked} 계정·일</dd>
      </dl>:<p>이용 지표 저장소가 아직 연결되지 않았습니다.</p>}
      <p className="muted">교육 지표는 같은 계정의 같은 날 활동을 각각 한 번 집계합니다. 인쇄 버튼 클릭 수는 인쇄 완료를 의미하지 않습니다. 정기 메일 배달 수는 메일 지표에서 확인할 수 있습니다.</p>
    </section>
  </>;
}
