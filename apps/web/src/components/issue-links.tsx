import Link from 'next/link';
import {timelinesForArticle,timelineView} from '@/lib/issue-timelines';
import {lx,type Locale} from '@/lib/i18n';

export function IssueLinks({articles,loc,className='panel'}:{articles:readonly {id:string;sources:readonly {url:string}[]}[];loc:Locale;className?:string}){
  const L=lx(loc);
  const distinct=new Map(articles.flatMap(timelinesForArticle).map(issue=>[issue.id,issue]));
  const updates=[...distinct.values()].map(issue=>timelineView(issue,loc)).filter(issue=>issue.updates.length>1);
  if(!updates.length)return null;
  return <section className={className} aria-label={L('같은 이슈의 후속 변화','What changed in this issue')}>
    <h2>{L('같은 이슈의 후속 변화','What changed in this issue')}</h2>
    <ul>{updates.map(issue=>{
      const latest=issue.updates.at(-1)!;
      return <li key={issue.id}><Link href={`/updates/${issue.id}`}>{issue.title} →</Link><p><time dateTime={latest.date}>{latest.date}</time> · {latest.title}</p></li>;
    })}</ul>
  </section>;
}
