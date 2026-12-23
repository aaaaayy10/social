import assert from "node:assert/strict";
import { attendance, isRfCollected, summarizeAttendance } from "../src/lib/attendance-analysis";
import { rfPrograms, rfUtilizationRows, rfUtilizationReference, selectRfUtilization, summarizeRfUtilization } from "../src/lib/rf-utilization";

assert.equal(rfPrograms.length, 10);
assert.equal(rfUtilizationRows.length, 90);
assert.ok(!rfPrograms.some(program => program.code === "A1811"));
for (const [period, attended, eligible, sessions] of [["upper", 13745, 19938, 328], ["lower", 5746, 7810, 138], ["all", 19491, 27748, 466]] as const) {
  const result = summarizeRfUtilization(selectRfUtilization(period));
  assert.equal(result.attended, attended);
  assert.equal(result.eligible, eligible);
  assert.equal(result.sessions, sessions);
  assert.equal(result.target, eligible * 80 / 100);
  assert.equal(result.rate, attended / (eligible * 80 / 100) * 100);
}
for (const program of rfPrograms) {
  const result = summarizeRfUtilization(selectRfUtilization("all", program.code));
  assert.equal(result.status, "집계 완료");
  assert.equal(result.attended, summarizeAttendance(attendance.records.filter(row => isRfCollected(row) && row.programCode === program.code && row.month >= rfUtilizationReference.periodStart && row.month <= rfUtilizationReference.periodEnd)).attended);
}
const aug = selectRfUtilization("2026-08");
assert.equal(aug.filter(row => row.sessions! > 0).length, 1);
assert.equal(summarizeRfUtilization(selectRfUtilization("2026-08", "A0164")).rate, null);
assert.equal(summarizeRfUtilization(selectRfUtilization("2026-08", "A0164")).status, "미운영");
assert.equal(summarizeRfUtilization([]).status, "자료 없음");
const sample = { ...rfUtilizationRows[0], attended: 90, sessions: 2, eligible: 100 };
assert.equal(summarizeRfUtilization([sample]).rate, 112.5, "Goal achievement can exceed 100%");
assert.equal(summarizeRfUtilization([{ ...sample, eligible: null }]).rate, null);
assert.equal(summarizeRfUtilization([{ ...sample, attended: null }]).rate, null);
const expectedWeighted = 100 / (200 * 0.8) * 100;
assert.equal(summarizeRfUtilization([sample, { ...sample, attended: 10 }]).rate, expectedWeighted);
const ref = rfUtilizationReference.septemberReference;
assert.equal(ref.attended, 1024);
assert.equal(ref.target, 1016.8);
assert.equal(Math.round(ref.attended / ref.target * 100), 101);
assert.equal(rfUtilizationReference.sources.length, 7);
assert.ok(rfUtilizationReference.sources.every(source => /^[a-f0-9]{64}$/.test(source.sha256)));
const total = summarizeAttendance(attendance.records.filter(row => row.month <= rfUtilizationReference.periodEnd));
assert.equal(total.attended, 43175);
assert.equal(total.expected, 58989);
assert.equal(total.sessions, 1869);
console.log("PASS RF source coverage, 90 month/program rows, 10 programs, historical denominators, upper/lower/total weighted ratios, vacation, unknowns, >100%, September 101% and existing attendance totals.");
