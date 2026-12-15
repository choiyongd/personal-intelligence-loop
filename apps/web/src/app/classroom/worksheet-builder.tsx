import Link from 'next/link';
import {allArticles,articleById,hasEnglish,liveArticles,localize,type Article} from '@/lib/articles';
import {PublicNav} from '@/components/public-nav';
import {educationLevelsFor,starterLessonsFor,type ReadingLevel} from '@/lib/education';
import {lx,type Locale} from '@/lib/i18n';
import {worksheetHref,type WorksheetParams,type worksheetSettings} from '@/lib/worksheet';
import {worksheetTopics} from '@/lib/worksheet-activities';
import {LessonReading} from './lesson-reading';
import {WorksheetForm} from './worksheet-form';
import {WorksheetPrint} from './worksheet-print';
import {WorksheetUsageSignal} from '@/components/usage-signal';

// English worksheets only offer explainers that have an English edition; daily live stories are Korean-only.
function inLanguage(list:Article[],loc:Locale){
  return loc==='en'?list.filter(article=>hasEnglish(article.id)).map(article=>localize(article,'en')):list;
}

export function WorksheetBuilder({level,settings,member,reused,loc}:{level:ReadingLevel;settings:ReturnType<typeof worksheetSettings>;member:string;reused:boolean;loc:Locale}){
  const L=lx(loc);
  const hasEdition=settings.edition.length>0;
  const loaded=inLanguage(settings.edition.flatMap(id=>{const article=articleById(id);return article?[article]:[];}),loc);
  const options=hasEdition?loaded:inLanguage([...liveArticles(),...allArticles],loc);
  const requested=settings.articles.filter(id=>options.some(article=>article.id===id));
  const selected=(requested.length?requested:settings.articles.length?[]:options.slice(0,1).map(article=>article.id));
  const articles=selected.flatMap(id=>options.filter(article=>article.id===id));
  const missing=settings.articles.length-requested.length;
  const showSheet=(settings.generate||requested.length>0)&&articles.length>0&&settings.activities.length>0;
  const teacherCopy=settings.teacherCopy||settings.includeAnswers;
  const copy:WorksheetParams={generate:'1',activity:settings.activities,genre:settings.genre,focus:settings.focus};
  return <div className="site-page"><PublicNav active="classroom"/>
    <main id="main" className="education-page education-beta" lang={loc}>
      <header className="education-beta-hero education-no-print">
        <p className="eyebrow">{L('루프 교육용 · 베타','Loop for Classrooms · Beta')}</p><h1>{hasEdition?L('이 뉴스레터로 활동지 만들기','Make a worksheet from this edition'):L('뉴스 활동지 만들기','Make a news worksheet')}</h1>
        <p>{hasEdition?L(`이 호에서 확인된 기사 ${loaded.length}편 중 활동지에 넣을 기사를 고르세요.`,`Pick the articles for your worksheet from the ${loaded.length} in this edition.`):L('기사와 읽기 수준을 골라 수업이나 가정에서 사용할 활동지를 만드세요.','Pick an article and a grade band to make a worksheet for class or home.')}</p>
        <Link href="/classroom?sample=1#sample">{L('예시 활동지 보기','See a sample worksheet')}</Link>
      </header>
      <section className="panel education-no-print" aria-label={L('활동지 설정','Worksheet settings')}>
        <h2>{L('활동지 설정','Worksheet settings')}</h2>
        {missing>0&&<p role="status">{L(`선택한 기사 중 현재 열 수 없는 기사가 ${missing}편 있습니다.`,`${missing} of the selected articles ${missing===1?'is':'are'} not available in English yet.`)}</p>}
        {settings.generate&&!settings.activities.length&&<p role="status">{L('활동을 하나 이상 골라 주세요.','Choose at least one activity.')}</p>}
        {options.length?<WorksheetForm loc={loc} options={options.map(article=>({id:article.id,title:article.title,topics:worksheetTopics(article,loc)}))}
          initial={{...settings,articles:selected.length?selected:options.slice(0,1).map(article=>article.id)}} level={level} levels={educationLevelsFor(loc)} member={member}/>
          :<p>{L('이 호에서 열 수 있는 기사가 없습니다.','No articles in this edition are available.')} <Link href={worksheetHref(level)}>{L('다른 기사 고르기','Choose another article')}</Link></p>}
        {!hasEdition&&<><p className="muted">{L('바로 시작할 주제','Quick starts')}</p>
          <ul className="education-quick-picks">{starterLessonsFor(loc).map(starter=><li key={starter.id}><Link href={worksheetHref(starter.input.reading_level,starter.input.article_ids[0])}>{starter.label}</Link></li>)}</ul></>}
      </section>
      {showSheet&&<section id="worksheet-result" className="education-output" aria-label={L('완성된 활동지','Finished worksheet')}>
        {settings.generate&&!teacherCopy&&<WorksheetUsageSignal reused={reused}/>}
        <div className="education-actions education-no-print">
          <WorksheetPrint track loc={loc} label={teacherCopy?L('교사용 진행 자료 인쇄 / PDF','Print teacher guide / PDF'):L('학생용 활동지 인쇄 / PDF','Print student worksheet / PDF')}/>
          <Link href={worksheetHref(level,selected,settings.edition,{...copy,copy:teacherCopy?undefined:'teacher'})+'#worksheet-result'}>{teacherCopy?L('학생용 활동지로 전환','Switch to student worksheet'):L('교사용 진행 자료·정답 보기','Teacher guide and answer key')}</Link>
        </div>
        <LessonReading articles={articles} level={level} activities={settings.activities} genre={settings.genre} focus={settings.focus}
          includeAnswers={teacherCopy} teacherCopy={teacherCopy} fromEdition={hasEdition} loc={loc}/>
      </section>}
    </main>
  </div>;
}
