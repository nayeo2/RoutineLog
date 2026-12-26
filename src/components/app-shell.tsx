import Link from "next/link";
import { BottomNav } from "@/components/bottom-nav";

export function AppShell({ current, title, children }: { current: string; title: string; children: React.ReactNode }) {
  return <main className="y2k-page"><section className="mini-home" aria-label="Routine Log 미니홈"><header className="mini-header"><Link className="wordmark" href="/" aria-label="Routine Log 홈">ROUTINE.LOG</Link><span className="mini-status"><span className="status-dot" aria-hidden="true" />나의 다이어리</span></header><div className="mini-banner"><div className="mini-logo" aria-hidden="true">R<span>♥</span></div><div><p className="mini-kicker">오늘의 작은 기록</p><h1>{title}</h1></div><span className="sparkle" aria-hidden="true">✳</span></div><BottomNav current={current} /><div className="diary-paper">{children}</div><footer className="mini-footer"><span>나만의 루틴을 차곡차곡</span><a href="/licenses/Galmuri-OFL-1.1.txt">글꼴 라이선스</a></footer></section><p className="page-signature">하루를 기록하는 작은 공간</p></main>;
}
