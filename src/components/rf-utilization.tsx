"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader, StatCard, StatsGrid } from "@/components/page-shell";
import { AnalysisPanel, downloadCsv, tableCell } from "@/components/program-analysis-ui";
import { Button } from "@/components/ui/button";
import { rfPrograms, rfUtilizationReference as reference, rfUtilizationRows, selectRfUtilization, summarizeRfUtilization } from "@/lib/rf-utilization";
import { rfMeasurementBaseline, rfMeasurementMonths, rfMonthlyMeasurementInputs, selectRfMonthMeasurement, summarizeRfMonthMeasurement, summarizeRfMeasurementSemesters } from "@/lib/rf-month-measurement";

const number = (value: number | null) => value === null ? "자료 없음" : Math.round(value).toLocaleString("ko-KR");
const rate = (value: number | null, empty = "집계 불가") => value === null ? empty : `${Math.round(value)}%`;
const months = [...new Set(rfUtilizationRows.map(row => row.month))].sort();
const measurementPeriods = rfMeasurementMonths.filter(month => month !== "2026-05");
const periods = [{ value: "all", label: "전체 2~10월" }, { value: "upper", label: "상반기 2~8월" }, { value: "lower", label: "하반기 9~10월" }];
const selectClass = "h-10 max-w-full rounded-lg border bg-card px-3 text-sm";

