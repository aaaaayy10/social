import { NextResponse } from 'next/server';
import { requireRouteUser,createRouteAuthErrorResponse } from '@/lib/route-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { decryptTeacherEvaluation,teacherEvaluationStorageKey } from '@/lib/teacher-evaluation-storage';

export const runtime='nodejs';
export async function GET(){
  const {user,authUnavailable}=await requireRouteUser();
  if(!user)return createRouteAuthErrorResponse(authUnavailable);
  try{
    const {data,error}=await createAdminClient().from('system_settings').select('value').eq('key',teacherEvaluationStorageKey).maybeSingle();
    if(error||!data)return NextResponse.json({error:'평가 자료를 불러오지 못했습니다. 다시 시도해 주세요.'},{status:503,headers:{'Cache-Control':'private, no-store'}});
    return NextResponse.json(decryptTeacherEvaluation(data.value,process.env.SUPABASE_SERVICE_ROLE_KEY!),{headers:{'Cache-Control':'private, no-store'}});
  }catch{return NextResponse.json({error:'평가 자료를 확인할 수 없습니다. 다시 시도해 주세요.'},{status:500,headers:{'Cache-Control':'private, no-store'}});}
}
