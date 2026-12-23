import assert from 'node:assert/strict';
import ledger from '../src/data/payment-ledger-summary.json';
import { financialAnalysisData } from '../src/lib/financial-analysis-scope';
import { paymentMonthProfile, paymentMonthProfiles as profiles } from '../src/lib/payment-month-profile';

const sum = (rows: typeof profiles.months, field: 'records' | 'paidCount' | 'deposit' | 'amountMissingCount') => rows.reduce((n, row) => n + row[field], 0);
assert.equal(profiles.programs.length, 46);
assert.equal(profiles.months.length, 12);
assert.equal(sum(profiles.months, 'records'), ledger.paymentRecords);
assert.equal(sum(profiles.months, 'deposit'), 102173000);
assert.equal(sum(profiles.months, 'paidCount'), 2325);
assert.equal(sum(profiles.months, 'amountMissingCount'), 861);
assert.equal(paymentMonthProfile(), profiles);
assert.equal(paymentMonthProfile('not-a-program'), null);
assert.equal(paymentMonthProfile('난타초급'), paymentMonthProfile('난타 초급'));
for (const month of profiles.months) {
  const parts = profiles.programs.map(p => p.months.find(m => m.month === month.month)!);
  assert.equal(month.records, sum(parts, 'records'));
  assert.equal(month.deposit, sum(parts, 'deposit'));
  assert.equal(month.records, month.paidCount + month.zeroCount + month.amountMissingCount);
  assert.ok(month.people <= month.records);
  // Monthly people are deduplicated across programs, not a sum of course-level people.
  assert.ok(month.people <= parts.reduce((n, p) => n + p.people, 0));
  const source = ledger.months.find(m => m.month === month.month)!;
  assert.equal(month.records, source.depositCount);
  assert.equal(month.deposit, source.deposit);
}
for (const program of financialAnalysisData.programs) {
  const profile = paymentMonthProfile(program.name);
  assert.ok(profile, program.name);
  assert.equal(sum(profile.months, 'records'), program.refundReport?.depositCount, program.name);
}
const december = profiles.months[11];
assert.deepEqual([december.people, december.records, december.paidCount, december.deposit], [1, 1, 1, 10000]);
assert.equal(december.peopleBasis, 'single-confirmed-record');
assert.equal(paymentMonthProfile('난타 초급')!.months[11].records, 1);
assert.ok(profiles.programs.filter(p => p.name !== '난타 초급').every(p => p.months[11].records === 0));
assert.equal(ledger.cumulativeUnique, 1067, 'Do not increase annual unique people without identity');
assert.ok(!/memberId|birthDate|accountNumber/.test(JSON.stringify(profiles)), 'Public aggregate must contain no personal source fields');
console.log('PASS latest 12 monthly receipt profiles: 3186 records, 102173000 won; 46 programs, 43 selectors, December 1 person/1 paid record, missing amounts distinct, annual unique unchanged');
