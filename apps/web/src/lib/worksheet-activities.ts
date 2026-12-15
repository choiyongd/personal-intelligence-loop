import type {Article} from './articles';
import type {ReadingLevel} from './education';
import type {WorksheetGenre} from './worksheet';
import {lx,type Locale} from './i18n';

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

const englishGenres={
  debate:{purpose:'State and defend a position',audience:'classmates in the debate',outline:['Position and reason','Textual evidence','A counterclaim and response','Closing line'],start:'My position is … because …'},
  argument:{purpose:'Support a claim with reasons and evidence',audience:'readers who have not decided',outline:['Introduce the issue and claim','Support it with evidence','Consider another view','Conclude and note limits'],start:'I argue that … because the source shows …'},
  proposal:{purpose:'Suggest a feasible response to a problem',audience:'a school, community, or organization leader',outline:['Name the audience and the problem','Present relevant evidence','Propose an action','Describe results and how to measure them'],start:'To address …, I propose …'},
  explain:{purpose:'Explain a situation, its causes, and effects clearly',audience:'a classmate who has not read the story',outline:['Introduce the topic','Define a key term','Give facts and examples','End with the most important point'],start:'The key idea in this story is …'},
  column:{purpose:'Connect the issue to everyday life and invite reflection',audience:'school newspaper readers',outline:['Open with an everyday question','Use a sourced fact and your view','Show another perspective','Leave the reader with a question'],start:'Many of us have noticed … This story helps explain …'},
} satisfies typeof genres;

export function worksheetTopics(article:Pick<Article,'id'|'title'|'thoughts'|'questions'>,lang:Locale='ko'){
  const questions=[...new Set([article.thoughts[0],article.questions[0]].filter(Boolean))];
  const fallback=lang==='en'?'Choose one person affected by the change and explain how they are affected.':'이 변화가 영향을 주는 사람을 한 명 골라 어떤 영향을 받는지 생각해 보세요.';
  return (questions.length?questions:[fallback]).map((question,index)=>({id:`${article.id}:${index}`,question,articleId:article.id}));
}

export function buildWorksheetActivities(articles:Article[],level:ReadingLevel,genre:WorksheetGenre,focus?:string,lang:Locale='ko'){
  const L=lx(lang);
  const topics=articles.flatMap(article=>worksheetTopics(article,lang));
  const chosen=topics.find(topic=>topic.id===focus)??topics[0];
  const stories=articles.map(article=>{
    const sources=article.sources.map((source,index)=>({...source,number:index+1}));
    const evidence=article.keyFacts.filter(fact=>Number.isInteger(fact.source)&&sources[fact.source-1]&&fact.label.trim()&&fact.value.trim());
    const quiz=evidence.slice(0,level==='upper_elementary'?1:2).map(fact=>({
      question:L(`기사에서 ‘${fact.label}’에 관해 확인할 수 있는 내용은 무엇인가요?`,`What does the article establish about “${fact.label}”?`),
      answer:fact.value,source:sources[fact.source-1],
    }));
    if(sources.length>0&&quiz.length<3){
      const source=sources[0];
      quiz.push({question:L(`참고 자료 ‘${source.title}’를 제공한 기관이나 매체는 어디인가요?`,`Who published “${source.title}”?`),answer:source.publisher,source});
    }
    return {
      id:article.id,title:article.title,date:article.asOf,sources,
      summary:level==='upper_elementary'?(article.pages[0]?.easy||article.dek):article.dek,
      questions:worksheetTopics(article,lang),
      reflections:[...new Set([article.thoughts[0],
        L('이 문제에 영향을 받는 두 입장을 골라 각자가 중요하게 여기는 점을 적으세요.','Choose two affected groups and explain what each values.'),
        L('처음 생각과 지금의 생각을 비교하세요. 어떤 근거가 판단에 영향을 주었고, 어떤 정보가 더 필요하나요?','Compare your first impression with your current view. What evidence affected it, and what information is still needed?'),
      ].filter(Boolean))],
      quiz,
    };
  });
  return {stories,writing:chosen?{
    focus:chosen,...(lang==='en'?englishGenres:genres)[genre],
    checklist:level==='upper_elementary'?L(['기사에서 사실을 한 가지 골랐나요?','내 생각에 이유를 붙였나요?'],['Did I pick a fact from the article?','Did I give a reason?']):
      L(['기사나 원문 근거를 표시했나요?','주장이나 제안이 근거와 이어지나요?','읽는 사람과 글의 목적에 맞게 썼나요?'],['Did I cite evidence?','Does it connect to my claim or idea?','Does my writing fit the audience and purpose?']),
  }:null};
}
