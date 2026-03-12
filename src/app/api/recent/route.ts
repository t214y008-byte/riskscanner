import { NextRequest, NextResponse } from "next/server";
import { getRecentResults } from "@/lib/store";
import { apiError } from "@/lib/api-error";
import { checkOrigin } from "@/lib/api-security";
import { calcAxesValues } from "@/lib/calc-axes";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const blocked = checkOrigin(req);
  if (blocked) return blocked;

  try {
    const results = await getRecentResults(6);

    const items = results.map((r) => {
      const ai = r.payload.aiResult;
      const scoring = r.payload.scoring;
      const rdap = r.payload.rdap;
      const server = r.payload.server;

      // 5軸スコア（calcAxes共通ロジック使用）
      const axes = calcAxesValues(ai, rdap, server, scoring, []);

      // 特徴ポイントを生成
      const points: { text: string; type: "good" | "bad" | "neutral" }[] = [];
      if (ai.checks?.length) {
        for (const c of ai.checks.slice(0, 3)) {
          if (c.result) {
            const type = c.risk === "high" ? "bad" : c.risk === "low" ? "good" : "neutral";
            const text = c.result.length > 40 ? c.result.slice(0, 38) + "…" : c.result;
            points.push({ text, type });
          }
        }
      }
      if (points.length < 3 && ai.highlights?.length) {
        for (const h of ai.highlights) {
          if (points.length >= 3) break;
          const text = h.length > 40 ? h.slice(0, 38) + "…" : h;
          points.push({ text, type: "neutral" });
        }
      }

      // 診断コメント要約を生成
      const commentParts: string[] = [];
      if (ai.summary) commentParts.push(ai.summary);
      if (ai.highlights?.length) commentParts.push(...ai.highlights);
      const comment = commentParts.join("。").slice(0, 200) || null;

      // 日付フォーマット
      const date = new Date(r.cachedAt).toISOString().slice(0, 10).replace(/-/g, "/");

      return {
        domain: r.domain,
        siteName: ai.site_name || null,
        category: ai.site_category || null,
        score: scoring.finalScore,
        risk: scoring.finalRisk,
        axes,
        points,
        comment,
        date,
      };
    });

    return NextResponse.json({ items });
  } catch (e) {
    console.error("Recent results error:", e);
    return apiError("INTERNAL_ERROR", "最近の診断結果の取得に失敗しました", 500);
  }
}
