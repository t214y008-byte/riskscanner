import { describe, it, expect } from "vitest";
import { calcScore, scoreComment } from "./scoring";
import type { AiResult, RdapData, ReviewEntry } from "./scoring";

// ─── ヘルパー ───

function makeAi(overrides: Partial<AiResult> = {}): AiResult {
  return {
    domain: "example.com",
    verdict: "テスト",
    summary: "テスト用",
    is_listed: null,
    tokushoho: "unknown",
    ssl: "dv",
    brand_impersonation: false,
    japan_scam_pattern: null,
    scam_signals: [],
    reputation: "unknown",
    ai_adjust: 0,
    operator: { company_name: "テスト株式会社" },
    checks: [],
    keywords: [],
    warnings: [],
    tips: [],
    highlights: [],
    ...overrides,
  };
}

function makeRdap(overrides: Partial<RdapData> = {}): RdapData {
  return {
    registered: "2020/01/01",
    ageDays: 365 * 3,
    ageYears: "3.0",
    registrar: "テスト",
    status: [],
    tld: "com",
    ...overrides,
  };
}

function makeReview(verdict: string): ReviewEntry {
  return { verdict, reasons: [], comment: "", ts: Date.now() };
}

const NO_KOKUSEN = { hit: false };

// ─── ハードルール ───

describe("calcScore: ハードルール", () => {
  it("国民生活センター登録済み → 95点 high", () => {
    const r = calcScore(makeAi(), null, { hit: true, msg: "登録済み" }, null, [], false);
    expect(r.finalScore).toBe(95);
    expect(r.finalRisk).toBe("high");
    expect(r.hardRule).toBe("kokusen");
  });

  it("Safe Browsing危険 → 95点 high", () => {
    const r = calcScore(makeAi(), null, NO_KOKUSEN, null, [], false, null, { safe: false, threats: ["MALWARE"] });
    expect(r.finalScore).toBe(95);
    expect(r.hardRule).toBe("safebrowsing");
  });

  it("Safe BrowsingがkokusenよりSafe Browsing先に評価される", () => {
    const r = calcScore(makeAi(), null, { hit: true, msg: "登録済み" }, null, [], false, null, { safe: false, threats: ["PHISHING"] });
    expect(r.hardRule).toBe("safebrowsing");
  });
});

// ─── ベーススコア ───

describe("calcScore: ベーススコア（40点）からの加減算", () => {
  it("最小構成（unknown全部）→ ベース40 + tokushoho unknown +5 + rdap null +10 + ssl dv ±0 + operator有 + 所在地不明 +5 → 60", () => {
    const r = calcScore(makeAi(), null, NO_KOKUSEN, null, [], false);
    expect(r.finalScore).toBe(60);
    expect(r.finalRisk).toBe("medium");
  });

  it("上場企業 → -30", () => {
    const r = calcScore(makeAi({ is_listed: true }), null, NO_KOKUSEN, null, [], false);
    expect(r.finalScore).toBe(25); // 55 - 30 = 25, capped at 25
  });
});

// ─── 特商法 ───

describe("calcScore: 特商法", () => {
  it("present → -15", () => {
    const base = calcScore(makeAi(), null, NO_KOKUSEN, null, [], false);
    const r = calcScore(makeAi({ tokushoho: "present" }), null, NO_KOKUSEN, null, [], false);
    expect(r.finalScore).toBe(base.finalScore - 20); // unknown(+5)→present(-15) = -20差分
  });

  it("absent → +20", () => {
    const base = calcScore(makeAi(), null, NO_KOKUSEN, null, [], false);
    const r = calcScore(makeAi({ tokushoho: "absent" }), null, NO_KOKUSEN, null, [], false);
    expect(r.finalScore).toBe(base.finalScore + 15); // unknown(+5)→absent(+20) = +15差分
  });
});

// ─── TLD ───

