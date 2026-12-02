import Link from 'next/link';
import type {Locale} from '@/lib/i18n';
import {worksheetHref} from '@/lib/worksheet';

export function WorksheetLink({articleIds,loc='ko'}:{articleIds:string[];loc?:Locale}){
  return articleIds.length?<Link className="button secondary small" href={worksheetHref('middle_school',articleIds[0],articleIds)}>
    {loc==='en'?'Make a worksheet (Korean)':'이 호로 학습지 만들기'}
  </Link>:null;
}
