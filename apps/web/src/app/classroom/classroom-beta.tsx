import Link from 'next/link';
import {PublicNav} from '@/components/public-nav';
import {localizedArticle} from '@/lib/articles';
import {buildLesson,educationLevels,type ReadingLevel} from '@/lib/education';
import {worksheetHref} from '@/lib/worksheet';
import {LessonReading} from './lesson-reading';
import {WorksheetPrint} from './worksheet-print';

export function ClassroomBeta({level}:{level:ReadingLevel}){
  const article=localizedArticle('ai-explainer','ko')!;
  const sample=buildLesson([article],level,{title:'인공지능에 규칙이 필요한 이유',article_ids:[article.id]});
  const make=worksheetHref(level,article.id);
  return <div className="site-page"><PublicNav active="classroom"/>
    <main id="main" className="education-page education-beta" lang="ko">
      <header className="education-beta-hero education-no-print">
        <p className="eyebrow">루프 교육용 · 베타</p>
        <h1>뉴스 한 편으로 만드는<br/> 읽기와 글쓰기 활동지</h1>
        <p>교사와 보호자가 기사와 읽기 수준을 골라 수업이나 가정에서 함께 읽고, 토론하고, 글을 쓰는 자료를 만듭니다.</p>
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
        <div className="education-actions education-no-print"><Link href={make} className="button primary">이 예시로 만들기</Link><WorksheetPrint/></div>
        <LessonReading content={sample} printable/>
      </section>
    </main>
    <footer className="site-footer"><span>loop.</span><Link href="/privacy">개인정보 처리방침</Link></footer>
  </div>;
}
