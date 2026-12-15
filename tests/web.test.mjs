// Run against `npm run start` or `npm run dev`; no Supabase credentials required.
import {test} from 'node:test';
import assert from 'node:assert/strict';
const origin=process.env.PIL_WEB_ORIGIN||'http://127.0.0.1:3000';
test('public preview renders clearly labeled editorial content without credentials',async()=>{
  const response=await fetch(`${origin}/demo`);assert.equal(response.status,200);
  assert.match(await response.text(),/실시간 뉴스가 아니라/);
  assert.equal(response.headers.get('x-content-type-options'),'nosniff');
  assert.equal(response.headers.get('x-frame-options'),'DENY');
});
test('private routes cannot be accessed without authentication or configuration',async()=>{
  for(const route of ['/feed','/saved','/settings','/operations','/publish']){
    const response=await fetch(`${origin}${route}`,{redirect:'manual'});
    assert.equal(response.status,307);assert.match(response.headers.get('location'),/^\/login/);
  }
});
test('login provides labeled password fields and server-side actions',async()=>{
  const response=await fetch(`${origin}/login`);assert.equal(response.status,200);
  const html=await response.text();assert.match(html,/autoComplete="current-password"/i);
  assert.match(html,/type="email"/);assert.match(html,/minLength="10"/i);
});
test('personalization wizard and newsletter retain selected country in the edition',async()=>{
  const builder=await fetch(`${origin}/customize`);assert.equal(builder.status,200);
  assert.match(await builder.text(),/어떤 세상이/);
  const paper=await fetch(`${origin}/newsletter?industry=technology&topics=ai&scope=country&country=JP&types=research&name=Japan%20Research&cadence=weekly`);
  const html=await paper.text();assert.equal(paper.status,200);
  assert.match(html,/일본/);assert.match(html,/고른 조건과 일치하는 자료가 아직 없어요/);
  assert.match(html,/자료 유형을 모두 충족/);assert.doesNotMatch(html,/href="\/article\/ai-explainer\?level=practitioner"/);
  const world=await (await fetch(`${origin}/newsletter?industries=design&topics=culture&scope=global&types=article&name=W`)).text();
  assert.equal((world.match(/세계의 화제 \d위/g)||[]).length>=2,true);assert.match(world,/culture-explainer/);
});

test('issue page links the earlier and current milestones to their primary sources',async()=>{
  const response=await fetch(`${origin}/updates/eu-ai-act`);
  assert.equal(response.status,200);
  const html=await response.text();
  for(const text of ['직전 내용과 달라진 점','여기까지 읽음','2027년 12월 2일','https://eur-lex.europa.eu/eli/reg/2026/1744/oj']){
    assert.ok(html.includes(text),text);
  }
  assert.equal((await fetch(`${origin}/updates/unknown-event`)).status,404);
});
test('beta entry needs no account and the explainer cites its sources',async()=>{
  const login=await (await fetch(`${origin}/login`)).text();
  assert.match(login,/베타로 바로 시작/);
  assert.equal((await fetch(`${origin}/my`,{redirect:'manual'})).status,307);
  const article=await fetch(`${origin}/article/ai-explainer?level=expert`);assert.equal(article.status,200);
  const html=await article.text();
  assert.match(html,/참고한 자료/);assert.match(html,/id="source-1"/);assert.match(html,/심화/);
  assert.equal((await fetch(`${origin}/article/no-such-piece`)).status,404);
});
test('the same newsletter works across four layouts and its photo follows the lead story',async()=>{
  const path=`${origin}/newsletter?industries=technology&topics=ai&scope=kr`;
  for(const theme of ['magazine','minimal','bento','night']){
    const response=await fetch(`${path}&theme=${theme}`);
    const html=await response.text();
    assert.equal(response.status,200);
    assert.ok(html.includes(`theme-${theme}`));
    assert.match(html,/href="\/article\/ai-explainer\?level=practitioner"/);
    assert.match(html,/근거 출처 \d+개 보기/);
    const photo=/<img[^>]+src="https:\/\/thumb\.wikimedia\.org\/[^"]+"/.test(html);
    assert.equal(photo,theme!=='minimal');
    if(photo)assert.match(html,/Profpcde/);
  }
});

