import { AuthForm } from "@/components/auth-form";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  return <AuthForm mode="login" initialError={params.error === "auth" ? "이메일 인증이 완료되지 않았거나 링크가 만료됐어요. 다시 가입하거나 로그인해 주세요." : ""} />;
}