describe("calcScore: TLD判定", () => {
  it("co.jp → 信頼TLDで -10", () => {
    const base = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, [], false);
    const r = calcScore(makeAi({ domain: "example.co.jp" }), makeRdap({ tld: "jp" }), NO_KOKUSEN, null, [], false);
    expect(r.finalScore).toBe(base.finalScore - 10);
  });

  it("xyz → リスクTLDで +15", () => {
    const base = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, [], false);
    const r = calcScore(makeAi(), makeRdap({ tld: "xyz" }), NO_KOKUSEN, null, [], false);
    expect(r.finalScore).toBe(base.finalScore + 15);
  });
});

// ─── ドメイン年齢 ───

describe("calcScore: ドメイン年齢", () => {
  it("5年以上 → -20", () => {
    const r = calcScore(makeAi(), makeRdap({ ageDays: 365 * 6, ageYears: "6.0" }), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.effect === "-20")).toBe(true);
  });

  it("1-5年 → -10", () => {
    const r = calcScore(makeAi(), makeRdap({ ageDays: 365 * 2, ageYears: "2.0" }), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.effect === "-10" && s.src === "rdap")).toBe(true);
  });

  it("30日未満 → +15", () => {
    const r = calcScore(makeAi(), makeRdap({ ageDays: 10, ageYears: "0.0" }), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.effect === "+15" && s.src === "rdap")).toBe(true);
  });

  it("30-90日 → +8", () => {
    const r = calcScore(makeAi(), makeRdap({ ageDays: 60, ageYears: "0.2" }), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.effect === "+8")).toBe(true);
  });

  it("RDAP取得不可 → +10", () => {
    const r = calcScore(makeAi(), null, NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("取得できない"))).toBe(true);
  });
});

// ─── SSL ───

describe("calcScore: SSL", () => {
  it("EV証明書 → -10", () => {
    const r = calcScore(makeAi({ ssl: "ev" }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("EV SSL"))).toBe(true);
  });

  it("無効SSL → +25", () => {
    const r = calcScore(makeAi({ ssl: "invalid" }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.effect === "+25")).toBe(true);
  });

  it("SSLInfo実データがAI判定より優先される", () => {
    const sslInfo = { valid: true, issuer: "test", subject: "test", type: "ev" as const, expires: null, daysUntilExpiry: null, protocol: null };
    const r = calcScore(makeAi({ ssl: "dv" }), makeRdap(), NO_KOKUSEN, null, [], false, sslInfo);
    expect(r.signals.some(s => s.label.includes("EV SSL") && s.src === "ssl")).toBe(true);
  });

  it("SSL有効期限14日以内 → +5", () => {
    const sslInfo = { valid: true, issuer: "test", subject: "test", type: "dv" as const, expires: null, daysUntilExpiry: 7, protocol: null };
    const r = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, [], false, sslInfo);
    expect(r.signals.some(s => s.label.includes("有効期限"))).toBe(true);
  });
});

// ─── 危険フラグ ───

describe("calcScore: 危険フラグ", () => {
  it("Punycode → +40", () => {
    const base = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, [], false);
    const r = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, [], true);
    expect(r.finalScore).toBe(Math.min(100, base.finalScore + 40));
  });

  it("ブランド偽装 → +35", () => {
    const r = calcScore(makeAi({ brand_impersonation: true }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.effect === "+35")).toBe(true);
  });

  it("詐欺パターン → +25", () => {
    const r = calcScore(makeAi({ japan_scam_pattern: "投資詐欺" }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.effect === "+25")).toBe(true);
  });

  it("運営者不明 → +15", () => {
    const r = calcScore(makeAi({ operator: { company_name: "不明" } }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("企業名が確認できない"))).toBe(true);
  });

  it("HTML脅威スキャン → +threatRiskScore", () => {
    const r = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, [], false, null, null, 20);
    expect(r.signals.some(s => s.label.includes("脅威スキャン") && s.effect === "+20")).toBe(true);
  });
});

// ─── 評判 ───

describe("calcScore: 評判", () => {
  it("positive → -10", () => {
    const r = calcScore(makeAi({ reputation: "positive" }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("良好"))).toBe(true);
  });

  it("negative → +15", () => {
    const r = calcScore(makeAi({ reputation: "negative" }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.effect === "+15" && s.label.includes("悪評"))).toBe(true);
  });
});

