import type {Locale} from './i18n';

type Copy={ko:string;en:string};
type Update={id:string;date:string;stage:'baseline'|'decision'|'publication';title:Copy;change:Copy;source:{label:string;url:string}};
export type IssueTimeline={id:string;anchor:string;title:Copy;watch:Copy;updates:Update[]};

// Each entry is a distinct published milestone. New entries require a dated primary source.
export const issueTimelines:IssueTimeline[]=[
  {id:'eu-ai-act',anchor:'ai-explainer',title:{ko:'EU AI법 고위험 규정 적용 일정',en:'When EU AI Act high-risk rules apply'},
    watch:{ko:'다음 확인 사항은 EU 집행위원회의 업종별 안내와 적용 표준입니다. 아래 날짜는 이미 발표된 변경 내용입니다.',en:'Watch for European Commission guidance by sector and the applicable standards. The timeline records changes already published.'},
    updates:[
      {id:'act-in-force',date:'2024-08-01',stage:'baseline',title:{ko:'EU AI법 발효',en:'The EU AI Act entered into force'},
        change:{ko:'위험 수준에 따라 의무를 달리하는 규정이 발효됐습니다. 최초 법문은 일부 예외를 두고 2026년 8월 2일을 일반 적용일로 정했습니다.',en:'The risk-based framework took effect. The original text set 2 August 2026 as the general application date, with exceptions.'},
        source:{label:'European Commission',url:'https://commission.europa.eu/news-and-media/news/ai-act-enters-force-2024-08-01_en'}},
      {id:'council-approval',date:'2026-06-30',stage:'decision',title:{ko:'EU 이사회가 일정 조정안을 최종 승인',en:'The Council gave final approval to the revised timetable'},
        change:{ko:'이사회 발표는 고위험 AI의 적용을 일괄적으로 시작하는 대신, 독립형 시스템과 제품에 탑재된 시스템의 적용 시점을 다르게 잡았다고 설명했습니다.',en:'The Council announcement described two application dates for high-risk AI, distinguishing standalone systems from systems embedded in products.'},
        source:{label:'Council of the European Union · EEAS',url:'https://www.eeas.europa.eu/delegations/chile/artificial-intelligence-council-gives-final-green-light-simplify-and-streamline-rules_en'}},
      {id:'omnibus-adopted',date:'2026-07-08',stage:'publication',title:{ko:'개정 규정에 두 적용일이 명시됨',en:'The amendment set two application dates'},
        change:{ko:'개정 규정은 부속서 III의 고위험 AI 관련 의무 적용일을 2027년 12월 2일로, 부속서 I 관련 고위험 AI의 해당 적용일을 2028년 8월 2일로 정했습니다.',en:'The amendment moved the relevant high-risk obligations to 2 December 2027 for Annex III systems and 2 August 2028 for Annex I systems.'},
        source:{label:'EUR-Lex · Regulation (EU) 2026/1744',url:'https://eur-lex.europa.eu/eli/reg/2026/1744/oj'}},
    ]},
  {id:'who-glp1-policy',anchor:'medicine-explainer',title:{ko:'WHO의 GLP-1 치료제 정책 변화',en:'How WHO policy on GLP-1 medicines changed'},
    watch:{ko:'추가로 확인할 사항은 치료 우선순위 지침과 각국의 접근성 정책입니다.',en:'Watch for prioritization guidance and national measures to improve access.'},
    updates:[
      {id:'essential-list',date:'2025-09-05',stage:'baseline',title:{ko:'특정 당뇨 환자군에 필수의약품 등재',en:'Essential medicines listing for a defined diabetes group'},
        change:{ko:'WHO는 제2형 당뇨병과 심혈관 또는 만성 신장질환이 있으며 비만을 동반한 성인의 혈당 치료에 일부 GLP-1 계열 약물을 필수의약품 목록에 추가했습니다.',en:'WHO added certain GLP-1 medicines to its list for glucose control in adults with type 2 diabetes, cardiovascular or chronic kidney disease, and obesity.'},
        source:{label:'World Health Organization',url:'https://www.who.int/news/item/05-09-2025-who-updates-list-of-essential-medicines-to-include-key-cancer--diabetes-treatments'}},
      {id:'obesity-guideline',date:'2025-12-01',stage:'publication',title:{ko:'성인 비만 치료에 관한 첫 국제 지침 발표',en:'First global guideline on obesity treatment'},
        change:{ko:'WHO는 비만이 있는 성인의 장기 치료에 GLP-1 계열 약물을 사용할 수 있다고 조건부로 권고했습니다. 앞선 필수의약품 등재와 대상·문서의 목적이 다릅니다.',en:'WHO conditionally recommended GLP-1 medicines for long-term treatment of adults living with obesity. The guideline has a different purpose and population from the earlier listing.'},
        source:{label:'World Health Organization',url:'https://www.who.int/news/item/01-12-2025-who-issues-global-guideline-on-the-use-of-glp-1-medicines-in-treating-obesity'}},
    ]},
];

function documentUrl(raw:string){
  try{
    const url=new URL(raw);
    if(url.protocol!=='https:'||url.username||url.password)return '';
    url.hash='';
    for(const key of [...url.searchParams.keys()])if(/^utm_/i.test(key))url.searchParams.delete(key);
    url.searchParams.sort();
    return url.href;
  }catch{return '';}
}
export function timelinesForArticle(article:{id:string;sources:readonly {url:string}[]}){
  const sources=new Set(article.sources.map(source=>documentUrl(source.url)).filter(Boolean));
  return issueTimelines.filter(issue=>issue.anchor===article.id||issue.updates.some(update=>sources.has(documentUrl(update.source.url))));
}
export function timelineView(issue:IssueTimeline,loc:Locale,today=new Date().toISOString().slice(0,10)){
  const updates=issue.updates.filter(update=>update.date<=today).toSorted((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
  return {id:issue.id,title:issue.title[loc],watch:issue.watch[loc],updates:updates.map(update=>({
    id:update.id,date:update.date,stage:update.stage,title:update.title[loc],change:update.change[loc],source:update.source,
  }))};
}