test('the education beta offers printable examples and keeps production tools adult-only',async()=>{
  const home=await fetch(`${origin}/classroom`,{redirect:'manual'});
  assert.equal(home.status,200);
  assert.match(await home.text(),/루프 교육용 · 베타/);
  for(const [level,label,range] of [['upper_elementary','초등 고학년','100~250'],['middle_school','중학생','250~500'],['high_school','고등학생','500~900']]){
    const sample=await fetch(`${origin}/classroom?sample=1&level=${level}`);
    assert.equal(sample.status,200);
    const html=await sample.text();
    assert.match(html,new RegExp(`${label} 읽기 자료`));
    assert.ok(html.replace(/<!--[^]*?-->/g,'').includes(range));
    assert.match(html,/근거 출처/);
    assert.match(html,/인쇄 \/ PDF 저장/);
    assert.match(html,/내 생각 쓰기/);
    assert.doesNotMatch(html,/id="sample-draft"/);
  }
  const privateClass=await fetch(`${origin}/classroom?class=22222222-2222-4222-8222-222222222222`,{redirect:'manual'});
  assert.equal(privateClass.status,307);
  assert.equal(privateClass.headers.get('location'),'/classroom');
  const make=await fetch(`${origin}/classroom?make=1&level=high_school&article=ai-explainer`,{redirect:'manual'});
  assert.equal(make.status,307);
  assert.match(make.headers.get('location'),/^\/login\?next=classroom&level=high_school&article=ai-explainer/);
  const login=await fetch(`${origin}${make.headers.get('location')}`);
  const loginHtml=await login.text();
  assert.match(loginHtml,/교사·보호자 로그인/);
  assert.match(loginHtml,/name="adult"/);
  assert.match(loginHtml,/name="returnTo" value="\/classroom\?make=1/);
  assert.equal((await fetch(`${origin}/api/v1/education/join`,{method:'POST'})).status,410);
  const quiz=await (await fetch(`${origin}/classroom?sample=1&generate=1&activity=quiz`)).text();
  assert.match(quiz,/aria-label="시사 상식 퀴즈"/);
  assert.doesNotMatch(quiz,/aria-label="글쓰기 과제"/);
  assert.equal((await fetch(`${origin}/api/live?step=beta`,{method:'POST'})).status,401);
});

test('shared handouts are public, sourced and independent of account and answer-key settings',async()=>{
  const path='/classroom/handout?article=neuroscience-explainer&sheetLang=en&level=middle_school&activity=media&activity=creative&activity=quiz&project=prototype';
  const response=await fetch(origin+path+'&copy=teacher&answers=1&ref=abcdef0123&edition=private-item');
  assert.equal(response.status,200);
  assert.equal(response.headers.get('referrer-policy'),'no-referrer');
  assert.equal(response.headers.get('set-cookie'),null);
  const html=await response.text();
  assert.match(html,/name="robots" content="noindex, nofollow"/);
  for(const text of ['Student reading handout','Reading passage','Source and evidence check','Solution prototype','SEP 8','RI.7.1','Multiple choice','Read aloud','Text size','data-handout-source']){
    assert.ok(html.includes(text),text);
  }
  assert.doesNotMatch(html,/Teacher answer key|Scoring rubric|<textarea|<form|\/article\/neuroscience-explainer/);
  for(const route of ['/classroom/handout?article=private-item&activity=summary','/classroom/handout?article=ai-explainer&sheetLang=en&activity=summary']){
    assert.equal((await fetch(origin+route)).status,404);
  }
  assert.equal((await fetch(origin+'/classroom/handout',{method:'POST'})).status,404);
});

test('classroom publishes its editorial and accessibility policies in English',async()=>{
  for(const [route,title] of [['editorial','How we present perspectives'],['accessibility','Accessibility Conformance Report']]){
    const response=await fetch(`${origin}/classroom/${route}?lang=en`);
    assert.equal(response.status,200);
    assert.ok((await response.text()).includes(title));
  }
});
