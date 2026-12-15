import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';
import {PGlite} from '@electric-sql/pglite';

// Load the app's TS modules in memory (relative imports only), so the tests use the real implementation.
const lib=resolve(dirname(fileURLToPath(import.meta.url)),'../apps/web/src/lib');
const req=createRequire(import.meta.url),cache=new Map();
function load(file){
  if(cache.has(file))return cache.get(file).exports;
  const m={exports:{}};cache.set(file,m);
  const out=ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const local=(spec)=>{
    if(!spec.startsWith('.'))return req(spec);
    const base=resolve(dirname(file),spec);
    for(const f of [base+'.ts',base+'/index.ts'])if(existsSync(f))return load(f);
    throw new Error(`cannot load ${spec}`);
  };
  new Function('require','module','exports',out)(local,m,m.exports);
  return m.exports;
}
const {parseFeed}=load(`${lib}/live/rss.ts`);
const {citationProblems}=load(`${lib}/live/check.ts`);
const {feeds}=load(`${lib}/live/feeds.ts`);
const articles=load(`${lib}/articles/index.ts`);
const {defaultSelection}=load(`${lib}/newsletter.ts`);
const {newsletterPhoto}=load(`${lib}/newsletter-design.ts`);
const {renderIssueEmail}=load(`${lib}/issue-email.ts`);
const worksheet=load(`${lib}/worksheet.ts`);
const {buildWorksheetActivities}=load(`${lib}/worksheet-activities.ts`);
const {worksheetProgram,worksheetTiming}=load(`${lib}/worksheet-program.ts`);
const {docsCopyLink,worksheetRtf}=load(`${lib}/worksheet-export.ts`);
const {issueTimelines,timelineView,timelinesForArticle}=load(`${lib}/issue-timelines.ts`);

test('classroom standards correspond to the actual task, discipline, and available sources',()=>{
  const science=articles.localizedArticle('neuroscience-explainer','en');
  const civic=articles.localizedArticle('international-explainer','en');
  const program=(article,selected,genre='explain')=>worksheetProgram(article,'middle_school',selected,genre,'prototype','en');
  assert.deepEqual(program(science,['summary']).standards,[]);
  assert.deepEqual(program(science,['media','writing']).standards.map(tag=>tag.code),['RI.7.1','SEP 8 · 6–8','W.7.2']);
  assert.deepEqual(program(civic,['media','writing'],'proposal').standards.map(tag=>tag.code),['RI.7.1','D3.2.6-8','W.7.1']);
  assert.deepEqual(program({...science,sources:science.sources.slice(0,1)},['media']).standards.map(tag=>tag.code),['RI.7.1']);
  const assessment=program(science,['quiz','creative']);
  assert.equal(assessment.objective.choices.filter(choice=>choice===assessment.objective.answer).length,1);
  assert.match(assessment.objective.explanation,/source \d/);
  assert.equal(assessment.exemplar.publisher,science.sources[assessment.exemplar.source-1].publisher);
  assert.match(assessment.creative.steps.at(-1),/revise/i);
  for(const duration of ['15','45']){
    for(const selected of [['summary'],['media','writing','reflection','creative']]){
      const steps=worksheetTiming(selected,duration);
      assert.equal(steps.reduce((sum,step)=>sum+step.minutes,0),Number(duration));
      assert.ok(steps.every(step=>step.minutes>0));
    }
  }
});

test('student sharing only serializes allowed settings and editable exports preserve international text',()=>{
  const route=worksheet.studentWorksheetHref('high_school',['international-explainer','../private'],{
    activity:['media','creative','invalid'],genre:'proposal',project:'audio',sheetLang:'en',focus:'international-explainer:1',
    edition:'private-edition',copy:'teacher',answers:'1',minutes:'15',student:'name',ref:'tracking-id',
  });
  const {pathname,searchParams}=new URL(route,'https://loop.invalid');
  assert.equal(pathname,'/classroom/handout');
  assert.deepEqual(Object.fromEntries(searchParams),{level:'high_school',article:'international-explainer',sheetLang:'en',generate:'1',
    genre:'proposal',project:'audio',focus:'international-explainer:1',activity:'creative'});
  assert.deepEqual(searchParams.getAll('activity'),['media','creative']);
  const id='schoolDocument_123';
  assert.equal(docsCopyLink(`https://docs.google.com/document/d/${id}/edit?usp=sharing#heading`),`https://docs.google.com/document/d/${id}/copy`);
  for(const url of [`http://docs.google.com/document/d/${id}/edit`,`https://docs.google.com.example.com/document/d/${id}/edit`,
    `https://user@docs.google.com/document/d/${id}/edit`,`https://docs.google.com/spreadsheets/d/${id}/edit`]){
    assert.equal(docsCopyLink(url),null);
  }
  const rtf=worksheetRtf('한 {text}\\\nhttps://example.org/source','ko');
  assert.ok(rtf.includes('\\u-10916? \\{text\\}\\\\'));
  assert.ok(rtf.includes('\\par\nhttps://example.org/source'));
});

