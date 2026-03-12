import { DAILY_LIMIT } from "./constants";

// IPベースのレート制限（インメモリ）
// key: "IP:YYYY-MM-DD" → count
const rateLimitMap = new Map<string, number>();

function todayKey(ip: string): string {
  return `${ip}:${new Date().toISOString().slice(0, 10)}`;
}

export function getRateCount(ip: string): number {
  return rateLimitMap.get(todayKey(ip)) || 0;
}

export function incrementRate(ip: string): number {
  const key = todayKey(ip);
  const count = (rateLimitMap.get(key) || 0) + 1;
  rateLimitMap.set(key, count);
  return count;
}

export function isRateLimited(ip: string): boolean {
  return getRateCount(ip) >= DAILY_LIMIT;
}

// 古いエントリのクリーンアップ（オプション）
export function cleanupOldEntries(): void {
  const today = new Date().toISOString().slice(0, 10);
  for (const key of rateLimitMap.keys()) {
    if (!key.endsWith(today)) {
      rateLimitMap.delete(key);
    }
  }
}
