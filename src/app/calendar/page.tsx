import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/supabase/dal";

export default async function CalendarPage() {
  await requireUser();
  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const title = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long" }).format(today);
  return <AppShell current="/calendar" title="캘린더"><p className="muted-copy">{title}</p><div className="calendar-grid" aria-label={`${title} 달력`} role="grid">{["일", "월", "화", "수", "목", "금", "토"].map((day) => <strong className="calendar-day" role="columnheader" key={day}>{day}</strong>)}{Array.from({ length: monthStart.getDay() }, (_, i) => <span className="calendar-day" aria-hidden="true" key={`blank-${i}`} />)}{Array.from({ length: daysInMonth }, (_, i) => <span className={`calendar-day ${i + 1 === today.getDate() ? "selected" : ""}`} role="gridcell" aria-selected={i + 1 === today.getDate()} key={i + 1}>{i + 1}</span>)}</div><section className="screen-section"><h2>날짜 기록</h2><div className="empty-state muted-copy">연결된 계정의 기록을 여기에 표시합니다.</div></section></AppShell>;
}
