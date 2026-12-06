'use client';
import {useEffect} from 'react';
import {trackEditionOpen,trackWorksheet} from '@/app/usage-actions';

export function EditionOpenSignal({edition}:{edition:string}){
  useEffect(()=>{void trackEditionOpen(edition).catch(()=>{});},[edition]);
  return null;
}

export function WorksheetUsageSignal({reused}:{reused:boolean}){
  useEffect(()=>{
    void trackWorksheet('generated').catch(()=>{});
    if(reused)void trackWorksheet('reused').catch(()=>{});
  },[reused]);
  return null;
}
