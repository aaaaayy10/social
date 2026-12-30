import {createAdminClient} from '@/lib/supabase/admin';
import {decryptSatisfactionSurvey,satisfactionStorageKey} from '@/lib/satisfaction-storage';
import {decryptTeacherEvaluation,teacherEvaluationStorageKey} from '@/lib/teacher-evaluation-storage';
import type {AnnualInsightInputs} from '@/lib/annual-program-insights';

export async function loadAnnualInsightSources():Promise<Pick<AnnualInsightInputs,'survey'|'teacher'>>{
  const result:Pick<AnnualInsightInputs,'survey'|'teacher'>={survey:null,teacher:null};
  const {data,error}=await createAdminClient().from('system_settings').select('key,value').in('key',[satisfactionStorageKey,teacherEvaluationStorageKey]);
  if(error)return result;
  const secret=process.env.SUPABASE_SERVICE_ROLE_KEY!;
  for(const row of data??[]){try{if(row.key===satisfactionStorageKey)result.survey=decryptSatisfactionSurvey(row.value,secret);if(row.key===teacherEvaluationStorageKey)result.teacher=decryptTeacherEvaluation(row.value,secret);}catch{/* Mark an unavailable source; do not invent fallback statistics. */}}
  return result;
}
