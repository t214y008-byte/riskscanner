import { NextRequest, NextResponse } from "next/server";
import { searchCachedDomains } from "@/lib/store";
import { checkOrigin } from "@/lib/api-security";
import { apiError } from "@/lib/api-error";
import { looksLikeDomain } from "@/lib/domain";

export async function POST(req: NextRequest) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;

  try {
    const body = await req.json();
    const query = (body.query || "").trim();

    if (!query || query.length > 100) {
      return apiError("INVALID_INPUT", "キーワードを入力してください（100文字以内）", 400);
    }

    // ドメインっぽければそのまま返す
    if (looksLikeDomain(query)) {
      return NextResponse.json({
        type: "domain",
        domain: query.toLowerCase(),
        suggestions: [],
      });
    }

    // キャッシュ済みデータから検索
    const suggestions = await searchCachedDomains(query);

    return NextResponse.json({
      type: "keyword",
      query,
      suggestions,
    });
  } catch {
    return apiError("INTERNAL_ERROR", "検索に失敗しました", 500);
  }
}
