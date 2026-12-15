import Link from 'next/link';
import {PublicNav} from '@/components/public-nav';
import {localizedArticle} from '@/lib/articles';
import {educationLevels,type ReadingLevel} from '@/lib/education';
import {englishLevels,studentWorksheetHref,worksheetHref,worksheetActivities,type worksheetSettings,type WorksheetParams} from '@/lib/worksheet';
import {worksheetTopics} from '@/lib/worksheet-activities';
import {lx} from '@/lib/i18n';
import {LessonReading} from './lesson-reading';
import {WorksheetPrint} from './worksheet-print';
import {WorksheetForm} from './worksheet-form';
import {ReadingTools} from './reading-tools';
import {SharingTools} from './sharing-tools';

export function ClassroomBeta({level,settings,params}:{level:ReadingLevel;settings:ReturnType<typeof worksheetSettings>;params:WorksheetParams}){
  const lang=settings.language,L=lx(lang);
  const samples=[
    {id:'ai-explainer',label:'AI 규제'},
    {id:'neuroscience-explainer',label:L('뇌과학','Neuroscience')},
    {id:'international-explainer',label:L('국제 관계','International relations')},
  ].filter(item=>lang==='ko'||item.id!=='ai-explainer');
  const selected=samples.find(item=>item.id===settings.articles[0])??samples[0];
  const article=localizedArticle(selected.id,lang)!;
  const activities=settings.activities.length?settings.activities:worksheetActivities.map(([id])=>id);
  const make=worksheetHref(level,article.id,undefined,params);
  const preview=(id:string,targetLevel:ReadingLevel=level,sheetLang=lang)=>`/classroom?${new URLSearchParams({sample:'1',article:id,level:targetLevel,sheetLang})}#sample`;
  const handout=studentWorksheetHref(level,article.id,{activity:activities,genre:settings.genre,project:settings.project,sheetLang:lang,focus:settings.focus});
  return <div className="site-page"><PublicNav active="classroom"/>
    <main id="main" className="education-page education-beta" lang={lang}>
      <header className="education-beta-hero education-no-print">
        <p className="eyebrow">{L('루프 교육용 · 베타','Loop Classroom · Beta')}</p>
        <h1>{L('뉴스 한 편으로 만드는 읽기와 창작 활동지','Turn a news story into a creative lesson')}</h1>
        <p>{L('기사의 근거를 확인하고 다른 관점을 검토한 뒤, 학생이 자신의 글과 창작물을 만들어 고치는 수업을 준비하세요.','Build lessons in which students check evidence, consider perspectives, and revise their own writing or creative work.')}</p>
        <div className="education-actions">
          <Link href={worksheetHref(level,undefined,undefined,{sheetLang:lang})} className="button primary">{L('교사·보호자 활동지 만들기','Create a worksheet')}</Link>
          <a href="#sample" className="button secondary">{L('예시 활동지 보기','View a sample')}</a>
        </div>
        <p><Link href={preview(lang==='ko'?'international-explainer':'ai-explainer',level,lang==='ko'?'en':'ko')}>{L('English worksheets','한국어 활동지')}</Link>
          {' · '}<Link href={`/classroom/editorial?lang=${lang}`}>{L('편집 원칙','Editorial principles')}</Link>
          {' · '}<Link href={`/classroom/accessibility?lang=${lang}`}>{L('접근성 안내','Accessibility')}</Link></p>
      </header>
      <section className="education-beta-roles education-no-print" aria-label={L('교사와 보호자 안내','For teachers and families')}>
        <div><h2>{L('교사','Teachers')}</h2><p>{L('교육과정 태그, 채점 기준표, 수업 시간을 확인하고 학생용 활동지를 배포하세요.','Review standards, a scoring rubric and timing, then share the student handout.')}</p></div>
        <div><h2>{L('보호자','Families')}</h2><p>{L('자녀의 읽기 수준에 맞춰 기사 속 사실과 서로 다른 관점을 함께 이야기해 보세요.','Read together at a suitable level and talk about evidence and different perspectives.')}</p></div>
      </section>
      <section id="sample" className="education-sample" aria-label={L('예시 활동지','Sample worksheet')}>
        <header className="education-sample-head education-no-print">
          <div><h2>{L('예시 활동지','Sample worksheet')}</h2><p>{L('기사와 읽기 수준을 골라 비교해 보세요.','Compare articles and reading levels.')}</p></div>
          <nav className="education-levels" aria-label={L('예시 읽기 수준','Sample reading level')}>
            {educationLevels.map(item=><Link key={item.id} href={preview(article.id,item.id)} aria-current={item.id===level?'true':undefined}>{L(item.label,englishLevels[item.id])}</Link>)}
          </nav>
        </header>
        <nav className="education-levels education-no-print" aria-label={L('예시 기사','Sample articles')}>
          {samples.map(item=><Link key={item.id} href={preview(item.id)} aria-current={item.id===article.id?'true':undefined}>{item.label}</Link>)}
        </nav>
        <details className="panel education-no-print"><summary>{L('예시 활동과 글 형식 바꾸기','Change sample activities and formats')}</summary>
          <WorksheetForm key={`${lang}:${article.id}:${level}`} sample options={[{id:article.id,title:article.title,topics:worksheetTopics(article,lang),en:lang==='en'?{title:article.title,topics:worksheetTopics(article,lang)}:undefined}]}
            initial={{...settings,edition:[],articles:[article.id],activities}} level={level} levels={educationLevels}/>
        </details>
        <div className="education-actions education-no-print"><Link href={make} className="button primary">{L('이 예시로 만들기','Create from this sample')}</Link><WorksheetPrint label={L('인쇄 / PDF 저장','Print / save PDF')}/></div>
        <SharingTools lang={lang} studentHref={handout}/>
        <ReadingTools lang={lang}><LessonReading articles={[article]} level={level} activities={activities} genre={settings.genre} focus={settings.focus} lang={lang} project={settings.project}/></ReadingTools>
      </section>
    </main>
    <footer className="site-footer"><span>loop.</span><Link href="/privacy">{L('개인정보 처리방침','Privacy policy')}</Link></footer>
  </div>;
}
