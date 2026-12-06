'use client';
import {useSyncExternalStore} from 'react';

function subscribe(refresh:()=>void){
  window.addEventListener('storage',refresh);
  window.addEventListener('loop-issue-read',refresh);
  return ()=>{window.removeEventListener('storage',refresh);window.removeEventListener('loop-issue-read',refresh);};
}
export function ReadStatus({id,milestones,lang}:{id:string;milestones:string[];lang:'ko'|'en'}){
  const key=`loop.issue.read.${id}`;
  const seen=useSyncExternalStore(subscribe,()=>{
    try{return localStorage.getItem(key)??'';}catch{return '';}
  },()=> '');
  const position=milestones.indexOf(seen),newCount=milestones.length-position-1;
  if(!milestones.length)return null;
  return <div className="panel">
    <p role="status">{position<0?(lang==='en'?'Mark your place to see what changes next time.':'읽은 위치를 표시하면 다음 방문 때 이후에 바뀐 내용을 확인할 수 있어요.')
      :lang==='en'?`${newCount} updates since your last reading mark.`:`마지막으로 읽은 뒤 추가된 변화 ${newCount}건`}</p>
    <button type="button" className="secondary" disabled={newCount===0} onClick={()=>{
      try{localStorage.setItem(key,milestones.at(-1)!);window.dispatchEvent(new Event('loop-issue-read'));}catch{}
    }}>{lang==='en'?'Mark as read through here':'여기까지 읽음'}</button>
  </div>;
}
