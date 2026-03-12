import { describe, it, expect, beforeEach, vi } from "vitest";

// rate-limit.ts はモジュールレベルで Map を持つのでモジュールごとリセットする
let getRateCount: typeof import("./rate-limit").getRateCount;
let incrementRate: typeof import("./rate-limit").incrementRate;
let isRateLimited: typeof import("./rate-limit").isRateLimited;
let cleanupOldEntries: typeof import("./rate-limit").cleanupOldEntries;

beforeEach(async () => {
  vi.resetModules();
  const mod = await import("./rate-limit");
  getRateCount = mod.getRateCount;
  incrementRate = mod.incrementRate;
  isRateLimited = mod.isRateLimited;
  cleanupOldEntries = mod.cleanupOldEntries;
});

describe("rate-limit: getRateCount", () => {
  it("未使用IPのカウントは0", () => {
    expect(getRateCount("192.168.0.1")).toBe(0);
  });
});

describe("rate-limit: incrementRate", () => {
  it("1回incrementで1を返す", () => {
    expect(incrementRate("10.0.0.1")).toBe(1);
  });

  it("3回incrementで3を返す", () => {
    incrementRate("10.0.0.2");
    incrementRate("10.0.0.2");
    expect(incrementRate("10.0.0.2")).toBe(3);
  });

  it("異なるIPは独立してカウントされる", () => {
    incrementRate("1.1.1.1");
    incrementRate("1.1.1.1");
    incrementRate("2.2.2.2");
    expect(getRateCount("1.1.1.1")).toBe(2);
    expect(getRateCount("2.2.2.2")).toBe(1);
  });
});

describe("rate-limit: isRateLimited", () => {
  it("DAILY_LIMIT（3回）未満 → false", () => {
    incrementRate("3.3.3.3");
    incrementRate("3.3.3.3");
    expect(isRateLimited("3.3.3.3")).toBe(false);
  });

  it("DAILY_LIMIT（3回）到達 → true", () => {
    incrementRate("4.4.4.4");
    incrementRate("4.4.4.4");
    incrementRate("4.4.4.4");
    expect(isRateLimited("4.4.4.4")).toBe(true);
  });

  it("DAILY_LIMIT超過 → true", () => {
    for (let i = 0; i < 5; i++) incrementRate("5.5.5.5");
    expect(isRateLimited("5.5.5.5")).toBe(true);
  });

  it("未使用IP → false", () => {
    expect(isRateLimited("9.9.9.9")).toBe(false);
  });
});

describe("rate-limit: cleanupOldEntries", () => {
  it("当日のエントリは残る", () => {
    incrementRate("6.6.6.6");
    cleanupOldEntries();
    expect(getRateCount("6.6.6.6")).toBe(1);
  });
});
