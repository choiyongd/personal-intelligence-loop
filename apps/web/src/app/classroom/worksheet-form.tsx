'use client';

import {useState} from 'react';
import {worksheetActivities,worksheetGenres,worksheetLevel,worksheetPresets,worksheetSettings,type WorksheetActivity,type WorksheetGenre,type WorksheetParams} from '@/lib/worksheet';
import {lx,type Locale} from '@/lib/i18n';

type Controls=ReturnType<typeof worksheetSettings>;
export type WorksheetOption={id:string;title:string;topics:{id:string;question:string}[]};

export function WorksheetForm({options,initial,level,levels,sample=false,member,loc='ko'}:{
  options:WorksheetOption[];initial:Controls;level:string;levels:{id:string;label:string}[];sample?:boolean;member?:string;loc?:Locale;
}){
  const L=lx(loc);
  const [articles,setArticles]=useState([initial.articles[0]??options[0]?.id??'',initial.articles[1]??'',initial.articles[2]??'']);
  const [activities,setActivities]=useState(initial.activities);
  const [focus,setFocus]=useState(initial.focus??'');
  const [readingLevel,setReadingLevel]=useState(level);
  const [genre,setGenre]=useState<WorksheetGenre>(initial.genre);
  const [notice,setNotice]=useState('');
  const [reused,setReused]=useState(false);
  const presetKey=`loop.worksheet.preset.${member}`;
  const topicOptions=articles.flatMap(id=>options.find(article=>article.id===id)?.topics??[]);
  const writing=activities.includes('writing');
  function applyPreset(preset:{activities:readonly WorksheetActivity[];genre:WorksheetGenre}){
    setActivities([...preset.activities]);setGenre(preset.genre);setFocus('');
  }
  function savePreset(){
    try{
      localStorage.setItem(presetKey,JSON.stringify({level:readingLevel,article:articles,activity:activities,genre,focus}));
      setNotice(L('이 브라우저에 활동지 설정을 저장했습니다.','Saved these worksheet settings in this browser.'));
    }catch{setNotice(L('이 브라우저에 활동지 설정을 저장할 수 없습니다.','Could not save settings in this browser.'));}
  }
  function loadPreset(keepArticles:boolean){
    try{
      const stored=localStorage.getItem(presetKey);
      if(!stored){setNotice(L('이 브라우저에 먼저 활동지 설정을 저장해 주세요.','Save your worksheet settings in this browser first.'));return;}
      const raw=JSON.parse(stored) as WorksheetParams;
      const config=worksheetSettings({...raw,generate:'1'});
      if(!config.activities.length)throw new Error('invalid-preset');
      setReadingLevel(worksheetLevel.safeParse(raw.level).data??level);
      applyPreset(config);
      const ids=keepArticles?[]:config.articles.filter(id=>options.some(option=>option.id===id));
      if(ids.length){setArticles([ids[0],ids[1]??'',ids[2]??'']);setFocus(config.focus??'');}
      setReused(true);
      setNotice(!keepArticles&&ids.length?L('저장한 기사와 활동 구성을 불러왔습니다.','Loaded your saved articles and activities.'):L('현재 기사에 저장한 읽기 수준과 활동 구성을 적용했습니다.','Applied your saved level and activities to the current article.'));
    }catch{setNotice(L('저장한 활동지 설정을 읽을 수 없습니다.','Could not read your saved settings.'));}
  }
  return <form action={sample?'/classroom#sample':'/classroom#worksheet-result'} className="worksheet-controls">
    <input type="hidden" name={sample?'sample':'make'} value="1"/>
    <input type="hidden" name="generate" value="1"/>
    {reused&&<input type="hidden" name="reuse" value="1"/>}
    {initial.edition.length>0&&<input type="hidden" name="edition" value={initial.edition.join(',')}/>}
    {member&&<fieldset><legend>{L('활동지 구성','Worksheet setup')}</legend>
      {Object.entries(worksheetPresets).map(([id,preset])=><button key={id} type="button" className="secondary" onClick={()=>{applyPreset(preset);setReused(false);setNotice(L(`${preset.label} 구성을 적용했습니다.`,`Applied the ${preset.labelEn} setup.`));}}>{L(preset.label,preset.labelEn)}</button>)}
      <button type="button" className="secondary" disabled={!activities.length} onClick={savePreset}>{L('현재 설정 저장','Save current settings')}</button>
      <button type="button" className="secondary" onClick={()=>loadPreset(false)}>{L('저장한 활동지 다시 열기','Open saved worksheet')}</button>
      <button type="button" className="secondary" onClick={()=>loadPreset(true)}>{L('현재 기사에 저장한 구성 적용','Apply saved setup to this article')}</button>
      {notice&&<p role="status">{notice}</p>}
    </fieldset>}
    {!sample&&<fieldset>
      <legend>{L('기사 선택 · 최대 3편','Choose articles · up to 3')}</legend>
      {articles.slice(0,Math.min(options.length,3)).map((id,index)=><div key={index}>
        <label htmlFor={'worksheet-article-'+index}>{index===0?L('주제 기사','Main article'):L(`추가 기사 ${index} (선택)`,`Extra article ${index} (optional)`)}</label>
        <select id={'worksheet-article-'+index} name="article" required={index===0} value={id}
          onChange={event=>setArticles(previous=>previous.map((value,slot)=>slot===index?event.target.value:value))}>
          {index>0&&<option value="">{L('선택 안 함','None')}</option>}
          {options.map(article=><option key={article.id} value={article.id}
            disabled={articles.some((other,slot)=>slot!==index&&other===article.id)}>{article.title}</option>)}
        </select>
      </div>)}
    </fieldset>}
    <label htmlFor="worksheet-level">{L('읽기 수준','Reading level')}</label>
    <select id="worksheet-level" name="level" value={readingLevel} onChange={event=>setReadingLevel(event.target.value)}>{levels.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select>
    <fieldset className="worksheet-activity-options">
      <legend>{L('넣을 활동','Activities')}</legend>
      {worksheetActivities.map(([id,ko,en])=><label className="education-check" key={id}>
        <input type="checkbox" name="activity" value={id} checked={activities.includes(id)}
          onChange={event=>setActivities(selected=>event.target.checked?[...selected,id]:selected.filter(item=>item!==id))}/>{L(ko,en)}
      </label>)}
    </fieldset>
    {writing&&<><label htmlFor="worksheet-genre">{L('글의 형식','Writing type')}</label>
      <select name="genre" id="worksheet-genre" value={genre} onChange={event=>setGenre(event.target.value as WorksheetGenre)}>
        {worksheetGenres.map(([id,ko,en])=><option key={id} value={id}>{L(ko,en)}</option>)}
      </select>
      <label htmlFor="worksheet-focus">{L('글쓰기 질문','Writing prompt')}</label>
      <select name="focus" id="worksheet-focus" value={topicOptions.some(x=>x.id===focus)?focus:''} onChange={e=>setFocus(e.target.value)}>
        <option value="">{L('주제 기사의 첫 질문','First question from the main article')}</option>
        {topicOptions.map(topic=><option value={topic.id} key={topic.id}>{topic.question}</option>)}
      </select>
    </>}
    <button className="primary" disabled={!activities.length||!options.length}>{sample?L('예시에 적용','Apply to sample'):L('활동지 만들기','Make worksheet')}</button>
  </form>;
}
