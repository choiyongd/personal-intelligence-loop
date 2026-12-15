import Link from 'next/link';
import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {PublicNav} from '@/components/public-nav';
import {configured} from '@/lib/env';
import {supabase} from '@/lib/supabase';
import {requireMemberConsent} from '@/lib/member-consent';
import {ensureArticles,refreshLive} from '@/lib/live/registry';
import {worksheetAdultCookie,worksheetHref,worksheetLevel,worksheetSettings,type WorksheetParams} from '@/lib/worksheet';
import {getL} from '@/lib/locale';
import {confirmWorksheetAdult} from '../actions';
import {ClassroomBeta} from './classroom-beta';
import {WorksheetBuilder} from './worksheet-builder';
import './classroom.css';

export async function generateMetadata(){
  const {L}=await getL();
  return {title:L('루프 교육용 베타','Loop for Classrooms (beta)'),description:L('교사와 보호자가 뉴스 읽기, 토론, 근거 글쓰기 활동지를 만들어 인쇄할 수 있어요.','Teachers and parents turn sourced news into printable reading, discussion and evidence-based writing worksheets.')};
}

export default async function ClassroomPage({searchParams}:{searchParams:Promise<WorksheetParams>}){
  const [params,{loc,L}]=await Promise.all([searchParams,getL()]);
  if(params.class||params.lesson)redirect('/classroom');
  const level=worksheetLevel.safeParse(params.level).data??'middle_school';
  const settings=worksheetSettings(params);
  if(params.make!=='1')return <ClassroomBeta level={level} settings={settings} params={params} loc={loc}/>;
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
      <main id="main" className="education-page education-beta" lang={loc}>
        <h1>{L('교사·보호자 이용 확인','Teachers and parents only')}</h1>
        <p>{L('활동지 제작은 교사·보호자용입니다. 완성한 활동지를 인쇄해 학생에게 나눠 주세요.','The worksheet builder is for adults. Print the finished worksheet or save it as a PDF to hand to students.')}</p>
        <form action={confirmWorksheetAdult}>
          <input type="hidden" name="returnTo" value={target}/>
          <label className="education-check"><input type="checkbox" name="adult" required/> {L('저는 성인 교사 또는 보호자입니다.','I am an adult teacher or parent.')}</label>
          <button className="primary">{L('활동지 만들기로 이동','Continue to the builder')}</button>
        </form>
        <Link className="text-link" href="/classroom#sample">{L('예시 활동지 보기','See a sample worksheet')}</Link>
      </main>
    </div>;
  }
  const requested=[...new Set([...settings.edition,...settings.articles])];
  if(requested.length)await ensureArticles(requested);
  else await refreshLive();
  return <WorksheetBuilder level={level} settings={settings} member={user.id} reused={params.reuse==='1'} loc={loc}/>;
}
