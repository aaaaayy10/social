import assert from "node:assert/strict";
import { rfMeasurementBaseline, rfMonthlyMeasurementInputs, selectRfMonthMeasurement, summarizeRfMonthMeasurement, summarizeRfMeasurementSemesters } from "../src/lib/rf-month-measurement";

const august = rfMeasurementBaseline.programs;
assert.equal(august.length, 10);
const monthly = summarizeRfMonthMeasurement(august, false);
const cumulative = summarizeRfMonthMeasurement(august, true);
assert.equal(monthly.attended, 569);
assert.equal(monthly.target, 512);
assert.equal(Math.round(monthly.rate!), 111);
assert.equal(cumulative.attended, 13487);
assert.equal(cumulative.sessions, 315);
assert.equal(cumulative.target, 14871.2);
assert.equal(Math.round(cumulative.rate!), 91);
const row = { name: "sample", paid: 20, monthlySessions: 2, monthlyAttended: 30, cumulativeSessions: 10, cumulativeAttended: 140 };
assert.equal(summarizeRfMonthMeasurement([row], true).target, 160);
assert.equal(summarizeRfMonthMeasurement([{ ...row, paid: 25 }], true).target, 200, "Measuring month's population must rebase the cumulative goal");
assert.equal(summarizeRfMonthMeasurement([{ ...row, paid: null }], true).rate, null);
assert.equal(summarizeRfMonthMeasurement([{ ...row, cumulativeAttended: null }], true).rate, null);
assert.equal(summarizeRfMonthMeasurement([{ ...row, monthlyAttended: 0, monthlySessions: 0, paid: null }], false).target, 0);
assert.equal(summarizeRfMonthMeasurement([], true).rate, null);
assert.equal(summarizeRfMonthMeasurement(selectRfMonthMeasurement("2026-09"), true).attended, 16251);
assert.equal(summarizeRfMonthMeasurement(selectRfMonthMeasurement("2026-10"), true).attended, 19149);
assert.equal(summarizeRfMonthMeasurement(selectRfMonthMeasurement("2026-11"), true).attended, 21567);
assert.equal(rfMonthlyMeasurementInputs.snapshot.asOf, "2026-11-30");
assert.equal(rfMonthlyMeasurementInputs.records.filter(row=>row.month<='2026-11').length, 30);
assert.equal(rfMonthlyMeasurementInputs.records.length, 40);
const keys = new Set<string>();
for (const record of rfMonthlyMeasurementInputs.records) {
  const key = record.month + record.code;
  assert.ok(!keys.has(key)); keys.add(key);
  assert.ok(record.dailyCounts.every(count => Number.isSafeInteger(count) && count > 0));
}
for (const [month, actual, count, target, monthlyRate, accumulatedRate] of [
  ["2026-09", 2764, 63, 2894.4, 95, 96],
  ["2026-10", 2898, 73, 3259.2, 89, 95],
  ["2026-11", 2418, 67, 2905.6, 83, 93],
] as const) {
  const rows = selectRfMonthMeasurement(month);
  assert.equal(rows.length, 10);
  const result = summarizeRfMonthMeasurement(rows, false);
  assert.equal(result.attended, actual); assert.equal(result.sessions, count); assert.equal(result.target, target);
  assert.equal(Math.round(result.rate!), monthlyRate);
  assert.equal(Math.round(summarizeRfMonthMeasurement(rows, true).rate!), accumulatedRate);
}
const semesters = summarizeRfMeasurementSemesters("2026-11");
assert.equal(semesters.upper.attended, 13487); assert.equal(semesters.lower.attended, 8080);
assert.equal(semesters.total.attended, semesters.upper.attended! + semesters.lower.attended!);
assert.equal(semesters.total.target, semesters.upper.target! + semesters.lower.target!);
assert.equal(selectRfMonthMeasurement("2026-11", "A1805")[0].monthlyAttended, 279);
assert.equal(selectRfMonthMeasurement("2026-11", "A1803")[0].monthlyAttended, 268);
assert.equal(Math.round(summarizeRfMonthMeasurement(selectRfMonthMeasurement("2026-08", "A1862"), false).rate!), 111);
console.log("PASS August monthly111/cumulative91, measuring-month snapshot targets, raw precision, no attendance-source changes, missing values and no-operation.");
const decemberRows=selectRfMonthMeasurement('2026-12'),decemberMonthly=summarizeRfMonthMeasurement(decemberRows,false),decemberTotal=summarizeRfMonthMeasurement(decemberRows,true);
assert.deepEqual([decemberMonthly.attended,decemberMonthly.sessions,decemberMonthly.target],[1745,55,2356.8]);
assert.deepEqual([decemberTotal.attended,decemberTotal.sessions,decemberTotal.target],[23312,573,25499.2]);
assert.deepEqual([Math.round(decemberMonthly.rate!),Math.round(decemberTotal.rate!)],[74,91]);
assert.equal(decemberRows.find(r=>r.name==='건강100세 운동교실')!.monthlySessions,0);
assert.equal(decemberRows.find(r=>r.name==='건강100세 운동교실')!.monthlyAttended,0);
const decemberSemesters=summarizeRfMeasurementSemesters('2026-12');
assert.deepEqual([decemberSemesters.upper.attended,decemberSemesters.lower.attended,decemberSemesters.total.attended],[13487,9825,23312]);
assert.equal(decemberSemesters.total.target,decemberSemesters.upper.target!+decemberSemesters.lower.target!);
console.log('PASS December RF1745/55/month74/cumulative91, health100closed, lineDance2manual, semester targets and previous snapshots preserved.');
