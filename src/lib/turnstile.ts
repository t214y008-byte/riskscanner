/**
 * Cloudflare Turnstile サーバー側トークン検証
 */
export async function verifyTurnstile(token: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;

  // シークレットキーが未設定の場合はバイパス（開発モード）
  if (!secret) return true;

  try {
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          secret,
          response: token,
        }),
      },
    );

    const data = await res.json();
    return data.success === true;
  } catch (e) {
    console.error("Turnstile verification error:", e);
    // 検証サービス障害時は拒否（安全優先）
    return false;
  }
}
