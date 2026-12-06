import Link from 'next/link';
import type {Article} from '@/lib/articles';
import {buildLesson,type ReadingLevel} from '@/lib/education';
import {buildWorksheetActivities} from '@/lib/worksheet-activities';
import {worksheetGenres,type WorksheetActivity,type WorksheetGenre} from '@/lib/worksheet';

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

export function LessonReading({articles,level,activities,genre,focus,includeAnswers=false,fromEdition=false,teacherCopy=false}:{
  articles:Article[];level:ReadingLevel;activities:WorksheetActivity[];genre:WorksheetGenre;focus?:string;includeAnswers?:boolean;fromEdition?:boolean;teacherCopy?:boolean;
}){
  const lesson=buildLesson(articles,level,{title:articles[0].title,article_ids:articles.map(a=>a.id)});
  const material=buildWorksheetActivities(articles,level,genre,focus);
  const genreLabel=worksheetGenres.find(([id])=>id===genre)?.[1];
  const has=(id:WorksheetActivity)=>activities.includes(id);
  const quizzes=material.stories.flatMap(story=>story.quiz.map(item=>({...item,story:story.title,articleId:story.id})));
  const lines=level==='upper_elementary'?5:level==='middle_school'?8:10;

  return <section className="education-paper" aria-label="수업 자료">
    <header className="education-paper-head">
      <span className="education-paper-mark" aria-hidden="true">loop.</span>
      <span>{lesson.reading_label} 읽기 자료</span>
    </header>
    <h2>{teacherCopy?'교사용 진행 자료':fromEdition?'뉴스레터 학습 활동지':'뉴스 학습 활동지'}</h2>
    {teacherCopy&&<section aria-label="수업 진행 순서"><h3>수업 진행 순서</h3><ol><li>기사의 기준일과 핵심 사실을 함께 확인합니다.</li><li>학생마다 답이 달라질 수 있는 질문을 하나 골라 근거를 찾게 합니다.</li><li>선택한 활동을 마친 뒤 같은 사실을 다르게 해석한 답을 비교합니다.</li></ol></section>}
    {material.stories.map((story,index)=><article key={story.id}>
      <header className="education-reading-head">
        <h3>{story.title}</h3>
        <p><time dateTime={story.date}>{story.date}</time> 기준 · <Link href={lesson.stories[index].article_url}>기사 전문 읽기</Link></p>
      </header>
      {has('summary')&&<section className="education-reading-section" aria-label="핵심 내용">
        <h4>핵심 내용</h4><p>{story.summary}</p>
        {lesson.stories[index].vocabulary.length>0&&<details><summary>낱말 도움</summary><dl>{lesson.stories[index].vocabulary.map(word=><div key={word.term}><dt>{word.term}</dt><dd>{word.meaning}</dd></div>)}</dl></details>}
      </section>}
      {has('questions')&&<section className="education-discussion" aria-label="핵심 질문">
        <h4>핵심 질문</h4><ol>{story.questions.map(topic=><li key={topic.id}>{topic.question}</li>)}</ol>
      </section>}
      {has('reflection')&&<section aria-label="내 생각 기록"><h4>내 생각 기록</h4>
        {story.reflections.map(prompt=><div className="worksheet-response" key={prompt}><p>{prompt}</p>{!teacherCopy&&<WritingLines count={2}/>}</div>)}
      </section>}
      {story.sources.length>0&&<details className="education-reference" open>
        <summary>근거 출처 {story.sources.length}개</summary><ol>{story.sources.map(source=>{
          const href=sourceHref(source.url);
          return <li key={source.number} value={source.number}>{href?<a href={href} target="_blank" rel="noreferrer">{source.publisher} · {source.title}</a>:source.publisher+' · '+source.title}
            {href&&<small className="education-print-only worksheet-source-url">{href}</small>}
          </li>;
        })}</ol>
      </details>}
    </article>)}
    {has('writing')&&material.writing&&<section className="education-writing-guide" aria-label="글쓰기 과제">
      <h3>글쓰기 과제 · {genreLabel}</h3>
      <p><strong>글쓰기 질문</strong> · {material.writing.focus.question}</p>
      {material.stories.length>1&&<p>{material.stories.find(story=>story.id===material.writing?.focus.articleId)?.title}</p>}
      <p>{material.writing.purpose} · 읽는 사람은 {material.writing.audience}입니다.</p>
      <p>권장 {lesson.writing.suggested_min_chars}~{lesson.writing.suggested_max_chars}자</p>
      <ol>{material.writing.outline.map(check=><li key={check}>{check}</li>)}</ol>
      <p>첫 문장 예시 · {material.writing.start}</p>
      <h4>내 글 점검</h4><ul>{material.writing.checklist.map(check=><li key={check}>{check}</li>)}</ul>
      {!teacherCopy&&<div className="education-writing-space" aria-label="인쇄용 글쓰기 공간"><h4>내 생각 쓰기</h4><WritingLines count={lines}/></div>}
    </section>}
    {has('quiz')&&<section className="worksheet-quiz" aria-label="시사 상식 퀴즈"><h3>시사 상식 퀴즈</h3>
      {quizzes.length?<ol>{quizzes.map((quiz,index)=><li key={quiz.articleId+index}>
        {articles.length>1&&<small>{quiz.story}</small>}{quiz.question}{!teacherCopy&&<WritingLines count={1}/>}
      </li>)}</ol>:<p>출처로 정답을 확인할 수 있는 문제가 없습니다.</p>}
      {quizzes.length>0&&<details className={includeAnswers?'worksheet-answer-sheet worksheet-print-answers':'worksheet-answer-sheet education-no-print'} open={includeAnswers}>
        <summary>교사용 퀴즈 정답과 근거</summary>
        <ol>{quizzes.map((quiz,index)=><li key={quiz.articleId+index}><strong>{quiz.answer}</strong><br/>
          <span>[{quiz.source.number}] {quiz.source.publisher} · {quiz.source.title}</span>
          {sourceHref(quiz.source.url)&&<small className="education-print-only worksheet-source-url">{quiz.source.url}</small>}
        </li>)}</ol>
      </details>}
    </section>}
  </section>;
}
