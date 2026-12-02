import {z} from 'zod';

export const worksheetLevel=z.enum(['upper_elementary','middle_school','high_school']);
export const worksheetAdultCookie='loop_worksheet_adult';
export const worksheetReturnCookie='loop_worksheet_return';
export const worksheetCookieOptions={path:'/',httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const};
export const worksheetArticle=z.string().regex(/^[a-z0-9][a-z0-9-]{0,100}$/);

export function worksheetHref(level:unknown,article?:unknown){
  const query=new URLSearchParams({make:'1',level:worksheetLevel.safeParse(level).data??'middle_school'});
  const id=worksheetArticle.safeParse(article).data;
  if(id)query.set('article',id);
  return '/classroom?'+query.toString();
}

export function worksheetTarget(value:string){
  try{
    const url=new URL(value,'https://worksheet.invalid');
    if(url.origin==='https://worksheet.invalid'&&url.pathname==='/classroom'&&url.searchParams.get('make')==='1'){
      return worksheetHref(url.searchParams.get('level'),url.searchParams.get('article'));
    }
  }catch {}
  return null;
}
