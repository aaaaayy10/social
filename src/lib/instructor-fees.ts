import fees from "@/data/instructor-fees.json";
import details from "@/data/program-details.json";
import { includedInFinancialAnalysis } from "@/lib/financial-analysis-scope";

const key = (name: string) => name.normalize("NFKC").replace(/\s/g, "").toLocaleLowerCase("ko-KR");
const names = [...new Set([...details.programs.map(row => row.name), ...details.refundReport.programs.map(row => row.name), ...fees.programs.map(row => row.name)])].filter(includedInFinancialAnalysis);

export const instructorFees = fees;
export type InstructorFeeQuarter = "q1" | "q2" | "q3" | "q4";
export type InstructorFeePeriod = "all" | "upper" | "lower" | InstructorFeeQuarter;
export const instructorFeePeriodOptions = ["all", "upper", "lower", "q1", "q2", "q3", "q4"] as const;
export const instructorFinancialAsOf = details.refundReport.periodEnd;
export const instructorFinancialSource = details.refundReport.source;
export function selectInstructorFeeRows(period: InstructorFeePeriod = "all") { return names.map(name => {
  const expense = fees.programs.find(row => key(row.name) === key(name));
  const report = details.refundReport.programs.find(row => key(row.name) === key(name));
  const selected = period === "all" ? expense : period === "upper" || period === "lower" ? expense?.periods[period] : expense?.quarters[period];
  const fee = selected?.fee ?? 0;
  const transport = selected?.transport ?? 0;
  const total = fee + transport;
  const deposit = report?.deposit ?? null;
  const refund = report?.refund ?? null;
  const balance = report?.balance ?? null;
  return { name, fee, transport, total, deposit, refund, balance,
    depositDifference: deposit === null ? null : deposit - total,
    balanceDifference: balance === null ? null : balance - total };
}); }
export const instructorFeeRows = selectInstructorFeeRows();
export const instructorPeriodTotals = (["all", "upper", "lower"] as const).map(period => ({period, label: fees.periodDefinitions[period], ...selectInstructorFeeRows(period).reduce((sum,row)=>({fee:sum.fee+row.fee,transport:sum.transport+row.transport,total:sum.total+row.total}),{fee:0,transport:0,total:0})}));
export const instructorQuarterTotals = (["q1", "q2", "q3", "q4"] as const).map(period => ({period, label: fees.periodDefinitions[period], ...selectInstructorFeeRows(period).reduce((sum,row)=>({fee:sum.fee+row.fee,transport:sum.transport+row.transport,total:sum.total+row.total}),{fee:0,transport:0,total:0})}));
export const normalizeFeeSearch = key;
