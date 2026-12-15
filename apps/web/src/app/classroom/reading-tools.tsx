'use client';

import {useEffect,useRef,useState,type ReactNode} from 'react';
import {lx,type Locale} from '@/lib/i18n';

export function ReadingTools({lang,children}:{lang:Locale;children:ReactNode}){
  const L=lx(lang);
  const sheet=useRef<HTMLDivElement>(null);
  const sequence=useRef(0);
  const [scale,setScale]=useState('100');
  const [readable,setReadable]=useState(false);
  const [speech,setSpeech]=useState<'stopped'|'reading'|'paused'>('stopped');
  const [message,setMessage]=useState('');
  useEffect(()=>()=>{if(sequence.current>0){sequence.current++;window.speechSynthesis?.cancel();}},[]);

  function stop(){
    sequence.current++;
    window.speechSynthesis?.cancel();
    setSpeech('stopped');
  }
  function read(){
    if(speech==='paused'){window.speechSynthesis.resume();setSpeech('reading');return;}
    const text=sheet.current?.querySelector<HTMLElement>('[data-worksheet-content]')?.innerText.trim();
    const engine=window.speechSynthesis;
    const voice=engine?.getVoices().find(voice=>voice.localService&&voice.lang.toLowerCase().startsWith(lang));
    if(!text||!voice||!window.SpeechSynthesisUtterance){
      setMessage(L('이 기기에 해당 언어의 오프라인 음성이 없습니다. 기기의 읽어 주기 기능을 이용할 수 있습니다.','No local voice is available for this language. Try the reading feature on your device.'));
      return;
    }
    setMessage('');setSpeech('reading');
    const current=++sequence.current;
    const sentences=typeof Intl.Segmenter==='function'
      ?[...new Intl.Segmenter(lang,{granularity:'sentence'}).segment(text)].map(item=>item.segment.trim()).filter(Boolean)
      :text.split(/[\n]+/).filter(Boolean);
    const next=(index:number)=>{
      if(current!==sequence.current)return;
      if(index>=sentences.length){setSpeech('stopped');return;}
      const part=new SpeechSynthesisUtterance(sentences[index]);part.voice=voice;part.lang=voice.lang;
      part.onend=()=>next(index+1);
      part.onerror=()=>{if(current===sequence.current){setSpeech('stopped');setMessage(L('읽어 주기를 시작하거나 계속할 수 없었습니다.','Read aloud could not start or continue.'));}};
      engine.speak(part);
    };
    next(0);
  }
  return <div ref={sheet} className="worksheet-reading" data-reading-scale={scale} data-readable-font={readable?'true':undefined}>
    <section className="education-no-print worksheet-reading-controls" aria-label={L('읽기 접근성 설정','Reading accessibility settings')}>
      <label>{L('글자 크기','Text size')} <select value={scale} onChange={e=>setScale(e.target.value)}>
        {['100','125','150','200'].map(size=><option key={size} value={size}>{size}%</option>)}
      </select></label>
      <button type="button" aria-pressed={readable} onClick={()=>setReadable(value=>!value)}>{L('읽기 쉬운 글꼴','Readable font')}</button>
      {speech==='reading'?<button type="button" onClick={()=>{window.speechSynthesis.pause();setSpeech('paused');}}>{L('일시 정지','Pause')}</button>
        :<button type="button" onClick={read}>{speech==='paused'?L('계속 읽기','Resume'):L('소리 내어 읽기','Read aloud')}</button>}
      {speech!=='stopped'&&<button type="button" onClick={stop}>{L('읽기 중지','Stop reading')}</button>}
      <span role="status">{message}</span>
    </section>
    {children}
  </div>;
}
