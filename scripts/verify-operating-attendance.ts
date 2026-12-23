import assert from 'node:assert/strict';
import fs from 'node:fs';
import operating from '../src/data/attendance-operating-overrides.json';
import { attendance, calculateAttendance, calculateRfSystemAttendance, rfSystemAttendance, summarizeAttendance, validateAttendance } from '../src/lib/attendance-analysis';
import { selectRfMonthMeasurement, summarizeRfMonthMeasurement } from '../src/lib/rf-month-measurement';

validateAttendance();
assert.equal(attendance.records.length, 540);
assert.equal(new Set(attendance.records.map(r => r.month+'|'+r.programCode)).size,540);
assert.equal(attendance.programs.filter(p=>p.type==='rf').length,10);
assert.equal(attendance.programs.filter(p=>p.type==='manual').length,35);
assert.equal(operating.records.length,94);
assert.equal(operating.sourcePages,96);
assert.equal(operating.fallback.length,6);
const total=summarizeAttendance(attendance.records);
assert.deepEqual([total.attended,total.sessions,total.expected,total.verifiedAttended,total.absent,total.pendingCount],[57767,2414,78369,57710,20659,1]);
assert.equal(total.attendanceRate,57710/78369*100);
assert.equal(total.absenceRate,20659/78369*100);
assert.deepEqual([summarizeAttendance(attendance.records.filter(r=>r.sourceType==='rf')).attended,summarizeAttendance(attendance.records.filter(r=>r.sourceType==='manual')).attended],[28278,29489]);
assert.deepEqual(attendance.months.map(month=>summarizeAttendance(attendance.records.filter(r=>r.month===month)).attended),[0,4717,7398,7330,5538,6610,3604,567,5603,6379,6063,3958]);
for(const record of operating.records){
 const adopted=attendance.records.find(r=>r.month===record.month&&r.programCode===record.programCode)!;
 assert.equal(adopted.sourceType,'rf');
 assert.equal(adopted.collectionMethod,'operating-log');
 const classes=operating.classes.find(c=>c.month===record.month&&c.programCode===record.programCode)!;
 const actual=calculateAttendance(adopted);
 assert.equal(actual.attended,classes.classes.reduce((sum,c)=>sum+c.count,0));
 assert.equal(actual.sessions,classes.classes.length);
 assert.ok(actual.attendanceRate! >= 0 && actual.attendanceRate! <= 100);
}
for(const record of attendance.records.filter(r=>r.sourceType==='manual'))assert.deepEqual(record,rfSystemAttendance.records.find(r=>r.month===record.month&&r.programCode===record.programCode),'Existing manual rows preserved');
for(const fallback of operating.fallback)assert.deepEqual(attendance.records.find(r=>r.month===fallback.month&&r.programCode===fallback.programCode),rfSystemAttendance.records.find(r=>r.month===fallback.month&&r.programCode===fallback.programCode));
const march=attendance.records.find(r=>r.month==='2026-03'&&r.programCode==='A1813')!;
assert.deepEqual([calculateAttendance(march).attended,calculateAttendance(march).sessions],[271,4]);
assert.equal(calculateRfSystemAttendance(rfSystemAttendance.records.find(r=>r.month==='2026-03'&&r.programCode==='A1813')!).attended,3,'Original RF must not be relabelled as actual operating-log attendance');
const rfMonthly=summarizeRfMonthMeasurement(selectRfMonthMeasurement('2026-12'), false);
assert.equal(rfMonthly.attended,1745);
const archivedRf=rfSystemAttendance.records.filter(r=>r.sourceType==='rf').reduce((n,r)=>n+(calculateRfSystemAttendance(r).attended??0),0);
assert.equal(archivedRf,23654);
for(const source of operating.sources)assert.equal(source.visiblePrograms,operating.records.filter(r=>r.sourceId===source.id).length);
assert.ok(!/memberId|birthDate|accountNumber|강사명|계좌번호/.test(JSON.stringify(operating)));
for(const file of ['src/components/program-dashboard.tsx','src/components/program-overview-dashboard.tsx']){
 const code=fs.readFileSync(file,'utf8');assert.ok(code.includes('row.sourceType === "rf"'));assert.ok(!code.includes('isRfCollected(row)'),'Dashboard RF bars must represent the retained classification');
}
console.log('PASS operating attendance:57767 visits/2414 sessions; RF category28278/manual29489; targets78369; original RF23654 retained; 94 overrides/96 source pages/6 authorized fallbacks; same program-month replaced, never added twice');
