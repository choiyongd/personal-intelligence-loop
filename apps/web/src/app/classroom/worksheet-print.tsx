'use client';
import {trackWorksheet} from '@/app/usage-actions';

export function WorksheetPrint({label='인쇄 / PDF 저장',track=false}:{label?:string;track?:boolean}){
  return <button type="button" onClick={()=>{if(track)void trackWorksheet('print').catch(()=>{});window.print();}}>{label}</button>;
}
