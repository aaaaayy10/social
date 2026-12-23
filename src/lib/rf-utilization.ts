import { attendance, rfSystemAttendance, calculateRfSystemAttendance, isRfCollected } from "@/lib/attendance-analysis";
import reference from "@/data/rf-utilization-reference.json";

export const rfUtilizationReference = reference;
export const rfPrograms = attendance.programs.filter(program => program.type === "rf");
export type RfUtilizationRow = {
  month: string;
  programCode: string;
  name: string;
  attended: number | null;
  sessions: number | null;
  eligible: number | null;
  source: string;
};

// Reuse the original RF dates, source exclusions and verified historical coverage.
// Do not use the current paid snapshot or infer a historic population from it.
export const rfUtilizationRows: RfUtilizationRow[] = rfSystemAttendance.records
  .filter(row => isRfCollected(row) && row.month >= reference.periodStart && row.month <= reference.periodEnd)
  .map(row => {
    const result = calculateRfSystemAttendance(row);
    const adjustments = rfSystemAttendance.adjustments.filter(adjustment =>
      adjustment.month === row.month && adjustment.programCode === row.programCode &&
      row.datedCounts?.some(day => day.date === adjustment.date));
    const correction = adjustments.reduce((sum, adjustment) => sum + adjustment.adoptedTarget - adjustment.ledgerEligible, 0);
    return {
      month: row.month, programCode: row.programCode, name: result.programName,
      attended: result.attended, sessions: result.sessions,
      eligible: result.expected === null ? null : result.expected - correction,
      source: rfSystemAttendance.sources.find(source => source.id === row.sourceId)?.source ?? row.sourceId,
    };
  });

export function summarizeRfUtilization(rows: RfUtilizationRow[]) {
  const complete = rows.length > 0 && rows.every(row => row.attended !== null && row.sessions !== null && row.eligible !== null);
  const attended = rows.length && rows.every(row => row.attended !== null) ? rows.reduce((sum, row) => sum + row.attended!, 0) : null;
  const sessions = rows.length && rows.every(row => row.sessions !== null) ? rows.reduce((sum, row) => sum + row.sessions!, 0) : null;
  const eligible = complete ? rows.reduce((sum, row) => sum + row.eligible!, 0) : null;
  // Compute in integer fifths (80% = 4/5); round only when rendering.
  const target = eligible === null ? null : eligible * reference.goalPercent / 100;
  return {
    attended, sessions, eligible, target,
    rate: complete && target !== null && target > 0 ? attended! / target * 100 : null,
    difference: complete && target !== null ? attended! - target : null,
    status: !complete ? "자료 없음" : sessions === 0 ? "미운영" : "집계 완료",
  };
}

export function selectRfUtilization(period: string, programCode = "all") {
  return rfUtilizationRows.filter(row => (programCode === "all" || row.programCode === programCode) &&
    (period === "all" || (period === "upper" ? row.month <= "2026-08" : period === "lower" ? row.month >= "2026-09" : row.month === period)));
}
