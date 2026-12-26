"use client";

import { useSyncExternalStore } from "react";
import { AppShell } from "@/components/app-shell";
import { getLocalTodayKey, subscribeToLocalDate } from "@/lib/local-date";

const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
const emptyServerDate = () => null;

export default function CalendarPage() {
  const todayKey = useSyncExternalStore(subscribeToLocalDate, getLocalTodayKey, emptyServerDate);

  if (!todayKey) return <AppShell current="/calendar" title="달력"><p className="page-hint">오늘의 날짜를 준비하고 있어요.</p></AppShell>;

  const today = new Date(`${todayKey}T12:00:00`);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const title = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long" }).format(today);
  return <AppShell current="/calendar" title="달력"><p className="page-hint">{title}의 기록을 둘러봐요.</p><div className="month-grid" aria-label={`${title} 달력`} role="grid">{weekdays.map((day) => <strong className="month-day month-weekday" role="columnheader" key={day}>{day}</strong>)}{Array.from({ length: monthStart.getDay() }, (_, index) => <span className="month-day" aria-hidden="true" key={`blank-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => <span className={`month-day ${index + 1 === today.getDate() ? "is-today" : ""}`} role="gridcell" aria-selected={index + 1 === today.getDate()} key={index + 1}>{index + 1}</span>)}</div><section className="note-window"><h2 className="note-window-title">날짜별 기록</h2><p className="empty-copy">아직 달력에 쌓인 루틴 기록이 없어요.</p></section></AppShell>;
}
