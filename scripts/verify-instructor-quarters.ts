import assert from 'node:assert/strict';
import data from '../src/data/instructor-fees.json';
import {instructorFeePeriodOptions,instructorQuarterTotals,instructorPeriodTotals,selectInstructorFeeRows} from '../src/lib/instructor-fees';
import {includedInFinancialAnalysis} from '../src/lib/financial-analysis-scope';
assert.deepEqual([...instructorFeePeriodOptions],['all','upper','lower','q1','q2','q3','q4']);
for(const row of data.programs){for(const field of ['fee','transport'] as const){assert.equal(row[field],Object.values(row.quarters).reduce((s,q)=>s+q[field],0),row.name+field);assert.equal(row[field],row.periods.upper[field]+row.periods.lower[field],row.name+field+' semesters');}for(const quarter of Object.values(row.quarters)){assert.ok(Number.isSafeInteger(quarter.fee)&&quarter.fee>=0);assert.ok(Number.isSafeInteger(quarter.transport)&&quarter.transport>=0);}}
assert.deepEqual(instructorPeriodTotals.map(p=>p.total),[93305000,55165000,38140000]);
assert.deepEqual(instructorQuarterTotals.map(p=>p.total),[18870000,30290000,15365000,28780000]);
assert.equal(instructorQuarterTotals.reduce((s,q)=>s+q.total,0),instructorPeriodTotals[0].total);
for(const period of instructorFeePeriodOptions){const rows=selectInstructorFeeRows(period);assert.equal(rows.length,43);assert.ok(rows.every(r=>includedInFinancialAnalysis(r.name)));for(const row of rows){assert.equal(row.total,row.fee+row.transport);assert.equal(row.depositDifference,row.deposit===null?null:row.deposit-row.total);assert.equal(row.balanceDifference,row.balance===null?null:row.balance-row.total);const original=data.programs.find(p=>p.name===row.name),selected=period==='all'?original:period==='upper'||period==='lower'?original?.periods[period]:original?.quarters[period];assert.equal(row.fee,selected?.fee??0);assert.equal(row.transport,selected?.transport??0);}}
assert.equal(selectInstructorFeeRows('q4').find(p=>p.name==='난타 초급')!.fee,320000);
assert.equal(selectInstructorFeeRows('q3').find(p=>p.name==='난타 초급')!.fee,0);
assert.deepEqual(instructorQuarterTotals.map(p=>p.transport),[230000,320000,90000,80000]);
console.log('PASS seven periods, monthly-reconciled quarters, annual/semester preservation, all programme rows, choir/transport and signed comparisons');
