import Link from "next/link";
import { DiaryIndexNav } from "@/components/diary-index-nav";

export function AppShell({ current, title, children }: { current: string; title: string; children: React.ReactNode }) {
  return (
    <main className="y2k-page">
      <section className="mini-home" aria-label="Routine Log 다이어리">
        <header className="mini-header">
          <Link className="wordmark" href="/" aria-label="Routine Log 홈">ROUTINE.LOG</Link>
          <span className="mini-status"><span className="status-dot" aria-hidden="true" />나의 작은 방</span>
        </header>
        <div className="binder-rings" aria-hidden="true"><span /><span /><span /><span /></div>
        <div className="mini-banner">
          <div><p className="mini-kicker">나의 미니홈</p><h1>{title}</h1></div>
        </div>
        <div className="binder-body">
          <DiaryIndexNav current={current} />
          <div className="diary-paper">{children}</div>
        </div>
        <footer className="mini-footer"><span>나만의 루틴을 차곡차곡</span><a href="/licenses/Galmuri-OFL-1.1.txt">글꼴 라이선스</a></footer>
      </section>
      <p className="page-signature">하루를 기록하는 작은 공간</p>
    </main>
  );
}
