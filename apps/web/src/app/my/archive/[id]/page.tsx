import Link from 'next/link';
import {notFound,redirect} from 'next/navigation';
import {PublicNav} from '@/components/public-nav';
import {NewsletterPaper} from '@/components/newsletter-paper';
import {WorksheetLink} from '@/components/worksheet-link';
import {betaReader} from '@/lib/beta';
import {currentReader,deliveryConfigured,getIssue} from '@/lib/beta-store';
import {editionStories} from '@/lib/articles';
import {getL} from '@/lib/locale';
import {ensureArticles} from '@/lib/live/registry';
import {EditionOpenSignal} from '@/components/usage-signal';

export default async function ArchivedIssue({params}:{params:Promise<{id:string}>}){
  if(!(await betaReader()))redirect('/login#beta');
  const reader=deliveryConfigured()?await currentReader():null;
  const issue=reader?await getIssue(reader.id,(await params).id):null;
  if(!issue)notFound();
  await ensureArticles(issue.article_ids);
  // The issue keeps the article ids and selection it was made with, so it reads the same later.
  const stories=editionStories(issue.selectionParsed,issue.article_ids),{L}=await getL();
  return <div className="site-page"><PublicNav active="my"/><main id="main" className="newsletter-view"><header className="newsletter-view-heading"><div><p className="eyebrow">ARCHIVED ISSUE · {issue.issue_date.replaceAll('-','.')}</p><h1>{issue.title}</h1><p>{issue.kind==='scheduled'?L('정기 호','Scheduled issue'):L('직접 보관한 호','Saved issue')} · {stories.length}{L('편',' stories')}</p></div><Link className="button secondary" href="/my/archive">{L('지난 호 목록','Past issues')}</Link></header>
    <div className="paper-tools"><WorksheetLink articleIds={issue.article_ids} loc={issue.selectionParsed.lang}/></div>
    {stories.length>0&&<EditionOpenSignal edition={issue.id}/>}
    <NewsletterPaper selection={issue.selectionParsed} stories={stories} editorial issuedAt={`${issue.issue_date}T09:00:00+09:00`}/></main><footer className="site-footer"><span>loop.</span><span>{L('읽은 만큼 쌓입니다.','What you read adds up.')}</span></footer></div>;
}
