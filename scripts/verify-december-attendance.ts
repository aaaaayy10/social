import assert from 'node:assert/strict';
import december from '../src/data/attendance-december.json';
import { attendance, calculateAttendance, isRfCollected, summarizeAttendance, validateAttendance } from '../src/lib/attendance-analysis';
import { rfUtilizationRows } from '../src/lib/rf-utilization';
import { buildIndirectEbgAnalysis } from '../src/lib/indirect-ebg-analysis';
import { buildProgramAnalysisInsights } from '../src/lib/program-analysis-insights';
validateAttendance();
const records=attendance.records.filter(row=>row.month==='2026-12');
const total=summarizeAttendance(records), all=summarizeAttendance(attendance.records);
assert.equal(records.length,43);
assert.equal(new Set(records.map(row=>row.programCode)).size,43);
assert.deepEqual([total.attended,total.sessions,total.expected,total.absent,total.attendanceRate,total.absenceRate,total.pendingCount],[3712,179,null,null,null,null,43]);
assert.deepEqual([all.attended,all.sessions,all.expected,all.absent,all.verifiedAttended,all.pendingCount],[52898,2320,67265,18079,49186,43]);
assert.equal(all.attendanceRate,49186/67265*100);
assert.equal(all.verifiedMonths.at(-1),'2026-11');
assert.equal(attendance.asOf,'2026-12-23');
assert.equal(attendance.months.at(-1),'2026-12');
for(const record of records){
 const result=calculateAttendance(record), source=december.classes.find(row=>row.programCode===record.programCode)!;
 assert.equal(result.attended,source.classes.reduce((sum,c)=>sum+c.count,0));
 assert.equal(result.sessions,source.classes.length);
 assert.equal(result.verification,'pending');
 assert.equal(result.expected,null);
 assert.equal(result.absent,null);
 assert.equal(isRfCollected(record),false);
 assert.ok(source.classes.every(c=>c.date===null||c.date<='2026-12-23'));
}
assert.deepEqual(december.missingPrograms.map(p=>p.code).sort(),['A1817','A1862']);
for(const missing of december.missingPrograms){
 assert.ok(!records.some(row=>row.programCode===missing.code));
 assert.equal(summarizeAttendance(records.filter(row=>row.programCode===missing.code)).attended,null);
}
const find=(code:string)=>calculateAttendance(records.find(row=>row.programCode===code)!);
assert.deepEqual([find('manual-course-36').attended,find('manual-course-36').sessions],[93,3]);
assert.deepEqual([find('manual-course-41').attended,find('manual-course-41').sessions],[30,2]);
assert.deepEqual([find('manual-course-17').attended,find('manual-course-17').sessions],[31,2]);
assert.equal(december.pendingEntries[0].count,18);
assert.equal(find('A0164').attended,188);
assert.equal(find('A1802').attended,255);
assert.ok(!rfUtilizationRows.some(row=>row.month==='2026-12'));
const insights=buildIndirectEbgAnalysis('2026-12');
assert.equal(insights.summary.attended,3712);
assert.equal(insights.summary.attendanceRate,null);
assert.equal(insights.sourceScopes.find(s=>s.title==='실제 참여')!.programs,43);
assert.ok(!buildProgramAnalysisInsights('2026-12').items.some(item=>item.category==='출석·참여'));
const publicData=JSON.stringify(december);
for(const word of ['memberId','birthDate','accountNumber','강사명','계좌번호'])assert.ok(!publicData.includes(word));
console.log(JSON.stringify({december:total,cumulative:all,source:'operating-log',missingPrograms:2,pendingDateVisits:18,historicalDenominatorsPreserved:true,rfCollectionPreserved:true}));
