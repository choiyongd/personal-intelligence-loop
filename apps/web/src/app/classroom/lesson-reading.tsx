import Link from 'next/link';
import type {Article} from '@/lib/articles';
import {buildLesson,type ReadingLevel} from '@/lib/education';
import {buildWorksheetActivities} from '@/lib/worksheet-activities';
import {englishGenres,englishLevels,worksheetGenres,type WorksheetActivity,type WorksheetGenre,type WorksheetProject} from '@/lib/worksheet';
import {worksheetProgram} from '@/lib/worksheet-program';
import {lx,type Locale} from '@/lib/i18n';
import {CurriculumTags,TeacherMaterials} from './teacher-materials';

function sourceHref(value:string){
  try{
    const url=new URL(value);
    if(['https:','http:'].includes(url.protocol)&&!url.username&&!url.password)return url.href;
  }catch {}
  return undefined;
}

function WritingLines({count=3}:{count?:number}){
  return <div className="education-writing-lines" aria-hidden="true">{Array.from({length:count},(_,index)=><span key={index}/>)}</div>;
}

export function LessonReading({articles,level,activities,genre,focus,includeAnswers=false,fromEdition=false,teacherCopy=false,studentView=false,lang='ko',project='storyboard',minutes='45'}:{
  articles:Article[];level:ReadingLevel;activities:WorksheetActivity[];genre:WorksheetGenre;focus?:string;includeAnswers?:boolean;fromEdition?:boolean;teacherCopy?:boolean;
  studentView?:boolean;lang?:Locale;project?:WorksheetProject;minutes?:'15'|'45';
}){
  const L=lx(lang);
  const lesson=buildLesson(articles,level,{title:articles[0].title,article_ids:articles.map(a=>a.id)});
  const material=buildWorksheetActivities(articles,level,genre,focus,lang);
  const genreLabel=lang==='en'?englishGenres[genre]:worksheetGenres.find(([id])=>id===genre)?.[1];
  const has=(id:WorksheetActivity)=>activities.includes(id);
  const quizzes=material.stories.flatMap(story=>story.quiz.map(item=>({...item,story:story.title,articleId:story.id})));
  const lines=level==='upper_elementary'?5:level==='middle_school'?8:10;
  const programs=articles.map(article=>worksheetProgram(article,level,activities,genre,project,lang));
  const primaryIndex=Math.max(0,articles.findIndex(article=>article.id===material.writing?.focus.articleId));
  const primary=programs[primaryIndex];
  const objectives=programs.flatMap((program,index)=>program.objective?[{...program.objective,article:articles[index].title,id:articles[index].id}]:[]);

  return <section className="education-paper" aria-label={L('수업 자료','Lesson materials')} lang={lang} data-worksheet-content="">
    <header className="education-paper-head">
      <span className="education-paper-mark" aria-hidden="true">loop.</span>
      <span>{L(`${lesson.reading_label} 읽기 자료`,englishLevels[level])}</span>
    </header>
    <h2>{teacherCopy?L('교사용 진행 자료','Teacher guide'):fromEdition?L('뉴스레터 학습 활동지','Newsletter worksheet'):L('뉴스 학습 활동지','News worksheet')}</h2>
    {teacherCopy&&<TeacherMaterials activities={activities} minutes={minutes} program={primary} lang={lang}/>}
    {material.stories.map((story,index)=><article key={story.id}>
      <header className="education-reading-head">
        <h3>{story.title}</h3>
        <p><time dateTime={story.date}>{story.date}</time>{!studentView&&<> · <Link href={lesson.stories[index].article_url}>{L('기사 전문 읽기','Read the full article')}</Link></>}</p>
      </header>
      <CurriculumTags tags={programs[index].standards} lang={lang}/>
      {has('summary')&&<section className="education-reading-section" aria-label={L('핵심 내용','Key takeaways')}>
        <h4>{L('핵심 내용','Key takeaways')}</h4><p>{story.summary}</p>
      </section>}
      {lesson.stories[index].sections.length>0&&<details className="education-reading-section" open>
        <summary>{L('읽기 본문','Reading passage')}</summary>
        {lesson.stories[index].sections.map((section,sectionIndex)=><div key={sectionIndex}>
          <h4>{section.heading}</h4>
          {section.paragraphs.map((paragraph,paragraphIndex)=><p key={paragraphIndex}>{paragraph}</p>)}
        </div>)}
      </details>}
      {lesson.stories[index].vocabulary.length>0&&<details open><summary>{L('낱말 도움','Vocabulary support')}</summary><dl>{lesson.stories[index].vocabulary.map(word=><div key={word.term}><dt>{word.term}</dt><dd>{word.meaning}</dd></div>)}</dl></details>}
      {has('questions')&&<section className="education-discussion" aria-label={L('핵심 질문','Guiding questions')}>
        <h4>{L('핵심 질문','Guiding questions')}</h4><ol>{story.questions.map(topic=><li key={topic.id}>{topic.question}</li>)}</ol>
      </section>}
      {has('reflection')&&<section aria-label={L('사유와 관점 비교','Reflection and perspectives')}><h4>{L('사유와 관점 비교','Reflection and perspectives')}</h4>
        {story.reflections.map(prompt=><div className="worksheet-response" key={prompt}><p>{prompt}</p>{!teacherCopy&&<WritingLines count={2}/>}</div>)}
      </section>}
      {has('media')&&<section className="worksheet-support" aria-label={L('출처와 근거 검토','Source and evidence check')}>
        <h4>{L('출처와 근거 검토','Source and evidence check')}</h4>
        <ol>{programs[index].readingCheck.map(prompt=><li key={prompt}>{prompt}{!teacherCopy&&<WritingLines count={2}/>}</li>)}</ol>
      </section>}
      {story.sources.length>0&&<details className="education-reference" open>
        <summary>{L(`근거 출처 ${story.sources.length}개`,`${story.sources.length} sources`)}</summary><ol>{story.sources.map(source=>{
          const href=sourceHref(source.url);
          return <li key={source.number} value={source.number}>{href?<a href={href} data-handout-source="" target="_blank" rel="noreferrer">{source.publisher} · {source.title}</a>:source.publisher+' · '+source.title}
            {href&&<small className="education-print-only worksheet-source-url">{href}</small>}
          </li>;
        })}</ol>
      </details>}
    </article>)}
    {has('writing')&&material.writing&&<section className="education-writing-guide" aria-label={L('글쓰기 과제','Writing task')}>
      <h3>{L('글쓰기 과제','Writing task')} · {genreLabel}</h3>
      <p><strong>{L('글쓰기 질문','Writing prompt')}</strong> · {material.writing.focus.question}</p>
      {material.stories.length>1&&<p>{material.stories.find(story=>story.id===material.writing?.focus.articleId)?.title}</p>}
      <p>{material.writing.purpose} · {L(`읽는 사람은 ${material.writing.audience}입니다.`,`Audience: ${material.writing.audience}.`)}</p>
      {lang==='ko'&&<p>권장 {lesson.writing.suggested_min_chars}~{lesson.writing.suggested_max_chars}자</p>}
      <ol>{material.writing.outline.map(check=><li key={check}>{check}</li>)}</ol>
      <p>{L('첫 문장 예시','Sentence starter')} · {material.writing.start}</p>
      <h4>{L('내 글 점검','Check your writing')}</h4><ul>{material.writing.checklist.map(check=><li key={check}>{check}</li>)}</ul>
      {!teacherCopy&&<div className="education-writing-space" aria-label={L('인쇄용 글쓰기 공간','Space for writing on paper')}><h4>{L('내 생각 쓰기','Write your response')}</h4><WritingLines count={lines}/></div>}
    </section>}
    {has('creative')&&<section className="education-writing-guide" aria-label={L('창의 프로젝트','Creative project')}>
      <h3>{L('창의 프로젝트','Creative project')} · {primary.creative.title}</h3>
      {articles.length>1&&<p>{L('프로젝트 기반 기사','Project article')} · {articles[primaryIndex].title}</p>}
      <p>{primary.creative.format}</p><ol>{primary.creative.steps.map(step=><li key={step}>{step}{!teacherCopy&&<WritingLines count={2}/>}</li>)}</ol>
    </section>}
    {has('quiz')&&<section className="worksheet-quiz" aria-label={L('시사 상식 퀴즈','News quiz')}><h3>{L('시사 상식 퀴즈','News quiz')}</h3>
      {objectives.length>0&&<><h4>{L('객관식 · 근거 검증','Multiple choice · evidence verification')}</h4>
        <ol>{objectives.map(item=><li key={item.id}>{articles.length>1&&<small>{item.article}</small>}{item.question}
          <ol type="A">{item.choices.map(choice=><li key={choice}>{choice}</li>)}</ol></li>)}</ol></>}
      <h4>{L('단답형 · 근거 찾기','Short answer · find the evidence')}</h4>
      {quizzes.length?<ol>{quizzes.map((quiz,index)=><li key={quiz.articleId+index}>
        {articles.length>1&&<small>{quiz.story}</small>}{quiz.question}{!teacherCopy&&<WritingLines count={1}/>}
      </li>)}</ol>:<p>{L('출처로 정답을 확인할 수 있는 문제가 없습니다.','No source-backed short-answer question is available.')}</p>}
      {(teacherCopy||includeAnswers)&&(quizzes.length>0||objectives.length>0)&&<details className="worksheet-answer-sheet worksheet-print-answers" open>
        <summary>{L('교사용 퀴즈 정답과 근거','Teacher answer key')}</summary>
        {objectives.length>0&&<ol>{objectives.map(item=><li key={item.id}>{String.fromCharCode(65+item.choices.indexOf(item.answer))} · {item.answer}<p>{item.explanation}</p></li>)}</ol>}
        {quizzes.length>0&&<ol>{quizzes.map((quiz,index)=><li key={quiz.articleId+index}><strong>{quiz.answer}</strong><br/>
          <span>[{quiz.source.number}] {quiz.source.publisher} · {quiz.source.title}</span>
          {sourceHref(quiz.source.url)&&<small className="education-print-only worksheet-source-url">{quiz.source.url}</small>}
        </li>)}</ol>}
      </details>}
    </section>}
  </section>;
}
