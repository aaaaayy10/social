import assert from 'node:assert/strict';
import { studentEvaluationSummary,staffEvaluationSummary,matchesEvaluationSearch,type EvaluationProgram } from '../src/lib/teacher-evaluation';
// Different class sizes must be weighted by valid item responses, not by programme averages.
const make=(n:number,score:number):EvaluationProgram=>({id:String(n),field:'분야',name:'프로그램',teacher:'가상 강사',paid:n,invited:n,responses:n,responseRate:1,mean:score,positiveRate:score>=3?1:0,sourceStatus:'',questions:Array.from({length:6},(_,i)=>({label:String(i),counts:[1,2,3,4].map(v=>v===score?n:0),valid:n,mean:score,positiveRate:score>=3?1:0}))});
const summary=studentEvaluationSummary([make(1,1),make(9,4)]);
assert.equal(summary.mean,3.7);assert.equal(summary.responses,10);assert.equal(summary.valid,60);assert.equal(summary.positiveRate,.9);
assert.equal(studentEvaluationSummary([]).mean,null);assert.equal(studentEvaluationSummary([]).responseRate,null);assert.equal(staffEvaluationSummary([]).mean,null);
assert.equal(matchesEvaluationSearch('가상 강사',['필라테스 1'],'필라테스1'),true);
assert.equal(matchesEvaluationSearch('가상 강사',['요가'],'난타'),false);
console.log('Teacher evaluation weighting, empty results and search: PASS');
