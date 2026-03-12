import { NextResponse } from "next/server";

export type ErrorCode =
  | "INVALID_INPUT"
  | "DOMAIN_NOT_FOUND"
  | "CONNECTION_FAILED"
  | "AI_UNAVAILABLE"
  | "RATE_LIMITED"
  | "FORBIDDEN"
  | "TURNSTILE_REQUIRED"
  | "TURNSTILE_FAILED"
  | "BLOCKED_DOMAIN"
  | "INTERNAL_ERROR";

export function apiError(
  code: ErrorCode,
  message: string,
  status: number,
): NextResponse {
  return NextResponse.json({ error: message, code }, { status });
}
