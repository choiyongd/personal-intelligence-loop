import Link from 'next/link';
import {allArticles,articleById,liveArticles} from '@/lib/articles';
import {PublicNav} from '@/components/public-nav';
import {educationLevels,educationStarterLessons,type ReadingLevel} from '@/lib/education';
import {worksheetHref,type WorksheetParams,type worksheetSettings} from '@/lib/worksheet';
import {worksheetTopics} from '@/lib/worksheet-activities';
import {LessonReading} from './lesson-reading';
import {WorksheetForm} from './worksheet-form';
import {WorksheetPrint} from './worksheet-print';
import {WorksheetUsageSignal} from '@/components/usage-signal';

export function WorksheetBuilder({level,settings,member,reused}:{level:ReadingLevel;settings:ReturnType<typeof worksheetSettings>;member:string;reused:boolean}){
  const hasEdition=settings.edition.length>0;
  const loaded=settings.edition.flatMap(id=>{const article=articleById(id);return article?[article]:[];});
  const options=hasEdition?loaded:[...liveArticles(),...allArticles];
  const requested=settings.articles.filter(id=>options.some(article=>article.id===id));
  const selected=(requested.length?requested:settings.articles.length?[]:options.slice(0,1).map(article=>article.id));
  const articles=selected.flatMap(id=>options.filter(article=>article.id===id));
  const missing=settings.articles.length-requested.length;
  const showSheet=(settings.generate||requested.length>0)&&articles.length>0&&settings.activities.length>0;
  const teacherCopy=settings.teacherCopy||settings.includeAnswers;
  const copy:WorksheetParams={generate:'1',activity:settings.activities,genre:settings.genre,focus:settings.focus};
  return <div className="site-page"><PublicNav active="classroom"/>
    <main id="main" className="education-page education-beta" lang="ko">
      <header className="education-beta-hero education-no-print">
        <p className="eyebrow">루프 교육용 · 베타</p><h1>{hasEdition?'이 뉴스레터로 활동지 만들기':'뉴스 활동지 만들기'}</h1>
        <p>{hasEdition?`이 호에서 확인된 기사 ${loaded.length}편 중 활동지에 넣을 기사를 고르세요.`:'기사와 읽기 수준을 골라 수업이나 가정에서 사용할 활동지를 만드세요.'}</p>
        <Link href="/classroom?sample=1#sample">예시 활동지 보기</Link>
        {' · '}<Link href={`/account/consent?next=${encodeURIComponent(worksheetHref(level,settings.articles,settings.edition))}`}>광고 수신 동의 관리</Link>
      </header>
      <section className="panel education-no-print" aria-label="활동지 설정">
        <h2>활동지 설정</h2>
        {missing>0&&<p role="status">선택한 기사 중 현재 열 수 없는 기사가 {missing}편 있습니다.</p>}
        {settings.generate&&!settings.activities.length&&<p role="status">활동을 하나 이상 골라 주세요.</p>}
        {options.length?<WorksheetForm options={options.map(article=>({id:article.id,title:article.title,topics:worksheetTopics(article)}))}
          initial={{...settings,articles:selected.length?selected:options.slice(0,1).map(article=>article.id)}} level={level} levels={educationLevels} member={member}/>
          :<p>이 호에서 열 수 있는 기사가 없습니다. <Link href={worksheetHref(level)}>다른 기사 고르기</Link></p>}
        {!hasEdition&&<><p className="muted">바로 시작할 주제</p>
          <ul className="education-quick-picks">{educationStarterLessons.map(starter=><li key={starter.id}><Link href={worksheetHref(starter.input.reading_level,starter.input.article_ids[0])}>{starter.label}</Link></li>)}</ul></>}
      </section>
      {showSheet&&<section id="worksheet-result" className="education-output" aria-label="완성된 활동지">
        {settings.generate&&!teacherCopy&&<WorksheetUsageSignal reused={reused}/>}
        <div className="education-actions education-no-print">
          <WorksheetPrint track label={teacherCopy?'교사용 진행 자료 인쇄 / PDF':'학생용 활동지 인쇄 / PDF'}/>
          <Link href={worksheetHref(level,selected,settings.edition,{...copy,copy:teacherCopy?undefined:'teacher'})+'#worksheet-result'}>{teacherCopy?'학생용 활동지로 전환':'교사용 진행 자료·정답 보기'}</Link>
        </div>
        <LessonReading articles={articles} level={level} activities={settings.activities} genre={settings.genre} focus={settings.focus}
          includeAnswers={teacherCopy} teacherCopy={teacherCopy} fromEdition={hasEdition}/>
      </section>}
    </main>
  </div>;
}
