"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { RoutineDialogFrame, RoutineEditor, type RoutineEditorValues } from "@/components/routine-dialog";
import { PixelIcon } from "@/components/pixel-icon";
import { RoutineVideoDialog } from "@/components/routine-video-dialog";
import { DailyVideoOrder } from "@/components/daily-video-order";
import { getLocalTodayKey, getLocalWeekDateKeys, shiftLocalDateKey, subscribeToLocalDate } from "@/lib/local-date";
import { emptyRoutineSnapshot, getLocalRoutineRepository, getLocalRoutineSnapshot, subscribeToRoutineChanges, type Weekday } from "@/lib/local-routines";
import { getRoutineVideoStorage, type RoutineVideoMetadata, type StoredRoutineVideo } from "@/lib/routine-video-storage";

type DialogState =
  | { type: "form"; routineId: string | null }
  | { type: "delete"; routineId: string; step: "choose" | "confirm-future" }
  | { type: "status"; routineId: string; step: "choose" | "failure" | "confirm-reset" }
  | { type: "video"; routineId: string; mode: "verify" | "playback" }
  | { type: "confirm-rule"; routineId: string; values: RoutineEditorValues }
  | null;

const emptyServerToday = () => null;
const emptyServerRoutines = () => emptyRoutineSnapshot;
const weekdayLabels = ["일", "월", "화", "수", "목", "금", "토"];

function displayDate(dateKey: string) {
  const date = new Date(dateKey + "T12:00:00");
  return new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", weekday: "short" }).format(date);
}

function weekRange(dateKeys: string[]) {
  if (dateKeys.length !== 7) return "";
  const first = new Date(dateKeys[0] + "T12:00:00");
  const last = new Date(dateKeys[6] + "T12:00:00");
  const firstLabel = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric" }).format(first);
  const lastLabel = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric" }).format(last);
  return firstLabel + " – " + lastLabel;
}

function readableError(error: unknown) {
  const code = error instanceof Error ? error.message : "";
  if (code === "title-required") return "루틴 이름을 입력해 주세요.";
  if (code === "title-too-long") return "루틴 이름은 80자까지 입력할 수 있어요.";
  if (code === "invalid-time") return "시간을 24시간 형식으로 입력해 주세요.";
  if (code === "weekday-required") return "반복할 요일을 하나 이상 선택해 주세요.";
  if (code === "failure-reason-required") return "실패 이유를 입력해 주세요.";
  if (code === "failure-reason-too-long") return "실패 이유는 500자까지 입력할 수 있어요.";
  return "저장하지 못했어요. 저장 공간을 확인하고 다시 시도해 주세요.";
}

