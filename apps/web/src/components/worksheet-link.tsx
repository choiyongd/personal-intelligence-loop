import Link from 'next/link';
import type {Locale} from '@/lib/i18n';
import {worksheetHref} from '@/lib/worksheet';
import {hasEnglish} from '@/lib/articles';

export function WorksheetLink({articleIds:all,loc='ko'}:{articleIds:string[];loc?:Locale}){
  // English worksheets can only use explainers that have an English edition.
  const articleIds=loc==='en'?all.filter(hasEnglish):all;
  return articleIds.length?<Link className="button secondary small" href={worksheetHref('middle_school',articleIds[0],articleIds)}>
    {loc==='en'?'Make a worksheet from this edition':'이 호로 학습지 만들기'}
  </Link>:null;
}
