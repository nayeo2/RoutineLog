"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { AppShell } from "@/components/app-shell";
import { PixelIcon } from "@/components/pixel-icon";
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
  const [storageMessage, setStorageMessage] = useState("이 브라우저에만 저장돼요.");
  const subscribeNote = useCallback((onChange: () => void) => subscribeDailyNote(selectedKey ?? "", onChange), [selectedKey]);
  const getNoteSnapshot = useCallback(() => readDailyNote(selectedKey ?? ""), [selectedKey]);
  const note = useSyncExternalStore(subscribeNote, getNoteSnapshot, emptyServerNote);

  if (!todayKey) {
    return <AppShell current="/" title="오늘의 루틴"><p className="page-hint">오늘의 다이어리를 펼치고 있어요.</p></AppShell>;
  }

  const today = new Date(`${todayKey}T12:00:00`);
  const sunday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay());
  const days = weekdays.map((_, index) => new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + index));
  const dateLabel = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "long" }).format(new Date(`${activeKey}T12:00:00`));

  function saveNote(value: string) {
    if (writeDailyNote(activeKey, value)) setStorageMessage("이 브라우저에 저장했어요.");
    else setStorageMessage("저장 공간을 사용할 수 없어 메모를 보관하지 못했어요.");
  }

  return <AppShell current="/" title="오늘의 루틴"><div className="date-heading"><div><p className="mini-kicker">다이어리 페이지</p><h2>{dateLabel}</h2></div><PixelIcon name="calendar" /></div><div className="week-strip" aria-label="이번 주 날짜">{days.map((date, index) => { const key = localDateKey(date); return <button type="button" key={key} className={`week-cell ${key === activeKey ? "is-selected" : ""} ${key === todayKey ? "is-today" : ""}`} aria-pressed={key === activeKey} onClick={() => { setSelectedDateKey(key); setStorageMessage("이 브라우저에만 저장돼요."); }}><span>{weekdays[index]}</span><strong>{date.getDate()}</strong></button>; })}</div><section className="note-window routine-window"><h2 className="note-window-title"><PixelIcon name="home" />오늘의 루틴</h2><div className="empty-routines"><span className="tiny-doodle" aria-hidden="true">✿</span><p>아직 적힌 루틴이 없어요.</p><span className="page-hint">나만의 루틴을 만들면 이곳에 모여요.</span></div></section><section className="memo-section"><label htmlFor="daily-note">오늘의 한 줄</label><p className="page-hint">짧은 마음이나 기억하고 싶은 일을 남겨 보세요.</p><textarea id="daily-note" rows={3} maxLength={240} value={note} onChange={(event) => saveNote(event.target.value)} placeholder="오늘은 어떤 하루였나요?" /><div className="memo-meta"><span aria-live="polite">{storageMessage}</span><span>{note.length}/240</span></div></section><p className="privacy-hint">이 메모는 이 기기의 브라우저에 저장되며 서버로 전송되지 않아요.</p></AppShell>;
}
