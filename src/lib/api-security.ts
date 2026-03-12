import { NextRequest, NextResponse } from "next/server";

// 許可オリジン（本番ドメイン + 開発環境）
const ALLOWED_ORIGINS = [
  "https://riskscanner.jp",
  "https://www.riskscanner.jp",
  "https://riskscanner-snowy.vercel.app",
  "http://localhost:3000",
  "http://localhost:3001",
];

/** オリジンが許可リストに含まれるか判定 */
export function isAllowedOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  // ブラウザ以外（curl等）はoriginなし。POST/PUT/DELETEではブロック
  if (!origin) {
    const method = req.method.toUpperCase();
    return method === "GET" || method === "HEAD";
  }
  return ALLOWED_ORIGINS.some(o => origin === o);
}

/** CORS不可の場合403を返す。許可の場合null */
export function checkOrigin(req: NextRequest): NextResponse | null {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return null;
}

/** 信頼できるIPアドレスを取得 */
export function getClientIP(req: NextRequest): string {
  return (
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "127.0.0.1"
  );
}
