export const dynamic = "force-dynamic";

export default async function Home() {
  const url = process.env.BACKEND_API_URL || "http://localhost:8090";
  let message: string = "백엔드에 연결할 수 없습니다";
  try {
    const res = await fetch(`${url}/api/hello`, { cache: "no-store" });
    if (res.ok) message = await res.text();
  } catch {}

  return (
    <main>
      <h1>Next.js 프론트 엔드</h1>
      <p>백엔드 응답준비 : {message}</p>
    </main>
  );
}
