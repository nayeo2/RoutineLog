"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AppShell } from "@/components/app-shell";
import { RoutineBoard } from "@/components/routine-board";
import { readDailyNote, subscribeDailyNote } from "@/lib/local-diary";
import { getMonthGrid, shiftLocalMonth, type LocalMonth } from "@/lib/local-month";
import { getLocalTodayKey, subscribeToLocalDate } from "@/lib/local-date";
import { getLocalRoutineRepository, subscribeToRoutineChanges, type DailyRoutine } from "@/lib/local-routines";
import { getRoutineVideoStorage } from "@/lib/routine-video-storage";

const emptyDate = () => null;
const weekdays = ["일", "월", "화", "수", "목", "금", "토"];

function dayLabel(key: string) {
  return new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "long" }).format(new Date(`${key}T12:00:00`));
}

export default function CalendarPage() {
  const todayKey = useSyncExternalStore(subscribeToLocalDate, getLocalTodayKey, emptyDate);
  const [selected, setSelected] = useState<string | null>(null);
  const [shownMonth, setShownMonth] = useState<LocalMonth | null>(null);
  const [records, setRecords] = useState<DailyRoutine[]>([]);
  const [videoIds, setVideoIds] = useState<Set<string>>(new Set());
  const selectedKey = selected ?? todayKey;
  const currentMonth = useMemo(() => shownMonth ?? (todayKey ? { year: Number(todayKey.slice(0, 4)), month: Number(todayKey.slice(5, 7)) - 1 } : null), [shownMonth, todayKey]);
  const days = useMemo(() => currentMonth ? getMonthGrid(currentMonth) : [], [currentMonth]);
  const noteSubscribe = useCallback((notify: () => void) => subscribeDailyNote(selectedKey ?? "", notify), [selectedKey]);
  const noteSnapshot = useCallback(() => readDailyNote(selectedKey ?? ""), [selectedKey]);
  const note = useSyncExternalStore(noteSubscribe, noteSnapshot, () => "");

  useEffect(() => {
    if (!currentMonth) return;
    const monthDates = getMonthGrid(currentMonth).filter((date): date is string => date !== null);
    const refresh = () => setRecords(getLocalRoutineRepository()?.listAll() ?? []);
    const unsubscribe = subscribeToRoutineChanges(refresh);
    const repository = getLocalRoutineRepository();
    for (const date of monthDates) repository?.ensureDate(date);
    refresh();
    let cancelled = false;
    getRoutineVideoStorage().listAll().then((stored) => {
      if (!cancelled) setVideoIds(new Set(stored.filter((item) => item.blob.size > 0).map((item) => item.metadata.id)));
    }).catch(() => { if (!cancelled) setVideoIds(new Set()); });
    return () => { cancelled = true; unsubscribe(); };
  }, [currentMonth]);

  if (!todayKey || !currentMonth) return <AppShell current="/calendar" title="달력"><p className="page-hint">오늘의 날짜를 준비하고 있어요.</p></AppShell>;
  const titleDate = new Date(currentMonth.year, currentMonth.month, 1, 12);
  const monthTitle = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long" }).format(titleDate);
  const selectedRoutines = records.filter((routine) => routine.routineDate === selectedKey);
  return <AppShell current="/calendar" title="달력">
    <section className="month-calendar" aria-label="월간 달력">
      <div className="section-heading compact month-heading"><h2>{monthTitle}</h2><div className="month-navigation"><button type="button" className="week-nav-button" aria-label="이전 달" onClick={() => setShownMonth(shiftLocalMonth(currentMonth, -1))}>‹</button><button type="button" className="week-nav-button" aria-label="다음 달" onClick={() => setShownMonth(shiftLocalMonth(currentMonth, 1))}>›</button></div></div>
      <div className="month-grid" role="grid" aria-label={monthTitle}>{weekdays.map((day) => <strong key={day} className="month-day month-weekday" role="columnheader">{day}</strong>)}{days.map((date, index) => {
        if (!date) return <span className="month-day" aria-hidden="true" key={`blank-${index}`} />;
        const isToday = date === todayKey;
        const isSelected = date === selectedKey;
        const hasRoutines = records.some((routine) => routine.routineDate === date);
        const hasVideo = records.some((routine) => routine.routineDate === date && routine.status === "success" && Boolean(routine.verificationVideoId && videoIds.has(routine.verificationVideoId)));
        return <button type="button" role="gridcell" key={date} aria-label={`${dayLabel(date)}${hasRoutines ? ", 루틴 기록 있음" : ""}${hasVideo ? ", 인증 영상 있음" : ""}`} aria-selected={isSelected} aria-current={isToday ? "date" : undefined} className={`month-day${isToday ? " is-today" : ""}${isSelected ? " is-selected" : ""}`} onClick={() => { setSelected(date); setShownMonth({ year: Number(date.slice(0, 4)), month: Number(date.slice(5, 7)) - 1 }); }}><span>{Number(date.slice(8, 10))}</span><span className="month-indicators" aria-hidden="true">{hasRoutines && <i />}{hasVideo && <i className="has-video" />}</span></button>;
      })}</div>
    </section>
    <RoutineBoard selectedDateKey={selectedKey} onSelectedDateChange={setSelected} showWeek={false} />
    <section className="selected-day-note" aria-label="선택한 날짜 메모"><h2>{selectedKey ? dayLabel(selectedKey) : "날짜 기록"} 메모</h2>{note ? <p>{note}</p> : <p className="empty-copy">이 날짜에 저장된 메모가 없어요.</p>}</section>
    <p className="calendar-legend"><span><i /> 루틴</span><span><i className="has-video" /> 영상</span></p>
    <span className="sr-only">{selectedRoutines.length}개의 루틴 기록</span>
  </AppShell>;
}