test('issue follow-ups require a curated anchor or an exact original document and hide future milestones',()=>{
  const [issue]=issueTimelines;
  const [first]=issue.updates;
  assert.equal(timelinesForArticle({id:issue.anchor,sources:[]})[0].id,issue.id);
  assert.equal(timelinesForArticle({id:'new-edition',sources:[{url:first.source.url+'?utm_source=test#lead'}]})[0].id,issue.id);
  assert.deepEqual(timelinesForArticle({id:'new-edition',sources:[{url:first.source.url+'-similar'}]}),[]);
  assert.equal(timelineView(issue,'en','2025-01-01').updates.length,1);
  assert.equal(timelineView(issue,'ko','2026-12-03').updates.at(-1).id,'omnibus-adopted');
});

test('strict newsletter preview does not silently substitute another country or type',()=>{
  const selection={...defaultSelection,industries:['sports'],subtopics:['mega-events'],scope:'country',countries:['BR'],contentTypes:['research']};
  assert.deepEqual(articles.matchingStories(selection),[]);
  assert.deepEqual(articles.pickEdition(selection,10,0),[]);
  assert.ok(articles.matchingStories({...selection,countries:['US'],contentTypes:['news']}).some(story=>story.id==='mega-events-explainer'));
});

test('worksheets retain issue and activity choices and cite verified quiz answers',()=>{
  const ai=articles.articleById('ai-explainer');
  const space=articles.articleById('space-explainer');
  const path=worksheet.worksheetHref('middle_school',[ai.id,space.id],[ai.id,space.id],{
    generate:'1',focus:space.id+':0',genre:'proposal',activity:['quiz','writing'],answers:'1',
  });
  assert.equal(worksheet.worksheetTarget(path),path);
  assert.equal(worksheet.worksheetTarget('https://example.invalid'+path),null);
  const activities=buildWorksheetActivities([ai,space],'middle_school','proposal',space.id+':0');
  assert.equal(activities.writing.focus.articleId,space.id);
  assert.ok(activities.writing.outline.some(line=>line.includes('제안')));
  for(const story of activities.stories){
    assert.ok(story.summary&&story.reflections.length&&story.quiz.length);
    for(const quiz of story.quiz)assert.ok(quiz.answer&&story.sources.some(source=>source.url===quiz.source.url));
  }
});

test('the production migration prevents a second paid beta invocation and stops Loop schedules',async()=>{
  const postgres=new PGlite();
  try{
    await postgres.exec(`create table public.live_runs(step text check(step in ('collect','plan','write')));
      create schema cron;
      create table cron.job(jobid bigint,active boolean,jobname text);
      insert into cron.job values(1,true,'loop-newsroom-daily'),(2,true,'loop-newsroom-retry'),(3,true,'loop-newsletter-dispatch'),(4,true,'another-job');
      create function cron.alter_job(job_id bigint, active boolean) returns void language sql as
        $$ update cron.job set active=$2 where jobid=$1 $$;`);
    const migration=new URL('../supabase/migrations/20261201000500_newsroom_beta_single_call.sql',import.meta.url);
    await postgres.exec(readFileSync(migration,'utf8'));
    const states=await postgres.query('select active from cron.job order by jobid');
    assert.deepEqual(states.rows.map(row=>row.active),[false,false,false,true]);
    const claim="insert into public.live_runs(step) values ('beta_claim')";
    await postgres.exec(claim);
    await assert.rejects(()=>postgres.exec(claim),error=>error.code==='23505');
    await postgres.exec("insert into public.live_runs(step) values ('beta_result')");
  }finally{await postgres.close();}
});

test('the email follows the chosen edition design and credits a photo for the lead article',()=>{
  const ai=articles.articleById('ai-explainer');
  const wafer=articles.articleById('semiconductor-explainer');
  const input={articles:[ai,wafer],origin:'https://example.test',dateLabel:'11월 24일',readerName:'테스트',
    unsubscribeUrl:'https://example.test/unsubscribe',archiveUrl:'https://example.test/archive'};
  const render=theme=>renderIssueEmail({...input,selection:{...defaultSelection,theme}});
  const photo=newsletterPhoto('magazine',ai.id);
  assert.notEqual(photo.src,newsletterPhoto('magazine',wafer.id).src);
  assert.equal(newsletterPhoto('night',ai.id).src,photo.src,'article keeps its own photo when the theme changes');
  assert.equal(newsletterPhoto('night','unreviewed-story'),undefined);
  const night=render('night');
  assert.match(night.html,/bgcolor="#10151d"/);
  assert.ok(night.html.includes(photo.src)&&night.html.includes(photo.source));
  assert.ok(night.html.includes(photo.credit)&&night.html.includes(photo.licenseUrl));
  assert.ok(night.html.includes(input.unsubscribeUrl)&&night.text.includes(input.unsubscribeUrl));
  assert.doesNotMatch(render('minimal').html,/<img\b/);
  assert.match(render('bento').html,/bgcolor="#eee8f5"/);
});

