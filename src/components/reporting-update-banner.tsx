import reporting from "@/data/dashboard-reporting.json";

export function ReportingUpdateBanner() {
  return <aside aria-label="자료 최신화 기준" className="mb-4 rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-3 text-xs leading-6 text-slate-700">
    <strong>{reporting.asOf} 보고 기준 · 12월 자료 반영</strong>
    <p>성별·연령은 사용자 확인에 따라 기존 수치 유지 · 실제 출석은 제공 RF·수기 자료 범위 · 수납 실인원·중복 수강 조합은 최근 개인 명부(2026-11-30) 기준이며 추가 수납 1건을 새 이용자 1명으로 계산하지 않습니다.</p>
  </aside>;
}
