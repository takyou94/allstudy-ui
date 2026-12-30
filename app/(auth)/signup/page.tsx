"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Eye, EyeOff, Loader2, Search } from "lucide-react";
import { authApi } from "../../../lib/api/authApi";
import { ApiError } from "../../../lib/clientApi";
import { ROUTES } from "../../../config/routes";

interface KakaoPostcodeData {
  zonecode: string;
  roadAddress: string;
  jibunAddress: string;
  autoJibunAddress: string;
}

interface PostcodeConstructor {
  new (options: { oncomplete: (data: KakaoPostcodeData) => void }): {
    open: () => void;
  };
}

declare global {
  interface Window {
    kakao?: { Postcode?: PostcodeConstructor };
    daum?: { Postcode?: PostcodeConstructor };
  }
}

const KAKAO_POSTCODE_SCRIPT_ID = "kakao-postcode-script";
const KAKAO_POSTCODE_SCRIPT_URL =
  "https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";

const SPECIAL_CHAR_REGEX = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/;
const NAME_REGEX = /^[가-힣a-zA-Z\s]+$/;

/**
 * [카카오 우편번호 스크립트 동적 로더]
 * 페이지 초기 로딩 속도를 해치지 않도록 사용자가 [주소 검색] 버튼을 눌렀을 때만
 * 공식 CDN 스크립트를 1회 불러와 Postcode 생성자를 반환합니다. (별도 API 키 불필요)
 */
