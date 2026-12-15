import {lx,type Locale} from './i18n';
import type {Article} from './articles/types';
import type {WorksheetActivity,WorksheetGenre,WorksheetProject,worksheetLevel} from './worksheet';
import type {z} from 'zod';

type Level=z.infer<typeof worksheetLevel>;
type Profile={reading:string;writing:string;c3:string;ngss:string};
const levels:Record<Level,Profile>={
  upper_elementary:{reading:'RI.5.1',writing:'W.5',c3:'3-5',ngss:'3–5'},
  middle_school:{reading:'RI.7.1',writing:'W.7',c3:'6-8',ngss:'6–8'},
  high_school:{reading:'RI.9-10.1',writing:'W.9-10',c3:'9-12',ngss:'9–12'},
};
const commonCore='https://corestandards.org/english-language-arts-standards/';
const c3='https://www.socialstudies.org/sites/default/files/c3/C3-Framework-for-Social-Studies.pdf#page=54';
const ngss='https://www.nextgenscience.org/sites/default/files/resource/files/Appendix%20F%20%20Science%20and%20Engineering%20Practices%20in%20the%20NGSS%20-%20FINAL%20060513.pdf#page=15';
export type Alignment={activity:WorksheetActivity;framework:string;code:string;objective:string;url:string};

