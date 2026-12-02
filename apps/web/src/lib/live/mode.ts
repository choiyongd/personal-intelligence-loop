export function liveAiMode(){
  const mode=process.env.LIVE_AI_MODE;
  if(mode==='production'||mode==='off')return mode;
  return 'beta-once';
}