// ─── AI補正 ───

describe("calcScore: AI補正", () => {
  it("ai_adjust は ±30 に制限", () => {
    const r = calcScore(makeAi({ ai_adjust: 50 }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("AIが追加の") && s.effect === "+30")).toBe(true);
  });

  it("ai_adjust 0 → シグナルなし", () => {
    const r = calcScore(makeAi({ ai_adjust: 0 }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("AIが追加の"))).toBe(false);
  });
});

// ─── レビュー ───

describe("calcScore: ユーザーレビュー", () => {
  it("5件未満 → 反映なし", () => {
    const reviews = Array.from({ length: 4 }, () => makeReview("danger"));
    const r = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, reviews, false);
    expect(r.signals.some(s => s.src === "community")).toBe(false);
  });

  it("5件以上かつ70%以上danger → +10", () => {
    const reviews = [
      ...Array.from({ length: 4 }, () => makeReview("danger")),
      makeReview("safe"),
    ];
    const r = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, reviews, false);
    expect(r.signals.some(s => s.src === "community" && s.effect.includes("+10"))).toBe(true);
  });

  it("5件以上かつ80%以上safe → -10", () => {
    const reviews = [
      ...Array.from({ length: 5 }, () => makeReview("safe")),
    ];
    const r = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, reviews, false);
    expect(r.signals.some(s => s.src === "community" && s.effect.includes("-10"))).toBe(true);
  });
});

// ─── 上場企業キャップ ───

describe("calcScore: 上場企業キャップ", () => {
  it("is_listed=true → 最大25点", () => {
    const r = calcScore(
      makeAi({ is_listed: true, tokushoho: "absent", reputation: "negative", operator: { company_name: "不明" } }),
      makeRdap({ ageDays: 10, ageYears: "0.0", tld: "xyz" }),
      NO_KOKUSEN, null, [], false,
    );
    expect(r.finalScore).toBe(25);
    expect(r.signals.some(s => s.label.includes("上限"))).toBe(true);
  });
});

// ─── スコア範囲 ───

describe("calcScore: スコア範囲 0-100", () => {
  it("大量の減点要因でも0未満にならない", () => {
    const r = calcScore(
      makeAi({ is_listed: true, tokushoho: "present", ssl: "ev", reputation: "positive", ai_adjust: -20 }),
      makeRdap({ ageDays: 365 * 10, ageYears: "10.0" }),
      NO_KOKUSEN, null,
      Array.from({ length: 6 }, () => makeReview("safe")),
      false,
    );
    expect(r.finalScore).toBeGreaterThanOrEqual(0);
  });

  it("大量の加点要因でも100を超えない", () => {
    const r = calcScore(
      makeAi({ tokushoho: "absent", ssl: "invalid", brand_impersonation: true, japan_scam_pattern: "投資詐欺", reputation: "negative", ai_adjust: 20, operator: { company_name: "不明" } }),
      makeRdap({ ageDays: 10, ageYears: "0.0", tld: "xyz" }),
      NO_KOKUSEN, null, [], true, null, null, 30,
    );
    expect(r.finalScore).toBeLessThanOrEqual(100);
  });
});

// ─── リスクレベル判定 ───