export function RoutineBoard({ selectedDateKey, onSelectedDateChange, showWeek = true }: { selectedDateKey: string | null; onSelectedDateChange: (dateKey: string | null) => void; showWeek?: boolean }) {
  const todayKey = useSyncExternalStore(subscribeToLocalDate, getLocalTodayKey, emptyServerToday);
  const activeDate = selectedDateKey ?? todayKey ?? "";
  const [retryVersion, setRetryVersion] = useState(0);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [notice, setNotice] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [failureReason, setFailureReason] = useState("");
  const dateKeys = useMemo(() => activeDate ? getLocalWeekDateKeys(activeDate) : [], [activeDate]);
  const subscribeRoutines = useCallback((onChange: () => void) => subscribeToRoutineChanges(onChange), []);
  const readSnapshot = useCallback(() => activeDate ? getLocalRoutineSnapshot(activeDate) : emptyRoutineSnapshot, [activeDate]);
  const routineSnapshot = useSyncExternalStore(subscribeRoutines, readSnapshot, emptyServerRoutines);
  const routines = routineSnapshot.routines;
  const editingRoutine = dialog?.type === "form" && dialog.routineId
    ? routines.find((routine) => routine.id === dialog.routineId) ?? null
    : null;
  const editingRule = editingRoutine ? getLocalRoutineRepository()?.getRuleForRoutine(editingRoutine) ?? null : null;
  const dialogRoutineId = dialog && "routineId" in dialog ? dialog.routineId : null;
  const dialogRoutine = routines.find((routine) => routine.id === dialogRoutineId) ?? null;

  useEffect(() => {
    if (!activeDate) return;
    try {
      getLocalRoutineRepository()?.ensureDate(activeDate);
    } catch {
      window.dispatchEvent(new Event("routine-log:routines-change"));
    }
  }, [activeDate, retryVersion]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(async () => {
      const repository = getLocalRoutineRepository();
      if (!repository) return;
      const referenced = new Set(repository.listAll().flatMap((routine) => routine.verificationVideoId ? [routine.verificationVideoId] : []));
      await getRoutineVideoStorage().removeUnreferenced(referenced);
    }).catch(() => {
      if (!cancelled) setNotice("연결이 끊긴 영상 일부를 정리하지 못했어요. 저장 공간에서 다시 정리할 수 있어요.");
    });
    return () => { cancelled = true; };
  }, []);

  function moveWeek(offset: number) {
    if (!activeDate) return;
    onSelectedDateChange(shiftLocalDateKey(activeDate, offset * 7));
    setNotice("");
  }

  function addRoutine() {
    setDialogError("");
    setDialog({ type: "form", routineId: null });
  }

  function saveRoutine(values: RoutineEditorValues) {
    const repository = getLocalRoutineRepository();
    if (!repository) {
      setDialogError("이 기기에서 저장 공간을 사용할 수 없어요.");
      return;
    }
    try {
      if (editingRoutine && values.updateRule) {
        setDialog({ type: "confirm-rule", routineId: editingRoutine.id, values });
        return;
      }
      if (editingRoutine) {
        repository.editRoutine(editingRoutine.id, values);
        setNotice("루틴을 수정했어요.");
      } else if (values.recurring) {
        const created = repository.createRecurring(activeDate, { title: values.title, scheduledTime: values.scheduledTime, weekdays: values.weekdays });
        setNotice(created.createdOccurrence ? "반복 루틴을 추가했어요." : "선택한 날짜에는 반복 요일이 없어 다음 해당 요일부터 표시돼요.");
      } else {
        repository.createOneTime(activeDate, values);
        setNotice("루틴을 추가했어요.");
      }
      setDialog(null);
      setDialogError("");
    } catch (error) {
      setDialogError(readableError(error));
    }
  }

  function confirmRuleChange() {
    if (dialog?.type !== "confirm-rule") return;
    const repository = getLocalRoutineRepository();
    if (!repository) {
      setDialogError("이 기기에서 저장 공간을 사용할 수 없어요.");
      return;
    }
    try {
      repository.editRecurrenceFrom(dialog.routineId, activeDate, {
        title: dialog.values.title,
        scheduledTime: dialog.values.scheduledTime,
        weekdays: dialog.values.weekdays as Weekday[],
      });
      setNotice("선택한 날짜부터 반복 규칙을 변경했어요.");
      setDialog(null);
      setDialogError("");
    } catch (error) {
      setDialogError(readableError(error));
    }
  }

  async function deleteSingle() {
    if (!dialogRoutine) return;
    const repository = getLocalRoutineRepository();
    if (!repository) return setDialogError("이 기기에서 저장 공간을 사용할 수 없어요.");
    try {
      repository.deleteOccurrence(dialogRoutine.id);
      await getRoutineVideoStorage().removeForRoutine(dialogRoutine.id).catch(() => {});
      setNotice("선택한 날짜의 루틴을 삭제했어요.");
      setDialog(null);
      setDialogError("");
    } catch (error) {
      setDialogError(readableError(error));
    }
  }

  async function deleteFuture() {
    if (!dialogRoutine || dialog?.type !== "delete") return;
    const repository = getLocalRoutineRepository();
    if (!repository) return setDialogError("이 기기에서 저장 공간을 사용할 수 없어요.");
    try {
      const affected = repository.listSeriesFrom(dialogRoutine.seriesId ?? "", activeDate).filter((routine) => routine.status === "pending");
      const count = repository.deleteFutureOccurrences(dialogRoutine.id, activeDate);
      await Promise.all(affected.map((routine) => getRoutineVideoStorage().removeForRoutine(routine.id).catch(() => 0)));
      setNotice("선택한 날짜부터 반복 일정 " + count + "개를 삭제했어요.");
      setDialog(null);
      setDialogError("");
    } catch (error) {
      setDialogError(readableError(error));
    }
  }

  async function saveFailure() {
    if (!dialogRoutine) return;
    const repository = getLocalRoutineRepository();
    if (!repository) return setDialogError("이 기기에서 저장 공간을 사용할 수 없어요.");
    let existingVideoBackup: StoredRoutineVideo | null = null;
    try {
      existingVideoBackup = dialogRoutine.verificationVideoId ? await getRoutineVideoStorage().get(dialogRoutine.verificationVideoId) : null;
      if (existingVideoBackup) await getRoutineVideoStorage().remove(existingVideoBackup.metadata.id);
      repository.setFailed(dialogRoutine.id, failureReason);
      setDialog(null);
      setDialogError("");
      setNotice("실패 이유를 기록했어요.");
    } catch (error) {
      if (existingVideoBackup) await getRoutineVideoStorage().restore(existingVideoBackup).catch(() => {});
      setDialogError(readableError(error));
    }
  }

  async function resetPending() {
    if (!dialogRoutine) return;
    const repository = getLocalRoutineRepository();
    if (!repository) return setDialogError("이 기기에서 저장 공간을 사용할 수 없어요.");
    let existingVideoBackup: StoredRoutineVideo | null = null;
    try {
      existingVideoBackup = dialogRoutine.verificationVideoId ? await getRoutineVideoStorage().get(dialogRoutine.verificationVideoId) : null;
      if (existingVideoBackup) await getRoutineVideoStorage().remove(existingVideoBackup.metadata.id);
      repository.resetPending(dialogRoutine.id);
      setDialog(null);
      setNotice("루틴을 미완료로 되돌렸어요.");
    } catch (error) {
      if (existingVideoBackup) await getRoutineVideoStorage().restore(existingVideoBackup).catch(() => {});
      setDialogError(readableError(error));
    }
  }

  async function saveVerified(metadata: RoutineVideoMetadata) {
    const routine = getLocalRoutineRepository()?.listForDate(activeDate).find((item) => item.id === metadata.routineId);
    if (!routine || routine.routineDate !== metadata.date) throw new Error("routine-not-found");
    getLocalRoutineRepository()?.setVerified(routine.id, metadata.id);
    if (routine.verificationVideoId && routine.verificationVideoId !== metadata.id) {
      await getRoutineVideoStorage().remove(routine.verificationVideoId).catch(() => setNotice("새 영상은 저장했지만 이전 파일 정리는 다시 시도해야 해요."));
    }
    setNotice("영상 저장을 확인하고 성공으로 기록했어요.");
  }

  async function removeVerified(metadata: RoutineVideoMetadata) {
    const repository = getLocalRoutineRepository();
    if (!repository) throw new Error("routine-not-found");
    const current = repository.listForDate(activeDate).find((routine) => routine.id === metadata.routineId);
    if (!current || current.verificationVideoId !== metadata.id) throw new Error("routine-not-found");
    repository.resetPending(current.id);
    setNotice("인증 영상을 삭제하고 미완료로 되돌렸어요.");
  }

  if (!todayKey) return <section className="routine-board"><p className="routine-loading">오늘 날짜를 준비하고 있어요.</p></section>;

  const isRecurring = Boolean(dialogRoutine?.seriesId);
  const dialogTitle = dialog?.type === "form"
    ? (dialog.routineId ? "루틴 수정" : "루틴 추가")
    : dialog?.type === "delete"
      ? "루틴 삭제"
      : dialog?.type === "status"
        ? "루틴 상태"
          : dialog?.type === "video"
            ? (dialog.mode === "playback" ? "인증 영상" : "영상 인증")
        : dialog?.type === "confirm-rule"
          ? "반복 규칙 변경"
          : "";

  return (
    <section className="routine-board" aria-label="날짜별 루틴">
      {showWeek && <section className="weekly-section" aria-labelledby="week-title">
        <div className="section-heading compact week-heading">
          <div><h2 id="week-title">주간 다이어리</h2><p className="week-range">{weekRange(dateKeys)}</p></div>
          <div className="week-navigation">
            <button type="button" className="week-nav-button" onClick={() => moveWeek(-1)} aria-label="이전 주">‹</button>
            <button type="button" className="week-nav-button" onClick={() => moveWeek(1)} aria-label="다음 주">›</button>
            {activeDate !== todayKey && <button type="button" className="today-button" onClick={() => { onSelectedDateChange(null); setNotice(""); }}>오늘</button>}
          </div>
        </div>
        <div className="week-strip" aria-label={weekRange(dateKeys) + " 날짜"}>{dateKeys.map((dateKey) => {
          const date = new Date(dateKey + "T12:00:00");
          const isToday = dateKey === todayKey;
          const isSelected = dateKey === activeDate;
          return <button type="button" key={dateKey} className={"week-cell" + (isSelected ? " is-selected" : "") + (isToday ? " is-today" : "")} aria-pressed={isSelected} aria-current={isToday ? "date" : undefined} aria-label={displayDate(dateKey) + (isToday ? ", 오늘" : "")} onClick={() => { onSelectedDateChange(dateKey); setNotice(""); }}><span>{weekdayLabels[date.getDay()]}</span><strong>{date.getDate()}</strong></button>;
        })}</div>
      </section>}

      <section className="routine-list-section" aria-labelledby="routines-title">
        <div className="routine-list-heading">
          <h2 id="routines-title">{displayDate(activeDate)} 루틴</h2>
          <button type="button" className="add-routine-button" onClick={addRoutine}><span aria-hidden="true">＋</span> 루틴 추가</button>
        </div>
        {notice && <p className="routine-notice" role="status">{notice}</p>}
        {routineSnapshot.state === "error" && <div className="routine-empty"><p>루틴을 불러오지 못했어요.</p><button type="button" className="plain-button" onClick={() => { setRetryVersion((value) => value + 1); window.dispatchEvent(new Event("routine-log:routines-change")); }}>다시 불러오기</button></div>}
        {routineSnapshot.state === "ready" && routines.length === 0 && <div className="routine-empty"><p>이 날짜에 등록한 루틴이 없어요.</p><button type="button" className="plain-button" onClick={addRoutine}>루틴 추가</button></div>}
        {routineSnapshot.state === "ready" && routines.length > 0 && <ul className="routine-list">{routines.map((routine) => <li className="routine-row" key={routine.id}>
          <time className="routine-time" dateTime={routine.scheduledTime}>{routine.scheduledTime}</time>
          <div className="routine-row-content">
            <div className="routine-row-main"><span className="routine-title-group"><strong className="routine-title">{routine.title}</strong>{routine.seriesId && <span className="recurrence-indicator" role="img" aria-label="반복 루틴"><PixelIcon name="repeat" /></span>}</span><button type="button" className={"routine-status status-" + routine.status} onClick={() => { setDialogError(""); setFailureReason(routine.failureReason ?? ""); setDialog(routine.status === "success" && routine.verificationVideoId ? { type: "video", routineId: routine.id, mode: "playback" } : { type: "status", routineId: routine.id, step: "choose" }); }} aria-label={routine.title + " 상태: " + (routine.status === "pending" ? "미완료" : routine.status === "failed" ? "실패" : "성공")}>{routine.status === "pending" ? "미완료" : routine.status === "failed" ? "실패" : "성공"}</button></div>
            {routine.status === "failed" && routine.failureReason && <p className="failure-summary">{routine.failureReason}</p>}
            <div className="routine-row-actions"><button type="button" className="row-action" onClick={() => { setDialogError(""); setDialog({ type: "form", routineId: routine.id }); }}>수정</button><button type="button" className="row-action" onClick={() => { setDialogError(""); setDialog({ type: "delete", routineId: routine.id, step: "choose" }); }}>삭제</button></div>
          </div>
        </li>)}</ul>}
      </section>

      <DailyVideoOrder date={activeDate} routines={routines} onPlay={(routineId) => setDialog({ type: "video", routineId, mode: "playback" })} />

      {dialog?.type !== "video" && <RoutineDialogFrame open={dialog !== null} title={dialogTitle} onClose={() => { setDialog(null); setDialogError(""); }}>
        {dialog?.type === "form" && <RoutineEditor key={dialog.routineId ?? "new"} routine={editingRoutine} recurrenceRule={editingRule} selectedDate={displayDate(activeDate)} onSubmit={saveRoutine} onCancel={() => setDialog(null)} storageError={dialogError} />}
        {dialog?.type === "confirm-rule" && <div className="dialog-confirm-copy"><p>{displayDate(activeDate)}부터 반복 요일과 시간, 이름을 바꿉니다.</p><p>이미 끝난 날짜와 직접 수정한 일정, 완료·실패 기록은 그대로 유지합니다.</p>{dialogError && <p className="dialog-error" role="alert">{dialogError}</p>}<div className="dialog-actions"><button type="button" className="plain-button" onClick={() => setDialog({ type: "form", routineId: dialog.routineId })}>돌아가기</button><button type="button" className="primary-button" onClick={confirmRuleChange}>변경 확인</button></div></div>}
        {dialog?.type === "delete" && <div className="dialog-confirm-copy">
          {dialog.step === "choose" ? <><p>삭제할 범위를 선택해 주세요.</p><div className="delete-options"><button type="button" className="plain-button" onClick={deleteSingle}>이 날짜만 삭제</button>{isRecurring && <button type="button" className="danger-button" onClick={() => { setDialogError(""); setDialog({ type: "delete", routineId: dialog.routineId, step: "confirm-future" }); }}>이 날짜부터 이후 삭제</button>}</div></> : <><p>선택한 날짜부터 이 반복 일정과 이미 만들어진 기록을 모두 삭제합니다. 이전 날짜의 기록은 유지됩니다.</p>{dialogError && <p className="dialog-error" role="alert">{dialogError}</p>}<div className="dialog-actions"><button type="button" className="plain-button" onClick={() => setDialog({ type: "delete", routineId: dialog.routineId, step: "choose" })}>취소</button><button type="button" className="danger-button" onClick={deleteFuture}>이후 일정 삭제</button></div></>}
          {dialogError && dialog.step === "choose" && <p className="dialog-error" role="alert">{dialogError}</p>}
        </div>}
        {dialog?.type === "status" && <div className="status-dialog-copy">
          {dialog.step === "choose" && <><p>{dialogRoutine?.title} 상태를 선택해 주세요.</p>{dialogRoutine?.status !== "pending" && <button type="button" className="status-option" onClick={() => dialogRoutine?.status === "success" ? setDialog({ type: "status", routineId: dialog.routineId, step: "confirm-reset" }) : setDialog({ type: "status", routineId: dialog.routineId, step: "confirm-reset" })}>미완료로 변경</button>}<button type="button" className="status-option" onClick={() => { setFailureReason(dialogRoutine?.failureReason ?? ""); setDialogError(""); setDialog({ type: "status", routineId: dialog.routineId, step: "failure" }); }}>실패 기록</button><button type="button" className="status-option" onClick={() => setDialog({ type: "video", routineId: dialog.routineId, mode: "verify" })}>영상 인증 후 성공</button><p className="status-explanation">15초 이하 영상 저장이 확인된 뒤 성공으로 바뀝니다.</p></>}
          {dialog.step === "failure" && <form onSubmit={(event) => { event.preventDefault(); saveFailure(); }}><label className="form-label" htmlFor="failure-reason">실패 이유</label><textarea id="failure-reason" className="dialog-input dialog-textarea" autoFocus required maxLength={500} value={failureReason} onChange={(event) => setFailureReason(event.target.value)} />{dialogError && <p className="dialog-error" role="alert">{dialogError}</p>}<div className="dialog-actions"><button type="button" className="plain-button" onClick={() => setDialog({ type: "status", routineId: dialog.routineId, step: "choose" })}>취소</button><button type="submit" className="primary-button">실패 기록</button></div></form>}
          {dialog.step === "confirm-reset" && <><p>실패 기록을 지우고 미완료로 되돌릴까요?</p><div className="dialog-actions"><button type="button" className="plain-button" onClick={() => setDialog({ type: "status", routineId: dialog.routineId, step: "choose" })}>취소</button><button type="button" className="primary-button" onClick={resetPending}>되돌리기</button></div></>}
        </div>}
      </RoutineDialogFrame>}
      {dialog?.type === "video" && dialogRoutine && <RoutineVideoDialog key={dialog.routineId + dialog.mode} open mode={dialog.mode} routineId={dialogRoutine.id} routineDate={dialogRoutine.routineDate} existingVideoId={dialogRoutine.verificationVideoId ?? null} onClose={() => setDialog(null)} onStored={saveVerified} onDeleted={removeVerified} />}
    </section>
  );
}
