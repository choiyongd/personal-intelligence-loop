import {z} from 'zod';

export const worksheetLevel=z.enum(['upper_elementary','middle_school','high_school']);
export const worksheetAdultCookie='loop_worksheet_adult';
export const worksheetReturnCookie='loop_worksheet_return';
export const worksheetCookieOptions={path:'/',httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const};
export const worksheetArticle=z.string().regex(/^[a-z0-9][a-z0-9-]{0,100}$/);
export const worksheetActivities=[
  ['summary','핵심 내용'],['questions','핵심 질문'],['writing','주제 글쓰기'],
  ['reflection','사유와 관점 비교'],['quiz','시사 상식 퀴즈'],
  ['media','출처와 근거 검토'],['creative','창의 프로젝트'],
] as const;
export type WorksheetActivity=typeof worksheetActivities[number][0];
export const worksheetGenres=[
  ['debate','토론 입장문'],['argument','논설문'],['proposal','건의문'],
  ['explain','설명문'],['column','시사 칼럼'],
] as const;
export type WorksheetGenre=typeof worksheetGenres[number][0];
export const worksheetProjects=[['storyboard','카드뉴스 스토리보드'],['audio','1분 오디오 브리핑'],['prototype','해결책 프로토타입']] as const;
export type WorksheetProject=typeof worksheetProjects[number][0];
export const englishActivities:Record<WorksheetActivity,string>={summary:'Key takeaways',questions:'Guiding questions',writing:'Writing task',reflection:'Reflection and perspectives',quiz:'News quiz',media:'Source and evidence check',creative:'Creative project'};
export const englishGenres:Record<WorksheetGenre,string>={debate:'Debate statement',argument:'Argument essay',proposal:'Proposal',explain:'Explanation',column:'Opinion column'};
export const englishLevels={upper_elementary:'Upper elementary',middle_school:'Middle school',high_school:'High school'} as const;
export type WorksheetParams=Record<string,string|string[]|undefined>;
export const worksheetPresets={
  home:{label:'15분 가정용',activities:['summary','questions','reflection','quiz'],genre:'explain',minutes:'15'},
  class:{label:'45분 탐구 수업',activities:['summary','questions','reflection','media','creative'],genre:'debate',minutes:'45'},
} as const;

function ids(raw:unknown,limit:number){
  const values=Array.isArray(raw)?raw:typeof raw==='string'?raw.split(','):[];
  return [...new Set(values.flatMap(value=>{const id=worksheetArticle.safeParse(value).data;return id?[id]:[];}))].slice(0,limit);
}
export function worksheetSettings(params:WorksheetParams){
  const activity=Array.isArray(params.activity)?params.activity:[params.activity];
  const generate=params.generate==='1';
  return {
    edition:ids(params.edition,15),articles:ids(params.article,3),generate,includeAnswers:params.answers==='1',
    teacherCopy:generate&&params.copy==='teacher',
    language:params.sheetLang==='en'?'en' as const:'ko' as const,
    project:worksheetProjects.find(([id])=>id===params.project)?.[0]??'storyboard',
    minutes:params.minutes==='15'?'15' as const:'45' as const,
    activities:worksheetActivities.filter(([id])=>!generate||activity.includes(id)).map(([id])=>id),
    genre:worksheetGenres.find(([id])=>id===params.genre)?.[0]??'debate',
    focus:z.string().regex(/^[a-z0-9-]{1,101}:[0-1]$/).safeParse(params.focus).data,
  };
}

export function worksheetHref(level:unknown,article?:unknown,edition?:unknown,settings?:WorksheetParams){
  const query=new URLSearchParams({make:'1',level:worksheetLevel.safeParse(level).data??'middle_school'});
  for(const id of ids(article,3))query.append('article',id);
  const issue=ids(edition,15);
  if(issue.length)query.set('edition',issue.join(','));
  if(settings?.sheetLang==='en')query.set('sheetLang','en');
  if(settings?.generate==='1'){
    const parsed=worksheetSettings(settings);
    query.set('generate','1');
    query.set('genre',parsed.genre);
    if(parsed.project!=='storyboard')query.set('project',parsed.project);
    if(parsed.minutes==='15')query.set('minutes','15');
    if(parsed.focus)query.set('focus',parsed.focus);
    if(parsed.includeAnswers)query.set('answers','1');
    if(parsed.teacherCopy)query.set('copy','teacher');
    for(const activity of parsed.activities)query.append('activity',activity);
  }
  return '/classroom?'+query.toString();
}

export function worksheetTarget(value:string){
  try{
    const url=new URL(value,'https://worksheet.invalid');
    if(url.origin==='https://worksheet.invalid'&&url.pathname==='/classroom'&&url.searchParams.get('make')==='1'){
      const p=url.searchParams;
      return worksheetHref(p.get('level'),p.getAll('article'),p.get('edition'),{
        generate:p.get('generate')??undefined,genre:p.get('genre')??undefined,focus:p.get('focus')??undefined,answers:p.get('answers')??undefined,
        activity:p.getAll('activity'),
        copy:p.get('copy')??undefined,
        sheetLang:p.get('sheetLang')??undefined,project:p.get('project')??undefined,minutes:p.get('minutes')??undefined,
      });
    }
  }catch {}
  return null;
}

// Public handouts contain only published article IDs and allowlisted activity choices.
// The route deliberately has no edition, answer-key, learner or account parameters.
export function studentWorksheetHref(level:unknown,article:unknown,settings:WorksheetParams){
  const query=new URLSearchParams(worksheetHref(level,article,undefined,{
    generate:'1',activity:settings.activity,genre:settings.genre,focus:settings.focus,
    project:settings.project,sheetLang:settings.sheetLang,
  }).split('?')[1]);
  query.delete('make');
  return '/classroom/handout?'+query.toString();
}
