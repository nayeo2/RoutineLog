import { AppShell } from "@/components/app-shell";
import { signOutAction } from "@/app/auth/actions";
import { requireUser } from "@/lib/supabase/dal";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { supabase, userId, claims } = await requireUser();
  const params = await searchParams;
  const { data: profile, error } = await supabase.from("profiles").select("display_name").eq("id", userId).maybeSingle();
  const email = typeof claims.email === "string" ? claims.email : "";
  return <AppShell current="/profile" title="내 정보"><section className="window screen-section"><div className="window-body"><h2>{profile?.display_name ?? "사용자"}</h2><p className="muted-copy">{email}</p>{error && <p className="muted-copy" role="alert">프로필을 불러오지 못했어요. 잠시 후 다시 확인해 주세요.</p>}{params.error === "signout" && <p className="muted-copy" role="alert">로그아웃하지 못했어요. 다시 시도해 주세요.</p>}<form action={signOutAction}><button className="pixel-button" type="submit">로그아웃</button></form></div></section><section className="screen-section"><h2>반복 루틴</h2><div className="empty-state muted-copy">반복 루틴이 아직 없습니다.</div></section><section className="screen-section"><h2>홈 화면에 추가</h2><p className="muted-copy">브라우저 메뉴에서 ‘홈 화면에 추가’를 선택하면 앱처럼 열 수 있어요.</p></section></AppShell>;
}
