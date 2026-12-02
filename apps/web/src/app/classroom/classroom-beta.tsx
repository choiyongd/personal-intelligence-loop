import Link from 'next/link';
import {PublicNav} from '@/components/public-nav';
import {localizedArticle} from '@/lib/articles';
import {educationLevels,type ReadingLevel} from '@/lib/education';
import {worksheetHref,worksheetActivities,type worksheetSettings,type WorksheetParams} from '@/lib/worksheet';
import {worksheetTopics} from '@/lib/worksheet-activities';
import {LessonReading} from './lesson-reading';
import {WorksheetPrint} from './worksheet-print';
import {WorksheetForm} from './worksheet-form';

export function ClassroomBeta({level,settings,params}:{level:ReadingLevel;settings:ReturnType<typeof worksheetSettings>;params:WorksheetParams}){
  const article=localizedArticle('ai-explainer','ko')!;
  const activities=settings.activities.length?settings.activities:worksheetActivities.map(([id])=>id);
  const make=worksheetHref(level,article.id,undefined,params);
  return <div className="site-page"><PublicNav active="classroom"/>
    <main id="main" className="education-page education-beta" lang="ko">
      <header className="education-beta-hero education-no-print">
        <p className="eyebrow">루프 교육용 · 베타</p>
        <h1>뉴스 한 편으로 만드는<br/> 읽기와 글쓰기 활동지</h1>
        <p>교사와 보호자가 기사를 골라 핵심 질문, 토론, 글쓰기, 시사 퀴즈를 수업과 가정에서 사용할 활동지로 만듭니다.</p>
        <div className="education-actions">
          <Link href={worksheetHref(level)} className="button primary">교사·보호자 활동지 만들기</Link>
          <a href="#sample" className="button secondary">예시 활동지 보기</a>
        </div>
      </header>
      <section className="education-beta-roles education-no-print" aria-label="교사와 보호자 안내">
        <div><h2>교사</h2><p>출처가 있는 기사와 글쓰기 과제를 수업에서 바로 나눠 줄 수 있는 활동지로 만드세요.</p></div>
        <div><h2>보호자</h2><p>자녀의 읽기 수준에 맞춰 고른 기사로 집에서 함께 읽고 생각을 나눠 보세요.</p></div>
      </section>
      <section id="sample" className="education-sample" aria-label="예시 활동지">
        <header className="education-sample-head education-no-print">
          <div><h2>예시 활동지</h2><p>같은 기사로 만든 세 난이도의 활동지를 비교해 보세요.</p></div>
          <nav className="education-levels" aria-label="예시 읽기 수준">
            {educationLevels.map(item=><Link key={item.id} href={`/classroom?sample=1&level=${item.id}#sample`} aria-current={item.id===level?'true':undefined}>{item.label}</Link>)}
          </nav>
        </header>
        <details className="panel education-no-print"><summary>예시 활동과 글 형식 바꾸기</summary>
          <WorksheetForm sample options={[{id:article.id,title:article.title,topics:worksheetTopics(article)}]}
            initial={{...settings,edition:[],articles:[article.id],activities}} level={level} levels={educationLevels}/>
        </details>
        <div className="education-actions education-no-print"><Link href={make} className="button primary">이 예시로 만들기</Link><WorksheetPrint/></div>
        <LessonReading articles={[article]} level={level} activities={activities} genre={settings.genre} focus={settings.focus}/>
      </section>
    </main>
    <footer className="site-footer"><span>loop.</span><Link href="/privacy">개인정보 처리방침</Link></footer>
  </div>;
}
