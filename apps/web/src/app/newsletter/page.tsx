import Link from 'next/link';
import {PublicNav} from '@/components/public-nav';
import {NewsletterPaper} from '@/components/newsletter-paper';
import {WorksheetLink} from '@/components/worksheet-link';
import {ThemeLinks} from '@/components/theme-picker';
import {hotFor,localize,matchingStories} from '@/lib/articles';
import {inLocale,selectionFromQuery,selectionQuery,regionLabel,industryLabel,levelLabel,plans} from '@/lib/newsletter';
import {refreshLive} from '@/lib/live/registry';
import {BetaBanner} from '@/components/beta-banner';
import {getL} from '@/lib/locale';

export default async function Newsletter({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  await refreshLive();
  const {loc,L}=await getL();
  const selection=inLocale(selectionFromQuery(await searchParams,loc),loc),stories=matchingStories(selection).slice(0,plans.free.stories);
  const fresh=stories.filter(story=>story.id.startsWith('n-')).length;
  const world=hotFor(selection).filter(item=>!stories.some(story=>story.id===item.id));
  const broader=[
    selection.scope!=='global'?{label:L('지역을 전 세계로 넓히기','Search worldwide'),selection:{...selection,scope:'global' as const}}:null,
    selection.contentTypes.length<3?{label:L('기사·연구·소식 모두 보기','Include all material types'),selection:{...selection,contentTypes:['article','research','news'] as typeof selection.contentTypes}}:null,
    selection.subtopics.length?{label:L('선택한 분야의 모든 주제 보기','Include all topics in selected fields'),selection:{...selection,subtopics:[]}}:null,
  ].filter(item=>item!==null);
  return <div className="site-page"><PublicNav active="demo"/><main id="main" className="newsletter-view"><header className="newsletter-view-heading"><div><p className="eyebrow">YOUR VERY OWN EDITION</p><h1>{L('이제, 당신의 시선으로.','Now, through your own eyes.')}</h1><p>{loc==='en'?`An edition built from ${industryLabel(selection,loc)} · ${regionLabel(selection,loc)} · ${levelLabel(selection.level,loc)} level.`:`${industryLabel(selection)} · ${regionLabel(selection)} · ${levelLabel(selection.level)} 수준으로 구성한 지면입니다.`}</p></div><div className="heading-actions"><Link className="button secondary" href={`/customize?${selectionQuery(selection)}`}>{L('관심사 수정 ↗','Edit interests ↗')}</Link><Link className="button primary" href="/login#beta">{L('베타로 저장하기 ↗','Save it with the beta ↗')}</Link></div></header>
    <BetaBanner loc={loc} hasLatest={fresh>0}/>
    <div className="paper-tools newsletter-theme-tools"><ThemeLinks current={selection.theme} loc={loc} hrefFor={theme=>`/newsletter?${selectionQuery({...selection,theme})}`}/></div>
    {stories.length>0?<><p className="muted">{L(`내 조건과 일치 · 최신 소식 ${fresh}편 · 배경 해설 ${stories.length-fresh}편`,`Matches your choices · ${fresh} recent · ${stories.length-fresh} background`)}</p>
      <div className="paper-tools"><WorksheetLink articleIds={stories.map(story=>story.id)} loc={loc}/></div>
      <NewsletterPaper selection={selection} stories={stories} editorial/></>:<section className="panel" aria-label={L('조건에 맞는 기사 없음','No exact matches')}>
      <h2>{L('고른 조건과 일치하는 자료가 아직 없어요','There are no exact matches yet')}</h2>
      <p>{L('분야·주제·지역·자료 유형을 모두 충족하는 자료가 아직 없습니다. 기준 하나를 넓혀 관련 자료를 찾아볼 수 있어요.','No available material matches every choice. Broaden one filter to look for related reading.')}</p>
      <ul>{broader.map(item=><li key={item.label}><Link href={`/newsletter?${selectionQuery(item.selection)}`}>{item.label} →</Link></li>)}</ul>
    </section>}
    {world.length>0&&<section className="panel" aria-label={L('세계의 화제','Global stories')}>
      <h2>{L('세계의 화제','Global stories')}</h2><p>{L('내 관심사와 별도로 선정한 국제 읽을거리입니다.','Global reading selected separately from your interests.')}</p>
      <ul>{world.map(item=><li key={item.id}><p>{L(`세계의 화제 ${item.rank}위`,`Global story ${item.rank}`)} · <Link href={`/article/${item.id}?level=${selection.level}`}>{localize(item.article,loc).title}</Link></p></li>)}</ul>
    </section>}
  </main><footer className="site-footer"><span>loop.</span><span>{L('선택한 관심사가 새로운 읽기로.','Your interests, turned into new reading.')}</span></footer></div>;
}