export function RfUtilization() {
  const [program, setProgram] = useState("all");
  const [period, setPeriod] = useState("all");
  const [sort, setSort] = useState("default");
  const [measurementMonth, setMeasurementMonth] = useState(rfMeasurementMonths.at(-1)!);
  const measurementRows = selectRfMonthMeasurement(measurementMonth, program);
  const measuredMonth = summarizeRfMonthMeasurement(measurementRows, false);
  const measuredCumulative = summarizeRfMonthMeasurement(measurementRows, true);
  const historical = rfMeasurementBaseline.history.find(row => row.month === measurementMonth);
  const measurementSource = measurementMonth === "2026-08" ? rfMeasurementBaseline.source : historical?.source ?? (measurementMonth > "2026-08" ? rfMonthlyMeasurementInputs.source : undefined);
  const monthlyLabel = historical?.monthlyLabel ?? `${Number(measurementMonth.slice(5))}월`;
  const semesters = summarizeRfMeasurementSemesters(measurementMonth, program);
  const measurementSeries = measurementPeriods.filter(month => month <= measurementMonth).map(month => {
    const selected = selectRfMonthMeasurement(month, program), monthlyResult = summarizeRfMonthMeasurement(selected, false), cumulativeResult = summarizeRfMonthMeasurement(selected, true);
    return { month, label: rfMeasurementBaseline.history.find(row => row.month === month)?.monthlyLabel ?? `${Number(month.slice(5))}월`, attended: monthlyResult.attended, target: monthlyResult.target, rate: monthlyResult.rate, cumulativeAttended: cumulativeResult.attended, cumulativeTarget: cumulativeResult.target, cumulativeRate: cumulativeResult.rate };
  });
  const rows = selectRfUtilization(period, program);
  const summary = summarizeRfUtilization(rows);
  const monthly = months.filter(month => rows.some(row => row.month === month)).map(month => ({ month, ...summarizeRfUtilization(rows.filter(row => row.month === month)) }));
  const programs = rfPrograms.filter(row => program === "all" || row.code === program).map(row => ({ ...row, ...summarizeRfUtilization(rows.filter(record => record.programCode === row.code)) })).sort((a, b) => {
    if (sort === "default") return 0;
    if (a.rate === null) return b.rate === null ? a.name.localeCompare(b.name, "ko") : 1;
    if (b.rate === null) return -1;
    return (a.rate - b.rate) * (sort === "asc" ? 1 : -1) || a.name.localeCompare(b.name, "ko");
  });
  const periodLabel = periods.find(row => row.value === period)?.label ?? `${Number(period.slice(5))}월`;
  const programLabel = rfPrograms.find(row => row.code === program)?.name ?? "RF 전체 10개 프로그램";
  const exportMeasurement = () => downloadCsv(`RF-측정월기준-${measurementMonth}.csv`, [
    ["측정 월", "프로그램", "목표 적용 수납 인원(측정 월 보고 기준)", "당월 출석", "당월 수업", "당월 목표", "당월 가동률(%)", "2월부터 누적 출석", "누적 수업", "측정 월 인원 기준 누적 목표", "누적 가동률(%)", "출처"],
    ...measurementRows.map(row => {
      const monthlyResult = summarizeRfMonthMeasurement([row], false), cumulativeResult = summarizeRfMonthMeasurement([row], true);
      return [monthlyLabel, row.name, row.paid, row.monthlyAttended, row.monthlySessions, monthlyResult.target === null ? null : Math.round(monthlyResult.target), monthlyResult.rate === null ? null : Math.round(monthlyResult.rate), row.cumulativeAttended, row.cumulativeSessions, cumulativeResult.target === null ? null : Math.round(cumulativeResult.target), cumulativeResult.rate === null ? null : Math.round(cumulativeResult.rate), measurementSource ?? "8월 누적 엑셀 + 이후 RF 원본 · 측정 월 수납 인원 확인 필요"];
    }),
    [measurementMonth, "선택 합계", null, measuredMonth.attended, measuredMonth.sessions, measuredMonth.target === null ? null : Math.round(measuredMonth.target), measuredMonth.rate === null ? null : Math.round(measuredMonth.rate), measuredCumulative.attended, measuredCumulative.sessions, measuredCumulative.target === null ? null : Math.round(measuredCumulative.target), measuredCumulative.rate === null ? null : Math.round(measuredCumulative.rate), "계산은 반올림 전 값 사용 · 표시만 정수 반올림"],
  ]);
  const exportCsv = () => downloadCsv("RF-가동률-2026-10월까지.csv", [
    ["월", "프로그램", "실제 RF 출석 연인원", "수업 횟수", "수업일별 유효 수납 대상 연인원", "80% 목표 연인원", "RF 가동률(%)", "상태", "출처"],
    ...rows.map(row => { const result = summarizeRfUtilization([row]); return [row.month, row.name, row.attended, row.sessions, row.eligible, result.target === null ? null : Math.round(result.target), result.rate === null ? null : Math.round(result.rate), result.status, row.source]; }),
    ["선택 범위 합계", programLabel, summary.attended, summary.sessions, summary.eligible, summary.target === null ? null : Math.round(summary.target), summary.rate === null ? null : Math.round(summary.rate), summary.status, "실제 출석 합계 ÷ 80% 목표 합계 × 100 · 표시값만 정수 반올림"],
  ]);

  return <section className="space-y-5" aria-label="RF 가동률 측정 분석">
    <PageHeader title="RF 가동률 측정" eyebrow="2026년 12월까지 · RF 10개 프로그램" description="측정 월의 수납 인원으로 당월·누적 출석 목표를 계산합니다." actions={<Button variant="outline" onClick={exportMeasurement}>RF 측정 결과 CSV</Button>} />
    <p className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-xs leading-6">12월 RF 날짜별 실제 출석 1,745명·회 · 55회 수업 · 건강백세는 11월 종강으로 12월 미운영입니다. 라인댄스 2는 기존 수기 집계를 유지합니다. 12월 측정 목표는 12월 23일 보고 기준으로 유지된 수납 인원(원자료 11월 30일 현황표)을 적용하며 실제 출석률 분모와 구분합니다.</p>
    <div className="flex flex-wrap items-end gap-3 rounded-2xl border bg-card p-4">
      <label className="grid min-w-0 gap-2 text-xs">프로그램<select aria-label="RF 프로그램 선택" className={selectClass} value={program} onChange={event => setProgram(event.target.value)}><option value="all">RF 전체 10개</option>{rfPrograms.map(row => <option key={row.code} value={row.code}>{row.name}</option>)}</select></label>
      <p className="text-xs leading-6 text-muted-foreground">상·하반기 및 전체 요약은 선택한 프로그램 기준입니다. 반기는 기존 엑셀처럼 상반기 2~8월, 하반기 9월 이후로 구분합니다.</p>
    </div>
    <AnalysisPanel title="측정 월 기준 당월·누적 가동률" description="목표는 측정하는 달의 수납 인원을 적용합니다. 누적 실적은 이전 누적 출석에 해당 달 출석을 더합니다.">
      <label className="inline-grid gap-2 text-xs">누적 종료 월<select aria-label="RF 누적 종료 월" className={selectClass} value={measurementMonth} onChange={event => setMeasurementMonth(event.target.value)}>{measurementPeriods.map(month => <option key={month} value={month}>2월 시작 ~ {rfMeasurementBaseline.history.find(row => row.month === month)?.monthlyLabel ?? `${Number(month.slice(5))}월`}</option>)}</select></label>
      <Button variant="outline" className="ml-3" onClick={exportMeasurement}>측정 결과 CSV</Button>
      <div className="mt-4 grid gap-4 md:grid-cols-2" aria-live="polite" aria-label="RF 측정 월 기준 결과">
        <StatCard label={`${monthlyLabel} RF 가동률`} value={rate(measuredMonth.rate, measuredMonth.sessions === 0 ? "미운영" : "자료 확인 필요")} description={`출석 ${number(measuredMonth.attended)} / 목표 ${number(measuredMonth.target)}명·회 · 수업 ${number(measuredMonth.sessions)}회`} />
        <StatCard label={`2~${Number(measurementMonth.slice(5))}월 누적 RF 가동률`} value={rate(measuredCumulative.rate, measuredCumulative.sessions === 0 ? "미운영" : "자료 확인 필요")} description={`누적 출석 ${number(measuredCumulative.attended)} / 목표 ${number(measuredCumulative.target)}명·회 · 누적 수업 ${number(measuredCumulative.sessions)}회`} tone="brand" />
      </div>
      <p className="mt-3 text-xs leading-6 text-muted-foreground">{measurementMonth > "2026-08" ? `출석 출처: ${measurementSource} · 합계 열 대신 날짜별 인원 직접 합산. 8월 엑셀 누적 13,487명·회에서 이어 계산합니다. 목표는 사용자 지정에 따라 9·10·11월 모두 ${rfMonthlyMeasurementInputs.snapshot.asOf} 수납 인원을 적용합니다. 과거 실제 출석 대상 인원이 아닌 RF 측정 목표 기준입니다.` : measurementSource ? `출처: ${measurementSource} · 기존 측정 엑셀의 수납 인원·출석·누적 수업 횟수 보존. 5~6월은 합산 측정값이며 5월 단독으로 나누지 않습니다.` : "5월 단독 측정 수납 인원·이전 누적값은 별도 자료가 필요합니다."} 계산은 반올림 전 값, 화면과 CSV는 정수 반올림입니다.</p>
      <h3 className="mb-3 mt-5 text-sm font-semibold">측정 월 수납 인원 기준 · 상·하반기 비교</h3>
      <StatsGrid className="grid-cols-1 md:grid-cols-3">{[
        { label: `상반기 2~${measurementMonth <= "2026-08" ? Number(measurementMonth.slice(5)) : 8}월`, result: semesters.upper },
        { label: measurementMonth <= "2026-08" ? "하반기 미운영" : `하반기 9~${Number(measurementMonth.slice(5))}월`, result: semesters.lower },
        { label: `전체 2~${Number(measurementMonth.slice(5))}월`, result: semesters.total },
      ].map(item => <StatCard key={item.label} label={item.label} value={rate(item.result.rate, item.result.sessions === 0 ? "미운영" : "자료 확인 필요")} description={`출석 ${number(item.result.attended)} / 목표 ${number(item.result.target)}명·회`} />)}</StatsGrid>
    </AnalysisPanel>
    <AnalysisPanel title="측정 월별 당월·누적 가동률 추이" description="당월과 2월부터의 누적값을 비교합니다. 5~6월은 하나의 합산 기간으로 표시하며, 9~11월 목표는 모두 11월 30일 수납 인원 기준입니다.">
      <div className="h-64 min-w-0" role="img" aria-label="측정 월별 당월 누적 RF 가동률 차트"><ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 700, height: 256 }}><LineChart data={measurementSeries} margin={{ top: 10, left: -10, right: 8 }}><CartesianGrid vertical={false} strokeDasharray="3 3" /><XAxis dataKey="label" tick={{ fontSize: 10 }} /><YAxis domain={[0, "auto"]} tick={{ fontSize: 10 }} tickFormatter={value => `${Math.round(value)}%`} /><Tooltip formatter={(value: unknown) => rate(typeof value === "number" ? value : null)} /><Legend /><ReferenceLine y={100} stroke="#98aaa4" strokeDasharray="4 4" /><Line dataKey="rate" name="당월·측정기간 가동률" stroke="#4f79a4" strokeWidth={2} connectNulls={false} isAnimationActive={false} /><Line dataKey="cumulativeRate" name="2월부터 누적 가동률" stroke="#69a99c" strokeWidth={2} connectNulls={false} isAnimationActive={false} /></LineChart></ResponsiveContainer></div>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[720px] text-xs"><caption className="sr-only">측정 월별 당월 누적 RF 집계</caption><thead><tr>{["측정 월", "당월 출석", "당월 목표", "당월 가동률", "2월부터 누적 출석", "누적 목표", "누적 가동률"].map(label => <th key={label} scope="col" className={tableCell}>{label}</th>)}</tr></thead><tbody>{measurementSeries.map(row => <tr key={row.month} className="border-t"><th scope="row" className={tableCell}>{row.label}</th>{[row.attended, row.target].map((value, index) => <td key={index} className={tableCell}>{number(value)}</td>)}<td className={tableCell}>{rate(row.rate)}</td><td className={tableCell}>{number(row.cumulativeAttended)}</td><td className={tableCell}>{number(row.cumulativeTarget)}</td><td className={tableCell}>{rate(row.cumulativeRate)}</td></tr>)}</tbody></table></div>
    </AnalysisPanel>
    <details className="rounded-2xl border bg-card p-5"><summary className="cursor-pointer text-sm font-semibold">수업일별 대상 기준 재집계 참고 통계</summary><div className="mt-4 space-y-5">
    <StatsGrid className="grid-cols-1 md:grid-cols-3">
      {periods.map(item => { const result = summarizeRfUtilization(selectRfUtilization(item.value, program)); return <StatCard key={item.value} label={`${item.label} RF 가동률`} value={rate(result.rate, result.status)} description={`출석 ${number(result.attended)} / 목표 ${number(result.target)}명·회 · 수업 ${number(result.sessions)}회`} tone={item.value === "all" ? "brand" : "default"} />; })}
    </StatsGrid>
    <AnalysisPanel title="수업일별 대상 재집계 · 선택 기간 분석" description="아래는 수업일별 대상 기준 참고 통계입니다. 기간 선택은 아래 요약·차트·상세표·CSV에 함께 적용되며, 위 측정 월 기준 당월·누적 결과와는 별도로 조회합니다.">
      <Button variant="outline" className="mb-4" onClick={exportCsv}>RF 참고 통계 CSV</Button>
      <label className="inline-grid gap-2 text-xs">기간<select aria-label="RF 분석 기간" className={selectClass} value={period} onChange={event => setPeriod(event.target.value)}>{periods.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}{months.map(month => <option key={month} value={month}>{Number(month.slice(5))}월</option>)}</select></label>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-live="polite" aria-label="RF 선택 범위 요약">
        {[['가동률', rate(summary.rate, summary.status)], ['실제 RF 출석', `${number(summary.attended)}명·회`], ['80% 출석 목표', `${number(summary.target)}명·회`], ['운영 수업', `${number(summary.sessions)}회`]].map(([label, value]) => <p key={label} className="rounded-xl bg-secondary/40 p-4 text-xs"><span className="block text-muted-foreground">{label}</span><strong className="mt-2 block text-xl tabular-nums">{value}</strong></p>)}
      </div>
      <p className="mt-3 text-xs leading-6 text-muted-foreground">{periodLabel} · {programLabel} · 수업일별 유효 대상 합계 {number(summary.eligible)}명·회. 실인원이 아닌 반복 출석을 포함한 연인원입니다.</p>
    </AnalysisPanel>
    <div className="grid gap-5 xl:grid-cols-2">
      <AnalysisPanel title="월별 실제 출석과 80% 목표" description={`${periodLabel} · ${programLabel} · 단위 명·회`}>
        <div className="h-72 min-w-0" role="img" aria-label="RF 월별 실제 출석과 목표 비교 차트"><ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 500, height: 288 }}><BarChart data={monthly} margin={{ top: 10, left: -10, right: 8 }}><CartesianGrid vertical={false} strokeDasharray="3 3" /><XAxis dataKey="month" tick={{ fontSize: 11 }} tickFormatter={value => `${Number(value.slice(5))}월`} /><YAxis tick={{ fontSize: 11 }} /><Tooltip formatter={(value: unknown) => `${number(typeof value === "number" ? value : null)}명·회`} /><Legend /><Bar dataKey="target" name="80% 목표" fill="#a4bacd" radius={[3, 3, 0, 0]} isAnimationActive={false} /><Bar dataKey="attended" name="실제 RF 출석" fill="#4f79a4" radius={[3, 3, 0, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer></div>
      </AnalysisPanel>
      <AnalysisPanel title="월별 RF 가동률" description="점선 100%는 출석 목표 달성 · 미운영 월은 비율을 표시하지 않습니다.">
        <div className="h-72 min-w-0" role="img" aria-label="RF 월별 가동률 추이 차트"><ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 500, height: 288 }}><LineChart data={monthly} margin={{ top: 10, left: -10, right: 8 }}><CartesianGrid vertical={false} strokeDasharray="3 3" /><XAxis dataKey="month" tick={{ fontSize: 11 }} tickFormatter={value => `${Number(value.slice(5))}월`} /><YAxis domain={[0, "auto"]} tick={{ fontSize: 11 }} tickFormatter={value => `${value}%`} /><Tooltip formatter={(value: unknown) => rate(typeof value === "number" ? value : null)} /><ReferenceLine y={100} stroke="#699d90" strokeDasharray="4 4" /><Line dataKey="rate" name="RF 가동률" stroke="#4f79a4" strokeWidth={2.5} dot={{ r: 4 }} connectNulls={false} isAnimationActive={false} /></LineChart></ResponsiveContainer></div>
      </AnalysisPanel>
    </div>
    <AnalysisPanel title="프로그램별 RF 가동률 비교" description={`${periodLabel} · 선택된 프로그램에 적용 · 반기·전체는 월별 비율의 단순 평균이 아닌 합계 기준`}>
      <label className="inline-grid gap-2 text-xs">정렬<select aria-label="RF 가동률 정렬" className={selectClass} value={sort} onChange={event => setSort(event.target.value)}><option value="default">기본 순서</option><option value="desc">가동률 높은 순</option><option value="asc">가동률 낮은 순</option></select></label>
      <div className="mt-4 grid gap-4 md:grid-cols-2">{programs.map(row => <div key={row.code} className="rounded-xl border p-4 text-xs"><div className="flex flex-wrap justify-between gap-2"><strong>{row.name}</strong><strong>{rate(row.rate, row.status)}</strong></div><div className="my-3 h-2 overflow-hidden rounded-full bg-secondary" aria-hidden="true"><div className="h-full rounded-full bg-[#4f79a4]" style={{ width: `${row.rate === null ? 0 : row.rate / Math.max(100, ...programs.map(item => item.rate ?? 0)) * 100}%` }} /></div><p className="leading-6 text-muted-foreground">출석 {number(row.attended)} / 목표 {number(row.target)}명·회 · 수업 {number(row.sessions)}회</p></div>)}</div>
    </AnalysisPanel>
    <AnalysisPanel title="월별 집계 상세" description={`${periodLabel} · ${programLabel} · 수치와 비율은 정수 반올림 표시하며 계산은 반올림 전 원자료 사용`}>
      <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-xs"><caption className="sr-only">RF 월별 집계표</caption><thead><tr>{['월', '출석 연인원', '수업 횟수', '유효 대상 연인원', '80% 목표 연인원', 'RF 가동률'].map(label => <th key={label} scope="col" className={tableCell}>{label}</th>)}</tr></thead><tbody>{monthly.map(row => <tr key={row.month} className="border-t"><th scope="row" className={tableCell}>{Number(row.month.slice(5))}월</th><td className={tableCell}>{number(row.attended)}</td><td className={tableCell}>{number(row.sessions)}</td><td className={tableCell}>{number(row.eligible)}</td><td className={tableCell}>{number(row.target)}</td><td className={tableCell}>{rate(row.rate, row.status)}</td></tr>)}</tbody><tfoot><tr className="border-t font-semibold"><th scope="row" className={tableCell}>선택 합계</th>{[summary.attended, summary.sessions, summary.eligible, summary.target].map((value, index) => <td key={index} className={tableCell}>{number(value)}</td>)}<td className={tableCell}>{rate(summary.rate, summary.status)}</td></tr></tfoot></table></div>
    </AnalysisPanel>
    <AnalysisPanel title="기존 9월 14일 측정값" description="제공하신 엑셀 원본의 당시 측정값 · 위 9월 전체 자료와 기간·대상 산출 방식이 다릅니다.">
      <p className="text-sm leading-7">출석 {number(reference.septemberReference.attended)}명·회 · 목표 {number(reference.septemberReference.target)}명·회 · 가동률 <strong>{rate(reference.septemberReference.attended / reference.septemberReference.target * 100)}</strong></p>
      <p className="mt-2 text-xs leading-6 text-muted-foreground">출처: {reference.septemberReference.file}. 당시 수납 인원×횟수로 산출한 참고값이며, 현재 9월 전체 출석 및 수업일별 대상 집계로 덮어쓰지 않습니다.</p>
    </AnalysisPanel>
    </div></details>
    <details className="rounded-2xl border bg-card p-5 text-xs leading-7"><summary className="cursor-pointer font-semibold">계산 방법·자료 출처·집계 범위</summary>
      <p className="mt-3">측정 월 기준: 당월 목표 = 측정 월 수납 인원 × 당월 수업 횟수 × 80%, 누적 목표 = 측정 월 수납 인원 × 2월부터의 누적 수업 횟수 × 80%. 이전 목표를 단순 합산하지 않으며 측정 월 인원이 바뀌면 누적 목표도 다시 계산합니다. 이 방식은 RF 가동률 측정용이며 기존 출석/결석 관리의 대상·비율은 변경하지 않습니다.</p>
      <p>아래 월별·프로그램별 차트와 상세표 및 기존 CSV는 수업일별 대상 기준 재집계 참고 자료입니다. {reference.policy} 중도 등록은 입금일·개강일 중 늦은 날부터, 환불은 당일부터 제외합니다.</p>
      <p>실적: 2~10월 RF 일일 이용인원 XLS의 날짜별 참석자 수 직접 합산. 대상: 기존 검증된 날짜별 수납·환불 명부 집계(11월 4일 검증 범위, 11월 30일 원장으로 과거 수업일 대상 합계 재대조). 수납·환불 세부 내역(11. 30. 기준).pdf 및 환불 세부 내역(11. 30. 기준).pdf. 추정 참여 연인원을 실적에 포함하지 않습니다.</p>
      <p>1월은 방학으로 제외, 8월은 건강100세 운동교실만 운영합니다. 건강체조 7월 17일 종강 이후 3회·17명·회는 기존 정책에 따라 제외합니다. 라인댄스 2는 수기 집계이므로 RF 대상에서 제외합니다. 수업이 확인된 날짜만 집계하며 RF 미체크·미등록 출석의 원인 또는 기기의 실제 가동 여부는 판정하지 않습니다.</p>
      <p>목표 분모는 실제 출석수로 늘린 보정 대상이 아니라 원래 수업일별 유효 명부 대상입니다. 기존 출석/결석 관리의 보정·출석률은 변경하지 않습니다. 월·프로그램 자료가 없으면 임의로 0을 채우거나 비율을 확정하지 않습니다.</p>
      <p>원본 엑셀의 일부 반기 합계는 80% 목표 대신 100% 대상 합계를 사용하고, 일부 누계는 목표를 중간 반올림하고 있습니다. 이 페이지는 80% 목표 분모로 통일하고 반기 목표는 월별 목표 합계로 계산합니다. 기존 엑셀의 분기·반기 값과 달라질 수 있습니다.</p>
      <ul className="mt-3 list-inside list-disc">{reference.sources.map(source => <li key={source.file} className="break-words">{source.file}</li>)}</ul>
      <p className="mt-3">RF 실적 원본</p><ul className="list-inside list-disc">{[...new Set(rfUtilizationRows.map(row => row.source))].sort().map(source => <li key={source}>{source}</li>)}</ul>
    </details>
  </section>;
}
