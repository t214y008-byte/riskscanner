import { NextRequest, NextResponse } from "next/server";
import { getReviews, addReview } from "@/lib/store";
import { getCached } from "@/lib/store";
import { kokusenCheck, looksLikeDomain } from "@/lib/domain";
import { calcScore } from "@/lib/scoring";
import { checkOrigin, getClientIP } from "@/lib/api-security";
import { apiError } from "@/lib/api-error";

// レビュー投稿: 1IP 1ドメインあたり1日5件まで
const reviewLimitMap = new Map<string, number>();

function checkReviewLimit(ip: string, domain: string): boolean {
  const key = `${ip}:${domain}:${new Date().toISOString().slice(0, 10)}`;
  const count = reviewLimitMap.get(key) || 0;
  if (count >= 5) return true;
  reviewLimitMap.set(key, count + 1);
  return false;
}

export async function GET(req: NextRequest) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;

  const domain = req.nextUrl.searchParams.get("domain");
  if (!domain || !looksLikeDomain(domain)) {
    return apiError("INVALID_INPUT", "有効なドメインを指定してください", 400);
  }
  return NextResponse.json({ reviews: await getReviews(domain) });
}

export async function POST(req: NextRequest) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;

  try {
    const body = await req.json();
    const { domain, verdict, reasons, comment } = body;

    if (!domain || typeof domain !== "string" || !looksLikeDomain(domain)) {
      return apiError("INVALID_INPUT", "有効なドメインを指定してください", 400);
    }

    if (!verdict || !["safe", "danger"].includes(verdict)) {
      return apiError("INVALID_INPUT", "verdict は safe または danger を指定してください", 400);
    }

    // レート制限
    const ip = getClientIP(req);
    if (checkReviewLimit(ip, domain)) {
      return apiError("RATE_LIMITED", "レビュー投稿の上限に達しました。明日またご利用ください。", 429);
    }

    // 入力サニタイズ: HTMLタグ・制御文字を除去
    const sanitize = (s: string) => s.replace(/<[^>]*>/g, "").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "").trim();

    const entry = {
      verdict,
      reasons: (Array.isArray(reasons) ? reasons : []).slice(0, 6).map((r: unknown) => sanitize(String(r || "")).slice(0, 50)),
      comment: sanitize(String(comment || "")).slice(0, 120),
      ts: Date.now(),
    };

    const updatedReviews = await addReview(domain, entry);

    // キャッシュされた結果があればスコアを再計算
    const cached = await getCached(domain);
    let scoring = null;
    if (cached) {
      const kokusen = kokusenCheck(domain);
      scoring = calcScore(
        cached.payload.aiResult,
        cached.payload.rdap,
        kokusen,
        cached.payload.server,
        updatedReviews,
        false,
      );
    }

    return NextResponse.json({ reviews: updatedReviews, scoring });
  } catch {
    return apiError("INTERNAL_ERROR", "レビューの投稿に失敗しました", 500);
  }
}
