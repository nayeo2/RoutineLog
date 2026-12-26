"use client";

import { useState } from "react";
import { AppShell } from "@/components/app-shell";

const week = ["일", "월", "화", "수", "목", "금", "토"];

export default function HomePage() {
  const now = new Date();
  const [selected, setSelected] = useState(now.getDate());
  const sunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
  const days = week.map((_, index) => new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + index));
  const dateLabel = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric" }).format(now);
  return <AppShell current="/home" title="오늘의 루틴"><p className="muted-copy">{dateLabel}</p><div className="date-strip" aria-label="이번 주 날짜">{days.map((date, index) => <button key={date.toISOString()} className={`date-cell ${date.getDate() === now.getDate() ? "today" : ""}`} aria-pressed={date.getDate() === selected} onClick={() => setSelected(date.getDate())}><span>{week[index]}</span><span>{date.getDate()}</span></button>)}</div><section className="screen-section"><h2>{selected}일 루틴</h2><div className="empty-state"><p>아직 등록된 루틴이 없어요.</p><button className="pixel-button primary" type="button" disabled title="루틴 관리는 다음 단계에서 제공됩니다">+ 루틴 추가</button></div></section></AppShell>;
}
