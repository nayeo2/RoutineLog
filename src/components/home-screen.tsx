"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { AppShell } from "@/components/app-shell";
import { PixelIcon } from "@/components/pixel-icon";
import { RoomScene } from "@/components/room/room-scene";
import { getLocalTodayKey, localDateKey, subscribeToLocalDate } from "@/lib/local-date";
import { readDailyNote, subscribeDailyNote, writeDailyNote } from "@/lib/local-diary";

const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
const emptyServerDate = () => null;
const emptyServerNote = () => "";

export function HomeScreen() {
  const todayKey = useSyncExternalStore(subscribeToLocalDate, getLocalTodayKey, emptyServerDate);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const selectedKey = selectedDateKey ?? todayKey;
  const activeKey = selectedDateKey ?? todayKey ?? "";
  const subscribeNote = useCallback((onChange: () => void) => subscribeDailyNote(selectedKey ?? "", onChange), [selectedKey]);
  const getNoteSnapshot = useCallback(() => readDailyNote(selectedKey ?? ""), [selectedKey]);
  const note = useSyncExternalStore(subscribeNote, getNoteSnapshot, emptyServerNote);

  if (!todayKey) return <AppShell current="/" title="오늘의 루틴"><p className="page-hint">오늘의 다이어리를 펼치고 있어요.</p></AppShell>;

  const today = new Date(`${todayKey}T12:00:00`);
  const sunday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay());
  const days = weekdays.map((_, index) => new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + index));
  const dateLabel = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "long" }).format(new Date(`${activeKey}T12:00:00`));

  function saveNote(value: string) {
    writeDailyNote(activeKey, value);
  }

  return (
    <AppShell current="/" title="오늘의 루틴">
      <RoomScene />

      <section className="weekly-section" aria-labelledby="week-title">
        <div className="section-heading compact"><h2 id="week-title">이번 주 다이어리</h2><span className="page-hint">{dateLabel}</span></div>
        <div className="week-strip" aria-label="이번 주 날짜">{days.map((date, index) => { const key = localDateKey(date); return <button type="button" key={key} className={`week-cell ${key === activeKey ? "is-selected" : ""} ${key === todayKey ? "is-today" : ""}`} aria-pressed={key === activeKey} onClick={() => setSelectedDateKey(key)}><span>{weekdays[index]}</span><strong>{date.getDate()}</strong></button>; })}</div>
      </section>

      <section className="note-window routine-window" aria-labelledby="routines-title">
        <h2 className="note-window-title" id="routines-title"><PixelIcon name="home" />오늘의 루틴</h2>
        <div className="empty-routines"><span className="tiny-doodle" aria-hidden="true">✿</span><p>아직 적힌 루틴이 없어요.</p><span className="page-hint">루틴 목록은 이 다이어리에 차곡차곡 쌓여요.</span></div>
      </section>

      <section className="vlog-window" aria-labelledby="vlog-title">
        <div className="vlog-icon" aria-hidden="true"><PixelIcon name="play" /></div>
        <div><p className="mini-kicker">날짜별 영상 일기</p><h2 id="vlog-title">오늘의 브이로그</h2><p className="page-hint">인증 영상이 모이면 날짜별로 이어볼 수 있어요.</p></div>
        <span className="feature-soon">준비 중</span>
      </section>

      <section className="memo-section">
        <label htmlFor="daily-note">오늘의 한 줄</label>
        <textarea id="daily-note" rows={3} maxLength={240} value={note} onChange={(event) => saveNote(event.target.value)} placeholder="오늘은 어떤 하루였나요?" />
        <div className="memo-meta"><span>{note.length}/240</span></div>
      </section>
    </AppShell>
  );
}
