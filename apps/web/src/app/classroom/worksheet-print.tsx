'use client';

export function WorksheetPrint(){
  return <button type="button" onClick={()=>window.print()}>인쇄 / PDF 저장</button>;
}
