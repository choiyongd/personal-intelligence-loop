import Link from 'next/link';
import {notFound} from 'next/navigation';
import {PublicNav} from '@/components/public-nav';
import {issueTimelines,timelineView} from '@/lib/issue-timelines';
import {getL} from '@/lib/locale';
import {ReadStatus} from './read-status';

export default async function IssueUpdatePage({params}:{params:Promise<{id:string}>}){
  const [{id},{loc,L}]=await Promise.all([params,getL()]);
  const issue=issueTimelines.find(entry=>entry.id===id);
  if(!issue)notFound();
  const view=timelineView(issue,loc),latest=view.updates.at(-1),previous=view.updates.at(-2);
  return <div className="site-page"><PublicNav/><main className="policy-page" id="main">
    <p className="eyebrow">{L('이슈 따라가기','Issue follow-up')}</p><h1>{view.title}</h1>
    <Link href={`/article/${issue.anchor}`}>{L('관련 기사 읽기 →','Read the related story →')}</Link>
    {latest&&previous&&<section className="panel"><h2>{L('직전 내용과 달라진 점','What changed since the last milestone')}</h2>
      <dl><dt>{L('이전','Before')} · <time dateTime={previous.date}>{previous.date}</time></dt><dd>{previous.change}</dd>
      <dt>{L('지금까지 확인된 변화','Latest documented change')} · <time dateTime={latest.date}>{latest.date}</time></dt><dd>{latest.change}</dd></dl>
    </section>}
    <ReadStatus id={id} milestones={view.updates.map(entry=>entry.id)} lang={loc}/>
    <section><h2>{L('변화 기록','Timeline')}</h2><ol>{view.updates.map(update=><li key={update.id}>
      <p><time dateTime={update.date}>{update.date}</time>{update.stage==='baseline'?L(' · 최초 기준',' · Baseline'):update.stage==='decision'?L(' · 승인 발표',' · Approval announcement'):L(' · 공식 문서',' · Official document')}</p>
      <h3>{update.title}</h3><p>{update.change}</p><a href={update.source.url} rel="noopener noreferrer" target="_blank">{update.source.label} ↗</a>
    </li>)}</ol></section>
    <section><h2>{L('다음에 볼 것','What to watch next')}</h2><p>{view.watch}</p></section>
  </main></div>;
}