describe("calcScore: リスクレベル判定", () => {
  it("70以上 → high", () => {
    const r = calcScore(
      makeAi({ tokushoho: "absent", reputation: "negative", operator: { company_name: "不明" } }),
      makeRdap({ ageDays: 10, ageYears: "0.0" }),
      NO_KOKUSEN, null, [], false,
    );
    expect(r.finalScore).toBeGreaterThanOrEqual(70);
    expect(r.finalRisk).toBe("high");
  });

  it("40-69 → medium", () => {
    // base40 + tokushoho absent(+20) + rdap 3yr(-10) + operator有 = 50
    const r = calcScore(makeAi({ tokushoho: "absent" }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.finalScore).toBeGreaterThanOrEqual(40);
    expect(r.finalScore).toBeLessThan(70);
    expect(r.finalRisk).toBe("medium");
  });

  it("0-39 → low", () => {
    const r = calcScore(
      makeAi({ tokushoho: "present", reputation: "positive", ai_adjust: -10 }),
      makeRdap({ ageDays: 365 * 6, ageYears: "6.0" }),
      NO_KOKUSEN, null, [], false,
    );
    expect(r.finalScore).toBeLessThan(40);
    expect(r.finalRisk).toBe("low");
  });
});

// ─── scoreComment ───

describe("scoreComment", () => {
  it("high + 85以上 → 高リスク", () => {
    expect(scoreComment(90, "high", "")).toContain("高リスク");
  });

  it("high + 85未満 → リスクが確認", () => {
    expect(scoreComment(75, "high", "")).toContain("リスクが確認");
  });

  it("medium + 55以上 → 注意が必要", () => {
    expect(scoreComment(60, "medium", "")).toContain("注意が必要");
  });

  it("medium + 55未満 → やや注意", () => {
    expect(scoreComment(42, "medium", "")).toContain("やや注意");
  });

  it("low + 15以下 → 信頼性の高い", () => {
    expect(scoreComment(10, "low", "")).toContain("信頼性の高い");
  });

  it("low + 16以上 → 大きな問題は検出されません", () => {
    expect(scoreComment(30, "low", "")).toContain("大きな問題");
  });

  it("境界値: score=85, risk=high → 高リスク", () => {
    expect(scoreComment(85, "high", "")).toContain("高リスク");
  });

  it("境界値: score=84, risk=high → リスクが確認", () => {
    expect(scoreComment(84, "high", "")).toContain("リスクが確認");
  });

  it("境界値: score=55, risk=medium → 注意が必要", () => {
    expect(scoreComment(55, "medium", "")).toContain("注意が必要");
  });

  it("境界値: score=54, risk=medium → やや注意", () => {
    expect(scoreComment(54, "medium", "")).toContain("やや注意");
  });

  it("境界値: score=15, risk=low → 信頼性の高い", () => {
    expect(scoreComment(15, "low", "")).toContain("信頼性の高い");
  });

  it("境界値: score=16, risk=low → 大きな問題", () => {
    expect(scoreComment(16, "low", "")).toContain("大きな問題");
  });

  it("score=0 → 信頼性の高い", () => {
    expect(scoreComment(0, "low", "")).toContain("信頼性の高い");
  });

  it("score=100 → 高リスク", () => {
    expect(scoreComment(100, "high", "")).toContain("高リスク");
  });
});

// ─── 追加テスト: SSL詳細 ───

describe("calcScore: SSL詳細", () => {
  it("OV証明書 → -5", () => {
    const r = calcScore(makeAi({ ssl: "ov" }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("OV SSL") && s.effect === "-5")).toBe(true);
  });

  it("ssl: unknown → +5", () => {
    const r = calcScore(makeAi({ ssl: "unknown" }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("確認できない") && s.effect === "+5")).toBe(true);
  });

  it("sslInfo.type=ov がAI判定を上書きする", () => {
    const sslInfo = { valid: true, issuer: "test", subject: "test", type: "ov" as const, expires: null, daysUntilExpiry: null, protocol: null };
    const r = calcScore(makeAi({ ssl: "invalid" }), makeRdap(), NO_KOKUSEN, null, [], false, sslInfo);
    expect(r.signals.some(s => s.label.includes("OV SSL") && s.src === "ssl")).toBe(true);
    expect(r.signals.some(s => s.effect === "+25")).toBe(false); // invalidの+25は適用されない
  });

  it("SSL有効期限ちょうど14日 → シグナルなし（< 14の判定）", () => {
    const sslInfo = { valid: true, issuer: "test", subject: "test", type: "dv" as const, expires: null, daysUntilExpiry: 14, protocol: null };
    const r = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, [], false, sslInfo);
    expect(r.signals.some(s => s.label.includes("有効期限"))).toBe(false);
  });

  it("SSL有効期限13日 → +5", () => {
    const sslInfo = { valid: true, issuer: "test", subject: "test", type: "dv" as const, expires: null, daysUntilExpiry: 13, protocol: null };
    const r = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, [], false, sslInfo);
    expect(r.signals.some(s => s.label.includes("有効期限") && s.effect === "+5")).toBe(true);
  });

  it("SSL有効期限0日 → +5", () => {
    const sslInfo = { valid: true, issuer: "test", subject: "test", type: "dv" as const, expires: null, daysUntilExpiry: 0, protocol: null };
    const r = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, [], false, sslInfo);
    expect(r.signals.some(s => s.label.includes("有効期限"))).toBe(true);
  });
});

