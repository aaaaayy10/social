"use client";

import { useState } from "react";
import { instructorFees, instructorFeeRows, selectInstructorFeeRows, instructorPeriodTotals, instructorFeePeriodOptions, type InstructorFeePeriod, normalizeFeeSearch, instructorFinancialAsOf, instructorFinancialSource } from "@/lib/instructor-fees";
import { AnalysisPanel, downloadCsv, money, percent, tableCell } from "@/components/program-analysis-ui";
import { VisualBars, VisualDonut } from "@/components/analysis-v25-charts";
import { StatCard, StatsGrid } from "@/components/page-shell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type Metric = "total" | "depositDifference" | "balanceDifference";
const displayMoney = (value: number | null) => value === null ? "자료 없음" : money(value);
const signedMoney = (value: number | null) => value !== null && value > 0 ? `+${money(value)}` : displayMoney(value);
function orderedRows(rows: typeof instructorFeeRows, search: string, metric: Metric, ascending: boolean) {
  return rows.filter(row => normalizeFeeSearch(row.name).includes(normalizeFeeSearch(search))).sort((a, b) => {
    const left = a[metric], right = b[metric];
    if (left === null) return right === null ? a.name.localeCompare(b.name, "ko") : 1;
    if (right === null) return -1;
    return (left - right) * (ascending ? 1 : -1) || a.name.localeCompare(b.name, "ko");
  });
}

