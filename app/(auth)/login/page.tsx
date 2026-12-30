"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { ROUTES } from "../../../config/routes";

/**
 * [구글 OAuth 실패 시 쿼리(?error=...)별 한글 안내 메시지]
 */
const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  GoogleAccountBlocked: "사용이 제한되거나 탈퇴한 계정입니다.",
  GoogleTokenMissing: "구글 인증 토큰을 받지 못했습니다. 다시 시도해 주세요.",
  GoogleAuthFailed:
    "구글 로그인 연동에 실패했습니다. 잠시 후 다시 시도해 주세요.",
  AccessDenied:
    "구글 로그인 권한이 거부되었거나 테스트 사용자로 등록되지 않은 계정입니다.",
  OAuthSignin:
    "구글 로그인 화면으로 이동하지 못했습니다. 환경변수 설정을 확인해 주세요.",
  OAuthCallback: "구글 로그인 처리 중 오류가 발생했습니다.",
};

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
 * 이메일/비밀번호 로그인(Credentials) 및 구글 로그인(Google OAuth)을 처리합니다.
 */
function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isRegistered = searchParams.get("registered") === "true";
  const prefilledEmail = searchParams.get("email") || "";
  const callbackUrl = getSafeCallbackUrl(searchParams.get("callbackUrl"));

  const oauthError = searchParams.get("error");
  const initialError = oauthError
    ? OAUTH_ERROR_MESSAGES[oauthError] || "소셜 로그인 중 오류가 발생했습니다."
    : null;

  const [email, setEmail] = useState(prefilledEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  /** 자체 이메일/비밀번호 로그인 요청 */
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

  /** 구글 OAuth 로그인 요청 */
  async function handleGoogleLogin() {
    setError(null);
    setIsGoogleLoading(true);
    try {
      await signIn("google", { callbackUrl });
    } catch {
      setError("구글 로그인 요청 중 오류가 발생했습니다.");
      setIsGoogleLoading(false);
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
              disabled={isSubmitting || isGoogleLoading}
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
            onClick={handleGoogleLogin}
            disabled={isSubmitting || isGoogleLoading}
            className="flex h-10 w-full items-center justify-center gap-2.5 rounded-md border border-[#D1D5DB] bg-white px-4 text-[13.5px] font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isGoogleLoading ? (
              <Loader2
                className="h-4 w-4 animate-spin text-[#6B7280]"
                strokeWidth={1.75}
              />
            ) : (
              <svg
                className="h-4 w-4 shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
            )}
            <span>
              {isGoogleLoading
                ? "Google 로그인 이동 중..."
                : "Google 계정으로 계속하기"}
            </span>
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
