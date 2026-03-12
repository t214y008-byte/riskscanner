import type { MetadataRoute } from "next";

const IS_PRODUCTION = process.env.ALLOW_INDEXING === "true";

export default function robots(): MetadataRoute.Robots {
  if (!IS_PRODUCTION) {
    // 本番準備が整うまで全ページをブロック
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/search"],
    },
    sitemap: "https://riskscanner.jp/sitemap.xml",
  };
}
