import Link from 'next/link';
import {lx} from '@/lib/i18n';
import {PublicNav} from '@/components/public-nav';
import '../classroom.css';

export const metadata={title:'Loop Classroom · Editorial principles'};

export default async function Editorial({searchParams}:{searchParams:Promise<{lang?:string}>}){
  const lang=(await searchParams).lang==='en'?'en':'ko',L=lx(lang);
  return <div className="site-page"><PublicNav active="classroom"/><main id="main" className="education-page education-beta" lang={lang}>
    <h1>{L('루프 교육용 편집 원칙','Loop Classroom editorial principles')}</h1>
    <p><Link href={`/classroom/editorial?lang=${lang==='en'?'ko':'en'}`}>{L('English','한국어')}</Link></p>
    <section className="panel"><h2>{L('무엇을 고르나요?','What we select')}</h2>
      <p>{L('읽기 수준에 맞고, 공개적으로 검증 가능한 근거가 있으며, 학생이 배경·영향·쟁점을 탐구할 수 있는 주제를 우선합니다. 1차 자료와 신뢰할 만한 후속 보도를 확인하고 원문, 작성 기관, 날짜를 밝혀 독자가 직접 확인할 수 있게 합니다.','We prioritize age-appropriate topics with publicly checkable evidence and meaningful questions about context, impact, and disagreement. We look for primary material and credible follow-up reporting, and identify the publisher, date and original source.')}</p>
    </section>
    <section className="panel"><h2>{L('서로 다른 관점을 어떻게 제시하나요?','How we present perspectives')}</h2>
      <p>{L('확인된 사실, 당사자의 주장, 편집자의 해석, 아직 모르는 점을 분리합니다. 서로 다른 정책 선택과 영향을 받는 사람들의 입장을 가능한 한 정확하게 설명합니다. 근거의 양과 질에 따라 무게를 주고, 확인되지 않은 주장에는 그 이유와 확인에 필요한 자료를 밝힙니다.','We distinguish verified facts, claims by participants, interpretation, and unknowns. We describe competing policy options and affected groups’ views as accurately as possible. We weigh claims by the quality and strength of evidence and explain what would be needed to confirm uncertain claims.')}</p>
      <p>{L('활동의 채점은 학생이 택한 정치적 입장과 무관하게 근거, 설명, 반대 관점 검토, 수정 과정을 기준으로 합니다.','Assessment uses evidence, reasoning, treatment of other perspectives, and revision. Students are free to reach different conclusions.')}</p>
    </section>
    <section className="panel"><h2>{L('오류를 발견하면','Corrections')}</h2>
      <ol>
        <li>{L('기사 링크, 오류가 있는 문장, 근거 원문을 운영팀에 알려 주세요. 학생 이름이나 답안은 보내지 마세요.','Tell us the article URL, disputed passage, and supporting source. Leave out student names and work.')}</li>
        <li>{L('편집팀이 원문과 후속 자료를 비교해 사실·수치·표현을 검토합니다. 교육용 정답에 영향이 있다면 함께 확인합니다.','We check the original and subsequent evidence, including any impact on the teacher answer key.')}</li>
        <li>{L('중요한 정정에는 수정 날짜, 바뀐 내용, 근거를 해당 기사에 표시하는 것을 원칙으로 합니다. 이전에 인쇄하거나 사본으로 배포한 자료는 새 버전으로 교체해 주세요.','For material corrections, our policy is to identify the date, change, and evidence on the affected article. Replace previously printed or copied materials with the revised version.')}</li>
      </ol>
      <Link href="/feedback">{L('편집 오류 제보','Report an editorial error')}</Link>
    </section>
  </main></div>;
}
