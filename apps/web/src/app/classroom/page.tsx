import Link from 'next/link';
import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {PublicNav} from '@/components/public-nav';
import {configured} from '@/lib/env';
import {supabase} from '@/lib/supabase';
import {lx} from '@/lib/i18n';
import {requireMemberConsent} from '@/lib/member-consent';
import {ensureArticles,refreshLive} from '@/lib/live/registry';
import {worksheetAdultCookie,worksheetHref,worksheetLevel,worksheetSettings,type WorksheetParams} from '@/lib/worksheet';
import {confirmWorksheetAdult} from '../actions';
import {ClassroomBeta} from './classroom-beta';
import {WorksheetBuilder} from './worksheet-builder';
import './classroom.css';

export const metadata={title:'루프 교육용 베타',description:'교사와 보호자가 뉴스 읽기, 토론, 근거 글쓰기 활동지를 만들어 인쇄할 수 있어요.'};

export default async function ClassroomPage({searchParams}:{searchParams:Promise<WorksheetParams>}){
  const params=await searchParams;
  if(params.class||params.lesson)redirect('/classroom');
  const level=worksheetLevel.safeParse(params.level).data??'middle_school';
  const settings=worksheetSettings(params);
  const lang=settings.language,L=lx(lang);
  if(params.make!=='1')return <ClassroomBeta level={level} settings={settings} params={params}/>;
  const target=worksheetHref(level,settings.articles,settings.edition,params);
  const next=new URLSearchParams({next:'classroom'});
  for(const [name,value] of new URLSearchParams(target.split('?')[1]))if(name!=='make')next.append(name,value);
  if(!configured())redirect('/login?'+next.toString()+'&message=setup');
  const client=await supabase();
  const user=(await client.auth.getUser()).data.user;
  if(!user?.email_confirmed_at)redirect('/login?'+next.toString());
  await requireMemberConsent(client,target);
  if((await cookies()).get(worksheetAdultCookie)?.value!==user.id){
    return <div className="site-page"><PublicNav active="classroom"/>
      <main id="main" className="education-page education-beta" lang={lang}>
        <h1>{L('교사·보호자 이용 확인','Confirm educator or caregiver access')}</h1>
        <p>{L('교사와 보호자는 활동지를 만들어 인쇄하거나 학교에서 사용하는 도구로 배포할 수 있습니다.','Teachers and caregivers can create worksheets to print or share through their school tools.')}</p>
        <form action={confirmWorksheetAdult}>
          <input type="hidden" name="returnTo" value={target}/>
          <label className="education-check"><input type="checkbox" name="adult" required/> {L('저는 성인 교사 또는 보호자입니다.','I am an adult teacher or caregiver.')}</label>
          <button className="primary">{L('활동지 만들기로 이동','Continue to the worksheet builder')}</button>
        </form>
        <Link className="text-link" href={`/classroom?sheetLang=${lang}#sample`}>{L('예시 활동지 보기','View a sample worksheet')}</Link>
      </main>
    </div>;
  }
  const requested=[...new Set([...settings.edition,...settings.articles])];
  if(requested.length)await ensureArticles(requested);
  else await refreshLive();
  return <WorksheetBuilder level={level} settings={settings} member={user.id} reused={params.reuse==='1'}/>;
}
