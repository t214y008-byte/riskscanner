import { describe, it, expect, beforeEach, vi } from "vitest";

// store.ts はモジュールレベルで Map + USE_SUPABASE を持つのでモジュールごとリセット
// env未設定状態（インメモリモード）でテスト
let getCached: typeof import("./store").getCached;
let setCached: typeof import("./store").setCached;
let isCacheStale: typeof import("./store").isCacheStale;
let searchCachedDomains: typeof import("./store").searchCachedDomains;
let getReviews: typeof import("./store").getReviews;
let addReview: typeof import("./store").addReview;
let checkRateLimit: typeof import("./store").checkRateLimit;
let incrementRateLimit: typeof import("./store").incrementRateLimit;
let getRecentDomains: typeof import("./store").getRecentDomains;

function makeCachedResult(domain = "example.com") {
  return {
    payload: {
      aiResult: {
        domain,
        verdict: "テスト",
        summary: "テスト用",
        is_listed: null,
        tokushoho: "unknown" as const,
        ssl: "dv" as const,
        brand_impersonation: false,
        japan_scam_pattern: null,
        reputation: "unknown" as const,
        ai_adjust: 0,
        operator: { company_name: "テスト株式会社" },
        checks: [],
        keywords: [],
        warnings: [],
        tips: [],
        highlights: [],
      },
      rdap: null,
      server: null,
      scoring: { finalScore: 50, finalRisk: "medium" as const, signals: [], hardRule: null },
    },
    cachedAt: Date.now(),
  };
}

beforeEach(async () => {
  vi.resetModules();
  // Supabase env を未設定にしてインメモリモードを強制
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  const mod = await import("./store");
  getCached = mod.getCached;
  setCached = mod.setCached;
  isCacheStale = mod.isCacheStale;
  searchCachedDomains = mod.searchCachedDomains;
  getReviews = mod.getReviews;
  addReview = mod.addReview;
  checkRateLimit = mod.checkRateLimit;
  incrementRateLimit = mod.incrementRateLimit;
  getRecentDomains = mod.getRecentDomains;
});

// ─── キャッシュ ───

describe("store: キャッシュ（インメモリ）", () => {
  it("未保存ドメインはnullを返す", async () => {
    expect(await getCached("unknown.com")).toBeNull();
  });

  it("保存したデータを取得できる", async () => {
    const data = makeCachedResult("test.com");
    await setCached("test.com", data);
    const result = await getCached("test.com");
    expect(result).not.toBeNull();
    expect(result!.payload.aiResult.domain).toBe("test.com");
  });

  it("同じドメインで上書きできる", async () => {
    await setCached("a.com", makeCachedResult("a.com"));
    const updated = makeCachedResult("a.com");
    updated.payload.scoring.finalScore = 90;
    await setCached("a.com", updated);
    const result = await getCached("a.com");
    expect(result!.payload.scoring.finalScore).toBe(90);
  });
});

// ─── キャッシュ鮮度 ───

describe("store: isCacheStale", () => {
  it("新しいキャッシュは新鮮", () => {
    expect(isCacheStale({ payload: {} as never, cachedAt: Date.now() })).toBe(false);
  });

  it("91日前のキャッシュは古い", () => {
    const old = Date.now() - 91 * 24 * 3600 * 1000;
    expect(isCacheStale({ payload: {} as never, cachedAt: old })).toBe(true);
  });

  it("89日前のキャッシュはまだ新鮮", () => {
    const recent = Date.now() - 89 * 24 * 3600 * 1000;
    expect(isCacheStale({ payload: {} as never, cachedAt: recent })).toBe(false);
  });

  it("ちょうど90日のキャッシュは古い", () => {
    const exactly90 = Date.now() - 90 * 24 * 3600 * 1000 - 1;
    expect(isCacheStale({ payload: {} as never, cachedAt: exactly90 })).toBe(true);
  });
});

// ─── 検索 ───

