import type { NextAuthOptions, User } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { serverEnv } from "../config/env";
import { ROUTES } from "../config/routes";
import { buildSafeBackendUrl } from "../lib/serverApi";
import type { ApiResponse } from "../lib/types/common";
import type { AuthResponse } from "../lib/types/auth";

type GoogleExchangeResult =
  | { ok: true; data: AuthResponse }
  | { ok: false; errorCode: string };

/**
 * [구글 OIDC ID Token 교환]
 * NextAuth 서버가 Google에서 받은 id_token을 Spring Boot(/api/v1/auth/google)로 전달해
 * 검증 자동가입/연동 후 자체 JWT AccessToken과 사용자 프로필을 받아옵니다.
 **/
async function exchangeGoogleIdToken(
  idToken: string,
): Promise<GoogleExchangeResult> {
  try {
    const res = await fetch(`${serverEnv.backendApiUrl}/api/v1/auth/google`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(serverEnv.apiTimeoutMs),
    });

    const rawText = await res.text();
    const json = (() => {
      try {
        return JSON.parse(rawText) as ApiResponse<AuthResponse>;
      } catch {
        return null;
      }
    })();

    if (!res.ok || !json?.success || !json.data) {
      console.error("[GoogleAuth] 백엔드 응답 실패:", {
        url: `${serverEnv.backendApiUrl}/api/v1/auth/google`,
        status: res.status,
        body: rawText,
      });
      return {
        ok: false,
        errorCode:
          res.status === 403 ? "GoogleAccountBlocked" : "GoogleAuthFailed",
      };
    }

    return { ok: true, data: json.data };
  } catch (err) {
    console.error("[GoogleAuth] 백엔드 호출 예외:", err);
    return { ok: false, errorCode: "GoogleAuthFailed" };
  }
}

/**
 * [NextAuth 전체 인증 설정]
 * - 로그인 요청을 Spring Boot(/api/v1/auth/login)로 중계해 JWT AccessToken을 발급받습니다.
 * - 발급받은 토큰은 브라우저 localStorage가 아닌 HttpOnly 암호화 세션 쿠키에 안전하게 보관합니다.
 */
export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 60 * 60, // 1시간 (Spring JWT 만료 시간과 정렬)
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      id: "credentials",
      name: "이메일 로그인",
      credentials: {
        email: { label: "이메일", type: "email" },
        password: { label: "비밀번호", type: "password" },
      },
      /**
       * 로그인 폼 제출 시 실행되는 검증 콜백
       * Spring Boot 로그인 API를 안전하게 호출하고, 성공 시 세션에 담을 사용자 객체를 반환합니다.
       */
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("이메일과 비밀번호를 모두 입력해 주세요.");
        }

        const loginUrl = buildSafeBackendUrl("/api/v1/auth/login");

        const res = await fetch(loginUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            email: credentials.email.trim(),
            password: credentials.password,
          }),
          cache: "no-store",
          redirect: "manual", // 리다이렉트 추적 차단
          signal: AbortSignal.timeout(serverEnv.apiTimeoutMs),
        });

        const json = (await res
          .json()
          .catch(() => null)) as ApiResponse<AuthResponse> | null;
        if (!res.ok || !json?.success || !json.data) {
          throw new Error(
            json?.message || "이메일 또는 비밀번호가 올바르지 않습니다.",
          );
        }

        const { accessToken, expiresInMs, user } = json.data;
        return {
          id: String(user.userId),
          userId: user.userId,
          email: user.email,
          userName: user.userName,
          nickname: user.nickname,
          profileImage: user.profileImage,
          postalCode: user.postalCode,
          roadAddress: user.roadAddress,
          jibunAddress: user.jibunAddress,
          detailAddress: user.detailAddress,
          roleCode: user.roleCode,
          roleLevel: user.roleLevel,
          accessToken,
          accessTokenExpiresAt: Date.now() + expiresInMs,
        };
      },
    }),

    // GoogleProvider
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      authorization: {
        params: {
          prompt: "select_account",
        },
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider !== "google") {
        return true;
      }

      if (!account.id_token) {
        return `${ROUTES.LOGIN}?error=GoogleTokenMissing`;
      }

      const exchanged = await exchangeGoogleIdToken(account.id_token);
      if (!exchanged.ok) {
        return `${ROUTES.LOGIN}?error=${exchanged.errorCode}`;
      }

      const { accessToken, expiresInMs, user: profile } = exchanged.data;
      Object.assign(user, {
        id: String(profile.userId),
        userId: profile.userId,
        email: profile.email,
        userName: profile.userName,
        nickname: profile.nickname,
        profileImage: profile.profileImage,
        postalCode: profile.postalCode,
        roadAddress: profile.roadAddress,
        jibunAddress: profile.jibunAddress,
        detailAddress: profile.detailAddress,
        roleCode: profile.roleCode,
        roleLevel: profile.roleLevel,
        accessToken,
        accessTokenExpiresAt: Date.now() + expiresInMs,
      } satisfies User);

      return true;
    },
    /**
     * JWT 쿠키 생성/갱신 콜백
     * 최초 로그인 시 authorize()가 반환한 user 정보를 암호화된 JWT 토큰 페이로드에 저장합니다.
     */
    async jwt({ token, user }) {
      if (user) {
        token.userId = user.userId;
        token.email = user.email;
        token.userName = user.userName;
        token.nickname = user.nickname;
        token.profileImage = user.profileImage;
        token.postalCode = user.postalCode;
        token.roadAddress = user.roadAddress;
        token.jibunAddress = user.jibunAddress;
        token.detailAddress = user.detailAddress;
        token.roleCode = user.roleCode;
        token.roleLevel = user.roleLevel;
        token.accessToken = user.accessToken;
        token.accessTokenExpiresAt = user.accessTokenExpiresAt;
      }
      return token;
    },

    /**
     * 세션 조회 콜백 (useSession / getServerSession 호출 시 실행)
     * JWT 토큰에 저장된 사용자 프로필과 권한 레벨을 세션 객체로 매핑합니다.
     */
    async session({ session, token }) {
      session.accessToken = token.accessToken;
      session.accessTokenExpiresAt = token.accessTokenExpiresAt;
      session.user = {
        userId: token.userId,
        email: token.email,
        userName: token.userName,
        nickname: token.nickname,
        profileImage: token.profileImage,
        postalCode: token.postalCode,
        roadAddress: token.roadAddress,
        jibunAddress: token.jibunAddress,
        detailAddress: token.detailAddress,
        roleCode: token.roleCode,
        roleLevel: token.roleLevel,
      };
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
