import { describe, it, expect } from "vitest";
import { parseDomain, kokusenCheck } from "./domain";

// ─── parseDomain ───

describe("parseDomain", () => {
  // 正常系
  it("素のドメインをそのまま返す", () => {
    const r = parseDomain("example.com");
    expect(r.domain).toBe("example.com");
    expect(r.isPunycode).toBe(false);
    expect(r.punycodeWarning).toBeNull();
  });

  it("https:// 付きURLからドメインを抽出する", () => {
    expect(parseDomain("https://example.com/path?q=1").domain).toBe("example.com");
  });

  it("http:// 付きURLからドメインを抽出する", () => {
    expect(parseDomain("http://sub.example.com/page").domain).toBe("sub.example.com");
  });

  it("大文字を小文字に変換する", () => {
    expect(parseDomain("EXAMPLE.COM").domain).toBe("example.com");
  });

  it("前後の空白をトリムする", () => {
    expect(parseDomain("  example.com  ").domain).toBe("example.com");
  });

  it("パス付きURLはパスを除去する", () => {
    expect(parseDomain("example.com/foo/bar").domain).toBe("example.com");
  });

  // Punycode検出
  it("xn-- を含むドメインはPunycodeと判定する", () => {
    const r = parseDomain("xn--eck3a9bu7cud.jp");
    expect(r.isPunycode).toBe(true);
    expect(r.punycodeWarning).toBe("文字偽装ドメイン（IDN）を検出しました");
  });

  it("ブランド名含むPunycodeでブランド固有の警告を返す", () => {
    const brands = ["amazon", "rakuten", "line", "docomo", "yahoo", "google", "apple", "paypal", "smbc", "mizuho", "ufj"];
    for (const brand of brands) {
      const r = parseDomain(`xn--${brand}-test.com`);
      expect(r.isPunycode).toBe(true);
      expect(r.punycodeWarning).toContain(brand.toUpperCase());
    }
  });

  it("xn-- を含まないドメインはPunycodeではない", () => {
    expect(parseDomain("amazon.co.jp").isPunycode).toBe(false);
  });

  // 境界値
  it("空文字を渡しても例外にならない", () => {
    const r = parseDomain("");
    expect(r.domain).toBe("");
    expect(r.isPunycode).toBe(false);
  });

  it("スキーム + スラッシュのみ", () => {
    const r = parseDomain("https:///");
    expect(r.domain).toBe("");
  });
});

// ─── kokusenCheck ───

describe("kokusenCheck", () => {
  // 正常系: リスト一致
  it("KOKUSEN_LIST完全一致 → hit=true", () => {
    const r = kokusenCheck("amazon-co-jp-confirm.com");
    expect(r.hit).toBe(true);
    expect(r.msg).toContain("国民生活センター");
  });

  it("リスト内の各ドメインが検出される", () => {
    const domains = [
      "rakuten-security.net",
      "line-security-check.net",
      "yuucho-card.com",
      "ntt-docomo-support.net",
      "sagawa-delivery.info",
      "yamato-transport.xyz",
    ];
    for (const d of domains) {
      expect(kokusenCheck(d).hit).toBe(true);
    }
  });

  // 正規表現パターン一致
  it("amazon-co-jp パターン → hit=true", () => {
    const r = kokusenCheck("amazon-co-jp-login.net");
    expect(r.hit).toBe(true);
    expect(r.msg).toContain("偽装");
  });

  it("rakuten パターン (.xyz) → hit=true", () => {
    expect(kokusenCheck("rakuten-verify.xyz").hit).toBe(true);
  });

  it("docomo パターン (.top) → hit=true", () => {
    expect(kokusenCheck("docomo-alert.top").hit).toBe(true);
  });

  it("sagawa パターン (.info) → hit=true", () => {
    expect(kokusenCheck("sagawa-track.info").hit).toBe(true);
  });

  it("smbc パターン (.net) → hit=true", () => {
    expect(kokusenCheck("smbc-login.net").hit).toBe(true);
  });

  // 正常系: 安全なドメイン
  it("安全なドメイン → hit=false", () => {
    expect(kokusenCheck("google.com").hit).toBe(false);
  });

  it("amazon.co.jp（本物） → hit=false", () => {
    expect(kokusenCheck("amazon.co.jp").hit).toBe(false);
  });

  it("rakuten.co.jp（本物） → hit=false", () => {
    expect(kokusenCheck("rakuten.co.jp").hit).toBe(false);
  });

  // 境界値
  it("空文字 → hit=false", () => {
    expect(kokusenCheck("").hit).toBe(false);
  });
});
