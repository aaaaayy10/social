"use client";
import { paymentMonthProfile, paymentMonthProfiles } from "@/lib/payment-month-profile";
import { AnnualFinanceSummary } from "@/components/annual-finance-summary";

import { currentEnrollment } from "@/lib/program-metrics";
import { PopulationSummary } from "@/components/population-summary";
import { programMetrics } from "@/lib/program-metrics";
import { MoneyMonths, VisualBars, VisualDonut } from "@/components/analysis-v25-charts";
import { useState } from "react";
import { Download, Search } from "lucide-react";
import { financialAnalysisData as data } from "@/lib/financial-analysis-scope";
import { PageHeader, PageShell, StatCard, StatsGrid } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AnalysisBars, AnalysisPanel, downloadCsv, money, number, percent, tableCell } from "@/components/program-analysis-ui";

type Sort = "amount" | "refund" | "registrants" | "averageAge" | "name";

export function ProgramDetailAnalysis() {
  const financialAsOf = data.refundReport.periodEnd;
  const [selected, setSelected] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>("amount");
  const [refundOnly, setRefundOnly] = useState(false);
  const program = data.programs.find(row => row.id === selected);
  const current = program ?? data.total;
  const title = program?.name ?? "전체 명부";
  const monthlyProfile = paymentMonthProfile(program?.name);
  const receiptMonths = monthlyProfile?.months ?? [];
  const report = program ? program.refundReport : data.refundReport.totals;
  const filtered = data.programs.filter(row => row.name.replace(/\s/g, "").includes(search.replace(/\s/g, "")) && (!refundOnly || row.refundReport !== null)).sort((a, b) => {
    if (sort === "name") return a.name.localeCompare(b.name, "ko");
    if (sort === "refund" || sort === "amount") {
      const left = sort === "refund" ? a.refundReport?.refund : a.refundReport?.deposit;
      const right = sort === "refund" ? b.refundReport?.refund : b.refundReport?.deposit;
      if (left == null) return right == null ? 0 : 1;
      if (right == null) return -1;
      return right - left;
    }
    return b[sort] - a[sort];
  });
  const financialRows = program ? data.refundReport.programs.filter(row => row.name === program.name) : data.refundReport.programs;
  const financialProgramLedger = program ? programMetrics.ledger.programs.find(row => row.name === program.name) : null;
  const financialMonths = Array.from({length:12},(_,i)=>{
    const month = programMetrics.ledgerAsOf.slice(0,4) + '-' + String(i+1).padStart(2,'0');
    const entry = program ? financialProgramLedger?.months.find(row=>row.month===month) : programMetrics.ledger.months.find(row=>row.month===month);
    const deposit = entry?.deposit ?? null, refund = entry?.refund ?? null;
    return {month,deposit,refund,balance:deposit === null || refund === null ? null : deposit-refund};
  });
  function exportCsv() {
    downloadCsv(`프로그램_세부분석_${data.asOf}.csv`, [["프로그램", "성별·연령 명부 실인원", "인구통계 원자료 기록", "유료 기록(인구통계 원자료)", "0원 기록", "남", "여", "평균 만 나이", "나이 제외", "현재 등록 건수", "현재 수납 건수", "수납 기록 건수(최신 명부)", "환불 기록 건수(최신 명부)", "환불보고서 환불액", "환불보고서 입금액", "환불보고서 차인잔액", "성별·연령 명부 기준일", "금액 기준일", "등록·수납 현황표 기준일"], ...filtered.map(row => [row.name, row.registrants, row.records, row.paidCount, row.zeroCount, row.genders.male, row.genders.female, row.averageAge, row.ageUnknown, currentEnrollment(row.name)?.applications ?? null, currentEnrollment(row.name)?.paid ?? null, row.refundReport?.depositCount ?? null, row.refundReport?.count ?? null, row.refundReport?.refund ?? null, row.refundReport?.deposit ?? null, row.refundReport?.balance ?? null, data.asOf, financialAsOf, programMetrics.asOf])]);
  }
  function exportRefundCsv() {
    downloadCsv(`수납_환불_원본대조_${financialAsOf}.csv`, [["프로그램", "수납 기록 건수", "입금액", "환불 기록 건수", "환불액", "차인잔액", "자료 기준일"], ...data.refundReport.programs.map(row => [row.name, row.depositCount, row.deposit, row.count, row.refund, row.balance, financialAsOf]), ["제외 프로그램 반영 합계", data.refundReport.totals.depositCount, data.refundReport.totals.deposit, data.refundReport.totals.count, data.refundReport.totals.refund, data.refundReport.totals.balance, financialAsOf]]);
  }
  return <PageShell>
    <PageHeader title="수납/환불 세부 분석" eyebrow={`수납·환불 ${financialAsOf} · 성별·연령 명부 ${data.asOf}`} description="금액은 최신 수납·환불 세부 PDF의 행을 합산하고, 성별·연령은 해당 정보가 있는 기존 명부 범위를 유지합니다." actions={<Button variant="outline" onClick={exportCsv} disabled={!filtered.length}><Download className="size-4" />비교표 CSV 다운로드</Button>} />



    <p className="rounded-xl border bg-card p-4 text-xs leading-6">이 화면의 프로그램 목록·금액표·강사료·CSV는 치매예방교실, 찾아가는 시니어 디지털 스쿨, 건강100세 운동교실, 생활체조를 제외합니다. 금액과 거래 건수는 제외 대상을 반영해 집계합니다. 이번 제외 프로그램의 금액 열은 미기재이며, 원본 전체 금액과 제외 후 기재 금액 합계가 같음을 대조했습니다. 아래 명부 인구통계 참고자료는 중복 제거 원본 전체 범위로 유지하며 43개 프로그램의 실인원으로 해석하지 않습니다.</p>
    <AnnualFinanceSummary />
    <p className="text-xs leading-6 text-muted-foreground">위 요약은 연간 전체 프로그램의 수납 3,186건·환불 475건입니다. 아래 분석은 기존 지정 4개 프로그램을 제외한 43개 프로그램으로, 전체 선택 시 수납 2,777건·환불 376건입니다. 금액 미기재 제외 프로그램으로 인해 금액 합계는 같지만 거래 건수 범위는 다릅니다.</p>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"><label htmlFor="detail-program" className="text-sm font-semibold">상세 분석 대상</label><select id="detail-program" value={selected} onChange={event => setSelected(event.target.value)} className="h-10 w-full max-w-full rounded-lg border bg-card px-3 text-sm sm:w-72"><option value="all">전체 대상 (명부 참고는 원본 전체)</option>{data.programs.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></div>
    <section aria-label="수납·환불 금액표" className="space-y-3"><h2 className="text-lg font-semibold">{program?.name ?? "전체"} · 환불·수납 금액표 기준</h2><p className="text-xs leading-6 text-muted-foreground">{data.refundReport.periodLabel} · {data.refundReport.source} ({data.refundReport.sourcePages}쪽, 원본 46개 중 제외 대상 반영 {data.refundReport.programs.length}개 프로그램). 금액은 기존 수납·환불 세부 PDF 합계와 사용자 확인 추가 수납을 합산했습니다. 수납·환불 건수는 원장 행 합계로, 반복 거래를 포함하므로 이용자 실인원과 구분합니다.</p><StatsGrid className="grid-cols-2 xl:grid-cols-3">
      <StatCard label="수납 기록 건수" value={report?.depositCount == null ? "—" : `${number(report.depositCount)}건`} description="수납 기록 건수 · 반복 납부 포함 · 실인원 아님" />
      <StatCard label="환불 기록 건수" value={report?.count == null ? "—" : `${number(report.count)}건`} description="환불 기록 건수 · 반복 환불 포함 · 실인원 아님" />
      <StatCard label="환불액" value={money(report?.refund ?? null)} description="환불보고서 기재 금액" tone="warning" />
      <StatCard label="수납액(원본 입금액)" value={money(report?.deposit ?? null)} description="기존 원장 + 사용자 확인 추가 수납" />
      <StatCard label="차인잔액" value={money(report?.balance ?? null)} description="확인된 전체 수납액 − 환불액" tone="positive" />
      <StatCard label="환불금액 비중" value={report?.refund == null || report?.deposit == null ? "—" : percent(report.refund, report.deposit)} description="원본 환불액 ÷ 입금액" />
    </StatsGrid><p className="text-xs text-muted-foreground">—는 원본 빈칸 또는 보고서 대상 외 항목입니다. 원본의 빈칸을 임의의 0원으로 바꾸지 않았습니다.</p><Button variant="outline" onClick={exportRefundCsv}><Download className="size-4" />환불보고서 CSV 다운로드</Button></section>
    <section aria-label="수납 환불 추가 시각화" className="grid gap-5 xl:grid-cols-2">
      <AnalysisPanel title="월별 수납·환불액 비교" description={program ? title + ' · 입금월/환불월별 기재 금액 합계' : programMetrics.financialAsOf + ' 수납·환불 세부 명부 · 전체 입금일/환불일 기준'}><MoneyMonths rows={financialMonths} kind="comparison" unavailable={!!program && !financialProgramLedger} /><p className="mt-3 text-xs leading-6 text-muted-foreground">월별 금액은 기존 원장에 사용자 확인된 12월 난타 초급 수납 10,000원(1건)을 추가합니다. 프로그램 선택도 적용되며, 거래가 있어도 금액 열이 전부 빈 달은 자료 없음으로 표시합니다. 12월은 알려주신 추가 거래만 반영했으며, 개인별 원장은 미제공입니다.</p></AnalysisPanel>
      <AnalysisPanel title="월별 차인액 추이" description={program ? title + ' · 입금월/환불월별 기재 금액 합계' : programMetrics.financialAsOf + ' · 같은 월 수납액 − 환불액 · 전체 명부'}><MoneyMonths rows={financialMonths} kind="balance" unavailable={!!program && !financialProgramLedger} /></AnalysisPanel>
      <AnalysisPanel title={(program?.name ?? '전체') + ' · 환불금액 비중 시각화'} description={data.refundReport.periodLabel + ' · 환불금액/수납액 · 인원 비율 아님'}><VisualDonut label="환불금액 비중 도넛차트" unit="원" centerLabel="수납액" denominator={report?.deposit ?? null} values={[{label:'환불액',value:report?.refund ?? null,color:'#d19861'},{label:'차인잔액',value:report?.balance ?? null,color:'#557ead'}]} /><p className="mt-3 text-xs leading-6 text-muted-foreground">원본의 빈칸은 0원으로 채우지 않습니다. 금액이 미기재되었거나 수납액이 0원이면 비중을 집계하지 않습니다.</p></AnalysisPanel>
      <AnalysisPanel title={(program ? title : '프로그램별') + ' · 수납액 비교'} description={financialAsOf + ' 최신 수납·환불 명부 · ' + (program ? '선택 프로그램' : '금액 기재 상위 10개') + ' · 비중은 전체 수납액 대비'}><VisualBars label="프로그램 수납액 비교 시각화" unit="원" values={[...financialRows].filter(row=>row.deposit!==null).sort((a,b)=>(b.deposit ?? 0)-(a.deposit ?? 0)).slice(0,10).map(row=>({label:row.name,value:row.deposit,share:data.refundReport.totals.deposit ? row.deposit!/data.refundReport.totals.deposit*100 : null}))} /></AnalysisPanel>
      <AnalysisPanel title={(program ? title : '프로그램별') + ' · 환불액 비교'} description={financialAsOf + ' 최신 수납·환불 명부 · ' + (program ? '선택 프로그램' : '금액 기재 상위 10개') + ' · 비중은 전체 환불액 대비'}><VisualBars label="프로그램 환불액 비교 시각화" unit="원" values={[...financialRows].filter(row=>row.refund!==null).sort((a,b)=>(b.refund ?? 0)-(a.refund ?? 0)).slice(0,10).map(row=>({label:row.name,value:row.refund,share:data.refundReport.totals.refund ? row.refund!/data.refundReport.totals.refund*100 : null,color:'#c9905e'}))} /><p className="mt-3 text-xs text-muted-foreground">환불 금액 미기재 프로그램은 순위에서 제외합니다.</p></AnalysisPanel>
      <AnalysisPanel title={(program ? title : '프로그램별') + ' · 차인액 비교'} description={financialAsOf + ' 최신 수납·환불 명부 차인잔액 · 상위 10개 · 전체 차인잔액 대비 비중'}><VisualBars label="프로그램 차인액 비교 시각화" unit="원" values={[...financialRows].filter(row=>row.balance!==null).sort((a,b)=>(b.balance ?? 0)-(a.balance ?? 0)).slice(0,10).map(row=>({label:row.name,value:row.balance,share:data.refundReport.totals.balance ? row.balance!/data.refundReport.totals.balance*100 : null,color:'#639c90'}))} /></AnalysisPanel>
    </section>
    <details className="rounded-2xl border bg-card p-4"><summary className="cursor-pointer text-sm font-semibold">공통 인원·명부 집계 기준 펼치기</summary><div className="mt-4 space-y-4">
    <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-5 text-xs leading-6 text-sky-950"><strong>자료 기준일: {data.asOf}</strong><p>명부에는 {data.total.firstDate}~{data.total.lastDate} 입금 기록이 있습니다. 수납액·환불액·차인잔액은 {financialAsOf} 최신 세부 명부를 사용합니다. 성별·연령은 {data.asOf} 기존 명부이며 집계기간을 혼합하지 않습니다. 현재 등록·수납은 {programMetrics.asOf} 현황표입니다.</p></div>    <PopulationSummary />
    <p className="rounded-xl border bg-secondary/50 p-4 text-xs leading-6">최신 수납 명부 누적 실인원은 {number(programMetrics.cumulativeUnique)}명입니다. 아래 성별·연령 분석은 개인정보 항목이 확보된 기존 명부 {number(programMetrics.demographicUnique)}명 범위이며, 신규 명부 전체의 성별·연령으로 확대 추정하지 않습니다.</p></div></details>
    <details className="rounded-2xl border bg-card p-4"><summary className="cursor-pointer text-sm font-semibold">누적 명부 참고 지표 펼치기</summary>
    <section aria-label={`${title} 핵심 지표`} aria-live="polite" className="space-y-3"><h2 className="text-lg font-semibold">{title} · 세부 현황 기준</h2><StatsGrid className="grid-cols-2 xl:grid-cols-4">
      <StatCard label="인구통계 원자료 기록 건수" value={`${number(current.records)}건`} description={`${data.sourceAsOf} 원자료 · 반복 기록 포함 · 최신 수납 건수와 구분`} tone="brand" />
      <StatCard label="고유 이용자·강좌 조합" value={`${number(current.programEnrollments)}개`} description="이용자번호+강좌 기준 · 참고 지표" />
      <StatCard label="성별·연령 명부 실인원" value={`${number(current.registrants)}명`} description="이용자번호 중복 제외" />
      <StatCard label="평균 만 나이" value={`${current.averageAge.toFixed(1)}세`} description={`${data.asOf} 기준 · 유효 ${number(current.ageKnown)}명`} />
    </StatsGrid><p className="text-xs leading-6 text-muted-foreground">남 {number(current.genders.male)}명 · 여 {number(current.genders.female)}명 · 나이 제외 {current.ageUnknown}명. 명부의 환불금액 열은 전부 미기재입니다. 이 빈칸을 실제 환불 0원으로 해석하지 않습니다.</p></section>
    </details>
    <details className="rounded-2xl border bg-card p-4"><summary className="cursor-pointer text-sm font-semibold">기존 월별 금액·명부 참고 분석 펼치기</summary><p className="mt-3 text-xs text-muted-foreground">아래 월별 수납액·환불액은 전체 세부 명부 기준의 고정 참고자료입니다. 나머지 명부 분석은 상세 분석 대상 선택을 적용합니다.</p><div className="mt-5 space-y-5">    <div className="grid gap-5 xl:grid-cols-2"><AnalysisPanel title="월별 수납액" description="최신 수납 세부 명부 · 실제 입금월 기준"><AnalysisBars entries={programMetrics.ledger.months.map(row => ({ label: row.month, value: row.deposit }))} unit="원" /></AnalysisPanel><AnalysisPanel title="월별 환불액" description="최신 환불 세부 명부 · 실제 환불 처리월 기준"><AnalysisBars entries={programMetrics.ledger.months.map(row => ({ label: row.month, value: row.refund }))} unit="원" color="#b07a43" /></AnalysisPanel></div>
    <div className="grid gap-5 xl:grid-cols-2">
      <AnalysisPanel title={`${title} · 연령 분포`} description={`${data.asOf} 사용자 확인 · 기존 산출 나이 유지 · 프로그램 내 중복 제외`}><AnalysisBars entries={data.ageGroups.map((label, index) => ({ label, value: current.ageCounts[index] }))} color="#518681" /></AnalysisPanel>
      <AnalysisPanel title={`${title} · 대상구분`} description="세부 현황의 이용자 정보 기준"><AnalysisBars entries={Object.entries(current.categories).map(([label, value]) => ({ label, value }))} /><p className="mt-4 text-xs">여성 {percent(current.genders.female, current.registrants)} · 남성 {percent(current.genders.male, current.registrants)}</p></AnalysisPanel>
      <AnalysisPanel title={`${title} · 입금월별 명부 기록`} description={`${paymentMonthProfiles.asOf} 확인 · 최신 수납 원장 입금월 기준 · 반복 거래 포함`}><AnalysisBars entries={receiptMonths.map(row => ({ label: row.month, value: row.records }))} unit="건" /></AnalysisPanel>
      <AnalysisPanel title="환불보고서 · 환불액 상위 10개" description="원본에 환불액이 기재된 프로그램만 비교"><AnalysisBars entries={[...data.refundReport.programs].filter(row => row.refund !== null).sort((a, b) => (b.refund ?? 0) - (a.refund ?? 0)).slice(0, 10).map(row => ({ label: row.name, value: row.refund ?? 0 }))} unit="원" color="#b07a43" /></AnalysisPanel>
    </div>
</div></details>
    <AnalysisPanel title={`${title} · 월별 명부 기록 상세`} description={`${paymentMonthProfiles.asOf} 확인 · ${program ? "선택 프로그램 수납 원장" : paymentMonthProfiles.scope} · 월별 인원은 해당 월 안에서만 중복 제거하며 월별 합계를 연간 실인원으로 사용하지 않습니다.`}>
      <div className="overflow-x-auto"><table className="w-full text-xs"><caption className="sr-only">최신 수납 명부 입금월별 통계</caption><thead><tr className="border-b"><th scope="col" className="px-3 py-3 text-left">입금월</th>{["월별 실인원", "수납 기록", "유료 기록", "금액 미기재 기록"].map(label => <th key={label} scope="col" className={tableCell}>{label}</th>)}</tr></thead><tbody>{receiptMonths.map(row => <tr key={row.month} className="border-b"><th scope="row" className="px-3 py-3 text-left font-normal">{row.month}</th><td className={tableCell}>{number(row.people)}명</td><td className={tableCell}>{number(row.records)}건</td><td className={tableCell}>{number(row.paidCount)}건</td><td className={tableCell}>{number(row.amountMissingCount)}건</td></tr>)}</tbody></table></div>
      {!monthlyProfile && <p className="py-4 text-sm">선택 프로그램의 수납 명부 자료가 없습니다.</p>}
      <p className="mt-4 text-xs leading-6 text-muted-foreground">출처: {paymentMonthProfiles.sources.map(source => source.name).join(" / ")}. {paymentMonthProfiles.amountRule} 12월은 난타 초급 수납 1건(10,000원)만 있어 월별 실인원도 1명입니다. 회원 식별정보가 없어 연간 중복 제거 실인원에는 임의로 더하지 않습니다. 기존 성별·연령 명부는 별도 원자료 범위로 유지합니다.</p>
      <Button variant="outline" disabled={!monthlyProfile} onClick={() => downloadCsv(`월별_수납명부_${program?.name ?? "전체"}_${paymentMonthProfiles.asOf}.csv`, [["입금월", "월별 실인원(월 안 중복 제외)", "수납 기록", "유료 기록", "금액 미기재 기록", "기준일", "집계범위"], ...receiptMonths.map(row => [row.month, row.people, row.records, row.paidCount, row.amountMissingCount, paymentMonthProfiles.asOf, program?.name ?? paymentMonthProfiles.scope])])}><Download className="size-4" />월별 수납 명부 CSV</Button>
    </AnalysisPanel>
    <AnalysisPanel title="프로그램별 전체 비교" description="프로그램 이름을 누르면 위 상세 분석이 바뀝니다. 검색·정렬은 이 표와 비교표 CSV에 적용됩니다.">
      <div className="flex flex-wrap items-center gap-3"><div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-3 size-4 text-muted-foreground" aria-hidden="true" /><Input aria-label="프로그램 검색" placeholder="프로그램 검색" value={search} onChange={event => setSearch(event.target.value)} className="pl-9" /></div><select aria-label="비교표 정렬" value={sort} onChange={event => setSort(event.target.value as Sort)} className="h-10 rounded-lg border bg-card px-3 text-sm"><option value="amount">수납액 높은 순</option><option value="refund">환불보고서 환불액 높은 순</option><option value="registrants">성별·연령 명부 실인원 많은 순</option><option value="averageAge">평균 나이 높은 순</option><option value="name">이름순</option></select><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={refundOnly} onChange={event => setRefundOnly(event.target.checked)} />금액표 대상만</label><span className="text-xs">{filtered.length} / {data.programs.length}개</span></div>
      <div className="mt-4 overflow-x-auto"><table className="w-full text-xs"><caption className="sr-only">프로그램별 명부·현재등록·환불보고서 비교</caption><thead><tr className="border-b"><th scope="col" className="whitespace-nowrap px-3 py-3 text-left">프로그램</th>{["성별·연령 명부 실인원", "인구통계 원자료 기록", "현재 등록", "현재 수납", "수납 기록 건수(최신 명부)", "환불 기록 건수(최신 명부)", "환불액(보고서)", "입금액(보고서)", "차인잔액(보고서)", "평균 만 나이"].map(label => <th key={label} scope="col" className={tableCell}>{label}</th>)}</tr></thead><tbody>{filtered.map(row => <tr key={row.id} className={selected === row.id ? "border-b bg-primary/5" : "border-b hover:bg-secondary/50"}><th scope="row" className="whitespace-nowrap px-3 py-3 text-left font-medium"><button type="button" aria-pressed={selected === row.id} onClick={() => { setSelected(row.id); document.getElementById("detail-program")?.scrollIntoView({ block: "center", behavior: "smooth" }); }} className="rounded text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring">{row.name}</button></th><td className={tableCell}>{number(row.registrants)}</td><td className={tableCell}>{number(row.records)}</td><td className={tableCell}>{number(currentEnrollment(row.name)?.applications ?? null)}</td><td className={tableCell}>{number(currentEnrollment(row.name)?.paid ?? null)}</td><td className={tableCell}>{number(row.refundReport?.depositCount ?? null)}</td><td className={tableCell}>{number(row.refundReport?.count ?? null)}</td><td className={tableCell}>{money(row.refundReport?.refund ?? null)}</td><td className={tableCell}>{money(row.refundReport?.deposit ?? null)}</td><td className={tableCell}>{money(row.refundReport?.balance ?? null)}</td><td className={tableCell}>{row.averageAge.toFixed(1)}세</td></tr>)}</tbody></table>{!filtered.length && <p className="py-10 text-center text-sm text-muted-foreground">검색 조건에 맞는 프로그램이 없습니다.</p>}</div>
      <p className="mt-4 text-xs leading-6 text-muted-foreground">명부 프로그램별 실인원 합계는 {number(data.total.programEnrollments)}명이며 강좌 간 중복을 제외한 실인원은 {number(data.total.registrants)}명입니다. 이 화면은 제외 대상 반영 후 명부·금액표 각 43개 프로그램을 표시합니다. 위 명부 인구통계의 전체 합계는 원본 전체 범위 참고값입니다.</p>
    </AnalysisPanel>
    <details className="rounded-2xl border bg-card p-5"><summary className="cursor-pointer text-sm font-semibold">출처·계산·자료 차이 안내</summary><ul className="mt-4 list-disc space-y-2 pl-5 text-xs leading-6 text-muted-foreground"><li>{data.source}: {data.pages}쪽 중 앞 62쪽과 뒤 62쪽의 같은 좌표 행을 검증해 연결했습니다. 이용자번호·생년월일 원문은 집계 데이터에 넣지 않았습니다.</li><li>실인원은 이용자번호 중복 제외, 고유 이용자·강좌 조합은 이용자번호+프로그램명 중복 제외입니다. 명부 기록 건수는 반복 납부를 포함합니다. 참여 연인원은 출석/결석 관리의 RF·수기 실제 출석 합계입니다. 수납 기록은 반복 납부를 포함하므로 출석 연인원이 아닙니다.</li><li>평균 만 나이는 {data.asOf} 고정 기준이며, 누락·유효하지 않은 날짜·0~120세 범위 밖 값은 제외했습니다.</li><li>환불보고서 합계: 입금액 {money(data.refundReport.totals.deposit)} − 환불액 {money(data.refundReport.totals.refund)} = 차인잔액 {money(data.refundReport.totals.balance)}. 최신 수납·환불 PDF의 프로그램별·거래월별 합계와 전체 금액을 대조했습니다. 차인잔액은 수납액−환불액입니다.</li><li>프로그램 현황표의 환불인원 합계와 환불보고서의 기간 누계는 다르며 같은 수치로 맞추지 않았습니다. 금액표 합계와 새 수납·환불 세부 명부의 프로그램별 건수·금액을 모두 대조해 일치함을 확인했습니다. 월별 금액은 각 입금일·환불일 기준이며 현재 수강 인원과 구분합니다.</li><li>목록 표기 차이인 ‘난타초급/난타 초급’, ‘난타중급/난타 중급’은 띄어쓰기를 맞춰 연결했습니다.</li></ul></details>
  </PageShell>;
}