test('reads RSS items with CDATA, entities and dates',()=>{
  const xml=`<rss><channel><title>x</title><item><title><![CDATA[Fed &amp; rates: decision]]></title><link>https://www.federalreserve.gov/newsevents/pressreleases/monetary20261029a.htm</link>
    <description>&lt;p&gt;The Committee decided&#8230;&lt;/p&gt;</description><pubDate>Thu, 29 Oct 2026 18:00:00 GMT</pubDate></item></channel></rss>`;
  assert.deepEqual(parseFeed(xml),[{title:'Fed & rates: decision',url:'https://www.federalreserve.gov/newsevents/pressreleases/monetary20261029a.htm',summary:'The Committee decided…',publishedAt:'2026-10-29T18:00:00.000Z'}]);
});
test('reads Atom entries and picks the alternate link',()=>{
  const xml=`<feed><entry><title>UK announces grid plan</title><link rel="self" href="https://www.gov.uk/api/x"/><link rel="alternate" type="text/html" href="https://www.gov.uk/government/news/grid"/>
    <updated>2026-10-31T10:06:11+00:00</updated><summary type="html">Plan &lt;b&gt;today&lt;/b&gt;</summary></entry></feed>`;
  const [e]=parseFeed(xml);
  assert.equal(e.url,'https://www.gov.uk/government/news/grid');
  assert.equal(e.summary,'Plan today');
  assert.equal(e.publishedAt,'2026-10-31T10:06:11.000Z');
});
test('every approved feed is https, has a licence link and known fields',()=>{
  const fields=new Set(load(`${lib}/newsletter.ts`).industries.map(i=>i.id));
  assert.equal(new Set(feeds.map(f=>f.id)).size,feeds.length);
  for(const f of feeds){
    assert.equal(new URL(f.url).protocol,'https:');assert.ok(f.hosts.includes(new URL(f.url).hostname),f.id);
    assert.ok(f.license&&new URL(f.licenseUrl).protocol==='https:',f.id);
    assert.ok(f.fields.length&&f.fields.every(x=>fields.has(x)),f.id);
  }
});
test('rejects uncited paragraphs and citations past the source list',()=>{
  const ok={pages:[{paragraphs:['A [1].','B [2].']}],deep_dive:{paragraphs:['C [1][2].']},key_facts:[{source:2}]};
  assert.deepEqual(citationProblems(ok,2),[]);
  assert.equal(citationProblems({...ok,pages:[{paragraphs:['no cite']}]},2).length,1);
  assert.equal(citationProblems({...ok,deep_dive:{paragraphs:['C [3].']}},2).length,1);
  assert.deepEqual(citationProblems({...ok,key_facts:[{source:0}]},2),['bad-fact-ref']);
});

const base=articles.allArticles.find(a=>a.industry==='finance');
const live=(id,asOf,extra={})=>({...base,id,asOf,type:'news',regions:['US'],live:{model:'m',writtenAt:`${asOf}T05:00:00Z`},...extra});
test('editions lead with live stories from their own date window and keep explainers',()=>{
  const s={...defaultSelection,industries:['finance'],subtopics:[],scope:'global',cadence:'daily'};
  articles.setLiveArticles([live('n-261101-aaaa','2026-11-01'),live('n-261030-bbbb','2026-10-30'),live('n-261027-cccc','2026-10-27'),live('n-261101-dddd','2026-11-01',{industry:'health',topic:'medicine'})]);
  const seed=articles.editionSeed('2026-11-01',0);
  const ids=articles.pickEdition(s,15,seed);
  assert.deepEqual(ids.slice(0,2),['n-261101-aaaa','n-261030-bbbb']);
  assert.deepEqual(articles.editionStories(s,ids).slice(0,2).map(story=>story.id),ids.slice(0,2));
  assert.ok(articles.hotFor(s,ids).length>0);
  assert.ok(!ids.includes('n-261027-cccc'),'older than the daily window');
  assert.ok(!ids.includes('n-261101-dddd'),'outside the chosen fields');
  assert.ok(ids.some(id=>!id.startsWith('n-')),'explainers stay in the edition');
  assert.equal(ids.length,new Set(ids).size);
  // A past edition never shows stories written after its date.
  assert.ok(!articles.pickEdition(s,15,articles.editionSeed('2026-10-29',0)).some(id=>id==='n-261101-aaaa'||id==='n-261030-bbbb'));
  // Weekly readers get the past week.
  assert.ok(articles.pickEdition({...s,cadence:'weekly'},15,seed).includes('n-261027-cccc'));
  assert.equal(articles.articleById('n-261030-bbbb').asOf,'2026-10-30');
  assert.match(articles.articleStory(articles.articleById('n-261101-aaaa'),'practitioner').source,/AI 작성/);
  // English editions only carry translated stories, so Korean live stories stay out of them.
  assert.ok(!articles.pickEdition({...s,lang:'en'},15,seed).some(id=>id.startsWith('n-')));
  articles.setLiveArticles([]);
});
test('without live stories an edition is unchanged',()=>{
  const s={...defaultSelection,industries:['finance','technology'],subtopics:[],scope:'global',cadence:'daily'};
  articles.setLiveArticles([]);
  const a=articles.pickEdition(s,15,articles.editionSeed('2026-11-01',1));
  assert.ok(a.length>=10);assert.ok(a.every(id=>!id.startsWith('n-')));
});

