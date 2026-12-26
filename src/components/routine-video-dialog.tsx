"use client";

import { useEffect, useRef, useState } from "react";
import { RoutineDialogFrame } from "@/components/routine-dialog";
import { getRoutineVideoStorage, videoStorageErrorMessage, type RoutineVideoMetadata, type StoredRoutineVideo } from "@/lib/routine-video-storage";

type VideoSelection = { blob: Blob; name: string; source: "camera" | "file" };
type Mode = "verify" | "playback";
type Stage = "choose" | "recording" | "preview" | "replace-confirm" | "delete-confirm" | "playing" | "saving";

function inferredMimeType(blob: Blob, name: string) {
  const fromBlob = blob.type.toLowerCase().split(";")[0].trim();
  if (fromBlob) return fromBlob;
  const extension = name.toLowerCase().split(".").pop();
  if (extension === "mp4" || extension === "m4v") return "video/mp4";
  if (extension === "mov") return "video/quicktime";
  if (extension === "webm") return "video/webm";
  return "";
}

function cameraError(error: unknown) {
  if (error instanceof DOMException && error.name === "NotAllowedError") return "카메라 접근이 허용되지 않았어요. 브라우저 설정에서 권한을 허용하거나 갤러리 영상을 선택해 주세요.";
  if (error instanceof DOMException && error.name === "NotFoundError") return "사용할 수 있는 카메라를 찾지 못했어요. 갤러리 영상을 선택해 주세요.";
  if (error instanceof DOMException && error.name === "NotReadableError") return "카메라를 사용할 수 없어요. 다른 앱이 사용 중인지 확인해 주세요.";
  return "카메라를 시작하지 못했어요. 갤러리 영상을 선택해 주세요.";
}

