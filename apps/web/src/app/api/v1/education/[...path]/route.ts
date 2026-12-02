function retired(){
  return Response.json({error:'classroom_participation_retired',worksheet:'/classroom'},{status:410});
}

export const GET=retired;
export const POST=retired;
export const PUT=retired;
