'use client';

import {useState} from 'react';
import {worksheetActivities,worksheetGenres,type worksheetSettings} from '@/lib/worksheet';

type Controls=ReturnType<typeof worksheetSettings>;
export type WorksheetOption={id:string;title:string;topics:{id:string;question:string}[]};

export function WorksheetForm({options,initial,level,levels,sample=false}:{
  options:WorksheetOption[];initial:Controls;level:string;levels:{id:string;label:string}[];sample?:boolean;
}){
  const [articles,setArticles]=useState([initial.articles[0]??options[0]?.id??'',initial.articles[1]??'',initial.articles[2]??'']);
  const [activities,setActivities]=useState(initial.activities);
  const [focus,setFocus]=useState(initial.focus??'');
  const topicOptions=articles.flatMap(id=>options.find(article=>article.id===id)?.topics??[]);
  const writing=activities.includes('writing'),quiz=activities.includes('quiz');
  return <form action={sample?'/classroom#sample':'/classroom#worksheet-result'} className="worksheet-controls">
    <input type="hidden" name={sample?'sample':'make'} value="1"/>
    <input type="hidden" name="generate" value="1"/>
    {initial.edition.length>0&&<input type="hidden" name="edition" value={initial.edition.join(',')}/>}
    {!sample&&<fieldset>
      <legend>기사 선택 · 최대 3편</legend>
      {articles.slice(0,Math.min(options.length,3)).map((id,index)=><div key={index}>
        <label htmlFor={'worksheet-article-'+index}>{index===0?'주제 기사':`추가 기사 ${index} (선택)`}</label>
        <select id={'worksheet-article-'+index} name="article" required={index===0} value={id}
          onChange={event=>setArticles(previous=>previous.map((value,slot)=>slot===index?event.target.value:value))}>
          {index>0&&<option value="">선택 안 함</option>}
          {options.map(article=><option key={article.id} value={article.id}
            disabled={articles.some((other,slot)=>slot!==index&&other===article.id)}>{article.title}</option>)}
        </select>
      </div>)}
    </fieldset>}
    <label htmlFor="worksheet-level">읽기 수준</label>
    <select id="worksheet-level" name="level" defaultValue={level}>{levels.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select>
    <fieldset className="worksheet-activity-options">
      <legend>넣을 활동</legend>
      {worksheetActivities.map(([id,label])=><label className="education-check" key={id}>
        <input type="checkbox" name="activity" value={id} checked={activities.includes(id)}
          onChange={event=>setActivities(selected=>event.target.checked?[...selected,id]:selected.filter(item=>item!==id))}/>{label}
      </label>)}
    </fieldset>
    {writing&&<><label htmlFor="worksheet-genre">글의 형식</label>
      <select name="genre" id="worksheet-genre" defaultValue={initial.genre}>
        {worksheetGenres.map(([id,label])=><option key={id} value={id}>{label}</option>)}
      </select>
      <label htmlFor="worksheet-focus">글쓰기 질문</label>
      <select name="focus" id="worksheet-focus" value={topicOptions.some(x=>x.id===focus)?focus:''} onChange={e=>setFocus(e.target.value)}>
        <option value="">주제 기사의 첫 질문</option>
        {topicOptions.map(topic=><option value={topic.id} key={topic.id}>{topic.question}</option>)}
      </select>
    </>}
    {quiz&&!sample&&<label className="education-check"><input type="checkbox" name="answers" value="1" defaultChecked={initial.includeAnswers}/> 인쇄할 때 교사용 정답표 포함</label>}
    <button className="primary" disabled={!activities.length||!options.length}>{sample?'예시에 적용':'활동지 만들기'}</button>
  </form>;
}
