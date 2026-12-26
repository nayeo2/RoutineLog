"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { AppShell } from "@/components/app-shell";
import { PixelIcon } from "@/components/pixel-icon";
import { RoutineBoard } from "@/components/routine-board";
import { RoomScene } from "@/components/room/room-scene";
import { formatMiniroomCounter, getLocalTodayKey, subscribeToLocalDate } from "@/lib/local-date";
import { readDailyNote, subscribeDailyNote, writeDailyNote } from "@/lib/local-diary";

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
  const counter = formatMiniroomCounter(todayKey);

  function saveNote(value: string) {
    writeDailyNote(activeKey, value);
  }

  return (
    <AppShell current="/" title="오늘의 루틴">
      <RoomScene />
      {counter && <div className="miniroom-counter"><span className="miniroom-caption">나의 작은 방</span><p><span>TODAY</span> <strong>{counter.today}</strong><span aria-hidden="true"> | </span><span>TOTAL</span> <strong>{counter.total}</strong></p></div>}
      <RoutineBoard selectedDateKey={selectedDateKey} onSelectedDateChange={setSelectedDateKey} />

      <section className="vlog-window" aria-labelledby="vlog-title">
        <div className="vlog-icon" aria-hidden="true"><PixelIcon name="play" /></div>
        <div><h2 id="vlog-title">오늘의 브이로그</h2></div>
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