export function InstructorFeeAnalysis() {
  const [period, setPeriod] = useState<InstructorFeePeriod>("all");
  const expensePeriod = instructorFees.periodDefinitions[period];
  const periodRows = selectInstructorFeeRows(period);
  const [expenseSearch, setExpenseSearch] = useState("");
  const [expenseAscending, setExpenseAscending] = useState(false);
  const [comparisonSearch, setComparisonSearch] = useState("");
  const [comparisonSort, setComparisonSort] = useState("depositDifference-desc");
  const metric: Metric = comparisonSort.startsWith("balance") ? "balanceDifference" : "depositDifference";
  const expenses = orderedRows(periodRows, expenseSearch, "total", expenseAscending);
  const comparisons = orderedRows(periodRows, comparisonSearch, metric, comparisonSort.endsWith("asc"));
  const fee = periodRows.reduce((sum, row) => sum + row.fee, 0);
  const transport = periodRows.reduce((sum, row) => sum + row.transport, instructorFees.unallocatedTransport);
  const total = fee + transport;
  const matched = periodRows.filter(row => row.deposit !== null && row.balance !== null);
  const matchedExpense = matched.reduce((sum, row) => sum + row.total, 0);
  const matchedDeposit = matched.reduce((sum, row) => sum + row.deposit!, 0);
  const matchedBalance = matched.reduce((sum, row) => sum + row.balance!, 0);
  const exportComparison = () => downloadCsv(`강사료-수납환불-비교-${period}.csv`, [
    ["프로그램", `${expensePeriod} 강사료`, "배분된 교통비", "지출 합계(강사료+교통비)", `수납금액(${instructorFinancialAsOf}누계)`, `환불액(${instructorFinancialAsOf}누계)`, `차인잔액(${instructorFinancialAsOf}누계)`, "수납금액-강사료·교통비", "차인잔액-강사료·교통비"],
    ...comparisons.map(row => [row.name, row.fee, row.transport, row.total, row.deposit, row.refund, row.balance, row.depositDifference, row.balanceDifference]),
  ]);
  const exportAudit = () => downloadCsv("강사료-원본대조-정정내역.csv", [
    ["월","프로그램","기존 강사료","원본 강사료","강사료 정정 차액","기존 교통비","원본 교통비","근거"],
    ...instructorFees.audit.corrections.map(row=>[row.month,row.name,row.beforeFee,row.fee,row.fee-row.beforeFee,row.beforeTransport,row.transport,row.source]),
  ]);
  return <section aria-label="강사료 지출 및 수납 비교" className="space-y-5">
    <div><h2 className="text-xl font-semibold">강사료 지출 현황</h2><p className="mt-2 text-xs leading-6 text-muted-foreground">{instructorFees.period} 합산 · 강사료에 재능기부 교통비 포함 · 수납·환불은 {instructorFinancialAsOf} 사용자 확인 포함 연간 누계로 집계 범위가 다릅니다.</p></div>
    <div className="rounded-xl border bg-sky-50/60 p-4 text-xs leading-6" aria-label="강사료 원본 대조 결과"><strong>{instructorFees.audit.checkedOn} 원본 지급명단 {instructorFees.audit.documentCount}건 대조 완료</strong><p>난타 초급은 전 기간 강사료 0원입니다. 단가×횟수·지급행·소계·문서 총액을 대조해 월별 {instructorFees.audit.corrections.length}개 전사 내역을 정정했습니다. 반기·분기·연간 합계와 비교 금액은 정정된 원본 금액을 사용합니다.</p></div>
    <section aria-label="상반기 하반기 강사료 지출 총액" className="space-y-4"><StatsGrid className="grid-cols-1 md:grid-cols-3">{instructorPeriodTotals.map(row => <StatCard key={row.period} label={row.label} value={money(row.total)} description={`강사료 ${money(row.fee)} + 교통비 ${money(row.transport)}`} />)}</StatsGrid><label className="flex flex-wrap items-center gap-3 text-sm font-semibold">강사료 집계 기간<select aria-label="강사료 집계 기간" value={period} onChange={event => setPeriod(event.target.value as InstructorFeePeriod)} className="h-10 max-w-full rounded-lg border bg-card px-3">{instructorFeePeriodOptions.map(value=><option key={value} value={value}>{instructorFees.periodDefinitions[value]}</option>)}</select></label><p className="text-xs leading-6 text-muted-foreground">{instructorFees.periodBasis} 아래 KPI·차트·지출표·비교표·CSV는 선택 기간의 지출을 적용합니다. 수납·환불은 연간 누계이므로 반기·분기 지출과의 차액을 해당 기간의 손익으로 해석하지 않습니다. {instructorFees.quarterBasis}</p></section>
    <StatsGrid className="grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label={`${expensePeriod} 지출 합계`} value={money(total)} description="강사료 + 교통비 · 전체 배분 완료" tone="brand" />
      <StatCard label="강사료" value={money(fee)} description="풀잎합창단 지휘·반주 합산 · 교통비 제외" />
      <StatCard label="재능기부 교통비" value={money(transport)} description="선택 기간의 재능기부 교통비 합계" />
      <StatCard label="강사료·교통비 지출 프로그램" value={`${periodRows.filter(row => row.total > 0).length}개`} description={`제외 대상 반영 후 전체 ${instructorFeeRows.length}개 연결`} />
    </StatsGrid>
    <div className="grid gap-5 xl:grid-cols-2">
      <AnalysisPanel title="지출 구성" description={`${expensePeriod} 전체 지급 자료 · 비중은 전체 지출 대비`}><VisualDonut label="강사료와 교통비 구성" unit="원" denominator={total} centerLabel="전체 지출" values={[{label:"강사료",value:fee},{label:"교통비",value:transport}]} /></AnalysisPanel>
      <AnalysisPanel title="지출 상위 프로그램" description="강사료+배분된 교통비 · 상위 8개 · 전체 지출 대비 비중"><VisualBars label="강사료 지출 상위 프로그램" unit="원" values={orderedRows(periodRows, "", "total", false).slice(0,8).map(row=>({label:row.name,value:row.total,share:total ? row.total/total*100 : null}))} /></AnalysisPanel>
    </div>
    <p className="rounded-xl border bg-card p-4 text-xs leading-6">{instructorFees.unallocatedReason} 자료에 없는 강사료는 사용자 확인 기준 무료 강의 0원이며, 교통비가 있는 무료 강의는 교통비만 지출로 표시합니다. 수납·환불의 빈칸은 0원이 아닌 ‘자료 없음’으로 유지합니다.</p>
    <AnalysisPanel title={`프로그램별 ${expensePeriod} 강사료 지출 합계`} description="검색·정렬은 이 표에 적용 · 합계는 강사료+배분된 교통비 · 월별 표 없이 기간 합산">
      <div className="flex flex-wrap gap-3"><Input aria-label="강사료 지출 프로그램 검색" placeholder="프로그램명 검색" value={expenseSearch} onChange={event=>setExpenseSearch(event.target.value)} className="min-w-0 flex-1" /><select aria-label="강사료 지출 정렬" className="h-10 rounded-lg border bg-card px-3 text-sm" value={expenseAscending ? "asc" : "desc"} onChange={event=>setExpenseAscending(event.target.value === "asc")}><option value="desc">지출 많은 순</option><option value="asc">지출 적은 순</option></select></div>
      <p className="mt-3 text-xs" aria-live="polite">전체 {instructorFeeRows.length}개 중 {expenses.length}개 표시</p>
      <div className="mt-3 overflow-x-auto"><table className="w-full text-xs"><caption className="sr-only">프로그램별 강사료 지출 합계</caption><thead><tr><th scope="col" className="p-3 text-left">프로그램</th>{["강사료", "교통비(배분 완료)", `${expensePeriod} 지출 합계`].map(label=><th key={label} scope="col" className={tableCell}>{label}</th>)}</tr></thead><tbody>{expenses.map(row=><tr key={row.name} className="border-t"><th scope="row" className="whitespace-nowrap p-3 text-left font-normal">{row.name}</th><td className={tableCell}>{money(row.fee)}</td><td className={tableCell}>{money(row.transport)}</td><td className={tableCell}>{money(row.total)}</td></tr>)}{!expenses.length&&<tr><td colSpan={4} className="p-6 text-center">검색 조건에 맞는 프로그램이 없습니다.</td></tr>}</tbody></table></div>
      <p className="mt-3 text-xs">{expensePeriod} 교통비를 프로그램별로 모두 배분했습니다. 위 검색은 프로그램별 목록에만 적용하며 상단 대시보드는 전체 43개 대상 기준입니다.</p>
    </AnalysisPanel>
    <AnalysisPanel title="강사료 지출·수납·환불 비교" description={`지출은 ${expensePeriod}, 수납·환불은 ${instructorFinancialAsOf} 연간 누계 · 동일 기간 손익이 아니며 기타 사업비를 포함하지 않습니다.`}>
      <div className="mb-4 grid gap-3 sm:grid-cols-2"><p className="rounded-xl bg-secondary/50 p-4 text-xs leading-6">수납금액 − {expensePeriod} 강사료<br /><strong className="text-lg">{signedMoney(matchedDeposit-matchedExpense)}</strong></p><p className="rounded-xl bg-secondary/50 p-4 text-xs leading-6">차인잔액 − {expensePeriod} 강사료<br /><strong className="text-lg">{signedMoney(matchedBalance-matchedExpense)}</strong></p></div>
      <p className="mb-4 text-xs leading-6 text-muted-foreground">비교 요약의 {expensePeriod} 강사료에는 교통비가 포함되며, 수납금액·차인잔액이 모두 있는 {matched.length}개 프로그램을 합산합니다. 플러스(+)는 수납금액 또는 차인잔액이 지출보다 큰 경우, 마이너스(−)는 강사료·교통비 지출이 더 큰 경우입니다. 상단 대시보드·요약은 전체 대상 기준이며 각 검색·정렬은 해당 표와 비교 CSV에만 적용됩니다.</p>
      <div className="flex flex-wrap gap-3"><Input aria-label="강사료 수납 비교 프로그램 검색" placeholder="프로그램명 검색" value={comparisonSearch} onChange={event=>setComparisonSearch(event.target.value)} className="min-w-0 flex-1" /><select aria-label="강사료 수납 비교 정렬" value={comparisonSort} onChange={event=>setComparisonSort(event.target.value)} className="h-10 max-w-full rounded-lg border bg-card px-3 text-sm"><option value="depositDifference-desc">수납금액 − 강사료·교통비 높은 순</option><option value="depositDifference-asc">수납금액 − 강사료·교통비 낮은 순</option><option value="balanceDifference-desc">차인잔액 − 강사료·교통비 높은 순</option><option value="balanceDifference-asc">차인잔액 − 강사료·교통비 낮은 순</option></select><Button variant="outline" onClick={exportComparison}>강사료 비교 CSV</Button></div>
      <p className="mt-3 text-xs" aria-live="polite">전체 {instructorFeeRows.length}개 중 {comparisons.length}개 표시 · 자료 없음은 정렬 마지막</p>
      <div className="mt-3 overflow-x-auto"><table className="w-full text-xs"><caption className="sr-only">강사료 지출 수납 환불 비교표</caption><thead><tr><th scope="col" className="p-3 text-left">프로그램</th>{[`${expensePeriod} 지출 강사료·교통비`, "수납금액", "환불액", "차인잔액", "수납금액 − 강사료·교통비", "차인잔액 − 강사료·교통비"].map(label=><th scope="col" key={label} className={tableCell}>{label}</th>)}</tr></thead><tbody>{comparisons.map(row=><tr key={row.name} className="border-t"><th scope="row" className="whitespace-nowrap p-3 text-left font-normal">{row.name}</th>{[row.total,row.deposit,row.refund,row.balance,row.depositDifference,row.balanceDifference].map((value,index)=><td key={index} className={tableCell}>{index >= 4 ? signedMoney(value) : displayMoney(value)}</td>)}</tr>)}{!comparisons.length&&<tr><td colSpan={7} className="p-6 text-center">검색 조건에 맞는 프로그램이 없습니다.</td></tr>}</tbody></table></div>
    </AnalysisPanel>
    <details className="rounded-2xl border bg-card p-5 text-xs leading-6"><summary className="cursor-pointer font-semibold">강사료 출처·합산 기준</summary><p className="mt-3">출처: {instructorFees.source} · {instructorFees.policy}</p><p>요가 2 대체수업 지급액을 본수업과 합산했습니다. 6월 풀잎합창단 반주자 300,000원+50,000원을 모두 포함했습니다. 원본 PDF의 11월 320,000원은 난타 중급 지급액이며 난타 초급은 전 기간 0원입니다. 3월 캘리그라피 초급은 서로 다른 두 지급행을 합산했고, 9월 스마트폰 초급은 40,000원×2회=80,000원입니다.</p><p>수납·환불 금액은 {instructorFinancialSource}의 프로그램별 집계를 직접 참조합니다. 차인잔액은 수납액에서 환불액을 차감하며, 환불액 열이 빈 프로그램을 실제 환불 0원으로 표시하지 않습니다. 프로그램명·집계 금액만 사용하며 강사명·계좌번호는 보관하지 않습니다.</p><p>선택 기간 지출 {money(total)} = 강사료 {money(fee)} + 교통비 {money(transport)}. 교통비 중 배분 완료 {money(transport-instructorFees.unallocatedTransport)}, 미배분 {money(instructorFees.unallocatedTransport)}. 강사료 구성 비중 {percent(fee,total)}.</p></details>
    <details className="rounded-2xl border bg-card p-5 text-xs leading-6"><summary className="cursor-pointer font-semibold">원본 대조 및 정정 내역</summary><p className="mt-3">월별 원본 전체를 대조한 정정 이력으로, 위 기간·검색 필터와는 별개입니다. 11월 난타 초급으로 잘못 분류했던 금액은 원본의 난타 중급으로 바로잡았습니다.</p><Button className="my-3" variant="outline" onClick={exportAudit}>원본대조 정정내역 CSV</Button><div className="overflow-x-auto"><table className="w-full min-w-[580px]"><caption className="sr-only">월별 강사료 원본 대조 정정 내역</caption><thead><tr>{["월","프로그램","기존 강사료","원본 강사료","차이"].map(h=><th className={tableCell} scope="col" key={h}>{h}</th>)}</tr></thead><tbody>{instructorFees.audit.corrections.map(r=><tr className="border-t" key={r.month+'-'+r.name}><td className={tableCell}>{r.month}월</td><th scope="row" className="p-3 text-left font-normal">{r.name}</th><td className={tableCell}>{money(r.beforeFee)}</td><td className={tableCell}>{money(r.fee)}</td><td className={tableCell}>{signedMoney(r.fee-r.beforeFee)}</td></tr>)}</tbody></table></div><p className="mt-3">일반 강사료·교통비·합창단의 문서별 합계를 모두 대조했습니다. 합창단은 지휘·반주 소계를 한 프로그램으로 합치며 재원별 분할액과 소계를 중복 가산하지 않습니다.</p></details>
  </section>;
}
