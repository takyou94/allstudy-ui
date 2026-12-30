"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { ROUTES } from "../../../config/routes";

/**
 * [Open Redirect 취약점 방어]
 * 쿼리 파라미터로 들어온 callbackUrl이 안전한 내부 경로('/'로 시작하고 '//'가 아님)일 때만 허용하고,
 * 외부 도메인(예: https://evil.com, //evil.com)이면 기본 대시보드 경로로 강제 대체합니다.
 */
function getSafeCallbackUrl(rawUrl: string | null): string {
  if (!rawUrl || !rawUrl.startsWith("/") || rawUrl.startsWith("//")) {
    return ROUTES.DASHBOARD;
  }
  return rawUrl;
}

/**
 * [로그인 폼 컴포넌트]
 * 이메일/비밀번호 입력 -> NextAuth signIn("credentials") 호출 -> 성공 시 안전 검증된 경로로 이동합니다.
 */
function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isRegistered = searchParams.get("registered") === "true";
  const prefilledEmail = searchParams.get("email") || "";
  const callbackUrl = getSafeCallbackUrl(searchParams.get("callbackUrl"));

  const [email, setEmail] = useState(prefilledEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /** 로그인 폼 제출 핸들러: 입력값 확인 후 NextAuth Credentials 인증을 요청합니다. */
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("이메일과 비밀번호를 입력해 주세요.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
      });

      if (!result || result.error) {
        setError(result?.error || "이메일 또는 비밀번호가 올바르지 않습니다.");
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch {
      setError(
        "로그인 처리 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FA] px-4 py-12">
      <div className="w-full max-w-[400px]">
        <div className="mb-8 text-center">
          <Link
            href={ROUTES.DASHBOARD}
            className="inline-flex items-center gap-2.5"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#18181B] text-[13px] font-semibold tracking-tight text-white">
              AS
            </span>
            <span className="text-[19px] font-semibold tracking-[-0.02em] text-[#111827]">
              AllStudy
            </span>
          </Link>
        </div>

        <div className="rounded-[10px] border border-[#E5E7EB] bg-white px-7 py-8 shadow-[0_1px_2px_rgba(17,24,39,0.03)]">
          <div className="mb-6">
            <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#111827]">
              로그인
            </h1>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#6B7280]">
              학습 기록과 단어장을 이어서 확인하세요.
            </p>
          </div>

          {isRegistered && !error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2.5 text-[13px] text-[#166534]">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
              />
              <span>
                회원가입이 완료되었습니다. 가입한 계정으로 로그인해 주세요.
              </span>
            </div>
          )}

          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B91C1C]">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
              />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-[13px] font-medium text-[#374151]"
              >
                이메일
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="h-10 w-full rounded-md border border-[#D1D5DB] bg-white px-3 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] transition-colors focus:border-[#111827] focus:outline-none focus:ring-2 focus:ring-[#111827]/10"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-[13px] font-medium text-[#374151]"
              >
                비밀번호
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="비밀번호 입력"
                  className="h-10 w-full rounded-md border border-[#D1D5DB] bg-white pl-3 pr-10 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] transition-colors focus:border-[#111827] focus:outline-none focus:ring-2 focus:ring-[#111827]/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? "비밀번호 숨기기" : "비밀번호 보기"
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#6B7280] hover:text-[#111827]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#18181B] px-4 text-[14px] font-medium text-white transition-colors hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              )}
              <span>{isSubmitting ? "로그인 중..." : "로그인"}</span>
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E5E7EB]" />
            <span className="text-[12px] text-[#9CA3AF]">또는</span>
            <div className="h-px flex-1 bg-[#E5E7EB]" />
          </div>

          <button
            type="button"
            disabled
            className="flex h-10 w-full cursor-not-allowed items-center justify-center gap-2 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-4 text-[13.5px] font-medium text-[#9CA3AF]"
            title="Step 2에서 Google OAuth 연동 예정"
          >
            <span>Google 계정으로 계속하기 (연동 준비중)</span>
          </button>
        </div>

        <p className="mt-6 text-center text-[13.5px] text-[#6B7280]">
          아직 계정이 없으신가요?{" "}
          <Link
            href={ROUTES.SIGNUP}
            className="font-medium text-[#111827] underline decoration-[#D1D5DB] underline-offset-4 transition-colors hover:text-[#2563EB] hover:decoration-[#2563EB]"
          >
            회원가입
          </Link>
        </p>
      </div>
    </div>
  );
}

/**
 * [로그인 페이지 진입점]
 * useSearchParams() 사용으로 인한 Next.js 정적 빌드 오류를 막기 위해 Suspense로 감쌉니다.
 */
export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8F9FA]" />}>
      <LoginForm />
    </Suspense>
  );
}