// ─── 追加テスト: ドメイン年齢境界値 ───

describe("calcScore: ドメイン年齢境界値", () => {
  it("ちょうど30日 → +8（30-90日帯: < 90 かつ >= 30）", () => {
    const r = calcScore(makeAi(), makeRdap({ ageDays: 30, ageYears: "0.1" }), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.effect === "+8" && s.src === "rdap")).toBe(true);
  });

  it("29日 → +15（30日未満帯）", () => {
    const r = calcScore(makeAi(), makeRdap({ ageDays: 29, ageYears: "0.1" }), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.effect === "+15" && s.src === "rdap")).toBe(true);
  });

  it("ちょうど90日 → シグナルなし（90-365日は無加減算）", () => {
    const r = calcScore(makeAi(), makeRdap({ ageDays: 90, ageYears: "0.2" }), NO_KOKUSEN, null, [], false);
    const rdapSignals = r.signals.filter(s => s.src === "rdap" && s.label.includes("ドメイン"));
    expect(rdapSignals).toHaveLength(0);
  });

  it("ちょうど365日 → シグナルなし（365日は > 365 の条件を満たさない）", () => {
    const r = calcScore(makeAi(), makeRdap({ ageDays: 365, ageYears: "1.0" }), NO_KOKUSEN, null, [], false);
    const rdapSignals = r.signals.filter(s => s.src === "rdap" && s.label.includes("ドメイン"));
    expect(rdapSignals).toHaveLength(0);
  });

  it("366日 → -10（1-5年帯）", () => {
    const r = calcScore(makeAi(), makeRdap({ ageDays: 366, ageYears: "1.0" }), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.effect === "-10" && s.src === "rdap")).toBe(true);
  });

  it("ちょうど5年（1825日） → -10（> 365*5 = 1825 を満たさない）", () => {
    const r = calcScore(makeAi(), makeRdap({ ageDays: 365 * 5, ageYears: "5.0" }), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.effect === "-10" && s.src === "rdap")).toBe(true);
  });

  it("1826日 → -20（5年超）", () => {
    const r = calcScore(makeAi(), makeRdap({ ageDays: 365 * 5 + 1, ageYears: "5.0" }), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.effect === "-20" && s.src === "rdap")).toBe(true);
  });

  it("ageDays=null → +10（取得不可扱い）", () => {
    const r = calcScore(makeAi(), makeRdap({ ageDays: null, ageYears: null }), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("取得できない"))).toBe(true);
  });
});

// ─── 追加テスト: AI補正の負方向クランプ ───

describe("calcScore: AI補正（追加）", () => {
  it("ai_adjust -50 → -30にクランプ", () => {
    const r = calcScore(makeAi({ ai_adjust: -50 }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("AIが追加の") && s.effect === "-30")).toBe(true);
  });

  it("ai_adjust 20 → そのまま+20", () => {
    const r = calcScore(makeAi({ ai_adjust: 20 }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("AIが追加の") && s.effect === "+20")).toBe(true);
  });

  it("ai_adjust -20 → そのまま-20", () => {
    const r = calcScore(makeAi({ ai_adjust: -20 }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("AIが追加の") && s.effect === "-20")).toBe(true);
  });

  it("scam_signals が3件あればスコア+15", () => {
    const r = calcScore(makeAi({ scam_signals: ["不自然な日本語", "異常な割引率", "振込先が個人名義"] }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("文脈的リスク特徴を3件検出") && s.effect === "+15")).toBe(true);
  });

  it("scam_signals が1件ならスコア+8", () => {
    const r = calcScore(makeAi({ scam_signals: ["不自然な日本語"] }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("文脈的リスク特徴を1件検出") && s.effect === "+8")).toBe(true);
  });

  it("scam_signals が空なら加算なし", () => {
    const r = calcScore(makeAi({ scam_signals: [] }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("文脈的リスク特徴"))).toBe(false);
  });
});

