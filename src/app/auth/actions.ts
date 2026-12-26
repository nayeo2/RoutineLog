"use server";

import { redirect } from "next/navigation";
import { validateCredentials } from "@/lib/auth/credentials";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AuthActionState = { error: string; notice: string };
const emptyState: AuthActionState = { error: "", notice: "" };

export async function signInAction(_previous: AuthActionState = emptyState, formData: FormData): Promise<AuthActionState> {
  void _previous;
  const validation = validateCredentials(String(formData.get("email") ?? ""), String(formData.get("password") ?? ""));
  if (!validation.ok) return { error: validation.message, notice: "" };

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword(validation.value);
    if (error) return { error: "로그인하지 못했어요. 이메일과 비밀번호를 확인하고 다시 시도해 주세요.", notice: "" };
  } catch {
    return { error: "서비스에 연결하지 못했어요. 네트워크 상태를 확인하고 다시 시도해 주세요.", notice: "" };
  }
  redirect("/home");
}

export async function signUpAction(_previous: AuthActionState = emptyState, formData: FormData): Promise<AuthActionState> {
  void _previous;
  const validation = validateCredentials(String(formData.get("email") ?? ""), String(formData.get("password") ?? ""));
  if (!validation.ok) return { error: validation.message, notice: "" };

  try {
    const supabase = await createSupabaseServerClient();
    const appUrl = process.env.APP_URL ?? "http://localhost:3000";
    const emailRedirectTo = new URL("/auth/callback?next=/home", appUrl).toString();
    const { data, error } = await supabase.auth.signUp({
      ...validation.value,
      options: { emailRedirectTo },
    });
    if (error) return { error: "가입 요청을 처리하지 못했어요. 입력을 확인하고 다시 시도해 주세요.", notice: "" };
    if (data.session) redirect("/home");
    return { error: "", notice: "가입 요청을 보냈어요. 이메일 인증이 필요하면 받은 편지함을 확인해 주세요." };
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    return { error: "서비스에 연결하지 못했어요. 네트워크 상태를 확인하고 다시 시도해 주세요.", notice: "" };
  }
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut();
  if (error) redirect("/profile?error=signout");
  redirect("/login");
}
