import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { serverEnv } from "../config/env";
import { buildSafeBackendUrl } from "../lib/serverApi";
import type { ApiResponse } from "../lib/types/common";
import type { AuthResponse } from "../lib/types/auth";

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
    // Step 2에서 GoogleProvider 추가 예정
  ],
  callbacks: {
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
