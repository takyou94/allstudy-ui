import NextAuth from "next-auth";
import { authOptions } from "../../../../auth/authOptions";

/**
 * NextAuth 인증 엔드포인트 (/api/auth/signin, /api/auth/session, /api/auth/signout 등 자동 처리)
 */
const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