describe("store: searchCachedDomains", () => {
  it("空のストアでは空配列を返す", async () => {
    expect(await searchCachedDomains("test")).toEqual([]);
  });

  it("ドメイン名で検索できる", async () => {
    await setCached("foo.com", makeCachedResult("foo.com"));
    await setCached("bar.com", makeCachedResult("bar.com"));
    const results = await searchCachedDomains("foo");
    expect(results).toHaveLength(1);
    expect(results[0].domain).toBe("foo.com");
  });

  it("会社名で検索できる", async () => {
    const data = makeCachedResult("company.com");
    data.payload.aiResult.operator = { company_name: "ユニーク商事" };
    await setCached("company.com", data);
    const results = await searchCachedDomains("ユニーク");
    expect(results).toHaveLength(1);
  });

  it("最大10件までに制限される", async () => {
    for (let i = 0; i < 15; i++) {
      await setCached(`site${i}.com`, makeCachedResult(`site${i}.com`));
    }
    const results = await searchCachedDomains("site");
    expect(results.length).toBeLessThanOrEqual(10);
  });
});

// ─── レビュー ───

describe("store: レビュー（インメモリ）", () => {
  it("未投稿ドメインは空配列を返す", async () => {
    expect(await getReviews("new.com")).toEqual([]);
  });

  it("レビューを追加して取得できる", async () => {
    const entry = { verdict: "safe", reasons: [], comment: "良い", ts: Date.now() };
    await addReview("test.com", entry);
    const reviews = await getReviews("test.com");
    expect(reviews).toHaveLength(1);
    expect(reviews[0].comment).toBe("良い");
  });

  it("新しいレビューが先頭に来る", async () => {
    await addReview("test.com", { verdict: "safe", reasons: [], comment: "1番目", ts: 1000 });
    await addReview("test.com", { verdict: "danger", reasons: [], comment: "2番目", ts: 2000 });
    const reviews = await getReviews("test.com");
    expect(reviews[0].comment).toBe("2番目");
  });

  it("200件を超えるレビューは切り捨てられる", async () => {
    for (let i = 0; i < 205; i++) {
      await addReview("many.com", { verdict: "safe", reasons: [], comment: `${i}`, ts: i });
    }
    const reviews = await getReviews("many.com");
    expect(reviews.length).toBeLessThanOrEqual(200);
  });
});

// ─── レート制限 ───

describe("store: レート制限（インメモリ）", () => {
  it("初回は制限なし", async () => {
    expect(await checkRateLimit("10.0.0.1", 3)).toBe(false);
  });

  it("上限未満は制限なし", async () => {
    await incrementRateLimit("10.0.0.2");
    await incrementRateLimit("10.0.0.2");
    expect(await checkRateLimit("10.0.0.2", 3)).toBe(false);
  });

  it("上限到達で制限される", async () => {
    for (let i = 0; i < 3; i++) await incrementRateLimit("10.0.0.3");
    expect(await checkRateLimit("10.0.0.3", 3)).toBe(true);
  });

  it("異なるIPは独立", async () => {
    for (let i = 0; i < 3; i++) await incrementRateLimit("a.a.a.a");
    expect(await checkRateLimit("b.b.b.b", 3)).toBe(false);
  });
});

// ─── getRecentDomains ───

describe("store: getRecentDomains", () => {
  it("空のストアでは空配列を返す", async () => {
    expect(await getRecentDomains()).toEqual([]);
  });

  it("新しい順にソートされる", async () => {
    const old = makeCachedResult("old.com");
    old.cachedAt = 1000;
    const newer = makeCachedResult("new.com");
    newer.cachedAt = 2000;
    await setCached("old.com", old);
    await setCached("new.com", newer);
    const results = await getRecentDomains();
    expect(results[0].domain).toBe("new.com");
  });

  it("limit パラメータで件数を制限できる", async () => {
    for (let i = 0; i < 5; i++) {
      const data = makeCachedResult(`d${i}.com`);
      data.cachedAt = i;
      await setCached(`d${i}.com`, data);
    }
    const results = await getRecentDomains(2);
    expect(results).toHaveLength(2);
  });
});
