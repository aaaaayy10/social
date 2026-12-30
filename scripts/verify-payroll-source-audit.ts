import assert from 'node:assert/strict';
import data from '../src/data/instructor-fees.json';
import {instructorFeePeriodOptions,selectInstructorFeeRows,instructorPeriodTotals,instructorQuarterTotals} from '../src/lib/instructor-fees';
assert.equal(data.audit.documentCount,30);assert.equal(data.audit.sources.length,30);assert.equal(new Set(data.audit.sources.map(s=>s.month+'|'+s.kind)).size,30);
assert.equal(data.audit.sources.reduce((s,d)=>s+d.printedTotal,0),92925000);assert.equal(data.audit.corrections.length,17);assert.ok(data.audit.allPrintedTotalsMatched);
for(const month of data.monthly){assert.equal(month.total,month.fee+month.transport);assert.equal(month.total,month.programs.reduce((s,p)=>s+p.fee+p.transport,0));assert.equal(month.total,data.audit.sources.filter(d=>d.month===month.month).reduce((s,d)=>s+d.printedTotal,0));}
for(const program of data.programs){const months=data.monthly.map(m=>({month:m.month,fee:m.programs.find(p=>p.name===program.name)?.fee??0,transport:m.programs.find(p=>p.name===program.name)?.transport??0}));for(const field of ['fee','transport'] as const){assert.equal(program[field],months.reduce((s,m)=>s+m[field],0),program.name+' annual');assert.equal(program.periods.upper[field],months.filter(m=>m.month<=7).reduce((s,m)=>s+m[field],0),program.name+' upper');assert.equal(program.periods.lower[field],months.filter(m=>m.month>=9).reduce((s,m)=>s+m[field],0),program.name+' lower');for(const q of [1,2,3,4] as const)assert.equal(program.quarters[`q${q}`][field],months.filter(m=>m.month>=q*3-2&&m.month<=q*3).reduce((s,m)=>s+m[field],0),program.name+' quarter');}}
for(const period of instructorFeePeriodOptions)for(const name of data.confirmedUnpaidPrograms)assert.equal(selectInstructorFeeRows(period).find(p=>p.name===name)!.fee,0,'Confirmed unpaid program must never inherit a similarly named paid program');
assert.equal(data.november.programs.find(p=>p.name==='난타 중급')!.fee,320000);assert.ok(!data.november.programs.some(p=>p.name==='난타 초급'&&p.fee>0));
assert.equal(data.monthly.find(m=>m.month===3)!.programs.find(p=>p.name==='캘리그라피 초급')!.fee,220000);
assert.equal(data.monthly.find(m=>m.month===9)!.programs.find(p=>p.name==='스마트폰 초급')!.fee,80000);
assert.equal(data.monthly.find(m=>m.month===9)!.programs.find(p=>p.name==='오카리나 초급')!.fee,240000);
assert.equal(data.monthly.find(m=>m.month===10)!.programs.find(p=>p.name==='오카리나 초급')!.fee,280000);
assert.deepEqual(instructorPeriodTotals.map(p=>p.total),[92925000,55405000,37520000]);assert.deepEqual(instructorQuarterTotals.map(p=>p.total),[19035000,30365000,14625000,28900000]);
assert.equal(JSON.stringify(data).includes('계좌번호'),false);
console.log('PASS 30 printed document totals, monthly/programme/semester/quarter reconciliation, confirmed unpaid guard, Nanta mapping, split rows and recorded corrections');
