import Link from 'next/link';
import {PublicNav} from '@/components/public-nav';
import {localizedArticle} from '@/lib/articles';
import {educationLevelsFor,type ReadingLevel} from '@/lib/education';
import {lx,type Locale} from '@/lib/i18n';
import {worksheetHref,worksheetActivities,type worksheetSettings,type WorksheetParams} from '@/lib/worksheet';
import {worksheetTopics} from '@/lib/worksheet-activities';
import {LessonReading} from './lesson-reading';
import {WorksheetPrint} from './worksheet-print';
import {WorksheetForm} from './worksheet-form';

// The sample needs an explainer with an edition in the reader's language.
export const sampleArticleId=(loc:Locale)=>loc==='en'?'ocean-explainer':'ai-explainer';

export function ClassroomBeta({level,settings,params,loc}:{level:ReadingLevel;settings:ReturnType<typeof worksheetSettings>;params:WorksheetParams;loc:Locale}){
  const L=lx(loc);
  const article=localizedArticle(sampleArticleId(loc),loc)!;
  const activities=settings.activities.length?settings.activities:worksheetActivities.map(([id])=>id);
  const make=worksheetHref(level,article.id,undefined,params);
  const levels=educationLevelsFor(loc);
  return <div className="site-page"><PublicNav active="classroom"/>
    <main id="main" className="education-page education-beta" lang={loc}>
      <header className="education-beta-hero education-no-print">
        <p className="eyebrow">{L('루프 교육용 · 베타','Loop for Classrooms · Beta')}</p>
        <h1>{L(<>뉴스 한 편으로 만드는<br/> 읽기와 글쓰기 활동지</>,<>Turn one news story into<br/> a reading and writing worksheet</>)}</h1>
        <p>{L('교사와 보호자가 기사를 골라 핵심 질문, 토론, 글쓰기, 시사 퀴즈를 수업과 가정에서 사용할 활동지로 만듭니다.',
          'Teachers and parents pick a sourced article and turn it into discussion questions, evidence-based writing and a quiz for class or home. Students never sign up or submit anything.')}</p>
        <div className="education-actions">
          <Link href={worksheetHref(level)} className="button primary">{L('교사·보호자 활동지 만들기','Make a worksheet')}</Link>
          <a href="#sample" className="button secondary">{L('예시 활동지 보기','See a sample worksheet')}</a>
        </div>
      </header>
      <section className="education-beta-roles education-no-print" aria-label={L('교사와 보호자 안내','For teachers and parents')}>
        <div><h2>{L('교사','Teachers')}</h2><p>{L('출처가 있는 기사와 글쓰기 과제를 수업에서 바로 나눠 줄 수 있는 활동지로 만드세요.','Hand out a worksheet built on a cited article, with a writing task aligned to Common Core writing types.')}</p></div>
        <div><h2>{L('보호자','Parents')}</h2><p>{L('자녀의 읽기 수준에 맞춰 고른 기사로 집에서 함께 읽고 생각을 나눠 보세요.','Read an article together at home at your child’s grade level and talk through what it means.')}</p></div>
      </section>
      <section id="sample" className="education-sample" aria-label={L('예시 활동지','Sample worksheet')}>
        <header className="education-sample-head education-no-print">
          <div><h2>{L('예시 활동지','Sample worksheet')}</h2><p>{L('같은 기사로 만든 세 난이도의 활동지를 비교해 보세요.','Compare worksheets for three grade bands made from the same article.')}</p></div>
          <nav className="education-levels" aria-label={L('예시 읽기 수준','Sample reading levels')}>
            {levels.map(item=><Link key={item.id} href={`/classroom?sample=1&level=${item.id}#sample`} aria-current={item.id===level?'true':undefined}>{item.label}</Link>)}
          </nav>
        </header>
        <details className="panel education-no-print"><summary>{L('예시 활동과 글 형식 바꾸기','Change the sample’s activities and writing type')}</summary>
          <WorksheetForm sample loc={loc} options={[{id:article.id,title:article.title,topics:worksheetTopics(article,loc)}]}
            initial={{...settings,edition:[],articles:[article.id],activities}} level={level} levels={levels}/>
        </details>
        <div className="education-actions education-no-print"><Link href={make} className="button primary">{L('이 예시로 만들기','Make this worksheet')}</Link><WorksheetPrint loc={loc}/></div>
        <LessonReading articles={[article]} level={level} activities={activities} genre={settings.genre} focus={settings.focus} loc={loc}/>
      </section>
    </main>
    <footer className="site-footer"><span>loop.</span><Link href="/privacy">{L('개인정보 처리방침','Privacy policy')}</Link></footer>
  </div>;
}
