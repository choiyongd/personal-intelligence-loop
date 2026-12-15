import {lx,type Locale} from '@/lib/i18n';
import {englishActivities,worksheetActivities,type WorksheetActivity} from '@/lib/worksheet';
import {rubricRows,worksheetTiming,type Alignment, type worksheetProgram} from '@/lib/worksheet-program';

export function CurriculumTags({tags,lang}:{tags:Alignment[];lang:Locale}){
  const L=lx(lang);
  if(!tags.length)return null;
  return <details className="worksheet-standards" open>
    <summary>{L('교육과정 연계 태그','Curriculum alignment tags')}</summary>
    <ul data-worksheet-standards="">{tags.map(tag=><li key={tag.code}>
      <a href={tag.url} rel="noreferrer">{tag.framework} {tag.code}</a>
      {' · '}{lang==='en'?englishActivities[tag.activity]:worksheetActivities.find(([id])=>id===tag.activity)?.[1]}
      <div>{tag.objective}</div>
    </li>)}</ul>
    <p>{L('수업안에 옮겨 쓸 수 있는 활동 수준의 연계입니다. 학년 코드는 해당 범위의 대표 기준입니다. NGSS SEP는 과학 실천 태그입니다.','Use these activity-level mappings in lesson plans. Grade codes are representative within the selected band. NGSS SEP refers to a science practice.')}</p>
  </details>;
}

export function TeacherMaterials({activities,minutes,program,lang}:{activities:WorksheetActivity[];minutes:'15'|'45';program:ReturnType<typeof worksheetProgram>;lang:Locale}){
  const L=lx(lang);
  const steps={
    read:L('기사의 기준일과 핵심 내용을 읽고, 이해하기 어려운 어휘를 고릅니다.','Read the date and main idea. Preview difficult vocabulary.'),
    check:L('기사의 주장 한 가지를 원문과 대조하고, 확인할 수 없는 점을 표시합니다.','Check one claim in its original source and mark what it cannot establish.'),
    reflect:L('짝과 관점을 비교하고 각자의 판단을 바꿀 수 있는 근거를 적습니다.','Compare perspectives in pairs and name evidence that could change each judgment.'),
    create:L('글이나 창작물 초안을 만들고, 한 가지 피드백을 반영해 수정합니다.','Draft the writing or artifact and revise once using one piece of feedback.'),
    close:L('확인한 사실과 다음에 조사할 질문을 한 문장씩 공유합니다.','Share one verified fact and one question for further inquiry.'),
  };
  const rubric=rubricRows.filter(row=>activities.some(id=>(row.active as readonly string[]).includes(id)));
  return <>
    <section className="worksheet-support">
      <h3>{L(`${minutes}분 수업안`,`${minutes}-minute lesson plan`)}</h3>
      <ol>{worksheetTiming(activities,minutes).map(({id,minutes:duration})=><li key={id}><strong>{L(`${duration}분`,`${duration} min`)}</strong> {steps[id as keyof typeof steps]}</li>)}</ol>
      <h4>{L('영어 학습자(ELL) 지원','English learner supports')}</h4>
      <p>{L('아래 기사 어휘에서 두 낱말을 골라 뜻과 예를 함께 설명하세요. 학생이 익숙한 언어로 먼저 말하고 영어 문장 틀로 옮길 수 있게 합니다.','Preteach two words from the glossary with a definition and example. Let students rehearse in a familiar language before using these English frames.')}</p>
      <ul lang="en"><li>The source says …</li><li>This evidence supports … because …</li><li>Another perspective is …</li><li>I still need to check …</li></ul>
      <h4>{L('보호자 안내문','Family note')}</h4>
      <p>{L('이번 활동에서는 기사에 나온 사실과 내 해석을 구분합니다. 가정에서는 “어떤 근거가 생각을 바꾸었나요?”를 물어봐 주세요. 종이에 쓰거나 학교가 지정한 방식으로 공유하면 됩니다.','This lesson asks students to distinguish reported facts from their interpretations. At home, try asking “What evidence changed your thinking?” Students can work on paper or use the method provided by their school.')}</p>
    </section>
    {rubric.length>0&&<section className="worksheet-support">
      <h3>{L('채점 루브릭','Scoring rubric')}</h3>
      <p>{L(`기준별 0~3점, 총 ${rubric.length*3}점. 각 기준은 따로 채점합니다.`,`Score each criterion independently from 0–3. Total possible: ${rubric.length*3} points.`)}</p>
      {rubric.map(row=><div className="worksheet-rubric" key={row.en}>
        <h4>{L(row.ko,row.en)}</h4><dl>{(lang==='en'?row.enLevels:row.koLevels).map((description,index)=><div key={index}><dt>{index}</dt><dd>{description}</dd></div>)}</dl>
      </div>)}
      {rubric.some(row=>row.en==='Evidence and connection')&&program.exemplar&&<><h4>{L('채점 예시 · 근거 기준 2점','Annotated example · evidence score 2')}</h4>
        <p>{L(`“이 기사에서 확인한 내용은 ${program.exemplar.label}이(가) ${program.exemplar.value}라는 점이다. 출처 ${program.exemplar.source}(${program.exemplar.publisher})로 확인할 수 있다.”`,
          `“The detail I checked was ${program.exemplar.label}: ${program.exemplar.value}. Source ${program.exemplar.source} (${program.exemplar.publisher}) supports this detail.”`)}</p>
        <p>{L('사실과 출처를 연결해 2점입니다. 두 번째 자료와 비교하고 근거가 말해 주지 않는 점을 설명하면 3점이 됩니다. 다른 입장도 같은 기준으로 채점합니다.','It connects a fact to a cited source for 2 points. Comparing a second source and explaining a limit would earn 3. Assess different positions by the same criterion.')}</p>
      </>}
    </section>}
  </>;
}