export function worksheetProgram(article:Article,level:Level,activities:WorksheetActivity[],genre:WorksheetGenre,project:WorksheetProject,lang:Locale){
  const L=lx(lang);
  const band=levels[level];
  const elementary=level==='upper_elementary';
  const sourceNumber=article.sources.findIndex(source=>Boolean(source.url.trim()))+1;
  const evidence=article.keyFacts.find(fact=>Boolean(article.sources[fact.source-1]?.url&&fact.label.trim()&&fact.value.trim()));
  const evidencePrompt=elementary?L('기사에서 문구 하나를 정확히 옮기고, 그 문구를 보고 어떤 사실을 알았는지 쓰세요.','Quote one phrase from the article accurately. Explain what the phrase tells you.')
    :level==='middle_school'?L('기사에서 근거 두 곳을 표시하고, 각 근거가 결론에 어떻게 이어지는지 설명하세요.','Cite two pieces of textual evidence and explain how each supports your conclusion.')
    :L('기사에서 가장 설득력 있는 근거 두 곳을 인용하세요. 각 근거가 뒷받침하는 해석과 남아 있는 불확실성을 설명하세요.','Cite the two strongest pieces of textual evidence. Explain the interpretation each supports and what remains uncertain.');
  const sources=article.sources.filter(source=>source.url.trim());
  const civic=article.id==='ai-explainer'||['policy','business','finance','education','career'].includes(article.industry);
  const science=article.industry==='science'&&sources.some(source=>source.kind==='학술 자료'||source.kind==='공식 자료');
  const standards:Alignment[]=[];
  if(activities.includes('media')){
    standards.push({activity:'media',framework:'Common Core',code:band.reading,objective:evidencePrompt,url:commonCore});
    if(civic&&sources.length>1)standards.push({activity:'media',framework:'C3',code:'D3.2.'+band.c3,
      objective:elementary?L('두 자료에서 사실과 의견을 나눠 신뢰할 만한 이유를 설명한다.','Separate fact from opinion to judge two sources.')
        :level==='middle_school'?L('두 자료의 관련성과 작성 목적을 비교한다.','Compare relevance and intended use across two sources.')
        :L('독립적인 전문가가 자료나 방법을 어떻게 평가하는지 근거를 찾아 비교한다.','Find and compare how qualified independent experts evaluate a source or its methods.'),url:c3});
    if(science&&sources.length>1)standards.push({activity:'media',framework:'NGSS',code:'SEP 8 · '+band.ngss,
      objective:L('연구·공식 자료에서 관찰과 해석을 나누고, 과학적 주장을 다른 자료와 대조한다.','Distinguish observation from interpretation and check a scientific claim against another source.'),url:ngss});
  }
  if(activities.includes('writing')){
    const explain=genre==='explain';
    standards.push({activity:'writing',framework:'Common Core',code:band.writing+(explain?'.2':'.1'),
      objective:explain?L('주제를 소개하고 사실·예를 정리해 설명한 뒤 정리 문장으로 마무리한다.','Introduce the topic, organize facts and examples, and end with a conclusion.')
        :L('입장을 밝히고 근거와 이유를 논리적으로 배치한 뒤 결론을 쓴다.','State a position, arrange reasons and evidence logically, and write a conclusion.'),url:commonCore});
  }

  const projectContent={
    storyboard:{title:L('카드뉴스 스토리보드','News graphic storyboard'),format:L('세 칸을 만드세요. ① 확인한 사실 ② 다른 관점 ③ 다음에 물어볼 질문. 사실 칸에 출처를 적으세요.','Draft three panels: a confirmed fact, a different perspective, and a question to investigate next. Credit the source in the fact panel.')},
    audio:{title:L('1분 오디오 브리핑','One-minute audio briefing'),format:L('오프닝, 출처가 있는 핵심 사실, 아직 남은 질문으로 대본을 쓰세요. 종이에 쓰거나 반에서 직접 읽어도 됩니다.','Write a hook, a sourced takeaway, and an open question. Write it on paper or read it in class.')},
    prototype:{title:L('해결책 프로토타입','Solution prototype'),format:L('기사 속 문제가 영향을 미치는 사람을 고르세요. 해결책을 스케치하고 사용 순서와 확인할 지표를 덧붙이세요.','Choose someone affected by the issue. Sketch a solution, show how it would be used, and name a measure of success.')},
  }[project];
  const creative={...projectContent,steps:[
    L('발견 · 기사를 읽고 새롭게 알게 된 사실 한 가지와 여전히 궁금한 점을 적으세요.','Discover · Note one fact you learned and one question you still have.'),
    L('사유 · 같은 문제를 다른 사람이 어떻게 볼지 생각하고, 내 판단을 바꿀 수 있는 근거를 적으세요.','Reflect · Consider another person’s view and name evidence that could change your mind.'),
    L('창작 · 결과물을 만들고 출처로 확인한 내용과 내가 상상하거나 제안한 내용을 표시하세요.','Create · Make your artifact and label what is sourced and what you imagined or proposed.'),
    elementary?L('고쳐 보기 · 친구가 헷갈린 부분 한 곳을 더 쉽게 바꾸세요.','Revise · Make one part clearer after someone reviews your draft.')
      :L('고쳐 보기 · 반론이나 사용자의 피드백을 받은 뒤 수정한 한 곳과 그 이유를 기록하세요.','Revise · Use a counterargument or audience feedback to revise one part. Explain the change.'),
  ]};
  const readingCheck=[
    evidencePrompt,
    L('누가, 언제, 어떤 목적으로 만든 자료인가요? 이 자료만으로 확인하기 어려운 점을 한 가지 적으세요.','Who produced the source, when, and for what purpose? Name one thing it cannot establish on its own.'),
    ...(sources.length>1?[L('두 번째 자료와 대조하세요. 두 자료가 확인해 주는 점과 서로 다르게 다루는 점은 무엇인가요?','Check a second source. What do the two sources establish together, and what do they treat differently?')]:[]),
    ...standards.filter(tag=>tag.framework!=='Common Core').map(tag=>tag.objective),
  ];
  const correct=L('출처의 원문에서 이 주장과 관련된 문장, 문맥, 날짜를 확인한다.','Check the passage, its context, and its date in the original source.');
  const choices=[L('같은 수치나 표현을 사용한 다른 기사 제목을 찾아본다.','Find another headline that uses the same figure or wording.'),correct,
    L('해당 출처의 발행 기관과 발행일만 확인한다.','Check only who published the source and when.')];
  const offset=Array.from(article.id).reduce((sum,char)=>sum+char.charCodeAt(0),0)%choices.length;
  const objective=sourceNumber?{
    question:evidence
      ?L(`기사의 “${evidence.label}” 설명이 맞는지 확인하려면 무엇부터 해야 하나요?`,`What should you do first to verify the story’s account of “${evidence.label}”?`)
      :L('기사 속 주장을 확인하는 데 가장 좋은 첫 방법은 무엇인가요?','What is the strongest first step for checking a claim in this story?'),
    choices:[...choices.slice(offset),...choices.slice(0,offset)],answer:correct,
    explanation:evidence
      ?L(`출처 ${evidence.source}의 원문을 보면 기사에서 제시한 내용과 원문의 범위가 일치하는지 판단할 수 있습니다.`,`Reading source ${evidence.source} lets you check whether the article matches the scope of the original.`)
      :L('문장과 문맥을 함께 확인해야 자료가 실제로 그 주장을 뒷받침하는지 판단할 수 있습니다.','The passage and its context show whether the source actually supports the claim.'),
  }:null;
  const exemplar=evidence?{...evidence,publisher:article.sources[evidence.source-1].publisher}:null;
  return {standards,readingCheck,creative,objective,exemplar};
}