// ─── 追加テスト: 評判 neutral/unknown ───

describe("calcScore: 評判（追加）", () => {
  it("neutral → 中立シグナルあり（effect 0）", () => {
    const r = calcScore(makeAi({ reputation: "neutral" }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("目立った評判なし"))).toBe(true);
  });

  it("unknown → シグナルなし", () => {
    const r = calcScore(makeAi({ reputation: "unknown" }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("良好") || s.label.includes("悪評"))).toBe(false);
  });
});

// ─── 追加テスト: 運営者情報のエッジケース ───

describe("calcScore: 運営者情報（追加）", () => {
  it("operator が undefined → +15", () => {
    const r = calcScore(makeAi({ operator: undefined }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("企業名が確認できない"))).toBe(true);
  });

  it("operator が null → +15", () => {
    const r = calcScore(makeAi({ operator: null }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("企業名が確認できない"))).toBe(true);
  });

  it("company_name が空文字 → +15", () => {
    const r = calcScore(makeAi({ operator: { company_name: "" } }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("企業名が確認できない"))).toBe(true);
  });

  it("company_name が正常な会社名 → シグナルなし", () => {
    const r = calcScore(makeAi({ operator: { company_name: "株式会社テスト" } }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("企業名が確認できない"))).toBe(false);
  });
});

// ─── 追加テスト: threatRiskScore エッジケース ───

describe("calcScore: threatRiskScore（追加）", () => {
  it("threatRiskScore=0 → シグナルなし", () => {
    const r = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, [], false, null, null, 0);
    expect(r.signals.some(s => s.label.includes("脅威スキャン"))).toBe(false);
  });

  it("threatRiskScore=undefined → シグナルなし", () => {
    const r = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, [], false, null, null, undefined);
    expect(r.signals.some(s => s.label.includes("脅威スキャン"))).toBe(false);
  });

  it("threatRiskScore=15以上 → 赤色シグナル", () => {
    const r = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, [], false, null, null, 15);
    const sig = r.signals.find(s => s.label.includes("脅威スキャン"));
    expect(sig).toBeDefined();
    expect(sig!.color).toBe("#c5221f");
  });

  it("threatRiskScore=14 → 黄色シグナル", () => {
    const r = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, [], false, null, null, 14);
    const sig = r.signals.find(s => s.label.includes("脅威スキャン"));
    expect(sig).toBeDefined();
    expect(sig!.color).toBe("#b45309");
  });
});

// ─── 追加テスト: ハードルールと上場企業の組合せ ───

describe("calcScore: ハードルール vs 上場企業キャップ", () => {
  it("上場企業 + 国民生活センター → ハードルール95点が優先（キャップ無視）", () => {
    const r = calcScore(
      makeAi({ is_listed: true }),
      makeRdap(),
      { hit: true, msg: "登録済み" },
      null, [], false,
    );
    expect(r.finalScore).toBe(95);
    expect(r.hardRule).toBe("kokusen");
  });

  it("上場企業 + Safe Browsing → ハードルール95点が優先", () => {
    const r = calcScore(
      makeAi({ is_listed: true }),
      makeRdap(),
      NO_KOKUSEN,
      null, [], false, null,
      { safe: false, threats: ["SOCIAL_ENGINEERING"] },
    );
    expect(r.finalScore).toBe(95);
    expect(r.hardRule).toBe("safebrowsing");
  });
});

