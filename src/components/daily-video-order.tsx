"use client";

import { useEffect, useState } from "react";
import type { DailyRoutine } from "@/lib/local-routines";
import { getRoutineVideoStorage, type RoutineVideoMetadata } from "@/lib/routine-video-storage";
import { moveVideoOrder, reconcileVideoOrder } from "@/lib/video-order";

const orderKey = (date: string) => `routinelog:v1:video-order:${date}`;

export function DailyVideoOrder({ date, routines, onPlay }: { date: string; routines: DailyRoutine[]; onPlay: (routineId: string) => void }) {
  const [videos, setVideos] = useState<RoutineVideoMetadata[]>([]);
  const [order, setOrder] = useState<string[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [loadedDate, setLoadedDate] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const eligible = routines.filter((routine) => routine.status === "success" && routine.verificationVideoId);
    Promise.all(eligible.map(async (routine) => {
      const record = await getRoutineVideoStorage().get(routine.verificationVideoId!);
      if (!record || record.metadata.routineId !== routine.id || record.metadata.date !== date || record.blob.size === 0) return null;
      return record.metadata;
    })).then((records) => {
      if (cancelled) return;
      const valid = records.filter((record): record is RoutineVideoMetadata => Boolean(record));
      const chronological = eligible.flatMap((routine) => valid.filter((video) => video.id === routine.verificationVideoId));
      let stored: string[] = [];
      try { stored = JSON.parse(window.localStorage.getItem(orderKey(date)) ?? "[]") as string[]; } catch { stored = []; }
      const nextOrder = reconcileVideoOrder(stored, chronological.map((video) => video.id));
      setVideos(chronological);
      setOrder(nextOrder);
      setLoadedDate(date);
      setState("ready");
    }).catch(() => { if (!cancelled) { setLoadedDate(date); setState("error"); } });
    return () => { cancelled = true; };
  }, [date, routines]);

  function move(id: string, direction: -1 | 1) {
    const next = moveVideoOrder(order, id, direction);
    if (next === order) return;
    setOrder(next);
    try { window.localStorage.setItem(orderKey(date), JSON.stringify(next)); } catch { setState("error"); }
  }

  if (state === "loading" || loadedDate !== date) return null;
  if (state === "error") return <p className="routine-notice" role="status">인증 영상을 불러오지 못했어요.</p>;
  if (videos.length === 0) return <section className="daily-video-order" aria-label="인증 영상"><h3>인증 영상</h3><button type="button" className="video-order-play" disabled>저장된 영상이 없어요</button></section>;
  const sorted = order.flatMap((id) => videos.filter((video) => video.id === id));
  return <section className="daily-video-order" aria-label="인증 영상 순서"><h3>인증 영상</h3><ol>{sorted.map((video, index) => {
    const routine = routines.find((item) => item.verificationVideoId === video.id);
    return <li key={video.id}><button type="button" className="video-order-play" onClick={() => routine && onPlay(routine.id)}>{routine?.scheduledTime}　{routine?.title ?? "인증 영상"} 재생</button><div><button type="button" className="video-order-move" aria-label={`${routine?.title} 위로`} disabled={index === 0} onClick={() => move(video.id, -1)}>↑</button><button type="button" className="video-order-move" aria-label={`${routine?.title} 아래로`} disabled={index === sorted.length - 1} onClick={() => move(video.id, 1)}>↓</button></div></li>;
  })}</ol></section>;
}
