"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { RoutineDialogFrame } from "@/components/routine-dialog";
import { getLocalTodayKey, subscribeToLocalDate } from "@/lib/local-date";
import { getLocalRoutineRepository, subscribeToRoutineChanges, type RecurrenceRule, type Weekday } from "@/lib/local-routines";

const dayNames = ["일", "월", "화", "수", "목", "금", "토"] as const;
const blankDate = () => null;
const minuteValues = ["00", "10", "20", "30", "40", "50"];

function scheduleLabel(days: Weekday[]) {
  if (days.length === 7) return "매일";
  if ([1, 2, 3, 4, 5].every((day) => days.includes(day as Weekday)) && days.length === 5) return "평일";
  if (days.length === 2 && days.includes(0) && days.includes(6)) return "주말";
  return days.map((day) => dayNames[day]).join(" · ");
}

function RecurrenceForm({ rule, onCancel, onSave }: { rule: RecurrenceRule | null; onCancel: () => void; onSave: (draft: { title: string; scheduledTime: string; weekdays: Weekday[] }) => void }) {
  const [title, setTitle] = useState(rule?.title ?? "");
  const [time, setTime] = useState(rule?.scheduledTime ?? "09:00");
  const [weekdays, setWeekdays] = useState<Weekday[]>(rule?.weekdays ?? []);
  const [error, setError] = useState("");
  function toggle(day: Weekday) { setWeekdays((current) => current.includes(day) ? current.filter((item) => item !== day) : [...current, day].sort()); }
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return setError("루틴 이름을 입력해 주세요.");
    if (weekdays.length === 0) return setError("반복할 요일을 하나 이상 선택해 주세요.");
    onSave({ title: title.trim(), scheduledTime: time, weekdays });
  }
  const hour = time.slice(0, 2);
  const minute = time.slice(3, 5);
  return <form className="routine-form" onSubmit={submit}><label className="form-label" htmlFor="recurrence-title">루틴 이름</label><input id="recurrence-title" className="dialog-input" value={title} maxLength={80} onChange={(event) => setTitle(event.target.value)} autoFocus />
    <span className="form-label">시간 (24시간)</span><div className="time-picker"><select className="dialog-input time-part" aria-label="시" value={hour} onChange={(event) => setTime(`${event.target.value}:${minute}`)}>{Array.from({ length: 24 }, (_, value) => String(value).padStart(2, "0")).map((value) => <option key={value}>{value}</option>)}</select><span>:</span><select className="dialog-input time-part" aria-label="분" value={minute} onChange={(event) => setTime(`${hour}:${event.target.value}`)}>{[...minuteValues, ...(minuteValues.includes(minute) ? [] : [minute])].map((value) => <option key={value} value={value}>{value}{value === minute && !minuteValues.includes(value) ? " (현재)" : ""}</option>)}</select></div>
    <fieldset className="weekday-field"><legend>반복할 요일</legend><div className="weekday-picker">{dayNames.map((name, index) => <button type="button" key={name} className={`weekday-choice${weekdays.includes(index as Weekday) ? " is-active" : ""}`} aria-pressed={weekdays.includes(index as Weekday)} onClick={() => toggle(index as Weekday)}>{name}</button>)}</div></fieldset>
    {error && <p className="dialog-error" role="alert">{error}</p>}<div className="dialog-actions"><button type="button" className="plain-button" onClick={onCancel}>취소</button><button type="submit" className="primary-button">저장</button></div>
  </form>;
}

export function RecurrenceManager() {
  const todayKey = useSyncExternalStore(subscribeToLocalDate, getLocalTodayKey, blankDate);
  const [rules, setRules] = useState<RecurrenceRule[]>([]);
  const [editing, setEditing] = useState<RecurrenceRule | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<RecurrenceRule | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const refresh = () => {
      const today = getLocalTodayKey();
      setRules((getLocalRoutineRepository()?.getAllRules() ?? []).filter((rule) => today !== null && rule.startDate <= today && (rule.endDate === null || rule.endDate >= today)).sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime)));
    };
    refresh();
    return subscribeToRoutineChanges(refresh);
  }, []);

  function save(draft: { title: string; scheduledTime: string; weekdays: Weekday[] }) {
    if (!todayKey) return;
    const repository = getLocalRoutineRepository();
    if (!repository) return setError("이 기기에서 저장 공간을 사용할 수 없어요.");
    try {
      if (editing) repository.editRuleFrom(editing.id, todayKey, draft);
      else repository.createRecurring(todayKey, draft);
      setNotice(editing ? "오늘부터 반복 규칙을 바꿨어요." : "반복 루틴을 추가했어요.");
      setEditing(undefined); setError("");
    } catch { setError("반복 루틴을 저장하지 못했어요. 입력한 시간과 요일을 확인해 주세요."); }
  }

  function removeRule() {
    if (!deleting || !todayKey) return;
    try {
      const removed = getLocalRoutineRepository()?.deleteRuleFrom(deleting.id, todayKey) ?? [];
      setNotice(`오늘부터 미완료 반복 일정 ${removed.length}개를 삭제했어요. 완료·실패 기록은 보존했어요.`);
      setDeleting(null);
    } catch { setError("반복 일정을 삭제하지 못했어요. 다시 시도해 주세요."); }
  }

  return <>
    <section className="recurrence-section" aria-labelledby="recurrence-title"><div className="routine-list-heading"><h2 id="recurrence-title">반복 루틴</h2><button type="button" className="add-routine-button" onClick={() => { setError(""); setEditing(null); }}><span aria-hidden="true">＋</span> 추가</button></div>
      {notice && <p className="routine-notice" role="status">{notice}</p>}{error && <p className="dialog-error" role="alert">{error}</p>}
      {rules.length === 0 ? <div className="routine-empty"><p>등록한 반복 루틴이 없어요.</p><button type="button" className="plain-button" onClick={() => setEditing(null)}>반복 루틴 추가</button></div> : <ul className="routine-list">{rules.map((rule) => <li className="recurrence-row" key={rule.id}><time>{rule.scheduledTime}</time><div><strong>{rule.title}</strong><p>{scheduleLabel(rule.weekdays)}</p><div className="recurrence-actions"><button type="button" className="row-action" onClick={() => { setError(""); setEditing(rule); }}>수정</button><button type="button" className="row-action" onClick={() => { setError(""); setDeleting(rule); }}>삭제</button></div></div></li>)}</ul>}
    </section>
    <RoutineDialogFrame open={editing !== undefined} title={editing ? "반복 루틴 수정" : "반복 루틴 추가"} onClose={() => setEditing(undefined)}><p className="dialog-date">수정 내용은 오늘 이후의 미완료 일정에 적용돼요.</p><RecurrenceForm key={editing?.id ?? "new"} rule={editing ?? null} onCancel={() => setEditing(undefined)} onSave={save} /></RoutineDialogFrame>
    <RoutineDialogFrame open={Boolean(deleting)} title="반복 루틴 삭제" onClose={() => setDeleting(null)}><div className="dialog-confirm-copy"><p>오늘부터 이 반복 규칙과 만들어진 미완료 일정이 삭제돼요. 완료·실패 기록은 보존됩니다.</p><div className="dialog-actions"><button type="button" className="plain-button" onClick={() => setDeleting(null)}>취소</button><button type="button" className="danger-button" onClick={removeRule}>오늘부터 삭제</button></div></div></RoutineDialogFrame>
  </>;
}
