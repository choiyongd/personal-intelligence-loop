import type {Article} from './articles';
import type {ReadingLevel} from './education';
import type {WorksheetGenre} from './worksheet';
import type {Locale} from './i18n';

const genres={
  debate:{purpose:'토론에서 자신의 입장을 밝히고 상대의 질문에 답하기',audience:'같은 주제로 토론하는 친구들',
    outline:['선택한 입장과 이유','기사에서 찾은 근거','예상 반론과 내 답변','토론에서 남길 한 문장'],
    start:'저는 이 쟁점에 대해 …라는 입장입니다. 그 이유는 …입니다.'},
  argument:{purpose:'쟁점에 대한 주장을 근거로 설득하기',audience:'이 쟁점에 대해 아직 의견을 정하지 않은 독자',
    outline:['쟁점 소개와 나의 주장','주장을 뒷받침하는 자료','다른 관점 검토','결론과 한계'],
    start:'이 문제에서는 …가 필요하다고 생각합니다. 기사에서 근거로 찾은 내용은 …입니다.'},
  proposal:{purpose:'문제를 해결할 수 있는 구체적인 행동을 제안하기',audience:'상황에 맞는 학교·기관·지역의 담당자',
    outline:['건의받을 사람과 현재 문제','기사에서 확인한 근거','실행 가능한 제안','기대 효과와 확인할 방법'],
    start:'… 담당자님께, … 문제를 줄이기 위해 …를 제안합니다.'},
  explain:{purpose:'핵심 사실과 원인·영향을 알기 쉽게 설명하기',audience:'이 기사를 읽지 않은 친구',
    outline:['무슨 일이 있었는지 소개','어려운 말의 뜻 풀기','원인이나 영향을 보여주는 예','가장 중요한 점 정리'],
    start:'이 기사에서 다루는 …는 쉽게 말하면 …입니다.'},
  column:{purpose:'시사 이슈를 일상에 연결해 독자에게 질문을 남기기',audience:'학교 신문이나 학급 소식지를 읽는 독자',
    outline:['일상에서 출발하는 질문','기사의 사실과 내 관점','다른 사람이 가질 수 있는 관점','독자에게 남길 질문'],
    start:'우리도 …를 경험합니다. 이 기사에서는 그 문제를 …라는 관점에서 볼 수 있습니다.'},
} satisfies Record<WorksheetGenre,{purpose:string;audience:string;outline:string[];start:string}>;

const genresEn={
  debate:{purpose:'State your position in a debate and answer questions from the other side',audience:'classmates debating the same issue',
    outline:['Your position and reason','Evidence from the article','A likely counterclaim and your response','One sentence to leave with the class'],
    start:'On this issue, my position is … because …'},
  argument:{purpose:'Persuade readers of a claim using evidence',audience:'readers who have not yet made up their minds on this issue',
    outline:['Introduce the issue and your claim','Evidence that supports your claim','Consider other perspectives','Conclusion and limits'],
    start:'I believe … is needed. Evidence from the article shows that …'},
  proposal:{purpose:'Propose a specific action that could solve a problem',audience:'the person in charge at a school, organization or local government',
    outline:['Who you are writing to and the problem','Evidence from the article','A proposal that can actually be carried out','Expected results and how to check them'],
    start:'Dear …, to reduce the problem of …, I propose that …'},
  explain:{purpose:'Explain the key facts, causes and effects clearly',audience:'a friend who has not read the article',
    outline:['What happened','What the hard words mean','An example that shows a cause or effect','The most important point'],
    start:'Put simply, the … in this article is …'},
  column:{purpose:'Connect a current issue to everyday life and leave readers with a question',audience:'readers of a school newspaper or class newsletter',
    outline:['A question that starts from everyday life','Facts from the article and your view','A view other people might hold','A question for your readers'],
    start:'We all experience … This article lets us see that through the lens of …'},
} satisfies Record<WorksheetGenre,{purpose:string;audience:string;outline:string[];start:string}>;

// Common Core anchor standards each writing type practices, shown on the teacher copy for US classrooms.
export const genreStandard:Record<WorksheetGenre,string>={
  debate:'CCSS.ELA-LITERACY.CCRA.W.1',argument:'CCSS.ELA-LITERACY.CCRA.W.1',proposal:'CCSS.ELA-LITERACY.CCRA.W.1',
  explain:'CCSS.ELA-LITERACY.CCRA.W.2',column:'CCSS.ELA-LITERACY.CCRA.W.1',
};

export function worksheetTopics(article:Pick<Article,'id'|'title'|'thoughts'|'questions'>,loc:Locale='ko'){
  const questions=[...new Set([article.thoughts[0],article.questions[0]].filter(Boolean))];
  const fallback=loc==='en'?'Pick one person this change affects and think about how it affects them.':'이 변화가 영향을 주는 사람을 한 명 골라 어떤 영향을 받는지 생각해 보세요.';
  return (questions.length?questions:[fallback]).map((question,index)=>({id:`${article.id}:${index}`,question,articleId:article.id}));
}

export function buildWorksheetActivities(articles:Article[],level:ReadingLevel,genre:WorksheetGenre,focus?:string,loc:Locale='ko'){
  const en=loc==='en';
  const topics=articles.flatMap(article=>worksheetTopics(article,loc));
  const chosen=topics.find(topic=>topic.id===focus)??topics[0];
  const stories=articles.map(article=>{
    const sources=article.sources.map((source,index)=>({...source,number:index+1}));
    const evidence=article.keyFacts.filter(fact=>Number.isInteger(fact.source)&&sources[fact.source-1]&&fact.label.trim()&&fact.value.trim());
    const quiz=evidence.slice(0,level==='upper_elementary'?1:2).map(fact=>({
      question:en?`What does the article report about “${fact.label}”?`:`기사에서 ‘${fact.label}’에 관해 확인할 수 있는 내용은 무엇인가요?`,
      answer:fact.value,source:sources[fact.source-1],
    }));
    if(sources.length>0&&quiz.length<3){
      const source=sources[0];
      quiz.push({question:en?`Which organization or outlet published the source “${source.title}”?`:`참고 자료 ‘${source.title}’를 제공한 기관이나 매체는 어디인가요?`,answer:source.publisher,source});
    }
    return {
      id:article.id,title:article.title,date:article.asOf,sources,
      summary:level==='upper_elementary'?(article.pages[0]?.easy||article.dek):article.dek,
      questions:worksheetTopics(article,loc),
      reflections:[...new Set([article.thoughts[0],en?'How has your thinking changed since you first read the article? Write down the evidence that changed it.':'처음 읽었을 때와 지금의 생각은 어떻게 달라졌나요? 판단에 영향을 준 근거를 함께 적어 보세요.'].filter(Boolean))],
      quiz,
    };
  });
  return {stories,writing:chosen?{
    focus:chosen,...(en?genresEn:genres)[genre],standard:genreStandard[genre],
    checklist:en?(level==='upper_elementary'?['Did you pick one fact from the article?','Did you give a reason for your opinion?']:
      ['Did you cite the article or its sources?','Does your claim or proposal connect to the evidence?','Did you write for your audience and purpose?']):
      level==='upper_elementary'?['기사에서 사실을 한 가지 골랐나요?','내 생각에 이유를 붙였나요?']:
      ['기사나 원문 근거를 표시했나요?','주장이나 제안이 근거와 이어지나요?','읽는 사람과 글의 목적에 맞게 썼나요?'],
  }:null};
}
