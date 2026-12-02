import 'server-only';
import {timingSafeEqual} from 'node:crypto';

export function cronAuthorized(request:Request){
  const supplied=Buffer.from(request.headers.get('authorization')??'');
  return [process.env.CRON_SECRET,process.env.NEWSROOM_SCHEDULER_SECRET].some(secret=>{
    if(!secret||secret.length<16)return false;
    const expected=Buffer.from('Bearer '+secret);
    return expected.length===supplied.length&&timingSafeEqual(expected,supplied);
  });
}
