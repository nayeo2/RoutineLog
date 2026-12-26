import { AppShell } from "@/components/app-shell";
import { PixelIcon } from "@/components/pixel-icon";
import { RecurrenceManager } from "@/components/recurrence-manager";

export default function ProfilePage() {
  return <AppShell current="/profile" title="내 공간">
    <section className="profile-sheet"><div className="profile-art"><PixelIcon name="profile" /><div><strong>나의 미니홈</strong><span>RoutineLog</span></div></div><p className="profile-description">나의 하루와 반복 루틴을 모으는 공간</p></section>
    <RecurrenceManager />
  </AppShell>;
}
