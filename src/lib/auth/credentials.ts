export type Credentials = { email: string; password: string };
export type CredentialValidation = { ok: true; value: Credentials } | { ok: false; message: string };

export function validateCredentials(emailInput: string, passwordInput: string): CredentialValidation {
  const email = emailInput.trim().toLowerCase();
  const password = passwordInput;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, message: "이메일 주소를 확인해 주세요." };
  }
  if (password.length < 8 || password.length > 72) {
    return { ok: false, message: "비밀번호는 8자 이상 72자 이하로 입력해 주세요." };
  }
  return { ok: true, value: { email, password } };
}
