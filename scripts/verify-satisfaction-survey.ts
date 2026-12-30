import assert from 'node:assert/strict';
import {createSurveyAnalysis,surveyRatio,type SatisfactionSurvey} from '../src/lib/satisfaction-analysis';
// Synthetic unequal cohorts: tests never include actual respondent distributions.
const group=(id:string,counts:number[])=>({id,label:id,source:'test',sourceSha256:'',responses:counts.reduce((s,n)=>s+n,0),questions:[{code:'score',valid:counts.reduce((s,n)=>s+n,0),blank:0,noResponse:0,notApplicable:0,invalid:0,counts:counts.map((count,i)=>({code:i+1,count})),sum:counts.reduce((s,n,i)=>s+n*(i+1),0)}],age:{valid:0,sum:0,bands:[],under60:0},services:{respondents:0,overSelectionRows:0},inputSheet:'test'});
const data:SatisfactionSurvey={year:2000,updatedOn:'test',report:{source:'test',sourceSha256:'',pages:0,redExcludedPages:[]},method:{responseUnit:'test',validRule:'test',scoreRule:'test',period:'test'},questions:[{code:'score',label:'test',type:'척도(평균계산)',options:[1,2,3,4].map(code=>({code,label:String(code)}))}],groups:[group('hobby',[1,0,0,0]),group('lifelong',[0,0,0,9])]};
const a=createSurveyAnalysis(data),q=a.surveyQuestion('score','all');
assert.equal(q.valid,10);assert.equal(q.mean,3.7);assert.equal(q.positiveRate,90);assert.equal(a.surveyQuestion('score','hobby').mean,1);assert.equal(a.surveyQuestion('score','lifelong').mean,4);
assert.equal(surveyRatio(1,0),null);assert.equal(a.surveyAge('all').mean,null);assert.throws(()=>a.surveyQuestion('missing','all'));
console.log('PASS synthetic satisfaction weighted means, cohort selection, empty age and denominators');
