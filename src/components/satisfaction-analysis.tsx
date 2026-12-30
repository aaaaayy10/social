"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { VisualBars, VisualDonut } from "@/components/analysis-v25-charts";
import { AnalysisPanel, downloadCsv, tableCell } from "@/components/program-analysis-ui";
import { PageHeader, PageShell, StatCard, StatsGrid, LoadingState, ErrorState } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createSurveyAnalysis, type SatisfactionSurvey, surveyRatio, satisfactionNeedCodes, satisfactionOperationCodes, satisfactionQualityCodes, type SurveyGroup } from "@/lib/satisfaction-analysis";


const SurveyContext=createContext<SatisfactionSurvey|null>(null);
function useSurvey(){const data=useContext(SurveyContext);if(!data)throw new Error('조사 자료를 불러와 주세요.');return {data,...createSurveyAnalysis(data)};}
export function SatisfactionAnalysis(){
 const [data,setData]=useState<SatisfactionSurvey|null>(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{let active=true;fetch('/api/satisfaction-survey',{cache:'no-store'}).then(async r=>{const result=await r.json();if(!r.ok)throw new Error(result.error??'조사 자료를 불러오지 못했습니다.');if(active)setData(result);}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[retry]);
 if(error)return <PageShell><PageHeader title="만족도 조사 분석"/><ErrorState description={error} onRetry={()=>{setError('');setRetry(n=>n+1);}}/></PageShell>;
 if(!data)return <PageShell><PageHeader title="만족도 조사 분석"/><LoadingState label="만족도 자료를 불러오는 중입니다."/></PageShell>;
 return <SurveyContext.Provider value={data}><SurveyContent/></SurveyContext.Provider>;
}

const numeric = (value: number | null, digits = 0) => value === null ? "해당 없음" : value.toLocaleString("ko-KR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const percentage = (value: number | null) => value === null ? "집계 불가" : `${value.toFixed(1)}%`;
const groupNames: Record<SurveyGroup, string> = { all: "전체", hobby: "취미여가", lifelong: "평생교육" };
const selectClass = "h-10 max-w-full rounded-lg border bg-card px-3 text-sm";
const scaleColors = ["#c69893", "#d5b58b", "#80a5c1", "#59998e"];
const qualityLabels: Record<string, string> = { pr_all: "과정품질 전반", oc_all: "성과품질 전반", en_all: "환경품질 전반", fe1: "서비스 체감 만족", fe2: "시설 체감 만족", fe3: "복지관 신뢰", fe4: "재이용 의향", fe5: "추천 의향" };
const round = (value: number | null, digits: number) => value === null ? null : Number(value.toFixed(digits));

function QuestionDistribution({ code, group, title }: { code: string; group: SurveyGroup; title?: string }) {
  const {surveyQuestion}=useSurvey();
  const question = surveyQuestion(code, group);
  return <AnalysisPanel title={title ?? question.label} description={`유효응답 ${question.valid}건 / 조사 응답 ${question.responses}건 · 제외 ${question.missing}건(빈칸·무응답·분기 미해당 등)`}>
    <VisualBars label={`${question.label} 응답 분포`} unit="건" maximum={Math.max(1, question.valid)} values={[...question.options].sort((a, b) => b.count - a.count || a.code - b.code).map(option => ({ label: option.label, value: option.count, share: surveyRatio(option.count, question.valid) }))} />
  </AnalysisPanel>;
}

function ScaleDistribution({ code, group, title }: { code: string; group: SurveyGroup; title?: string }) {
  const {surveyQuestion}=useSurvey();
  const question = surveyQuestion(code, group);
  return <AnalysisPanel title={title ?? question.label} description={`문항 유효응답 ${question.valid}건 · 긍정응답 = ${question.options.filter(option => option.code >= 3).map(option => option.label).join(" + ")}`}>
    <div className="mb-4 flex flex-wrap items-baseline gap-x-5 gap-y-2"><strong className="text-2xl text-[#3f7892]">{percentage(question.positiveRate)}</strong><span className="text-xs">긍정 {question.positive}/{question.valid}건</span><span className="text-xs">평균 {numeric(question.mean, 2)}/4점 · 환산 {numeric(question.score100, 1)}점</span></div>
    <div className="flex h-7 overflow-hidden rounded-lg bg-secondary" role="img" aria-label={`${title ?? question.label}: ${question.options.map(option => `${option.label} ${option.count}건`).join(", ")}`}>
      {question.options.map(option => <span key={option.code} title={`${option.label} ${option.count}건 · ${percentage(surveyRatio(option.count, question.valid))}`} style={{ width: `${question.valid ? option.count / question.valid * 100 : 0}%`, backgroundColor: scaleColors[option.code - 1] }} />)}
    </div>
    <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">{question.options.map(option => <div key={option.code} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-secondary/30 p-2"><span className="flex items-center gap-2"><span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: scaleColors[option.code - 1] }} />{option.label}</span><strong>{option.count}건 · {percentage(surveyRatio(option.count, question.valid))}</strong></div>)}</div>
  </AnalysisPanel>;
}

