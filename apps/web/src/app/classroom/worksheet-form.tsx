'use client';

import {useState} from 'react';
import {englishActivities,englishGenres,englishLevels,worksheetActivities,worksheetGenres,worksheetLevel,worksheetPresets,worksheetProjects,worksheetSettings,type WorksheetActivity,type WorksheetGenre,type WorksheetProject,type WorksheetParams} from '@/lib/worksheet';
import {lx} from '@/lib/i18n';

type Controls=ReturnType<typeof worksheetSettings>;
type Choice={title:string;topics:{id:string;question:string}[]};
export type WorksheetOption=Choice&{id:string;en?:Choice};

export function WorksheetForm({options,initial,level,levels,sample=false,member}:{
  options:WorksheetOption[];initial:Controls;level:string;levels:{id:keyof typeof englishLevels;label:string}[];sample?:boolean;member?:string;
}){
  const [articles,setArticles]=useState([initial.articles[0]??options[0]?.id??'',initial.articles[1]??'',initial.articles[2]??'']);
  const [activities,setActivities]=useState(initial.activities);
  const [focus,setFocus]=useState(initial.focus??'');
  const [readingLevel,setReadingLevel]=useState(level);
  const [genre,setGenre]=useState<WorksheetGenre>(initial.genre);
  const [project,setProject]=useState<WorksheetProject>(initial.project);
  const [language,setLanguage]=useState(initial.language);
  const [minutes,setMinutes]=useState(initial.minutes);
  const [notice,setNotice]=useState('');
  const [reused,setReused]=useState(false);
  const presetKey=`loop.worksheet.preset.${member}`;
  const L=lx(language);
  const available=(lang:Controls['language'])=>options.flatMap(option=>lang==='ko'?[option]:option.en?[{id:option.id,...option.en}]:[]);
  const displayed=available(language);
  const topicOptions=articles.flatMap(id=>displayed.find(article=>article.id===id)?.topics??[]);
  const writing=activities.includes('writing');
  function changeLanguage(next:Controls['language'],chosen=articles){
    const list=available(next),valid=chosen.filter(id=>list.some(article=>article.id===id));
    setLanguage(next);setArticles([valid[0]??list[0]?.id??'',valid[1]??'',valid[2]??'']);setFocus('');
  }
  function applyPreset(preset:{activities:readonly WorksheetActivity[];genre:WorksheetGenre;minutes:'15'|'45'}){
    setActivities([...preset.activities]);setGenre(preset.genre);setMinutes(preset.minutes);setFocus('');
  }
  function savePreset(){
    try{
      localStorage.setItem(presetKey,JSON.stringify({level:readingLevel,article:articles,activity:activities,genre,focus,sheetLang:language,project,minutes}));
      setNotice(L('이 브라우저에 활동지 설정을 저장했습니다.','Worksheet settings saved in this browser.'));
    }catch{setNotice(L('이 브라우저에 활동지 설정을 저장할 수 없습니다.','This browser could not save the settings.'));}
  }
  function loadPreset(keepArticles:boolean){
    try{
      const stored=localStorage.getItem(presetKey);
      if(!stored){setNotice(L('이 브라우저에 먼저 활동지 설정을 저장해 주세요.','Save a worksheet setup in this browser first.'));return;}
      const raw=JSON.parse(stored) as WorksheetParams;
      const config=worksheetSettings({...raw,generate:'1'});
      if(!config.activities.length)throw new Error('invalid-preset');
      setReadingLevel(worksheetLevel.safeParse(raw.level).data??level);
      applyPreset(config);
      setProject(config.project);
      const savedIds=config.articles.filter(id=>available(config.language).some(option=>option.id===id));
      changeLanguage(keepArticles?language:config.language,keepArticles?articles:savedIds);
      if(!keepArticles&&savedIds.length)setFocus(config.focus??'');
      setReused(true);
      setNotice(!keepArticles&&savedIds.length?L('저장한 기사와 활동 구성을 불러왔습니다.','Restored the saved readings and activities.'):L('현재 기사에 저장한 읽기 수준과 활동 구성을 적용했습니다.','Applied the saved level and activities to the current readings.'));
    }catch{setNotice(L('저장한 활동지 설정을 읽을 수 없습니다.','The saved settings could not be read.'));}
  }
  return <form action={sample?'/classroom#sample':'/classroom#worksheet-result'} className="worksheet-controls">
    <input type="hidden" name={sample?'sample':'make'} value="1"/>
    <input type="hidden" name="generate" value="1"/>
    {sample&&<><input type="hidden" name="sheetLang" value={language}/><input type="hidden" name="article" value={articles[0]}/></>}
    {reused&&<input type="hidden" name="reuse" value="1"/>}
    {initial.edition.length>0&&<input type="hidden" name="edition" value={initial.edition.join(',')}/>}
    {member&&<fieldset><legend>{L('활동지 구성','Worksheet presets')}</legend>
      {Object.entries(worksheetPresets).map(([id,preset])=><button key={id} type="button" className="secondary" onClick={()=>{applyPreset(preset);setReused(false);setNotice(L(`${preset.label} 구성을 적용했습니다.`,'Preset applied.'));}}>{L(preset.label,id==='home'?'15-minute home lesson':'45-minute inquiry lesson')}</button>)}
      <button type="button" className="secondary" disabled={!activities.length} onClick={savePreset}>{L('현재 설정 저장','Save settings')}</button>
      <button type="button" className="secondary" onClick={()=>loadPreset(false)}>{L('저장한 활동지 다시 열기','Reopen saved setup')}</button>
      <button type="button" className="secondary" onClick={()=>loadPreset(true)}>{L('현재 기사에 저장한 구성 적용','Apply saved setup to current articles')}</button>
      {notice&&<p role="status">{notice}</p>}
    </fieldset>}
    {!sample&&<label>{L('활동지 언어','Worksheet language')}
      <select name="sheetLang" value={language} onChange={event=>changeLanguage(event.target.value==='en'?'en':'ko')}>
        <option value="ko">한국어</option><option value="en">English</option>
      </select>
    </label>}
    {!sample&&<fieldset>
      <legend>{L('기사 선택 · 최대 3편','Articles · up to 3')}</legend>
      {!displayed.length&&<p role="status">{L('이 언어로 제공되는 기사가 없습니다.','No articles in this selection are available in English.')}</p>}
      {articles.slice(0,Math.min(displayed.length,3)).map((id,index)=><div key={index}>
        <label htmlFor={'worksheet-article-'+index}>{index===0?L('주제 기사','Main article'):L(`추가 기사 ${index} (선택)`,`Additional article ${index} (optional)`)}</label>
        <select id={'worksheet-article-'+index} name="article" required={index===0} value={id}
          onChange={event=>setArticles(previous=>previous.map((value,slot)=>slot===index?event.target.value:value))}>
          {index>0&&<option value="">{L('선택 안 함','None')}</option>}
          {displayed.map(article=><option key={article.id} value={article.id}
            disabled={articles.some((other,slot)=>slot!==index&&other===article.id)}>{article.title}</option>)}
        </select>
      </div>)}
    </fieldset>}
    <label htmlFor="worksheet-level">{L('읽기 수준','Reading level')}</label>
    <select id="worksheet-level" name="level" value={readingLevel} onChange={event=>setReadingLevel(event.target.value)}>{levels.map(item=><option key={item.id} value={item.id}>{L(item.label,englishLevels[item.id])}</option>)}</select>
    <label>{L('수업 시간','Lesson duration')} <select name="minutes" value={minutes} onChange={event=>setMinutes(event.target.value==='15'?'15':'45')}>
      <option value="15">{L('15분','15 minutes')}</option><option value="45">{L('45분','45 minutes')}</option>
    </select></label>
    <fieldset className="worksheet-activity-options">
      <legend>{L('넣을 활동','Activities')}</legend>
      {worksheetActivities.map(([id,label])=><label className="education-check" key={id}>
        <input type="checkbox" name="activity" value={id} checked={activities.includes(id)}
          onChange={event=>setActivities(selected=>event.target.checked?[...selected,id]:selected.filter(item=>item!==id))}/>{L(label,englishActivities[id])}
      </label>)}
    </fieldset>
    {activities.includes('creative')&&<label>{L('창작물 형식','Creative format')}
      <select name="project" value={project} onChange={event=>setProject(event.target.value as WorksheetProject)}>
        {worksheetProjects.map(([id,label],index)=><option key={id} value={id}>{L(label,['Graphic storyboard','One-minute audio briefing','Solution prototype'][index])}</option>)}
      </select>
    </label>}
    {writing&&<><label htmlFor="worksheet-genre">{L('글의 형식','Writing genre')}</label>
      <select name="genre" id="worksheet-genre" value={genre} onChange={event=>setGenre(event.target.value as WorksheetGenre)}>
        {worksheetGenres.map(([id,label])=><option key={id} value={id}>{L(label,englishGenres[id])}</option>)}
      </select>
      <label htmlFor="worksheet-focus">{L('글쓰기 질문','Writing prompt')}</label>
      <select name="focus" id="worksheet-focus" value={topicOptions.some(x=>x.id===focus)?focus:''} onChange={e=>setFocus(e.target.value)}>
        <option value="">{L('주제 기사의 첫 질문','First question for the main article')}</option>
        {topicOptions.map(topic=><option value={topic.id} key={topic.id}>{topic.question}</option>)}
      </select>
    </>}
    <button className="primary" disabled={!activities.length||!displayed.length}>{sample?L('예시에 적용','Apply to sample'):L('활동지 만들기','Make worksheet')}</button>
  </form>;
}
