import Link from "next/link";
import { PixelIcon } from "@/components/pixel-icon";

export default function EntryPage() {
  return <main className="entry"><section className="window entry-window" aria-labelledby="entry-title"><div className="window-bar"><h1 id="entry-title">루틴 로그</h1></div><div className="entry-content"><PixelIcon name="camera" className="camera-mark" /><div className="wordmark">ROUTINE.LOG</div><p className="muted-copy">오늘의 루틴을 영상으로 기록해 보세요.</p><Link className="pixel-button primary" href="/login">시작하기</Link><p className="muted-copy" style={{ marginBottom: 0 }}>계정으로 기록을 안전하게 관리합니다.</p></div></section></main>;
}