function ReportDirections({ group }: { group: SurveyGroup }) {
  const {surveyQuestion}=useSurvey();
  const hobbyNew = surveyQuestion("b8", "hobby"), lifelongNew = surveyQuestion("b8", "lifelong"), schedule = surveyQuestion("b5", group), frequency = surveyQuestion("pr7", group);
  const choice = (code: number, question: ReturnType<ReturnType<typeof createSurveyAnalysis>["surveyQuestion"]>) => `${question.options.find(option => option.code === code)?.count ?? 0}/${question.valid}건(${percentage(surveyRatio(question.options.find(option => option.code === code)?.count ?? 0, question.valid))})`;
  const cards = [
    ...(group !== "lifelong" ? [{ title: "취미여가 · 건강증진 프로그램 확대 검토", evidence: `신규 희망 건강증진 ${choice(1, hobbyNew)}`, direction: "건강·체력 유지 욕구를 반영한 건강증진 프로그램과 다양한 취미여가 특강 개설 검토", page: "10·18쪽" }] : []),
    ...(group !== "hobby" ? [{ title: "평생교육 · 디지털·교양교육 확대 검토", evidence: `신규 희망 정보교육 ${choice(4, lifelongNew)}, 교양교육 ${choice(3, lifelongNew)}`, direction: "정보·교양 강좌를 확대하고, 학습 속도 차이를 고려한 디지털 실습 지원과 보조강사 활용 검토", page: "13·14·18쪽" }] : []),
    { title: "수업 시간·횟수·정원의 적정성 검토", evidence: `신청 시 수업요일·시간 고려 ${choice(1, schedule)} · 주당 진행횟수 부정응답 ${frequency.negative}/${frequency.valid}건(${percentage(surveyRatio(frequency.negative ?? 0, frequency.valid))})`, direction: "이용자 응답과 강사·강의실 여건을 함께 검토하여 운영 시간·횟수·정원 조정 방향 마련", page: "9·13·15·18쪽" },
  ];
  return <AnalysisPanel title="보고서에 제시된 사업 운영 방향" description="확정된 결과보고서의 제언을 요약했습니다. 사업 반영 완료 실적을 의미하지 않습니다.">
    <div className="grid gap-4 xl:grid-cols-3">{cards.map(card => <article key={card.title} className="rounded-xl border bg-secondary/20 p-4"><h3 className="text-sm font-semibold">{card.title}</h3><p className="mt-3 text-xs leading-6 text-muted-foreground">{card.evidence}</p><p className="mt-3 text-sm leading-7">{card.direction}</p><p className="mt-3 text-[11px] text-muted-foreground">보고서 {card.page} · 백분율은 엑셀 유효응답 기준 재계산</p></article>)}</div>
  </AnalysisPanel>;
}

