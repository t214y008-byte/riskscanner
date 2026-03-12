"use client";
import { useEffect, useRef, useState } from "react";

interface TurnstileProps {
  onToken: (token: string) => void;
  siteKey?: string;
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: string | HTMLElement,
        options: Record<string, unknown>,
      ) => string;
      remove: (widgetId: string) => void;
    };
  }
}

export default function Turnstile({ onToken, siteKey }: TurnstileProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [ready, setReady] = useState(false);

  const resolvedKey =
    siteKey || process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

  // サイトキーが設定されていない場合は何も表示しない（開発時のフォールバック）
  if (!resolvedKey) return null;

  /* eslint-disable react-hooks/rules-of-hooks */

  // Turnstile スクリプトの読み込み
  useEffect(() => {
    if (window.turnstile) {
      setReady(true);
      return;
    }

    const existing = document.querySelector(
      'script[src*="challenges.cloudflare.com/turnstile"]',
    );
    if (existing) {
      existing.addEventListener("load", () => setReady(true));
      return;
    }

    const script = document.createElement("script");
    script.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = () => setReady(true);
    document.head.appendChild(script);
  }, []);

  // ウィジェットのレンダリング
  useEffect(() => {
    if (!ready || !window.turnstile || !containerRef.current) return;

    // 既にレンダリング済みの場合は削除
    if (widgetIdRef.current !== null) {
      window.turnstile.remove(widgetIdRef.current);
      widgetIdRef.current = null;
    }

    widgetIdRef.current = window.turnstile.render(containerRef.current, {
      sitekey: resolvedKey,
      callback: (token: string) => onToken(token),
      size: "compact",
      theme: "light",
      appearance: "interaction-only",
    });

    return () => {
      if (widgetIdRef.current !== null && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [ready, resolvedKey, onToken]);

  /* eslint-enable react-hooks/rules-of-hooks */

  return <div ref={containerRef} className="mt-2" />;
}
