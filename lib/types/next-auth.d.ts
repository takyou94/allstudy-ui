import "next-auth";
import "next-auth/jwt";

/**
 * NextAuth 기본 User/Session/JWT 타입에
 * Spring Boot가 발급한 accessToken, roleLevel, 주소 정보를 확장 선언합니다.
 */
declare module "next-auth" {
  interface User {
    userId: number;
    email: string;
    userName: string | null;
    nickname: string;
    profileImage: string | null;
    postalCode: string | null;
    roadAddress: string | null;
    jibunAddress: string | null;
    detailAddress: string | null;
    roleCode: string;
    roleLevel: number;
    accessToken: string;
    accessTokenExpiresAt: number;
  }

  interface Session {
    accessToken: string;
    accessTokenExpiresAt: number;
    user: {
      userId: number;
      email: string;
      userName: string | null;
      nickname: string;
      profileImage: string | null;
      postalCode: string | null;
      roadAddress: string | null;
      jibunAddress: string | null;
      detailAddress: string | null;
      roleCode: string;
      roleLevel: number;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId: number;
    email: string;
    userName: string | null;
    nickname: string;
    profileImage: string | null;
    postalCode: string | null;
    roadAddress: string | null;
    jibunAddress: string | null;
    detailAddress: string | null;
    roleCode: string;
    roleLevel: number;
    accessToken: string;
    accessTokenExpiresAt: number;
  }
}
