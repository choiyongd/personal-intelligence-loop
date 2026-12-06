import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import ts from 'typescript';
import {z} from 'zod';

const migrations=new URL('../supabase/migrations/',import.meta.url);
const verified='11111111-1111-4111-8111-111111111111';
const unverified='22222222-2222-4222-8222-222222222222';
const other='33333333-3333-4333-8333-333333333333';
const version='2026-12-03.v1';
const migrate=async(db,name)=>db.exec(await readFile(new URL(name,migrations),'utf8'));
const result=async(db,sql,values=[])=>Object.values((await db.query(sql,values)).rows[0]??{})[0];
const role=async(db,name,id,work)=>{
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);
  await db.exec(`set role ${name}`);
  try{return await work();}finally{await db.exec('reset role');}
};

async function loadAppModule(path,imports){
  const src=new URL(`../apps/web/src/${path}`,import.meta.url);
  const code=ts.transpileModule(await readFile(src,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const module={exports:{}};
  const require=specifier=>{
    if(!(specifier in imports))throw new Error(`Unexpected import ${specifier}`);
    return imports[specifier];
  };
  new Function('require','module','exports',code)(require,module,module.exports);
  return module.exports;
}

test('email session callback checks confirmed identity and sends the reader to consent before protected content',async()=>{
  const target='/classroom?make=1&level=high_school&article=ai-explainer';
  let confirmed=true,complete=false,seenQuery='';
  const {GET}=await loadAppModule('app/auth/callback/route.ts',{
    'next/server':{NextResponse:{redirect:to=>Response.redirect(to)}},
    'next/headers':{cookies:async()=>({get:()=>({value:target}),set(){},delete(){}})},
    '@/lib/env':{appOrigin:()=> 'https://loop.example'},
    '@/lib/supabase':{supabase:async()=>({auth:{exchangeCodeForSession:async code=>{
      seenQuery=code;return {data:{user:{id:verified,email_confirmed_at:confirmed?'2026-12-03T00:00:00Z':null}},error:null};
    }}})},
    '@/lib/worksheet':{worksheetTarget:raw=>raw,worksheetReturnCookie:'return',worksheetAdultCookie:'adult',worksheetCookieOptions:{}},
    '@/lib/member-consent':{consentState:async()=>({complete}),consentUrl:to=>'/account/consent?next='+encodeURIComponent(to)},
  });
  const callback=()=>GET(new Request('https://loop.example/auth/callback?code=fixture'));
  const next=response=>new URL(response.headers.get('location'));
  const first=next(await callback());
  assert.equal(seenQuery,'fixture');assert.equal(first.pathname,'/account/consent');assert.equal(first.searchParams.get('next'),target);
  complete=true;assert.equal(next(await callback()).pathname,'/classroom');
  confirmed=false;assert.equal(next(await callback()).pathname,'/login');
});

test('opening a reader confirmation link is read-only, and submitting it requires explicit delivery consent',async()=>{
  const origin='https://loop.example',token='fixture_token_abcdefghijklmnopqrstuvwxyz';
  let writes=0;
  const query={select(){return this;},eq(){return this;},async maybeSingle(){
    return {data:{confirm_token_hash:'hash-'+token,confirm_sent_at:new Date().toISOString(),selection:{}}};
  }};
  const {GET,POST}=await loadAppModule('app/api/beta/confirm/route.ts',{
    'next/server':{NextResponse:Response},zod:{z},
    '@/lib/beta-store':{deliveryConfigured:()=>true,hash:t=>'hash-'+t,currentReader:async()=>null,admin:()=>({from:()=>query,rpc:async()=>{writes++;return {data:true};}})},
    '@/lib/beta':{},'@/lib/inbox':{},'@/lib/edition-mail':{},'@/lib/env':{appOrigin:()=>origin},
    '@/lib/newsletter':{newsletterSelectionSchema:{safeParse:()=>({data:{lang:'ko'}})}},
  });
  const link=new URL(`/api/beta/confirm?r=${verified}&t=${token}`,origin);
  const displayed=await GET(Object.assign(new Request(link),{nextUrl:link}));
  assert.match(await displayed.text(),/name="delivery" required/);
  assert.equal(writes,0);
  const send=(extra={})=>POST(new Request(`${origin}/api/beta/confirm`,{method:'POST',headers:{origin:'null','sec-fetch-site':'same-origin'},
    body:new URLSearchParams({reader:verified,token,...extra})}));
  assert.match((await send()).headers.get('location'),/mail=invalid/);assert.equal(writes,0);
  assert.match((await send({delivery:'on'})).headers.get('location'),/mail=confirmed/);assert.equal(writes,1);
});

test('verified membership requires both agreements, blocks unauthorised workspace access and records revocation once',async()=>{
  const db=new PGlite();
  try{
    await db.exec(`create role anon;create role authenticated;create schema auth;
      create table auth.users(id uuid primary key,email_confirmed_at timestamptz,phone text,phone_confirmed_at timestamptz,
        is_anonymous boolean not null default false,deleted_at timestamptz,banned_until timestamptz);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to authenticated;`);
    await db.query('insert into auth.users(id,email_confirmed_at) values($1,now()),($2,null),($3,now())',[verified,unverified,other]);
    await migrate(db,'202610150001_core.sql');
    await migrate(db,'20261203000100_member_consents.sql');
    await migrate(db,'20261203000400_gate_workspace_by_consent.sql');
    const save=(terms,privacy,email,sms,phone)=>db.query('select public.record_member_consents($1,$2,$3,$4,$5,$6)',[version,terms,privacy,email,sms,phone]);
    const read=()=>result(db,'select public.member_consent_state()');
    await role(db,'anon','',()=>assert.rejects(read,error=>error.code==='42501'));
    await role(db,'authenticated',unverified,async()=>{
      assert.equal(await read(),null);
      await assert.rejects(()=>save(true,true,false,false,null),error=>error.code==='42501');
    });
    const phone='+821012345678';
    const workspace=await role(db,'authenticated',verified,async()=>{
      assert.deepEqual(await read(),{});
      await assert.rejects(()=>result(db,"select create_workspace('before')"),error=>error.code==='42501');
      await assert.rejects(()=>save(true,false,true,false,null),error=>error.code==='22023');
      await save(true,true,false,true,phone);
      const state=await read();
      assert.equal(state.email_marketing,false);
      assert.equal(state.sms_phone,phone);
      assert.equal(state.privacy_version,version);
      await save(true,true,false,true,phone);
      await assert.rejects(()=>db.query('select * from private.member_consent_events'),error=>error.code==='42501');
      return result(db,"select create_workspace('after')");
    });
    assert.equal(await result(db,'select sms_verified from private.member_consents where user_id=$1',[verified]),false);
    await role(db,'authenticated',other,async()=>{
      assert.deepEqual(await read(),{});
      assert.equal(await result(db,'select count(*)::int from public.tenants where id=$1',[workspace]),0);
    });
    await role(db,'authenticated',verified,async()=>{
      await save(false,false,false,false,null);
      assert.equal((await read()).sms_phone,null);
      assert.equal(await result(db,'select count(*)::int from public.tenants where id=$1',[workspace]),1);
    });
    const audit=await db.query('select accepted from private.member_consent_events where purpose=$1 order by id',['sms_marketing']);
    assert.deepEqual(audit.rows.map(row=>row.accepted),[true,false]);
    assert.equal(await result(db,'select count(*)::int from private.member_consent_events'),5);
  }finally{await db.close();}
});

test('beta mail can be claimed only once, after the completed draft is explicitly approved',async()=>{
  const db=new PGlite();
  try{
    await db.exec(`create role anon;create role authenticated;
      create table public.live_runs(id bigint generated always as identity,step text,stats jsonb,error text,
        constraint live_runs_step_check check (step in ('collect','plan','write','beta_claim','beta_result')));`);
    await migrate(db,'20261203000200_newsroom_beta_review.sql');
    const put=(step,decision=null)=>db.query('insert into live_runs(step,stats) values($1,$2)',[step,decision?{decision}:null]);
    await assert.rejects(()=>put('beta_review','approved'),error=>error.code==='23514');
    await put('beta_result');
    await put('beta_review','held');
    await assert.rejects(()=>put('beta_mail_claim'),error=>error.code==='23514');
    await put('beta_review','approved');
    await put('beta_mail_claim');
    await assert.rejects(()=>put('beta_mail_claim'),error=>error.code==='23505');
    await assert.rejects(()=>put('beta_review','held'),error=>error.code==='23505');
  }finally{await db.close();}
});

test('usage deduplicates actor-days, keeps a full return window, and is inaccessible to member clients',async()=>{
  const db=new PGlite();
  try{
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;
      create table auth.users(id uuid primary key);create table beta_readers(id uuid primary key);`);
    await db.query('insert into auth.users values($1)',[verified]);
    await db.query('insert into beta_readers values($1),($2)',[unverified,other]);
    await migrate(db,'20261203000300_product_usage.sql');
    await role(db,'service_role','',async()=>{
      const record=(r,m,event)=>db.query('select record_product_usage($1,$2,$3)',[r,m,event]);
      await record(null,verified,'worksheet_generated');await record(null,verified,'worksheet_generated');
      await record(null,verified,'worksheet_print_clicked');
      await db.query(`insert into product_usage_daily(reader_id,event,event_day) values
        ($1,'edition_opened',timezone('Asia/Seoul',now())::date-12),($1,'edition_opened',timezone('Asia/Seoul',now())::date-8),
        ($2,'edition_opened',timezone('Asia/Seoul',now())::date-2)`,[unverified,other]);
      assert.deepEqual(await result(db,'select product_usage_overview()'),{firstOpens:2,returnCohort:1,returned:1,generated:1,reused:0,printClicked:1});
    });
    await role(db,'authenticated',verified,()=>assert.rejects(()=>result(db,'select product_usage_overview()'),error=>error.code==='42501'));
    await db.query('delete from auth.users where id=$1',[verified]);
    assert.equal(await result(db,"select count(*)::int from product_usage_daily where event like 'worksheet_%'"),0);
  }finally{await db.close();}
});

test('reader mail confirmation consumes a valid token once and reader metrics require a separate choice',async()=>{
  const db=new PGlite();
  try{
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;
      create table auth.users(id uuid primary key);
      create table beta_readers(id uuid primary key,email text,email_confirmed_at timestamptz,delivery_enabled boolean not null default false,
        confirm_token_hash text,confirm_sent_at timestamptz,updated_at timestamptz);
      grant select,update on beta_readers to service_role;`);
    await db.query("insert into beta_readers(id,email,confirm_token_hash,confirm_sent_at) values($1,'fixture@example.invalid','fixture',now())",[verified]);
    await migrate(db,'20261203000300_product_usage.sql');
    await migrate(db,'20261203000500_reader_mail_consent.sql');
    const confirm=(token,measurement)=>result(db,'select confirm_reader_delivery($1,$2,$3)',[verified,token,measurement]);
    await role(db,'authenticated',verified,()=>assert.rejects(()=>confirm('fixture',true),error=>error.code==='42501'));
    await role(db,'service_role','',async()=>{
      assert.equal(await confirm('wrong',true),false);
      assert.equal(await confirm('fixture',false),true);
      assert.equal(await confirm('fixture',true),false);
      const record=()=>db.query("select record_product_usage($1,null,'edition_opened')",[verified]);
      const firstOpens=async()=>(await result(db,'select product_usage_overview()')).firstOpens;
      await record();assert.equal(await firstOpens(),0);
      await db.query('select set_reader_measurement($1,true)',[verified]);
      await record();assert.equal(await firstOpens(),1);
      await db.query('select set_reader_measurement($1,false)',[verified]);
      assert.equal(await firstOpens(),0);
      assert.equal(await result(db,'select delivery_enabled from beta_readers where id=$1',[verified]),true);
    });
  }finally{await db.close();}
});