test('personal editorial stories use the saved topics and retain original evidence',()=>{
  const selection={...defaultSelection,industries:['education','policy','technology','science'],
    subtopics:['software','robotics','space','biology','physics','edtech','higher-ed','k12','society','migration'],
    scope:'global',contentTypes:['article','research','news'],level:'expert'};
  const stories=articles.personalEditorialStories(selection);
  assert.equal(stories.length,10);
  assert.equal(new Set(stories.map(story=>story.id)).size,stories.length);
  for(const story of stories){
    assert.ok(selection.industries.includes(story.industry));
    assert.ok(story.topics.every(topic=>selection.subtopics.includes(topic)));
    assert.equal(story.href,`/article/${story.id}?level=expert`);
    assert.ok(story.evidence.some(source=>new URL(source.url).protocol==='https:'));
    assert.equal(story.hot,undefined);
  }
});

test('personal editorial stories respect narrow countries and content types',()=>{
  const selection={...defaultSelection,industries:['education'],subtopics:['k12'],scope:'kr',contentTypes:['news']};
  assert.deepEqual(articles.personalEditorialStories(selection).map(story=>story.id),['k12-explainer']);
  assert.deepEqual(articles.personalEditorialStories({...selection,scope:'country',countries:['US']}),[]);
  assert.deepEqual(articles.personalEditorialStories({...selection,contentTypes:['research']}),[]);
});

const {callUsage,addUsage}=load(`${lib}/live/cost.ts`);
const {isNotice,capPerFeed,thinMaterial}=load(`${lib}/live/quality.ts`);

test('call cost follows the model price, counting cache reads and writes',()=>{
  const u=callUsage('claude-opus-5-5',{input_tokens:10_000,output_tokens:4_000,cache_read_input_tokens:1_000,cache_creation_input_tokens:0});
  // (10,000 + 1,000 x 0.1) x $4/M + 4,000 x $20/M
  assert.equal(u.usd,0.1204);
  assert.equal(callUsage('claude-sonnet-5-5',{input_tokens:1_000_000,output_tokens:0}).usd,2);
  assert.equal(callUsage('unknown-model',{input_tokens:5,output_tokens:5}).usd,null);
  const sum=addUsage([u,callUsage('claude-sonnet-5-5',{input_tokens:1_000_000,output_tokens:0})]);
  assert.equal(sum.calls,2);assert.equal(sum.usd,2.1204);
});

test('notices, schedules and housekeeping never reach the editor',()=>{
  for(const t of ['Media Advisory: Secretary to Host Roundtable','Chair Powell to speak at conference','FDA Webinar on new guidance','2026년 11월 셋째 주 장관 주요 일정','공무원 채용 공고','인사 발령'])assert.ok(isNotice(t),t);
  for(const t of ['Federal Reserve issues FOMC statement','FDA approves first gene therapy for sickle cell','소비자물가 2.1% 상승'])assert.ok(!isNotice(t),t);
});

test('one feed cannot fill the list, and headline-only stories are dropped',()=>{
  const items=[...Array(40)].map((_,i)=>({feed_id:i<35?'arxiv-ai':'fed',i}));
  const kept=capPerFeed(items,25);
  assert.equal(kept.filter(i=>i.feed_id==='arxiv-ai').length,25);
  assert.equal(kept.filter(i=>i.feed_id==='fed').length,5);
  assert.ok(thinMaterial([{title:'t',material:'(설명 없음, 제목만 있음)'}]));
  assert.ok(!thinMaterial([{title:'t',material:'가'.repeat(500)}]));
});
