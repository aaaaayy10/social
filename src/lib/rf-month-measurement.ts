import baseline from "@/data/rf-measurement-baseline.json";
import { rfPrograms, rfUtilizationRows } from "@/lib/rf-utilization";

export type RfMonthMeasurement = {
  name: string;
  paid: number | null;
  monthlySessions: number | null;
  monthlyAttended: number | null;
  cumulativeSessions: number | null;
  cumulativeAttended: number | null;
};

export const rfMeasurementBaseline = baseline;

export function selectRfMonthMeasurement(month: string, programCode = "all"): RfMonthMeasurement[] {
  return rfPrograms.filter(program => programCode === "all" || programCode === program.code).map(program => {
    const original = baseline.programs.find(row => row.name.replace(/\s/g, "") === program.name.replace(/\s/g, ""))!;
    if (month === "2026-08") return original;
    const historical = baseline.history.find(row => row.month === month)?.programs.find(row => row.name.replace(/\s/g, "") === program.name.replace(/\s/g, ""));
    if (historical) return historical;
    const monthly = rfUtilizationRows.find(row => row.programCode === program.code && row.month === month);
    const later = rfUtilizationRows.filter(row => row.programCode === program.code && row.month > "2026-08" && row.month <= month);
    const hasCarry = month > "2026-08" && monthly !== undefined;
    return {
      name: program.name, paid: null,
      monthlyAttended: monthly?.attended ?? null, monthlySessions: monthly?.sessions ?? null,
      cumulativeAttended: hasCarry && later.every(row => row.attended !== null) ? original.cumulativeAttended + later.reduce((sum, row) => sum + row.attended!, 0) : null,
      cumulativeSessions: hasCarry && later.every(row => row.sessions !== null) ? original.cumulativeSessions + later.reduce((sum, row) => sum + row.sessions!, 0) : null,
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