export function RoutineVideoDialog({
  open,
  mode,
  routineId,
  routineDate,
  existingVideoId,
  onClose,
  onStored,
  onDeleted,
}: {
  open: boolean;
  mode: Mode;
  routineId: string;
  routineDate: string;
  existingVideoId: string | null;
  onClose: () => void;
  onStored: (metadata: RoutineVideoMetadata) => Promise<void>;
  onDeleted: (metadata: RoutineVideoMetadata, stored: StoredRoutineVideo) => Promise<void>;
}) {
  const [stage, setStage] = useState<Stage>(mode === "playback" ? "playing" : existingVideoId ? "replace-confirm" : "choose");
  const [selection, setSelection] = useState<VideoSelection | null>(null);
  const [existing, setExisting] = useState<StoredRoutineVideo | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [recordedSeconds, setRecordedSeconds] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const savingRef = useRef(false);
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const objectUrl = useRef<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  function clearObjectUrl() {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
  }

  function stopTracks() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  function stopRecording(discard = false) {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.onstop = discard ? null : () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || chunksRef.current[0]?.type || "" });
        const elapsed = (Date.now() - startedAtRef.current) / 1000;
        setRecordedSeconds(elapsed);
        setSelection({ blob, name: "카메라 녹화 영상", source: "camera" });
        setStage("preview");
      };
      recorder.stop();
    }
    stopTracks();
    recorderRef.current = null;
  }

  useEffect(() => {
    let cancelled = false;
    if (!open || !existingVideoId) return;
    getRoutineVideoStorage().get(existingVideoId).then((value) => {
      if (cancelled) return;
      setExisting(value);
      if (!value) setError("저장된 인증 영상을 찾지 못했어요. 영상을 다시 등록해 주세요.");
    }).catch((reason: unknown) => { if (!cancelled) setError(videoStorageErrorMessage(reason)); });
    return () => { cancelled = true; };
  }, [open, existingVideoId, mode]);

  useEffect(() => {
    if (!existing || mode !== "playback" || !videoRef.current) return;
    clearObjectUrl();
    objectUrl.current = URL.createObjectURL(existing.blob);
    videoRef.current.src = objectUrl.current;
  }, [existing, mode]);

  useEffect(() => {
    if (!selection || !videoRef.current) return;
    clearObjectUrl();
    objectUrl.current = URL.createObjectURL(selection.blob);
    const video = videoRef.current;
    video.srcObject = null;
    video.src = objectUrl.current;
    setDuration(null);
    setError("");
    const onMetadata = () => {
      const actualDuration = video.duration;
      const mimeType = inferredMimeType(selection.blob, selection.name);
      if (!(mimeType === "video/mp4" || mimeType === "video/quicktime" || mimeType === "video/webm")) {
        setError("지원하지 않는 영상 형식이에요. MP4, MOV, WebM 영상을 선택해 주세요.");
        return;
      }
      if (!Number.isFinite(actualDuration) || actualDuration <= 0 || actualDuration > 15) {
        setError("영상은 15초 이하여야 해요. 긴 영상을 자동으로 자르지 않으니 다시 선택해 주세요.");
        return;
      }
      setDuration(actualDuration);
    };
    const onError = () => setError("영상 형식을 읽을 수 없어요. 재생 가능한 MP4, MOV, WebM 파일을 선택해 주세요.");
    video.addEventListener("loadedmetadata", onMetadata);
    video.addEventListener("error", onError);
    return () => {
      video.removeEventListener("loadedmetadata", onMetadata);
      video.removeEventListener("error", onError);
    };
  }, [selection]);

  useEffect(() => {
    if (stage === "recording" && videoRef.current && streamRef.current) videoRef.current.srcObject = streamRef.current;
  }, [stage]);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    stopTracks();
    clearObjectUrl();
  }, []);

  function cancel() {
    stopRecording(true);
    clearObjectUrl();
    onClose();
  }

  function receiveFile(file: File | undefined, source: "camera" | "file") {
    if (!file) return;
    setError("");
    setSelection({ blob: file, name: file.name || "선택한 영상", source });
    setStage("preview");
  }

  async function beginRecording() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      cameraInput.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      streamRef.current = stream;
      const candidates = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp8", "video/webm"];
      const mimeType = candidates.find((candidate) => MediaRecorder.isTypeSupported(candidate));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (event) => { if (event.data.size > 0) chunksRef.current.push(event.data); };
      recorder.onerror = () => { setError("녹화 중 문제가 생겼어요. 다시 녹화하거나 갤러리 영상을 선택해 주세요."); stopRecording(true); setStage("choose"); };
      startedAtRef.current = Date.now();
      recorder.start(250);
      setRecordedSeconds(0);
      setStage("recording");
      timerRef.current = window.setInterval(() => {
        const elapsed = (Date.now() - startedAtRef.current) / 1000;
        setRecordedSeconds(Math.min(15, elapsed));
        if (elapsed >= 15) stopRecording();
      }, 100);
    } catch (reason) {
      stopTracks();
      setError(cameraError(reason));
    }
  }

  async function save() {
    if (!selection || duration === null || savingRef.current) return;
    savingRef.current = true;
    setStage("saving");
    setError("");
    let newMetadata: RoutineVideoMetadata | null = null;
    let linked = false;
    try {
      const mimeType = inferredMimeType(selection.blob, selection.name);
      const blob = selection.blob.type ? selection.blob : new Blob([selection.blob], { type: mimeType });
      const storage = getRoutineVideoStorage();
      newMetadata = await storage.save(routineId, routineDate, blob, duration);
      const persisted = await storage.get(newMetadata.id);
      if (!persisted || persisted.metadata.routineId !== routineId || persisted.metadata.date !== routineDate || persisted.metadata.sizeBytes !== blob.size) throw new Error("video-storage-unconfirmed");
      await onStored(newMetadata);
      linked = true;
      onClose();
    } catch (reason) {
      if (newMetadata && !linked) await getRoutineVideoStorage().remove(newMetadata.id).catch(() => {});
      setError(videoStorageErrorMessage(reason));
      setStage("preview");
    } finally {
      savingRef.current = false;
    }
  }

  async function deleteExisting() {
    if (!existing || deleting) return;
    setDeleting(true);
    setError("");
    try {
      await getRoutineVideoStorage().remove(existing.metadata.id);
      try {
        await onDeleted(existing.metadata, existing);
      } catch (reason) {
        await getRoutineVideoStorage().restore(existing).catch(() => {});
        throw reason;
      }
      onClose();
    } catch (reason) {
      setError(videoStorageErrorMessage(reason));
    } finally {
      setDeleting(false);
    }
  }

  const stageTitle = mode === "playback" ? "인증 영상 재생" : stage === "recording" ? "영상 녹화" : stage === "preview" ? "영상 미리보기" : stage === "replace-confirm" ? "인증 영상 교체" : "영상 인증";

  return (
    <RoutineDialogFrame open={open} title={stageTitle} onClose={cancel}>
      <div className="video-dialog">
        {mode === "playback" ? <>
          {existing ? <video ref={videoRef} className="verification-player" controls playsInline preload="metadata" aria-label="루틴 인증 영상" /> : <p className="video-copy">인증 영상을 불러오고 있어요.</p>}
          {error && <p className="dialog-error" role="alert">{error}</p>}
          <p className="video-metadata">{existing && `${existing.metadata.durationSeconds.toFixed(1)}초 · ${existing.metadata.mimeType.split("/")[1].toUpperCase()}`}</p>
          <div className="dialog-actions"><button type="button" className="plain-button" onClick={cancel}>닫기</button><button type="button" className="danger-button" disabled={deleting || !existing} onClick={() => setStage("delete-confirm")}>영상 삭제</button><button type="button" className="primary-button" disabled={!existing} onClick={() => setStage("replace-confirm")}>영상 교체</button></div>
        </> : stage === "replace-confirm" ? <>
          <p className="video-copy">새 영상을 저장하면 기존 인증 영상이 교체됩니다.</p>
          {error && <p className="dialog-error" role="alert">{error}</p>}
          <div className="dialog-actions"><button type="button" className="plain-button" onClick={cancel}>취소</button><button type="button" className="primary-button" onClick={() => { setError(""); setStage("choose"); }}>교체하기</button></div>
        </> : stage === "delete-confirm" ? <>
          <p className="video-copy">인증 영상을 삭제하면 루틴 상태가 미완료로 바뀝니다.</p>
          {error && <p className="dialog-error" role="alert">{error}</p>}
          <div className="dialog-actions"><button type="button" className="plain-button" disabled={deleting} onClick={() => setStage("playing")}>취소</button><button type="button" className="danger-button" disabled={deleting} onClick={deleteExisting}>{deleting ? "삭제 중…" : "영상 삭제"}</button></div>
        </> : stage === "choose" ? <>
          <p className="video-copy">15초 이내의 영상을 선택해 주세요.</p>
          <button type="button" className="video-choice" onClick={beginRecording}>카메라로 녹화</button>
          <button type="button" className="video-choice" onClick={() => galleryInput.current?.click()}>기존 영상 선택</button>
          <input ref={galleryInput} className="visually-hidden" type="file" accept="video/mp4,video/quicktime,video/webm,video/*" onChange={(event) => receiveFile(event.currentTarget.files?.[0], "file")} />
          <input ref={cameraInput} className="visually-hidden" type="file" accept="video/*" capture="environment" onChange={(event) => receiveFile(event.currentTarget.files?.[0], "camera")} />
          {error && <p className="dialog-error" role="alert">{error}</p>}
          <div className="dialog-actions"><button type="button" className="plain-button" onClick={cancel}>취소</button></div>
        </> : stage === "recording" ? <>
          <video ref={videoRef} className="verification-player recording-preview" autoPlay muted playsInline aria-label="카메라 미리보기" />
          <p className="video-copy">녹화 시간 {recordedSeconds.toFixed(1)} / 15.0초</p>
          <div className="dialog-actions"><button type="button" className="plain-button" onClick={() => { stopRecording(true); setStage("choose"); }}>취소</button><button type="button" className="primary-button" onClick={() => stopRecording()}>녹화 종료</button></div>
        </> : stage === "preview" || stage === "saving" ? <>
          <video ref={videoRef} className="verification-player" controls playsInline preload="metadata" aria-label="저장 전 인증 영상 미리보기" />
          <p className="video-metadata">{duration === null ? "영상 정보를 확인하고 있어요." : `${duration.toFixed(2)}초 · ${inferredMimeType(selection?.blob ?? new Blob(), selection?.name ?? "").split("/")[1].toUpperCase()}`}</p>
          {error && <p className="dialog-error" role="alert">{error}</p>}
          <div className="dialog-actions video-actions">
            <button type="button" className="plain-button" disabled={stage === "saving"} onClick={cancel}>취소</button>
            {selection?.source === "camera" && <button type="button" className="plain-button" disabled={stage === "saving"} onClick={() => { clearObjectUrl(); setSelection(null); setDuration(null); setError(""); setStage("choose"); }}>다시 녹화</button>}
            <button type="button" className="plain-button" disabled={stage === "saving"} onClick={() => { clearObjectUrl(); setSelection(null); setDuration(null); setError(""); setStage("choose"); }}>다른 영상</button>
            <button type="button" className="primary-button" disabled={stage === "saving" || duration === null || Boolean(error)} onClick={save}>{stage === "saving" ? "저장 중…" : "저장하고 성공 처리"}</button>
          </div>
        </> : null}
      </div>
    </RoutineDialogFrame>
  );
}
