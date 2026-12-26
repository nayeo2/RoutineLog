import { AppShell } from "@/components/app-shell";
import { PixelIcon } from "@/components/pixel-icon";

export default function ProfilePage() {
  return <AppShell current="/profile" title="내 공간"><section className="profile-sheet"><div className="profile-art"><PixelIcon name="camera" /><span>나의 작은 다이어리</span></div><h2>오늘을 모으는 중</h2><p>이 공간은 한 사람의 루틴을 기록하는 개인 미니홈이에요.</p></section><section className="note-window"><h2 className="note-window-title">기록 보관 안내</h2><p>메모와 개인 기록은 이 브라우저에 저장돼요. 다른 기기와 자동으로 공유되지 않습니다.</p><p className="page-hint">영상 저장과 안전한 백엔드 연결은 별도 보안 설계 후 추가됩니다.</p></section></AppShell>;
}