// ─── 追加テスト: is_listed の挙動詳細 ───

describe("calcScore: is_listed", () => {
  it("is_listed=false → -30なし、キャップなし", () => {
    const r = calcScore(makeAi({ is_listed: false }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("上場企業"))).toBe(false);
    expect(r.signals.some(s => s.label.includes("上限"))).toBe(false);
  });

  it("is_listed=null → -30なし、キャップなし", () => {
    const r = calcScore(makeAi({ is_listed: null }), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("上場企業"))).toBe(false);
  });
});

// ─── 追加テスト: TLD詳細 ───

describe("calcScore: TLD詳細", () => {
  it("すべてのリスクTLDが+15を返す", () => {
    const riskyTlds = ["xyz", "top", "info", "click", "loan", "work", "online", "fun", "space"];
    for (const tld of riskyTlds) {
      const r = calcScore(makeAi(), makeRdap({ tld }), NO_KOKUSEN, null, [], false);
      expect(r.signals.some(s => s.effect === "+15" && s.label.includes(tld))).toBe(true);
    }
  });

  it("すべての信頼SFXが-10を返す", () => {
    const trustedDomains = [
      { domain: "example.co.jp", tld: "jp" },
      { domain: "example.or.jp", tld: "jp" },
      { domain: "example.go.jp", tld: "jp" },
      { domain: "example.ac.jp", tld: "jp" },
      { domain: "example.ne.jp", tld: "jp" },
    ];
    for (const { domain, tld } of trustedDomains) {
      const r = calcScore(makeAi({ domain }), makeRdap({ tld }), NO_KOKUSEN, null, [], false);
      expect(r.signals.some(s => s.effect === "-10" && s.label.includes("信頼"))).toBe(true);
    }
  });

  it("普通のTLD（com）→ TLDシグナルなし", () => {
    const r = calcScore(makeAi(), makeRdap({ tld: "com" }), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("TLD"))).toBe(false);
  });

  it("未知のTLD（abc）→ TLDシグナルなし", () => {
    const r = calcScore(makeAi(), makeRdap({ tld: "abc" }), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.label.includes("TLD"))).toBe(false);
  });
});

// ─── 追加テスト: レビュー境界値 ───

describe("calcScore: レビュー境界値", () => {
  it("ちょうど5件でdanger3件(60%) → 反映なし（70%未満）", () => {
    const reviews = [
      ...Array.from({ length: 3 }, () => makeReview("danger")),
      ...Array.from({ length: 2 }, () => makeReview("safe")),
    ];
    const r = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, reviews, false);
    expect(r.signals.some(s => s.src === "community")).toBe(false);
  });

  it("10件中7件danger(70%) → +10", () => {
    const reviews = [
      ...Array.from({ length: 7 }, () => makeReview("danger")),
      ...Array.from({ length: 3 }, () => makeReview("safe")),
    ];
    const r = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, reviews, false);
    expect(r.signals.some(s => s.src === "community" && s.effect.includes("+10"))).toBe(true);
  });

  it("5件中1件danger(20%) → -10（safe率80%）", () => {
    const reviews = [
      makeReview("danger"),
      ...Array.from({ length: 4 }, () => makeReview("safe")),
    ];
    const r = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, reviews, false);
    expect(r.signals.some(s => s.src === "community" && s.effect.includes("-10"))).toBe(true);
  });

  it("全件 caution（danger=0件）→ ratio=0でsafe扱い(-10)", () => {
    // ロジック上 safeC = total - riskC なので caution もsafe側にカウントされる
    const reviews = Array.from({ length: 5 }, () => makeReview("caution"));
    const r = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, reviews, false);
    expect(r.signals.some(s => s.src === "community" && s.effect.includes("-10"))).toBe(true);
  });

  it("レビュー0件 → 反映なし", () => {
    const r = calcScore(makeAi(), makeRdap(), NO_KOKUSEN, null, [], false);
    expect(r.signals.some(s => s.src === "community")).toBe(false);
  });
});
