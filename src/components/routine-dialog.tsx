"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { DailyRoutine, RecurrenceRule, Weekday } from "@/lib/local-routines";
import { getRoutineMinuteOptions } from "@/lib/routine-time";

const weekdayLabels: Array<{ value: Weekday; label: string }> = [
  { value: 0, label: "일" },
  { value: 1, label: "월" },
  { value: 2, label: "화" },
  { value: 3, label: "수" },
  { value: 4, label: "목" },
  { value: 5, label: "금" },
  { value: 6, label: "토" },
];

export function RoutineDialogFrame({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={dialogRef} className="routine-dialog" onCancel={(event) => { event.preventDefault(); onClose(); }} onClose={onClose} aria-labelledby="routine-dialog-title">
      <header className="routine-dialog-header">
        <h2 id="routine-dialog-title">{title}</h2>
        <button type="button" className="dialog-close" onClick={onClose} aria-label="닫기">×</button>
      </header>
      <div className="routine-dialog-body">{children}</div>
    </dialog>
  );
}

export type RoutineEditorValues = { title: string; scheduledTime: string; recurring: boolean; weekdays: Weekday[]; updateRule: boolean };

export function RoutineEditor({ routine, recurrenceRule, selectedDate, onSubmit, onCancel, storageError }: {
  routine: DailyRoutine | null;
  recurrenceRule: RecurrenceRule | null;
  selectedDate: string;
  onSubmit: (values: RoutineEditorValues) => void;
  onCancel: () => void;
  storageError: string;
}) {
  const [title, setTitle] = useState(routine?.title ?? "");
  const [scheduledTime, setScheduledTime] = useState(routine?.scheduledTime ?? "09:00");
  const [recurring, setRecurring] = useState(false);
  const [updateRule, setUpdateRule] = useState(false);
  const [weekdays, setWeekdays] = useState<Weekday[]>(recurrenceRule?.weekdays ?? []);
  const [error, setError] = useState("");
  const showWeekdays = (!routine && recurring) || (Boolean(routine?.seriesId) && updateRule);
  const savedMinute = scheduledTime.slice(3, 5);
  const intervalMinutes = getRoutineMinuteOptions();
  const minuteOptions = getRoutineMinuteOptions(savedMinute);

  function toggleWeekday(day: Weekday) {
    setWeekdays((current) => current.includes(day) ? current.filter((value) => value !== day) : [...current, day].sort((a, b) => a - b));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) {
      setError("루틴 이름을 입력해 주세요.");
      return;
    }
    if (showWeekdays && weekdays.length === 0) {
      setError("반복할 요일을 하나 이상 선택해 주세요.");
      return;
    }
    setError("");
    onSubmit({ title: title.trim(), scheduledTime, recurring: !routine && recurring, weekdays, updateRule });
  }

  return (
    <form className="routine-form" onSubmit={submit}>
      <p className="dialog-date">{selectedDate} 일정</p>
      <label className="form-label" htmlFor="routine-title">루틴 이름</label>
      <input id="routine-title" className="dialog-input" autoFocus required maxLength={80} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="예: 아침 스트레칭" />
      <span className="form-label">시간 (24시간)</span>
      <div className="time-picker">
        <select className="dialog-input time-part" aria-label="시" value={scheduledTime.slice(0, 2)} onChange={(event) => setScheduledTime(event.target.value + ":" + scheduledTime.slice(3, 5))}>{Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, "0")).map((hour) => <option value={hour} key={hour}>{hour}</option>)}</select>
        <span aria-hidden="true">:</span>
        <select className="dialog-input time-part" aria-label="분" value={savedMinute} onChange={(event) => setScheduledTime(scheduledTime.slice(0, 2) + ":" + event.target.value)}>{minuteOptions.map((minute) => <option value={minute} key={minute}>{minute === savedMinute && !intervalMinutes.includes(minute) ? `${minute} (현재)` : minute}</option>)}</select>
      </div>

      {!routine && <label className="check-line"><input type="checkbox" checked={recurring} onChange={(event) => { setRecurring(event.target.checked); setError(""); }} /> 매주 반복</label>}
      {routine?.seriesId && <label className="check-line"><input type="checkbox" checked={updateRule} onChange={(event) => { setUpdateRule(event.target.checked); setError(""); }} /> 선택한 날짜부터 반복 규칙 변경</label>}

      {showWeekdays && (
        <fieldset className="weekday-field">
          <legend>반복할 요일</legend>
          <div className="weekday-picker">{weekdayLabels.map((day) => <button type="button" key={day.value} className={weekdays.includes(day.value) ? "weekday-choice is-active" : "weekday-choice"} aria-pressed={weekdays.includes(day.value)} onClick={() => toggleWeekday(day.value)}>{day.label}</button>)}</div>
        </fieldset>
      )}
      {(error || storageError) && <p className="dialog-error" role="alert">{error || storageError}</p>}
      <div className="dialog-actions">
        <button type="button" className="plain-button" onClick={onCancel}>취소</button>
        <button type="submit" className="primary-button">저장</button>
      </div>
    </form>
  );
}
