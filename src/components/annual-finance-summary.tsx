import reporting from "@/data/dashboard-reporting.json";
import fees from "@/data/instructor-fees.json";
import { StatCard, StatsGrid } from "@/components/page-shell";
import { money, number } from "@/components/program-analysis-ui";

export function AnnualFinanceSummary() {
  const expense=fees.programs.reduce((sum,row)=>sum+row.fee+row.transport,0);
  return <section aria-label="오늘 기준 연간 수납 환불 및 지출 요약" className="space-y-3">
    <h2 className="text-sm font-semibold">{reporting.asOf} · 연간 누적 수납·환불 및 강사료</h2>
    <StatsGrid className="grid-cols-2 xl:grid-cols-3">
      <StatCard label="연간 누적 수납 기록" value={number(reporting.annual.paymentRecords)+"건"} description="반복 수납 포함 · 서로 다른 실인원 아님" />
      <StatCard label="연간 누적 환불 기록" value={number(reporting.annual.refundRecords)+"건"} description="반복 환불 포함 · 전체 프로그램 기준" />
      <StatCard label="연간 수납액" value={money(reporting.annual.deposit)} description="난타 초급 12월 추가 10,000원 포함" />
      <StatCard label="연간 환불액" value={money(reporting.annual.refund)} description="사용자 확인 전체 환불 합계" />
      <StatCard label="수납 − 환불 잔액" value={money(reporting.annual.balance)} description="강사료 차감 전 잔액" />
      <StatCard label="2~12월 강사료·교통비 지출" value={money(expense)} description="세전 지급총액 · 합창단 지휘·반주 합산" />
    </StatsGrid>
    <p className="text-xs leading-6 text-muted-foreground">수납−환불−강사료·교통비 참고 잔액: <strong>{money(reporting.annual.balance-expense)}</strong>. 기타 사업비는 포함하지 않은 비교이며 전체 사업 손익을 뜻하지 않습니다.</p>
  </section>;
}
