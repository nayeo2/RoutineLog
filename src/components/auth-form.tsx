"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { signInAction, signUpAction, type AuthActionState } from "@/app/auth/actions";

export function AuthForm({ mode, initialError = "" }: { mode: "login" | "signup"; initialError?: string }) {
  const action = mode === "signup" ? signUpAction : signInAction;
  const [state, formAction, pending] = useActionState(action, { error: "", notice: "" } satisfies AuthActionState);
  const [showPassword, setShowPassword] = useState(false);
  const isSignup = mode === "signup";

  return <main className="entry"><section className="window auth-form" aria-labelledby="auth-title"><div className="window-bar"><h1 id="auth-title">{isSignup ? "계정 만들기" : "로그인"}</h1></div><div className="window-body"><form action={formAction}><label className="field"><span>이메일</span><input type="email" name="email" autoComplete="email" required /></label><label className="field"><span>비밀번호</span><input type={showPassword ? "text" : "password"} name="password" autoComplete={isSignup ? "new-password" : "current-password"} minLength={8} maxLength={72} required /></label><button className="pixel-button" type="button" aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? "비밀번호 숨기기" : "비밀번호 보기"}</button><div className="auth-actions"><button className="pixel-button primary" type="submit" disabled={pending}>{pending ? "처리 중…" : isSignup ? "가입하기" : "로그인"}</button><Link className="pixel-button" href={isSignup ? "/login" : "/signup"}>{isSignup ? "로그인으로 돌아가기" : "새 계정 만들기"}</Link><Link href="/" className="muted-copy">처음 화면으로</Link></div>{initialError && <p className="muted-copy" role="alert">{initialError}</p>}{state.error && <p className="muted-copy" role="alert">{state.error}</p>}{state.notice && <p className="muted-copy" role="status" aria-live="polite">{state.notice}</p>}</form></div></section></main>;
}
