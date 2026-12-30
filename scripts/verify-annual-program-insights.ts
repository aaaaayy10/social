import assert from 'node:assert/strict';
import {buildAnnualProgramInsights} from '../src/lib/annual-program-insights';
import {buildProgramAnalysisInsightReport} from '../src/lib/program-analysis-insight-report';
import {instructorFeeRows,instructorPeriodTotals} from '../src/lib/instructor-fees';
const inputs={survey:null,teacher:null,management:null},all=buildAnnualProgramInsights('all',inputs),month=buildAnnualProgramInsights('2026-01',inputs);
assert.equal(all.mode,'rules');assert.equal(new Set(all.items.map(i=>i.id)).size,all.items.length);
for(const item of all.items){assert.ok(item.facts.length>0&&item.facts.length<=3);assert.ok(item.source&&item.period&&item.basis);assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify(item)));}
assert.ok(!all.items.some(i=>['만족도·욕구','강사 평가','관리 현황'].includes(i.category)));
assert.equal(all.coverage.filter(s=>!s.available).length,3);
const comparable=instructorFeeRows.filter(r=>r.deposit!==null&&r.balance!==null),difference=comparable.reduce((s,r)=>s+r.balance!-r.total,0);
assert.ok(all.items.find(i=>i.id==='annual-budget-balance')!.facts.join(' ').includes(difference.toLocaleString('ko-KR')));
if(comparable.length===instructorFeeRows.length)assert.equal(all.areas.find(a=>a.category==='강사료·수지')!.metric,instructorPeriodTotals.find(p=>p.period==='all')!.total.toLocaleString('ko-KR')+'원');
for(const id of ['annual-budget-balance','annual-refund-pattern','annual-rf-followup'])assert.deepEqual(all.items.find(i=>i.id===id),month.items.find(i=>i.id===id));
const html=buildProgramAnalysisInsightReport(all),first=all.items[0];assert.ok(html.includes('window.print()'));assert.ok(html.includes(first.title));
const hostile={...first,title:'<script>test</script>',facts:['<img onerror=alert(1)>']};assert.ok(!buildProgramAnalysisInsightReport({...all,items:[hostile]}).includes('<script>test</script>'));
console.log('PASS annual insights: partial-source honesty, evidence contracts, signed comparable finance, independent periods and escaped report');
