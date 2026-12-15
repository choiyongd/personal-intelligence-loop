import Link from 'next/link';
import {allArticles,articleById,hasEnglish,liveArticles,localize} from '@/lib/articles';
import {PublicNav} from '@/components/public-nav';
import {educationLevels,educationStarterLessons,type ReadingLevel} from '@/lib/education';
import {studentWorksheetHref,worksheetHref,type WorksheetParams,type worksheetSettings} from '@/lib/worksheet';
import {worksheetTopics} from '@/lib/worksheet-activities';
import {LessonReading} from './lesson-reading';
import {WorksheetForm} from './worksheet-form';
import {WorksheetPrint} from './worksheet-print';
import {WorksheetUsageSignal} from '@/components/usage-signal';
import {lx} from '@/lib/i18n';
import {ReadingTools} from './reading-tools';
import {SharingTools} from './sharing-tools';

export function WorksheetBuilder({level,settings,member,reused}:{level:ReadingLevel;settings:ReturnType<typeof worksheetSettings>;member:string;reused:boolean}){
  const lang=settings.language,L=lx(lang);
  const hasEdition=settings.edition.length>0;
  const loaded=settings.edition.flatMap(id=>{const article=articleById(id);return article?[article]:[];});
  const options=hasEdition?loaded:[...liveArticles(),...allArticles];
  const readable=options.filter(article=>lang==='ko'||hasEnglish(article.id));
  const requested=settings.articles.filter(id=>readable.some(article=>article.id===id));
  const selected=(requested.length?requested:settings.articles.length?[]:readable.slice(0,1).map(article=>article.id));
  const articles=selected.flatMap(id=>readable.filter(article=>article.id===id)).map(article=>localize(article,lang));
  const missing=settings.articles.length-requested.length;
  const showSheet=(settings.generate||requested.length>0)&&articles.length>0&&settings.activities.length>0;
  const teacherCopy=settings.teacherCopy||settings.includeAnswers;
  const copy:WorksheetParams={generate:'1',activity:settings.activities,genre:settings.genre,focus:settings.focus,
    sheetLang:lang,project:settings.project,minutes:settings.minutes};
  const studentHref=selected.length&&selected.every(id=>allArticles.some(article=>article.id===id))?studentWorksheetHref(level,selected,copy):undefined;
  return <div className="site-page"><PublicNav active="classroom"/>
    <main id="main" className="education-page education-beta" lang={lang}>
      <header className="education-beta-hero education-no-print">
        <p className="eyebrow">{L('루프 교육용 · 베타','Loop Classroom · Beta')}</p><h1>{hasEdition?L('이 뉴스레터로 활동지 만들기','Make a worksheet from this issue'):L('뉴스 활동지 만들기','Make a news worksheet')}</h1>
        <p>{L('기사를 골라 읽기, 근거 검토, 사유와 창작을 수업에 맞게 구성하세요.','Select articles and build a lesson around reading, evidence, reflection, and creation.')}</p>
        <Link href={`/classroom?sample=1&sheetLang=${lang}#sample`}>{L('예시 활동지 보기','View a sample')}</Link>
        {' · '}<Link href={`/account/consent?next=${encodeURIComponent(worksheetHref(level,settings.articles,settings.edition,copy))}`}>{L('광고 수신 동의 관리','Manage advertising preferences')}</Link>
      </header>
      <section className="panel education-no-print" aria-label={L('활동지 설정','Worksheet settings')}>
        <h2>{L('활동지 설정','Worksheet settings')}</h2>
        {missing>0&&<p role="status">{L(`이 언어로 열 수 없는 기사가 ${missing}편 있습니다.`,`${missing} selected articles are unavailable in this language.`)}</p>}
        {settings.generate&&!settings.activities.length&&<p role="status">{L('활동을 하나 이상 골라 주세요.','Choose at least one activity.')}</p>}
        {options.length?<WorksheetForm options={options.map(article=>{
          const en=hasEnglish(article.id)?localize(article,'en'):null;
          return {id:article.id,title:article.title,topics:worksheetTopics(article),en:en?{title:en.title,topics:worksheetTopics(en,'en')}:undefined};
        })}
          initial={{...settings,articles:selected.length?selected:readable.slice(0,1).map(article=>article.id)}} level={level} levels={educationLevels} member={member}/>
          :<p>{L('이 호에서 열 수 있는 기사가 없습니다.','There are no available articles in this issue.')} <Link href={worksheetHref(level,undefined,undefined,{sheetLang:lang})}>{L('다른 기사 고르기','Choose another article')}</Link></p>}
        {!hasEdition&&lang==='ko'&&<><p className="muted">바로 시작할 주제</p>
          <ul className="education-quick-picks">{educationStarterLessons.map(starter=><li key={starter.id}><Link href={worksheetHref(starter.input.reading_level,starter.input.article_ids[0])}>{starter.label}</Link></li>)}</ul></>}
      </section>
      {showSheet&&<section id="worksheet-result" className="education-output" aria-label={L('완성된 활동지','Generated worksheet')}>
        {settings.generate&&!teacherCopy&&<WorksheetUsageSignal reused={reused}/>}
        <div className="education-actions education-no-print">
          <WorksheetPrint track label={teacherCopy?L('교사용 진행 자료 인쇄 / PDF','Print teacher guide / PDF'):L('학생용 활동지 인쇄 / PDF','Print student handout / PDF')}/>
          <Link href={worksheetHref(level,selected,settings.edition,{...copy,copy:teacherCopy?undefined:'teacher'})+'#worksheet-result'}>{teacherCopy?L('학생용 활동지로 전환','Switch to student handout'):L('교사용 수업안·루브릭·정답','Teacher plan, rubric and answer key')}</Link>
        </div>
        {!teacherCopy&&<SharingTools lang={lang} studentHref={studentHref}/>}
        <ReadingTools lang={lang}><LessonReading articles={articles} level={level} activities={settings.activities} genre={settings.genre} focus={settings.focus}
          includeAnswers={teacherCopy} teacherCopy={teacherCopy} fromEdition={hasEdition} lang={lang} project={settings.project} minutes={settings.minutes}/></ReadingTools>
      </section>}
    </main>
  </div>;
}
