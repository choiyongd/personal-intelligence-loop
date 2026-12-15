import Link from 'next/link';
import {notFound} from 'next/navigation';
import {allArticles,hasEnglish,localize} from '@/lib/articles';
import {worksheetLevel,worksheetSettings,type WorksheetParams} from '@/lib/worksheet';
import {lx} from '@/lib/i18n';
import {LessonReading} from '../lesson-reading';
import {ReadingTools} from '../reading-tools';
import {WorksheetPrint} from '../worksheet-print';
import '../classroom.css';

export const metadata={title:'Loop · Student handout',robots:{index:false,follow:false},referrer:'no-referrer'};

export default async function Handout({searchParams}:{searchParams:Promise<WorksheetParams>}){
  const query=await searchParams;
  const settings=worksheetSettings({article:query.article,activity:query.activity,genre:query.genre,
    focus:query.focus,project:query.project,sheetLang:query.sheetLang,generate:'1'});
  const level=worksheetLevel.safeParse(query.level).data??'middle_school';
  const {language:lang}=settings,L=lx(lang);
  const articles=settings.articles.flatMap(id=>{
    const article=allArticles.find(item=>item.id===id);
    return article&&(lang==='ko'||hasEnglish(id))?[localize(article,lang)]:[];
  });
  if(!articles.length||articles.length!==settings.articles.length||!settings.activities.length)notFound();
  return <main id="main" className="education-page education-beta" lang={lang}>
    <header className="education-no-print"><p className="eyebrow">loop.</p><h1>{L('학생용 읽기 활동지','Student reading handout')}</h1>
      <p>{L('종이나 수업에서 안내한 문서에 답하세요.','Write on paper or in the document provided by your teacher.')}</p>
      <div className="education-actions"><WorksheetPrint label={L('인쇄 / PDF 저장','Print / save PDF')}/></div>
    </header>
    <ReadingTools lang={lang}><LessonReading articles={articles} level={level} activities={settings.activities}
      genre={settings.genre} focus={settings.focus} lang={lang} project={settings.project} studentView/></ReadingTools>
    <footer className="education-no-print"><Link href={`/classroom/editorial?lang=${lang}`}>{L('루프 교육용 편집 원칙','Loop editorial principles')}</Link></footer>
  </main>;
}
