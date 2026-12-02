import Link from 'next/link';
import {allArticles,liveArticles,localizedArticle} from '@/lib/articles';
import {PublicNav} from '@/components/public-nav';
import {buildLesson,educationLevels,educationStarterLessons,type ReadingLevel} from '@/lib/education';
import {worksheetHref} from '@/lib/worksheet';
import {LessonReading} from './lesson-reading';
import {WorksheetPrint} from './worksheet-print';

export function WorksheetBuilder({level,articleId,selected}:{level:ReadingLevel;articleId?:string;selected:boolean}){
  const options=[...liveArticles(),...allArticles];
  const item=articleId?localizedArticle(articleId,'ko'):undefined;
  const selectedArticle=item??localizedArticle('ai-explainer','ko')!;
  const content=buildLesson([selectedArticle],level,{title:selectedArticle.title,article_ids:[selectedArticle.id]});
  return <div className="site-page"><PublicNav active="classroom"/>
    <main id="main" className="education-page education-beta" lang="ko">
      <header className="education-beta-hero education-no-print">
        <p className="eyebrow">루프 교육용 · 베타</p><h1>뉴스 활동지 만들기</h1>
        <p>기사와 읽기 수준을 골라 수업이나 가정에서 사용할 활동지를 만드세요.</p>
        <Link href="/classroom?sample=1#sample">예시 활동지 보기</Link>
      </header>
      <section className="panel education-no-print" aria-label="활동지 설정">
        <h2>기사와 읽기 수준</h2>
        <form action="/classroom">
          <input type="hidden" name="make" value="1"/>
          <label htmlFor="worksheet-article">기사</label>
          <select id="worksheet-article" name="article" defaultValue={selectedArticle.id}>
            {options.map(article=><option key={article.id} value={article.id}>{article.title}</option>)}
          </select>
          <label htmlFor="worksheet-level">읽기 수준</label>
          <select id="worksheet-level" name="level" defaultValue={level}>
            {educationLevels.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
          <button className="primary">활동지 만들기</button>
        </form>
        {articleId&&!item&&<p role="status">선택한 기사를 찾을 수 없어 예시 기사를 표시합니다.</p>}
        <p className="muted">바로 시작할 주제</p>
        <ul className="education-quick-picks">{educationStarterLessons.map(starter=><li key={starter.id}><Link href={worksheetHref(starter.input.reading_level,starter.input.article_ids[0])}>{starter.label}</Link></li>)}</ul>
      </section>
      {selected&&<section className="education-output" aria-label="완성된 활동지">
        <div className="education-actions education-no-print"><WorksheetPrint/></div>
        <LessonReading content={content} printable/>
      </section>}
    </main>
  </div>;
}
