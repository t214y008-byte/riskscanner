export interface SafeBrowsingResult {
  safe: boolean;
  threats: string[];
}

/**
 * 外部API（Google Web Risk等）は高コストのため現在無効。
 * 将来的に無料 or 低コストの脅威DB連携を検討。
 * 現状はSSL実チェック + AI Web検索 + 国民生活センターDBで代替。
 */
export async function checkSafeBrowsing(_domain: string): Promise<SafeBrowsingResult> {
  return { safe: true, threats: [] };
}
