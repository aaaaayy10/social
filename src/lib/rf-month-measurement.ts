import baseline from "@/data/rf-measurement-baseline.json";
import { rfPrograms, rfUtilizationRows } from "@/lib/rf-utilization";
import inputs from "@/data/rf-monthly-measurements.json";

export type RfMonthMeasurement = {
  name: string;
  paid: number | null;
  monthlySessions: number | null;
  monthlyAttended: number | null;
  cumulativeSessions: number | null;
  cumulativeAttended: number | null;
};

export const rfMeasurementBaseline = baseline;
export const rfMonthlyMeasurementInputs = inputs;
export const rfMeasurementMonths = [...new Set([...rfUtilizationRows.map(row => row.month), ...inputs.records.map(row => row.month)])].sort();

export function selectRfMonthMeasurement(month: string, programCode = "all"): RfMonthMeasurement[] {
  return rfPrograms.filter(program => programCode === "all" || programCode === program.code).map(program => {
    const original = baseline.programs.find(row => row.name.replace(/\s/g, "") === program.name.replace(/\s/g, ""))!;
    if (month === "2026-08") return original;
    const historical = baseline.history.find(row => row.month === month)?.programs.find(row => row.name.replace(/\s/g, "") === program.name.replace(/\s/g, ""));
    if (historical) return historical;
    const monthly = inputs.records.find(row => row.code === program.code && row.month === month);
    const snapshot = month === inputs.december.month ? inputs.december.snapshot : inputs.snapshot;
    const later = inputs.records.filter(row => row.code === program.code && row.month > "2026-08" && row.month <= month);
    const requiredMonths = rfMeasurementMonths.filter(value => value > "2026-08" && value <= month);
    const hasCarry = month > "2026-08" && monthly !== undefined && later.length === requiredMonths.length;
    return {
      name: program.name, paid: monthly ? snapshot.programs.find(row => row.code === program.code)?.paid ?? null : null,
      monthlyAttended: monthly ? monthly.dailyCounts.reduce((sum, count) => sum + count, 0) : null,
      monthlySessions: monthly ? monthly.dailyCounts.filter(count => count > 0).length : null,
      cumulativeAttended: hasCarry ? original.cumulativeAttended + later.reduce((sum, row) => sum + row.dailyCounts.reduce((total, count) => total + count, 0), 0) : null,
      cumulativeSessions: hasCarry ? original.cumulativeSessions + later.reduce((sum, row) => sum + row.dailyCounts.filter(count => count > 0).length, 0) : null,
    };
  });
}

// This is the user's RF measurement policy, separate from historical attendance
// denominators: use the measuring month's paid population for all target sessions.
export function summarizeRfMonthMeasurement(rows: RfMonthMeasurement[], cumulative: boolean) {
  const attendedKey = cumulative ? "cumulativeAttended" : "monthlyAttended";
  const sessionsKey = cumulative ? "cumulativeSessions" : "monthlySessions";
  const attended = rows.length > 0 && rows.every(row => row[attendedKey] !== null)
    ? rows.reduce((sum, row) => sum + row[attendedKey]!, 0) : null;
  const sessions = rows.length > 0 && rows.every(row => row[sessionsKey] !== null)
    ? rows.reduce((sum, row) => sum + row[sessionsKey]!, 0) : null;
  const target = rows.length > 0 && rows.every(row => row[sessionsKey] !== null && (row[sessionsKey] === 0 || row.paid !== null))
    ? rows.reduce((sum, row) => sum + (row[sessionsKey] === 0 ? 0 : row.paid! * row[sessionsKey]!), 0) * 80 / 100 : null;
  return { attended, sessions, target, rate: attended !== null && target !== null && target > 0 ? attended / target * 100 : null };
}

export function summarizeRfMeasurementSemesters(month: string, programCode = "all") {
  const rows = selectRfMonthMeasurement(month, programCode);
  const upper = rows.map(row => {
    const original = baseline.programs.find(program => program.name.replace(/\s/g, "") === row.name.replace(/\s/g, ""))!;
    return month <= "2026-08" ? row : { ...row, cumulativeSessions: original.cumulativeSessions, cumulativeAttended: original.cumulativeAttended };
  });
  const lower = rows.map((row, index) => ({ ...row,
    cumulativeSessions: row.cumulativeSessions === null ? null : row.cumulativeSessions - (upper[index].cumulativeSessions ?? 0),
    cumulativeAttended: row.cumulativeAttended === null ? null : row.cumulativeAttended - (upper[index].cumulativeAttended ?? 0),
  }));
  return { upper: summarizeRfMonthMeasurement(upper, true), lower: summarizeRfMonthMeasurement(lower, true), total: summarizeRfMonthMeasurement(rows, true) };
}
