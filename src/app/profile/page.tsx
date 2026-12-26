import { AppShell } from "@/components/app-shell";

export default function ProfilePage() {
  return <AppShell current="/profile" title="내 정보"><section className="window screen-section"><div className="window-body"><p>계정에 로그인하면 프로필을 확인할 수 있어요.</p><a className="pixel-button primary" href="/login">로그인</a></div></section><section className="screen-section"><h2>반복 루틴</h2><div className="empty-state muted-copy">반복 루틴이 아직 없습니다.</div></section><section className="screen-section"><h2>홈 화면에 추가</h2><p className="muted-copy">브라우저 메뉴에서 ‘홈 화면에 추가’를 선택하면 앱처럼 열 수 있어요.</p></section></AppShell>;
}
