'use client';

import {useState} from 'react';
import {lx,type Locale} from '@/lib/i18n';
import {docsCopyLink,worksheetRtf} from '@/lib/worksheet-export';

export function SharingTools({lang,studentHref}:{lang:Locale;studentHref?:string}){
  const L=lx(lang);
  const [message,setMessage]=useState('');
  const [googleDoc,setGoogleDoc]=useState('');
  const [copyLink,setCopyLink]=useState<string|null>(null);
  const [teams,setTeams]=useState(false);
  const [manual,setManual]=useState('');
  const getContent=()=>document.querySelector<HTMLElement>('[data-worksheet-content]');
  const publicUrl=()=>studentHref?new URL(studentHref,location.origin).href:'';
  async function copyText(text:string,html?:string){
    try{
      if(html&&typeof ClipboardItem!=='undefined'&&navigator.clipboard?.write){
        try{await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([text],{type:'text/plain'}),'text/html':new Blob([html],{type:'text/html'})})]);}
        catch{await navigator.clipboard.writeText(text);}
      }else await navigator.clipboard.writeText(text);
      setManual('');setMessage(L('복사했습니다.','Copied.'));
    }catch{
      setManual(text);setMessage(L('아래 내용을 직접 복사하세요.','Copy the content below manually.'));
    }
  }
  function worksheetText(content:HTMLElement){
    const sources=new Map<string,string>();
    for(const link of content.querySelectorAll<HTMLAnchorElement>('a[data-handout-source]')){
      if(link.protocol==='https:'||link.protocol==='http:')sources.set(link.href,link.innerText.trim());
    }
    const references=[...sources].map(([url,label])=>label+' — '+url);
    return references.length?[content.innerText,L('근거 출처 링크','Evidence source links'),references.join('\n')].join('\n\n'):content.innerText;
  }
  function copySheet(){
    const content=getContent();
    if(content)void copyText(worksheetText(content),content.innerHTML);
  }
  function copyStandards(){
    const content=getContent();
    if(!content)return;
    const sections=[...content.querySelectorAll<HTMLElement>('article')].flatMap(article=>{
      const tags=[...article.querySelectorAll<HTMLElement>('[data-worksheet-standards] li')];
      if(!tags.length)return [];
      return [[article.querySelector('h3')?.textContent,...tags.map(tag=>tag.innerText+'\n'+(tag.querySelector('a')?.href??''))].join('\n')];
    });
    if(sections.length)void copyText(sections.join('\n\n'));
    else setMessage(L('출처와 근거 검토 또는 글쓰기 과제를 선택하면 연계 태그가 표시됩니다.','Select source and evidence check or a writing task to include alignment tags.'));
  }
  function download(){
    const content=getContent();
    if(!content)return;
    const url=URL.createObjectURL(new Blob([worksheetRtf(worksheetText(content),lang)],{type:'application/rtf'}));
    const link=document.createElement('a');
    link.href=url;link.download='loop-worksheet.rtf';link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function shareClassroom(){
    const url=new URL('https://classroom.google.com/share');
    url.searchParams.set('url',publicUrl());
    window.open(url,'_blank','noopener,noreferrer');
  }
  return <details className="panel education-no-print worksheet-share">
    <summary>{L('디지털 배포와 문서 사본','Digital sharing and document copies')}</summary>
    <p>{L('학생용 링크에는 공개 기사와 활동 설정만 들어갑니다. 루프에서 학생 가입이나 답안 제출을 받지 않습니다.','Student links contain public article IDs and activity settings. Loop does not collect student accounts or submissions.')}</p>
    <div className="education-actions">
      {studentHref&&<>
        <a className="button secondary" href={studentHref}>{L('학생용 링크 열기','Open student handout')}</a>
        <button type="button" onClick={()=>void copyText(publicUrl())}>{L('학생용 링크 복사','Copy student link')}</button>
        <button type="button" onClick={shareClassroom}>Google Classroom</button>
        <button type="button" aria-expanded={teams} onClick={()=>setTeams(value=>!value)}>Microsoft Teams</button>
      </>}
      <button type="button" onClick={copySheet}>{L('학생용 활동지 내용 복사','Copy worksheet content')}</button>
      <button type="button" onClick={copyStandards}>{L('수업 계획서용 태그 복사','Copy standards for lesson plans')}</button>
      <button type="button" onClick={download}>{L('편집 가능한 파일 받기 (.rtf)','Download editable file (.rtf)')}</button>
    </div>
    {!studentHref&&<p>{L('공개 학생용 웹 링크는 루프의 공개 교육 기사로 만든 활동지에서 제공됩니다. 이 활동지는 복사하거나 편집 파일로 내려받아 배포하세요.','Student web links are available for public Loop education articles. Distribute this worksheet by copying it or downloading the editable file.')}</p>}
    {teams&&<div className="worksheet-support">
      <p>{L('학생용 링크를 복사해 Teams 수업 채널이나 과제에 붙여 넣으세요.','Copy the student link and paste it into your Teams class channel or assignment.')}</p>
      <button type="button" onClick={()=>void copyText(publicUrl())}>{L('Teams용 링크 복사','Copy link for Teams')}</button>{' '}
      <a href="https://teams.microsoft.com/" target="_blank" rel="noreferrer">{L('Teams 열기','Open Teams')}</a>
    </div>}
    <h3>{L('Google Docs 사본 만들기','Make a Google Docs copy')}</h3>
    <p>{L('활동지 내용을 복사해 새 Google 문서에 붙여 넣으세요. 학교 계정에서 학생에게 보기 권한을 부여한 뒤 문서 링크를 아래에 붙여 넣으면 사본 링크를 만들 수 있습니다.','Paste the copied worksheet into a new Google Doc. Use your school account to grant students viewing access, then paste the document URL below to create a copy link.')}</p>
    <p><a href="https://docs.google.com/document/create" target="_blank" rel="noreferrer">{L('새 Google 문서 열기','Open a new Google Doc')}</a></p>
    <label>{L('학교 Google 문서 링크','School Google Doc URL')}
      <input type="url" value={googleDoc} onChange={e=>{setGoogleDoc(e.target.value);setCopyLink(null);}} placeholder="https://docs.google.com/document/d/…/edit" maxLength={500}/>
    </label>
    <button type="button" onClick={()=>{const result=docsCopyLink(googleDoc);setCopyLink(result);setMessage(result?'':L('Google Docs 문서 링크를 확인해 주세요.','Check that this is a Google Docs document URL.'));}}>{L('사본 링크 만들기','Create copy link')}</button>
    {copyLink&&<p><a href={copyLink} target="_blank" rel="noreferrer">{L('사본 링크 열기','Open copy link')}</a>{' '}<button type="button" onClick={()=>void copyText(copyLink)}>{L('사본 링크 복사','Copy the link')}</button></p>}
    {manual&&<label>{L('직접 복사할 내용','Content to copy')}<textarea value={manual} readOnly rows={4}/></label>}
    <p role="status">{message}</p>
  </details>;
}
