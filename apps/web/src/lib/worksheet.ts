import {z} from 'zod';

export const worksheetLevel=z.enum(['upper_elementary','middle_school','high_school']);
export const worksheetAdultCookie='loop_worksheet_adult';
export const worksheetReturnCookie='loop_worksheet_return';
export const worksheetCookieOptions={path:'/',httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const};
export const worksheetArticle=z.string().regex(/^[a-z0-9][a-z0-9-]{0,100}$/);
// [id, Korean label, English label]
export const worksheetActivities=[
  ['summary','핵심 내용','Key ideas'],['questions','핵심 질문','Discussion questions'],['writing','주제 글쓰기','Writing task'],
  ['reflection','내 생각 기록','My thinking'],['quiz','시사 상식 퀴즈','Evidence check quiz'],
] as const;
export type WorksheetActivity=typeof worksheetActivities[number][0];
// English names follow the Common Core writing types: argument (W.1), informative/explanatory (W.2).
export const worksheetGenres=[
  ['debate','토론 입장문','Debate position'],['argument','논설문','Argument essay'],['proposal','건의문','Persuasive letter'],
  ['explain','설명문','Informative essay'],['column','시사 칼럼','Opinion column'],
] as const;
export type WorksheetGenre=typeof worksheetGenres[number][0];
export type WorksheetParams=Record<string,string|string[]|undefined>;
export const worksheetPresets={
  home:{label:'15분 가정용',labelEn:'15-minute home session',activities:['summary','questions','reflection','quiz'],genre:'explain'},
  class:{label:'45분 수업용',labelEn:'45-minute class period',activities:['summary','questions','writing','reflection','quiz'],genre:'debate'},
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
  if(settings?.generate==='1'){
    const parsed=worksheetSettings(settings);
    query.set('generate','1');
    query.set('genre',parsed.genre);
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
      });
    }
  }catch {}
  return null;
}