function SurveyContent() {
  const {data,surveyGroups,surveyQuestion,surveyAge,surveyServices}=useSurvey();
  const [group, setGroup] = useState<SurveyGroup>("all");
  const [needCode, setNeedCode] = useState("b8");
  const [qualityType, setQualityType] = useState("pr");
  const [healthCode, setHealthCode] = useState("hp");
  const [search, setSearch] = useState("");
  const selected = surveyGroups(group), responses = selected.reduce((sum, item) => sum + item.responses, 0);
  const overall = surveyQuestion("b2", group), reuse = surveyQuestion("fe4", group), ages = surveyAge(group), gender = surveyQuestion("sex", group), services = surveyServices(group);
  const detailedQuestions = data.questions.filter(question => !question.code.startsWith("g4_"));
  const searchKey = search.normalize("NFKC").replace(/\s/g, "").toLocaleLowerCase("ko-KR");
  const tableQuestions = detailedQuestions.filter(question => `${question.label} ${question.code}`.normalize("NFKC").replace(/\s/g, "").toLocaleLowerCase("ko-KR").includes(searchKey));
  const qualityDetails = data.questions.filter(question => new RegExp(`^${qualityType}[1-9]$`).test(question.code));
  const exportCsv = () => downloadCsv(`2026-만족도욕구조사-${groupNames[group]}.csv`, [
    ["분야", "문항코드", "문항", "보기", "응답건수", "유효응답자 기준 비율(%)", "유효응답수", "조사응답수", "제외응답수", "평균(4점)", "100점환산", "선택건수 기준 비율(복수응답,%)", "집계기준"],
    ...detailedQuestions.flatMap(definition => { const question = surveyQuestion(definition.code, group); return question.options.map(option => [groupNames[group], question.code, question.label, option.label, option.count, round(surveyRatio(option.count, question.valid), 1), question.valid, responses, question.missing, round(question.mean, 2), round(question.score100, 1), null, "2026년 설문 · 문항별 유효 코드 기준 · 0/99/빈칸 등 제외"]); }),
    ...services.options.map(option => [groupNames[group], "g4", "주요 이용 서비스(복수응답)", option.label, option.count, round(surveyRatio(option.count, services.respondents), 1), services.respondents, responses, responses - services.respondents, null, null, round(surveyRatio(option.count, services.choices), 1), `복수응답 · 전체 선택 ${services.choices}건 · 2개 초과 선택 ${services.overSelectionRows}건 원자료 유지`]),
  ]);

  return <PageShell><section className="space-y-5" aria-label="2026 만족도 조사 분석">
    <PageHeader title="만족도 조사 분석" eyebrow="2026년 노년사회화교육사업 · 자료 반영 2026.12.30" description="취미여가·평생교육 설문 응답을 비교하고, 프로그램 만족도와 신규 교육 욕구를 확인합니다." actions={<Button variant="outline" onClick={exportCsv}>설문 집계 CSV</Button>} />
    <div className="flex flex-wrap items-end gap-4 rounded-2xl border bg-card p-4"><label className="grid gap-2 text-xs">분석 분야<select aria-label="만족도 분석 분야" className={selectClass} value={group} onChange={event => setGroup(event.target.value as SurveyGroup)}><option value="all">전체 · {data.groups.reduce((s,g)=>s+g.responses,0)}건</option>{data.groups.map(g=><option key={g.id} value={g.id}>{g.label} · {g.responses}건</option>)}</select></label><p className="min-w-0 flex-1 text-xs leading-6 text-muted-foreground">아래 모든 지표·차트·상세표·CSV는 선택한 분야 기준입니다. 문항마다 유효응답 수가 다르며, 설문 응답 건수는 기존 등록·수납 실인원과 다른 집계입니다.</p></div>
    <StatsGrid className="grid-cols-1 sm:grid-cols-2 xl:grid-cols-4" aria-label="만족도 핵심 지표">
      <StatCard label="조사 응답" value={`${responses}건`} description={selected.map(item => `${item.label} ${item.responses}건`).join(" · ")} tone="brand" />
      <StatCard label="프로그램 전반 만족·매우 만족" value={percentage(overall.positiveRate)} description={`${overall.positive}/${overall.valid}건 · 제외 ${overall.missing}건 · 전반적 만족도 문항`} tone="positive" />
      <StatCard label="프로그램 전반 평균" value={`${numeric(overall.mean, 2)}/4점`} description={`100점 환산 ${numeric(overall.score100, 1)}점 · 긍정응답 비율과 다른 지표`} />
      <StatCard label="재이용 의향 긍정응답" value={percentage(reuse.positiveRate)} description={`${reuse.positive}/${reuse.valid}건 · 해당 문항의 3·4점 응답`} />
    </StatsGrid>

    <Tabs defaultValue="overview" className="space-y-5"><TabsList className="flex h-auto w-full flex-wrap justify-start gap-1"><TabsTrigger value="overview">핵심 결과</TabsTrigger><TabsTrigger value="needs">욕구·참여 특성</TabsTrigger><TabsTrigger value="quality">서비스 품질</TabsTrigger><TabsTrigger value="profile">응답자 특성</TabsTrigger><TabsTrigger value="details">전체 문항 상세</TabsTrigger></TabsList>
      <TabsContent value="overview" className="space-y-5">
        <div className="grid gap-5 xl:grid-cols-2">{selected.map(item => <ScaleDistribution key={item.id} code="b2" group={item.id as SurveyGroup} title={`${item.label} · 프로그램 전반적 만족도`} />)}</div>
        <div className="grid gap-5 xl:grid-cols-2">{selected.map(item => <QuestionDistribution key={item.id} code="b8" group={item.id as SurveyGroup} title={`${item.label} · 신규 개설 희망 프로그램`} />)}</div>
        <AnalysisPanel title="프로그램 운영 만족도 비교" description="유효응답별 긍정응답(만족·매우 만족)과 평균 · 항목별 분모를 함께 확인하세요.">
          <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-xs"><caption className="sr-only">프로그램 운영 만족도 비교</caption><thead><tr><th scope="col" className="p-3 text-left">항목</th>{["유효응답", "긍정응답", "긍정 비율", "평균(4점)", "100점 환산"].map(label => <th scope="col" key={label} className={tableCell}>{label}</th>)}</tr></thead><tbody>{satisfactionOperationCodes.map(code => { const question = surveyQuestion(code, group); return <tr key={code} className="border-t"><th scope="row" className="p-3 text-left font-normal">{question.label.replace("운영 만족도-", "")}</th><td className={tableCell}>{question.valid}건</td><td className={tableCell}>{question.positive}건</td><td className={tableCell}>{percentage(question.positiveRate)}</td><td className={tableCell}>{numeric(question.mean, 2)}</td><td className={tableCell}>{numeric(question.score100, 1)}</td></tr>; })}</tbody></table></div>
        </AnalysisPanel>
        <ReportDirections group={group} />
      </TabsContent>

      <TabsContent value="needs" className="space-y-5">
        <AnalysisPanel title="욕구·참여 문항 선택" description="참여 경험, 참여하지 않는 이유, 선호 주제, 신청 기준, 참여 목적과 신규 희망 분야를 비교합니다."><label className="grid max-w-full gap-2 text-xs">분석 문항<select aria-label="욕구조사 문항" className={selectClass} value={needCode} onChange={event => setNeedCode(event.target.value)}>{satisfactionNeedCodes.map(code => <option key={code} value={code}>{data.questions.find(question => question.code === code)?.label}</option>)}</select></label></AnalysisPanel>
        <div className="grid gap-5 xl:grid-cols-2">{selected.map(item => <QuestionDistribution key={item.id} code={needCode} group={item.id as SurveyGroup} title={`${item.label} · ${data.questions.find(question => question.code === needCode)?.label}`} />)}</div>
        <AnalysisPanel title="주관식 의견 요약" description="보고서의 확정된 의견 요약만 사용했습니다. 원문 인용·성명은 제외했으며, 빈도 순위나 전체 이용자의 의견으로 일반화하지 않습니다.">
          <div className="grid gap-4 md:grid-cols-3"><div className="rounded-xl bg-secondary/35 p-4"><h3 className="text-sm font-semibold">공통 이용 환경</h3><p className="mt-2 text-sm leading-7">주차 공간, 강의실 간 소음, 휴식 공간과 이용 안내·응대 개선 의견</p><p className="mt-2 text-[11px] text-muted-foreground">보고서 6~7쪽</p></div>{group !== "lifelong" && <div className="rounded-xl bg-secondary/35 p-4"><h3 className="text-sm font-semibold">취미여가 운영</h3><p className="mt-2 text-sm leading-7">색소폰 등 신규 강좌, 수업 횟수 확대, 시간표 조정과 발표 공간 마련 의견</p><p className="mt-2 text-[11px] text-muted-foreground">보고서 10~11쪽</p></div>}{group !== "hobby" && <div className="rounded-xl bg-secondary/35 p-4"><h3 className="text-sm font-semibold">평생교육 학습 지원</h3><p className="mt-2 text-sm leading-7">교양·건강 프로그램 확대, 디지털 보조강사와 반복 학습 지원 의견</p><p className="mt-2 text-[11px] text-muted-foreground">보고서 14쪽</p></div>}</div>
        </AnalysisPanel>
      </TabsContent>

      <TabsContent value="quality" className="space-y-5">
        <AnalysisPanel title="서비스 품질·체감 만족 요약" description="프로그램 전반 만족도(b2)와 별도인 공통 서비스 평가입니다. 문항별 유효응답 기준이며, 영역 간 단순 평균으로 종합 점수를 만들지 않습니다.">
          <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-xs"><caption className="sr-only">서비스 품질과 체감 만족 요약</caption><thead><tr><th scope="col" className="p-3 text-left">평가 영역</th>{["유효응답", "긍정응답", "긍정 비율", "평균(4점)", "100점 환산"].map(label => <th key={label} scope="col" className={tableCell}>{label}</th>)}</tr></thead><tbody>{satisfactionQualityCodes.map(code => { const question = surveyQuestion(code, group); return <tr key={code} className="border-t"><th scope="row" className="p-3 text-left font-normal">{qualityLabels[code]}</th><td className={tableCell}>{question.valid}건</td><td className={tableCell}>{question.positive}건</td><td className={tableCell}>{percentage(question.positiveRate)}</td><td className={tableCell}>{numeric(question.mean, 2)}</td><td className={tableCell}>{numeric(question.score100, 1)}</td></tr>; })}</tbody></table></div>
        </AnalysisPanel>
        <AnalysisPanel title="서비스 품질 세부 항목" description="진행 횟수·시간, 학습 성과, 시설 및 휴식 공간 등 세부 응답을 확인합니다."><label className="inline-grid gap-2 text-xs">평가 영역<select aria-label="서비스 품질 영역" className={selectClass} value={qualityType} onChange={event => setQualityType(event.target.value)}><option value="pr">과정품질</option><option value="oc">성과품질</option><option value="en">환경품질</option><option value="fe">체감 만족·이용 의향</option></select></label></AnalysisPanel>
        <div className="grid gap-5 xl:grid-cols-2">{qualityDetails.map(question => <ScaleDistribution key={question.code} code={question.code} group={group} />)}</div>
      </TabsContent>

      <TabsContent value="profile" className="space-y-5">
        <div className="grid gap-5 xl:grid-cols-2"><AnalysisPanel title="설문 응답 성별 구성" description={`유효응답 ${gender.valid}건 · 전체 등록자 성별 구성과 다른 설문 표본`}><VisualDonut label="설문 응답 성별 구성" unit="건" denominator={gender.valid} centerLabel="성별 유효응답" values={gender.options.map(option => ({ label: option.label, value: option.count }))} /></AnalysisPanel><AnalysisPanel title="설문 응답 연령 분포" description={`나이 유효응답 ${ages.valid}건 · 평균 만 ${numeric(ages.mean, 1)}세`}><VisualBars label="설문 응답 연령 분포" unit="건" maximum={Math.max(1, ages.valid)} values={ages.bands.map(band => ({ label: band.label, value: band.count, share: surveyRatio(band.count, ages.valid) }))} /></AnalysisPanel></div>
        <div className="grid gap-5 xl:grid-cols-2"><QuestionDistribution code="g1" group={group} /><QuestionDistribution code="g2" group={group} /><QuestionDistribution code="g3" group={group} /><AnalysisPanel title="생활 특성 문항 선택" description="건강·사회적 관계·경제 상태는 코드가 낮을수록 긍정인 별도 범주 문항이며 만족도 평균에 포함하지 않습니다."><label className="inline-grid gap-2 text-xs">생활 특성<select aria-label="생활 특성 문항" className={selectClass} value={healthCode} onChange={event => setHealthCode(event.target.value)}>{["hp", "hm", "hs", "he"].map(code => <option key={code} value={code}>{data.questions.find(question => question.code === code)?.label}</option>)}</select></label><div className="mt-4"><VisualBars label="생활 특성 응답 분포" unit="건" maximum={surveyQuestion(healthCode, group).valid} values={surveyQuestion(healthCode, group).options.map(option => ({ label: option.label, value: option.count, share: surveyRatio(option.count, surveyQuestion(healthCode, group).valid) }))} /></div></AnalysisPanel></div>
        <AnalysisPanel title="주요 이용 서비스 · 복수응답" description={`이 문항 응답 ${services.respondents}건 · 전체 선택 ${services.choices}건 · 응답자 비율의 합계는 100%를 넘을 수 있습니다.`}>
          <div className="overflow-x-auto"><table className="w-full min-w-[540px] text-xs"><caption className="sr-only">복수응답 서비스 이용 분포</caption><thead><tr><th scope="col" className="p-3 text-left">서비스</th>{["선택 응답", "응답자 기준 비율", "선택건수 기준 비율"].map(label => <th key={label} scope="col" className={tableCell}>{label}</th>)}</tr></thead><tbody>{services.options.map(option => <tr key={option.label} className="border-t"><th scope="row" className="p-3 text-left font-normal">{option.label}</th><td className={tableCell}>{option.count}건</td><td className={tableCell}>{percentage(surveyRatio(option.count, services.respondents))}</td><td className={tableCell}>{percentage(surveyRatio(option.count, services.choices))}</td></tr>)}</tbody></table></div>
          {services.overSelectionRows > 0 && <p className="mt-3 text-xs leading-6 text-muted-foreground">택 2 문항에서 2개를 초과해 선택한 응답 {services.overSelectionRows}건은 임의 삭제하지 않고 원자료대로 포함했습니다.</p>}
        </AnalysisPanel>
      </TabsContent>

      <TabsContent value="details" className="space-y-5"><AnalysisPanel title="전체 문항별 유효응답·분포" description="문항명을 펼치면 실제 응답 건수와 비율을 볼 수 있습니다. 검색은 이 목록에만 적용하며 CSV는 선택 분야의 전체 문항입니다. 복수응답 서비스는 ‘응답자 특성’에서 별도 분모로 제공합니다.">
        <label className="grid gap-2 text-xs">문항 검색<Input aria-label="만족도 문항 검색" placeholder="예: 강사, 정보, 횟수, 재이용" value={search} onChange={event => setSearch(event.target.value)} /></label><p className="mt-3 text-xs" aria-live="polite">전체 {detailedQuestions.length}개 중 {tableQuestions.length}개 문항</p>
        <div className="mt-4 space-y-2">{tableQuestions.map(definition => { const question = surveyQuestion(definition.code, group); return <details key={question.code} className="rounded-xl border p-4"><summary className="cursor-pointer text-sm font-medium">{question.label}<span className="ml-2 text-xs font-normal text-muted-foreground">유효 {question.valid}건 · 제외 {question.missing}건{question.mean !== null ? ` · 평균 ${numeric(question.mean, 2)}/4점` : ""}</span></summary><div className="mt-3 space-y-2 text-xs">{question.options.map(option => <p key={option.code} className="flex flex-wrap justify-between gap-2 rounded-lg bg-secondary/30 p-2"><span>{option.label}</span><strong>{option.count}건 · {percentage(surveyRatio(option.count, question.valid))}</strong></p>)}<p className="pt-2 leading-6 text-muted-foreground">빈칸 {question.blank}건 · 0(무응답) {question.noResponse}건 · 99(해당없음) {question.notApplicable}건 · 유효코드 외 {question.invalid}건. 분기 문항의 미응답을 임의로 오류나 불만족으로 처리하지 않습니다.</p></div></details>; })}{!tableQuestions.length && <p className="p-6 text-center text-sm text-muted-foreground">검색 조건에 맞는 문항이 없습니다.</p>}</div>
      </AnalysisPanel></TabsContent>
    </Tabs>

    <details className="rounded-2xl border bg-card p-5 text-xs leading-7"><summary className="cursor-pointer font-semibold">자료 출처·집계 기준 및 보고서 반영 범위</summary>
      <p className="mt-3">{data.method.period}. 분야별 조사 응답을 합산한 {data.groups.reduce((s,g)=>s+g.responses,0)}건이며, 파일 간 동일인의 중복 응답 여부는 확인할 수 없어 기관 이용자 실인원으로 해석하지 않습니다.</p>
      <p>{data.method.validRule} {data.method.scoreRule} 전체 평균은 분야별 평균의 단순 평균이 아닌 유효 점수 합계와 유효응답 수로 계산합니다.</p>
      <p>2026년 최종 결과보고서와 취미여가·평생교육 엑셀 입력 응답을 대조했습니다. 보고서의 전체사업 조사 합계는 다른 사업을 포함하므로 이 화면의 노년사회화교육 응답과 합산하지 않습니다. 비율은 원자료의 유효 응답 수로 다시 계산하여 반올림했습니다.</p>
      <p>백분율은 엑셀 원자료의 유효응답을 분모로 소수점 첫째 자리까지 반올림합니다. 보고서의 반올림 값과 차이가 있을 수 있습니다. 응답 건수나 합계를 임의로 맞추지 않습니다.</p>
      {selected.some(item => item.age.under60 > 0) && <p>선택 분야의 원자료에 60세 미만 연령 입력 {selected.reduce((sum, item) => sum + item.age.under60, 0)}건이 포함되어 연령 첫 구간은 ‘64세 이하’로 표시했습니다. 이를 임의로 수정하거나 제외하지 않았습니다.</p>}
      <p>참여 경험과 만족도 등 서로 다른 문항의 유효응답을 임의로 같게 맞추거나, 참여 경험 응답으로 다른 문항을 재필터링하지 않습니다. 분야별·문항별 응답 규모 차이를 고려해야 하며, 이 결과를 전체 기관 회원의 욕구·선호로 일반화하지 않습니다.</p>
      <ul className="mt-3 list-inside list-disc">{data.groups.map(item => <li key={item.id} className="break-words">{item.source} · ‘{item.inputSheet}’ 입력 및 코드북 기준 · {item.responses}건</li>)}<li className="break-words">{data.report.source} · 총 {data.report.pages}쪽 · 최종 결과보고서</li></ul>
      <p className="mt-3">개별 설문 ID·원본 응답 행·성명이 포함된 주관식 문장은 이 화면과 CSV에 포함하지 않습니다. 외부 AI 호출 없이 원자료를 집계했습니다.</p>
    </details>
  </section></PageShell>;
}
