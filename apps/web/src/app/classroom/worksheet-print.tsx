'use client';
import {trackWorksheet} from '@/app/usage-actions';

export function WorksheetPrint({label,track=false,loc='ko'}:{label?:string;track?:boolean;loc?:'ko'|'en'}){
  return <button type="button" onClick={()=>{if(track)void trackWorksheet('print').catch(()=>{});window.print();}}>{label??(loc==='en'?'Print / Save as PDF':'인쇄 / PDF 저장')}</button>;
}
