import type {Article} from './articles';
import type {ReadingLevel} from './education';
import type {WorksheetGenre} from './worksheet';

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

export function worksheetTopics(article:Pick<Article,'id'|'title'|'thoughts'|'questions'>){
  const questions=[...new Set([article.thoughts[0],article.questions[0]].filter(Boolean))];
  const fallback='이 변화가 영향을 주는 사람을 한 명 골라 어떤 영향을 받는지 생각해 보세요.';
  return (questions.length?questions:[fallback]).map((question,index)=>({id:`${article.id}:${index}`,question,articleId:article.id}));
}

export function buildWorksheetActivities(articles:Article[],level:ReadingLevel,genre:WorksheetGenre,focus?:string){
  const topics=articles.flatMap(worksheetTopics);
  const chosen=topics.find(topic=>topic.id===focus)??topics[0];
  const stories=articles.map(article=>{
    const sources=article.sources.map((source,index)=>({...source,number:index+1}));
    const evidence=article.keyFacts.filter(fact=>Number.isInteger(fact.source)&&sources[fact.source-1]&&fact.label.trim()&&fact.value.trim());
    const quiz=evidence.slice(0,level==='upper_elementary'?1:2).map(fact=>({
      question:`기사에서 ‘${fact.label}’에 관해 확인할 수 있는 내용은 무엇인가요?`,
      answer:fact.value,source:sources[fact.source-1],
    }));
    if(sources.length>0&&quiz.length<3){
      const source=sources[0];
      quiz.push({question:`참고 자료 ‘${source.title}’를 제공한 기관이나 매체는 어디인가요?`,answer:source.publisher,source});
    }
    return {
      id:article.id,title:article.title,date:article.asOf,sources,
      summary:level==='upper_elementary'?(article.pages[0]?.easy||article.dek):article.dek,
      questions:worksheetTopics(article),
      reflections:[...new Set([article.thoughts[0],'처음 읽었을 때와 지금의 생각은 어떻게 달라졌나요? 판단에 영향을 준 근거를 함께 적어 보세요.'].filter(Boolean))],
      quiz,
    };
  });
  return {stories,writing:chosen?{
    focus:chosen,...genres[genre],
    checklist:level==='upper_elementary'?['기사에서 사실을 한 가지 골랐나요?','내 생각에 이유를 붙였나요?']:
      ['기사나 원문 근거를 표시했나요?','주장이나 제안이 근거와 이어지나요?','읽는 사람과 글의 목적에 맞게 썼나요?'],
  }:null};
}
