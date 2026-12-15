export function docsCopyLink(value:string){
  try{
    const url=new URL(value.trim());
    if(url.origin!=='https://docs.google.com'||url.username||url.password)return null;
    const match=/^\/document\/d\/([A-Za-z0-9_-]{12,160})(?:\/(?:edit|view|copy|preview))?\/?$/.exec(url.pathname);
    return match?`https://docs.google.com/document/d/${match[1]}/copy`:null;
  }catch{return null;}
}

export function worksheetRtf(text:string,lang:'ko'|'en'){
  let body='';
  for(let i=0;i<text.length;i++){
    const code=text.charCodeAt(i),char=text[i];
    if(char==='\r')continue;
    if(char==='\n')body+='\\par\n';
    else if(char==='\\'||char==='{'||char==='}')body+='\\'+char;
    else if(code>=32&&code<127)body+=char;
    else if(code>=128)body+='\\u'+(code>32767?code-65536:code)+'?';
  }
  return '{\\rtf1\\ansi\\uc1\\lang'+(lang==='en'?'1033':'1042')+'\\fs24 '+body+'}';
}
