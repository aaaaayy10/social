export type RatingQuestion = { label: string; counts: number[]; valid: number; mean: number; positiveRate: number };
export type EvaluationProgram = { id: string; field: string; name: string; teacher: string; paid: number; invited: number; responses: number; responseRate: number; mean: number; positiveRate: number; sourceStatus: string; questions: RatingQuestion[] };
export type StudentTeacher = { id: string; name: string; programs: string[]; invited: number; responses: number; responseRate: number; mean: number; positiveRate: number; sourceStatus: string; opinionCount: number };
export type StaffTeacher = { id: string; name: string; programLabel: string; studentTeacherId: string; programs: string[]; scores: number[]; total: number; page: number };
export type TeacherEvaluation = {
  version: number; year: number; updatedOn: string;
  staff: { source: string; sourceSha256: string; period: string; domains: string[]; domainMaximum: number; maximum: number; teachers: StaffTeacher[] };
  student: { source: string; spreadsheetId: string; spreadsheetUrl: string; sourceModifiedOn: string; importedOn: string; maximum: number; interviewThreshold: number; targetResponses: number; programs: EvaluationProgram[]; teachers: StudentTeacher[]; questions: {label:string;counts:number[]}[]; summary: {responses:number;invited:number;validRatings:number;scoreSum:number;positiveRatings:number} };
};

export function studentEvaluationSummary(programs: EvaluationProgram[]) {
  const responses=programs.reduce((s,p)=>s+p.responses,0),invited=programs.reduce((s,p)=>s+p.invited,0);
  const counts=programs.flatMap(p=>p.questions).reduce((all,q)=>all.map((n,i)=>n+(q.counts[i]??0)),[0,0,0,0]);
  const valid=counts.reduce((s,n)=>s+n,0),score=counts.reduce((s,n,i)=>s+n*(i+1),0),positive=counts[2]+counts[3];
  return {responses,invited,counts,valid,score,positive,mean:valid?score/valid:null,positiveRate:valid?positive/valid:null,responseRate:invited?responses/invited:null};
}
export function staffEvaluationSummary(teachers: StaffTeacher[]) {
  return {count:teachers.length,mean:teachers.length?teachers.reduce((s,t)=>s+t.total,0)/teachers.length:null,domains:[0,1,2,3].map(i=>teachers.length?teachers.reduce((s,t)=>s+t.scores[i],0)/teachers.length:null)};
}
export const evaluationSearchKey=(value:string)=>value.normalize('NFKC').replace(/\s/g,'').toLocaleLowerCase('ko-KR');
export function matchesEvaluationSearch(name:string,programs:string[],query:string){return evaluationSearchKey([name,...programs].join(' ')).includes(evaluationSearchKey(query));}

/** Validate imported aggregates without turning missing or invalid values into zero. */
export function validateTeacherEvaluation(value: TeacherEvaluation) {
  if(value.version!==1||!Array.isArray(value.staff?.teachers)||!Array.isArray(value.student?.programs))throw new Error('평가 자료 형식을 확인해 주세요.');
  const close=(a:number,b:number)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-7;
  const studentIds=new Set(value.student.teachers.map(t=>t.id));
  for(const teacher of value.staff.teachers){
    if(teacher.scores.length!==4||teacher.scores.some(n=>!Number.isFinite(n)||n<0||n>25)||teacher.scores.reduce((s,n)=>s+n,0)!==teacher.total||!studentIds.has(teacher.studentTeacherId))throw new Error('담당자 평가 점수·연결을 확인해 주세요.');
  }
  if(new Set(value.student.programs.map(p=>p.id)).size!==value.student.programs.length)throw new Error('프로그램 평가가 중복되었습니다.');
  for(const program of value.student.programs){
    if(program.questions.length!==6||!Number.isSafeInteger(program.responses)||program.responses<0||!Number.isSafeInteger(program.invited)||program.invited<0)throw new Error('응답 건수를 확인해 주세요.');
    for(const q of program.questions){
      if(q.counts.length!==4||q.counts.some(n=>!Number.isSafeInteger(n)||n<0)||q.counts.reduce((s,n)=>s+n,0)!==q.valid||q.valid!==program.responses)throw new Error('문항별 응답 분포를 확인해 주세요.');
      if(q.valid&&(!close(q.counts.reduce((s,n,i)=>s+n*(i+1),0)/q.valid,q.mean)||!close((q.counts[2]+q.counts[3])/q.valid,q.positiveRate)))throw new Error('문항별 평균·비율을 확인해 주세요.');
    }
    const s=studentEvaluationSummary([program]);
    if(program.responses&&(!close(s.mean!,program.mean)||!close(s.positiveRate!,program.positiveRate)||!close(s.responseRate!,program.responseRate)))throw new Error('프로그램별 평균·비율을 확인해 주세요.');
  }
  const s=studentEvaluationSummary(value.student.programs),summary=value.student.summary;
  if(s.responses!==summary.responses||s.invited!==summary.invited||s.valid!==summary.validRatings||s.score!==summary.scoreSum||s.positive!==summary.positiveRatings)throw new Error('전체 평가 합계를 확인해 주세요.');
  return value;
}