export const rubricRows=[
  {active:['media','writing','creative','questions'],ko:'근거의 정확성과 연결',en:'Evidence and connection',
    koLevels:['출처가 없거나 설명이 틀림','관련 자료를 언급함','정확한 근거를 표시하고 해석과 연결함','여러 근거를 비교하고 각각의 한계를 짚음'],
    enLevels:['No evidence or inaccurate account','Names a related source','Cites accurate evidence and connects it to the claim','Compares sources and explains their limits']},
  {active:['media','quiz'],ko:'출처 판단',en:'Source judgment',
    koLevels:['신뢰 판단의 이유 없음','작성자 또는 날짜만 확인함','관련성과 목적을 확인하고 이유를 설명함','다른 자료로 교차 확인하고 남은 불확실성을 밝힘'],
    enLevels:['Gives no basis for trust','Identifies only author or date','Explains relevance and purpose','Cross-checks and explains remaining uncertainty']},
  {active:['reflection','writing','creative'],ko:'관점과 사유',en:'Perspective and reflection',
    koLevels:['관점이나 이유가 드러나지 않음','한 가지 관점을 제시함','다른 관점을 공정하게 설명함','다른 관점과 새 근거가 판단에 미친 영향을 설명함'],
    enLevels:['No clear view or reason','States one perspective','Explains a different perspective fairly','Explains how a competing perspective or new evidence changes a judgment']},
  {active:['creative'],ko:'창작과 수정',en:'Creation and revision',
    koLevels:['완성물이 확인되지 않음','형식에 맞춰 초안을 만듦','독자에 맞게 구성하고 사실과 상상을 구분함','피드백을 바탕으로 수정한 부분과 이유까지 보여 줌'],
    enLevels:['No artifact to assess','Makes a draft in the chosen format','Adapts to the audience and labels fact and invention','Shows what was revised after feedback and why']},
] as const;

export function worksheetTiming(activities:WorksheetActivity[], minutes:'15'|'45'){
  const steps=[{id:'read',weight:4}];
  if(activities.some(id=>id==='media'||id==='quiz'))steps.push({id:'check',weight:3});
  if(activities.some(id=>id==='questions'||id==='reflection'))steps.push({id:'reflect',weight:3});
  if(activities.some(id=>id==='creative'||id==='writing'))steps.push({id:'create',weight:5});
  steps.push({id:'close',weight:2});
  const total=Number(minutes),weight=steps.reduce((sum,step)=>sum+step.weight,0);
  const allocated=steps.map(step=>({id:step.id,minutes:Math.floor(total*step.weight/weight)}));
  allocated[0].minutes+=total-allocated.reduce((sum,step)=>sum+step.minutes,0);
  return allocated;
}
