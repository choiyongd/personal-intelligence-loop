import 'server-only';
import {z} from 'zod';
import {admin,deliveryConfigured} from './beta-store';

export async function recordUsage(event:string,actor:{reader?:string;member?:string}){
  if(!deliveryConfigured())return;
  const {error}=await admin().rpc('record_product_usage',{p_reader:actor.reader??null,p_member:actor.member??null,p_event:event});
  if(error)console.warn('[product-usage] event unavailable',error.code);
}

const count=z.number().int().nonnegative();
const stats=z.object({firstOpens:count,returnCohort:count,returned:count,generated:count,reused:count,printClicked:count});
export async function loadProductUsage(){
  if(!deliveryConfigured())return null;
  const {data,error}=await admin().rpc('product_usage_overview');
  return error?null:stats.safeParse(data).data??null;
}