function loadKakaoPostcodeScript(): Promise<PostcodeConstructor> {
  return new Promise((resolve, reject) => {
    const existing = window.kakao?.Postcode || window.daum?.Postcode;
    if (existing) {
      resolve(existing);
      return;
    }

    const resolveAfterLoad = () => {
      const ctor = window.kakao?.Postcode || window.daum?.Postcode;
      if (ctor) resolve(ctor);
      else reject(new Error("우편번호 서비스를 초기화하지 못했습니다."));
    };

    const existingScript = document.getElementById(
      KAKAO_POSTCODE_SCRIPT_ID,
    ) as HTMLScriptElement | null;

    if (existingScript) {
      existingScript.addEventListener("load", resolveAfterLoad, { once: true });
      existingScript.addEventListener(
        "error",
        () => reject(new Error("우편번호 스크립트를 불러오지 못했습니다.")),
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.id = KAKAO_POSTCODE_SCRIPT_ID;
    script.src = KAKAO_POSTCODE_SCRIPT_URL;
    script.async = true;
    script.onload = resolveAfterLoad;
    script.onerror = () =>
      reject(new Error("우편번호 스크립트를 불러오지 못했습니다."));
    document.head.appendChild(script);
  });
}

/**
 * [자체 회원가입 페이지]
 * - 이메일·이름·닉네임·비밀번호(4종 정규식 실시간 검증)와 선택 주소(카카오 우편번호 팝업)를 입력받습니다.
 * - 제출 시 BFF 프록시를 통해 POST /api/v1/auth/signup을 호출하고, 성공하면 로그인 페이지로 이동합니다.
 */
export default function SignupPage() {
  const router = useRouter();
  const detailAddressRef = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState("");
  const [userName, setUserName] = useState("");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [postalCode, setPostalCode] = useState("");
  const [roadAddress, setRoadAddress] = useState("");
  const [jibunAddress, setJibunAddress] = useState("");
  const [detailAddress, setDetailAddress] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [isPostcodeLoading, setIsPostcodeLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /** 백엔드 SignupRequest 정규식과 동일한 6가지 비밀번호 조건을 실시간 계산 */
  const passwordChecks = useMemo(
    () => ({
      length: password.length >= 8 && password.length <= 72,
      noSpace: password.length > 0 && !/\s/.test(password),
      upper: /[A-Z]/.test(password),
      lower: /[a-z]/.test(password),
      number: /\d/.test(password),
      special: SPECIAL_CHAR_REGEX.test(password),
    }),
    [password],
  );

  const isPasswordValid = Object.values(passwordChecks).every(Boolean);
  const isPasswordMatched =
    passwordConfirm.length > 0 && password === passwordConfirm;

  /**
   * [주소 검색 팝업 실행 핸들러]
   * 카카오 우편번호 팝업을 열고, 사용자가 주소를 선택하면 우편번호·도로명·지번을 채운 뒤
   * 상세 주소 입력창으로 포커스를 자동 이동시킵니다.
   */
  async function handleOpenAddressSearch() {
    setError(null);
    setIsPostcodeLoading(true);
    try {
      const Postcode = await loadKakaoPostcodeScript();
      new Postcode({
        oncomplete(data) {
          setPostalCode(data.zonecode || "");
          setRoadAddress(data.roadAddress || "");
          setJibunAddress(data.jibunAddress || data.autoJibunAddress || "");
          setTimeout(() => detailAddressRef.current?.focus(), 0);
        },
      }).open();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "주소 검색 창을 열 수 없습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsPostcodeLoading(false);
    }
  }

  /** 입력된 주소 4개 필드를 한 번에 비우는 초기화 핸들러 */
  function handleClearAddress() {
    setPostalCode("");
    setRoadAddress("");
    setJibunAddress("");
    setDetailAddress("");
  }

  /**
   * [회원가입 제출 핸들러]
   * 클라이언트 1차 유효성 검사 -> authApi.signup() 호출 -> 성공 시 로그인 화면으로 이동합니다.
   */
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError("이메일을 입력해 주세요.");
      return;
    }

    const normalizedName = userName.trim().replace(/\s+/g, " ");
    if (normalizedName.length < 2 || !NAME_REGEX.test(normalizedName)) {
      setError("이름은 한글 또는 영문 2자 이상 입력해 주세요.");
      return;
    }

    if (nickname.trim().length < 2) {
      setError("닉네임은 2자 이상 입력해 주세요.");
      return;
    }
    if (!isPasswordValid) {
      setError(
        "비밀번호는 공백 없이 8~72자, 영문 대·소문자, 숫자, 특수문자를 모두 포함해야 합니다.",
      );
      return;
    }
    if (!isPasswordMatched) {
      setError("비밀번호 확인이 일치하지 않습니다.");
      return;
    }

    setIsSubmitting(true);
    try {
      await authApi.signup({
        email: email.trim(),
        password,
        userName: normalizedName,
        nickname: nickname.trim(),
        postalCode: postalCode || undefined,
        roadAddress: roadAddress || undefined,
        jibunAddress: jibunAddress || undefined,
        detailAddress: detailAddress.trim() || undefined,
      });

      const params = new URLSearchParams({
        registered: "true",
        email: email.trim(),
      });
      router.push(`${ROUTES.LOGIN}?${params.toString()}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(
          "회원가입 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const ruleItems = [
    { key: "length", label: "8~72자", ok: passwordChecks.length },
    { key: "upper", label: "대문자", ok: passwordChecks.upper },
    { key: "lower", label: "소문자", ok: passwordChecks.lower },
    { key: "number", label: "숫자", ok: passwordChecks.number },
    { key: "special", label: "특수문자", ok: passwordChecks.special },
    { key: "noSpace", label: "공백 없음", ok: passwordChecks.noSpace },
  ];

  const hasAddress = Boolean(
    postalCode || roadAddress || jibunAddress || detailAddress,
  );

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FA] px-4 py-12">
      <div className="w-full max-w-[460px]">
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
              회원가입
            </h1>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#6B7280]">
              기본 정보를 입력하고 AllStudy 학습 계정을 생성하세요.
            </p>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B91C1C]">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
              />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="signup-email"
                  className="mb-1.5 block text-[13px] font-medium text-[#374151]"
                >
                  이메일 <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id="signup-email"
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
                  htmlFor="signup-name"
                  className="mb-1.5 block text-[13px] font-medium text-[#374151]"
                >
                  이름 <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={50}
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="실명 입력 (한글 또는 영문 2자 이상)"
                  className="h-10 w-full rounded-md border border-[#D1D5DB] bg-white px-3 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] transition-colors focus:border-[#111827] focus:outline-none focus:ring-2 focus:ring-[#111827]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="signup-nickname"
                  className="mb-1.5 block text-[13px] font-medium text-[#374151]"
                >
                  닉네임 <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id="signup-nickname"
                  type="text"
                  autoComplete="nickname"
                  required
                  maxLength={50}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="2~50자 이내"
                  className="h-10 w-full rounded-md border border-[#D1D5DB] bg-white px-3 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] transition-colors focus:border-[#111827] focus:outline-none focus:ring-2 focus:ring-[#111827]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="signup-password"
                  className="mb-1.5 block text-[13px] font-medium text-[#374151]"
                >
                  비밀번호 <span className="text-[#DC2626]">*</span>
                </label>
                <div className="relative">
                  <input
                    id="signup-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    maxLength={72}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="영문 대·소문자, 숫자, 특수문자 포함 8자 이상"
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

                <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1">
                  {ruleItems.map((item) => (
                    <span
                      key={item.key}
                      className={`inline-flex items-center gap-1 text-[12px] transition-colors ${
                        item.ok
                          ? "font-medium text-[#15803D]"
                          : "text-[#9CA3AF]"
                      }`}
                    >
                      <Check
                        className={`h-3.5 w-3.5 ${item.ok ? "opacity-100" : "opacity-40"}`}
                        strokeWidth={2}
                      />
                      {item.label}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="signup-password-confirm"
                  className="mb-1.5 block text-[13px] font-medium text-[#374151]"
                >
                  비밀번호 확인 <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id="signup-password-confirm"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  maxLength={72}
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  placeholder="비밀번호를 한 번 더 입력해 주세요"
                  className="h-10 w-full rounded-md border border-[#D1D5DB] bg-white px-3 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] transition-colors focus:border-[#111827] focus:outline-none focus:ring-2 focus:ring-[#111827]/10"
                />
                {passwordConfirm.length > 0 && !isPasswordMatched && (
                  <p className="mt-1.5 text-[12px] text-[#DC2626]">
                    비밀번호가 일치하지 않습니다.
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-[#E5E7EB]" />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[13px] font-medium text-[#374151]">
                    주소
                  </span>
                  <span className="ml-1.5 text-[12px] text-[#9CA3AF]">
                    (선택)
                  </span>
                </div>
                {hasAddress && (
                  <button
                    type="button"
                    onClick={handleClearAddress}
                    className="text-[12px] text-[#6B7280] underline decoration-[#D1D5DB] underline-offset-2 hover:text-[#111827]"
                  >
                    초기화
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={postalCode}
                  placeholder="우편번호 (5자리)"
                  aria-label="우편번호"
                  className="h-10 flex-1 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-[14px] tabular-nums text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleOpenAddressSearch}
                  disabled={isPostcodeLoading}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3.5 text-[13.5px] font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB] disabled:opacity-60"
                >
                  {isPostcodeLoading ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      strokeWidth={1.75}
                    />
                  ) : (
                    <Search
                      className="h-4 w-4 text-[#6B7280]"
                      strokeWidth={1.75}
                    />
                  )}
                  <span>주소 검색</span>
                </button>
              </div>

              <input
                type="text"
                readOnly
                value={roadAddress}
                placeholder="도로명 주소"
                aria-label="도로명 주소"
                className="h-10 w-full rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
              />

              {jibunAddress && (
                <input
                  type="text"
                  readOnly
                  value={jibunAddress}
                  placeholder="지번 주소"
                  aria-label="지번 주소"
                  className="h-10 w-full rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-[13.5px] text-[#6B7280] focus:outline-none"
                />
              )}

              <input
                ref={detailAddressRef}
                type="text"
                maxLength={255}
                value={detailAddress}
                onChange={(e) => setDetailAddress(e.target.value)}
                placeholder="상세 주소 입력 (동·호수 등)"
                aria-label="상세 주소"
                className="h-10 w-full rounded-md border border-[#D1D5DB] bg-white px-3 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] transition-colors focus:border-[#111827] focus:outline-none focus:ring-2 focus:ring-[#111827]/10"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#18181B] px-4 text-[14px] font-medium text-white transition-colors hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              )}
              <span>{isSubmitting ? "가입 처리 중..." : "회원가입 완료"}</span>
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-[13.5px] text-[#6B7280]">
          이미 계정이 있으신가요?{" "}
          <Link
            href={ROUTES.LOGIN}
            className="font-medium text-[#111827] underline decoration-[#D1D5DB] underline-offset-4 transition-colors hover:text-[#2563EB] hover:decoration-[#2563EB]"
          >
            로그인
          </Link>
        </p>
      </div>
    </div>
  );
}
