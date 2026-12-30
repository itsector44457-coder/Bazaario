import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import OpenAI from 'openai';
import { Redis } from '@upstash/redis';
import { Ratelimit } from '@upstash/ratelimit';
import { SYSTEM_PROMPT, suggestLinksFor } from '@/lib/chat/knowledge';

/**
 * Bazaario assistant endpoint.
 *
 * Security posture:
 * - API key (OPENAI_API_KEY) is server-only; never exposed to the client.
 * - Strict input validation (shape, count, per-message length, body size).
 * - Rate limiting: exact sliding windows via Upstash Redis when configured;
 *   per-instance in-memory fallback otherwise (documented limitation — set
 *   UPSTASH_REDIS_REST_URL/TOKEN in production for distributed limits).
 * - The model receives only the public knowledge-base system prompt and the
 *   conversation text. It has no tools, no database access, and cannot take
 *   any account/payment action.
 * - Message contents are never logged (only error names/statuses).
 * - Provider failures collapse to a generic 502; missing configuration is an
 *   explicit 503 so the UI can show an honest "unavailable" state.
 */

export const runtime = 'nodejs';
export const maxDuration = 30;

const MAX_BODY_BYTES = 64 * 1024;
const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 1000;
const HISTORY_LIMIT = 10;
const MINUTE_LIMIT = 10;
const DAILY_LIMIT = 100;
const DEFAULT_MODEL = 'gpt-4o-mini';

const chatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(MAX_MESSAGE_CHARS),
      })
    )
    .min(1)
    .max(MAX_MESSAGES),
});

type ChatMessage = { role: 'user' | 'assistant'; content: string };

function errorResponse(status: number, code: string, message: string, headers?: HeadersInit) {
  return NextResponse.json({ error: { code, message } }, { status, headers });
}

// ── Rate limiting (Upstash when configured, in-memory fallback) ──────────────

let upstashLimiters: { minute: Ratelimit; daily: Ratelimit } | null = null;

function getUpstashLimiters(): { minute: Ratelimit; daily: Ratelimit } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  if (!upstashLimiters) {
    const redis = new Redis({ url, token });
    upstashLimiters = {
      minute: new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(MINUTE_LIMIT, '60 s'),
        prefix: 'bazaario-chat:min',
      }),
      daily: new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(DAILY_LIMIT, '24 h'),
        prefix: 'bazaario-chat:day',
      }),
    };
  }
  return upstashLimiters;
}

const memoryHits = new Map<string, number[]>();

function memoryAllow(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (memoryHits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    memoryHits.set(key, recent);
    return false;
  }
  recent.push(now);
  memoryHits.set(key, recent);
  // Opportunistic sweep so the map cannot grow unbounded on a long-lived instance.
  if (memoryHits.size > 10000) {
    let removed = 0;
    for (const k of memoryHits.keys()) {
      memoryHits.delete(k);
      removed += 1;
      if (removed >= 5000) break;
    }
  }
  return true;
}

async function checkRateLimit(
  identifier: string
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const limiters = getUpstashLimiters();
  if (limiters) {
    try {
      const minute = await limiters.minute.limit(identifier);
      if (!minute.success) {
        return {
          allowed: false,
          retryAfterSeconds: Math.max(1, Math.ceil((minute.reset - Date.now()) / 1000)),
        };
      }
      const daily = await limiters.daily.limit(identifier);
      if (!daily.success) {
        return {
          allowed: false,
          retryAfterSeconds: Math.max(1, Math.ceil((daily.reset - Date.now()) / 1000)),
        };
      }
      return { allowed: true, retryAfterSeconds: 0 };
    } catch (err) {
      // Controlled degradation: fall back to memory limits rather than open access.
      console.warn('[chat] Upstash rate limit unavailable, using in-memory fallback', {
        name: err instanceof Error ? err.name : 'UnknownError',
      });
    }
  }

  const minuteOk = memoryAllow(`${identifier}:m`, MINUTE_LIMIT, 60_000);
  if (!minuteOk) return { allowed: false, retryAfterSeconds: 60 };
  const dailyOk = memoryAllow(`${identifier}:d`, DAILY_LIMIT, 24 * 60 * 60_000);
  if (!dailyOk) return { allowed: false, retryAfterSeconds: 60 * 60 };
  return { allowed: true, retryAfterSeconds: 0 };
}

// ── OpenAI client (server-only, lazily constructed) ───────────────────────────

let openaiClient: OpenAI | null = null;

function getOpenAI(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  openaiClient ??= new OpenAI({ apiKey, timeout: 20_000, maxRetries: 0 });
  return openaiClient;
}

function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.headers.get('x-real-ip') || 'unknown';
}

// ── Handler ───────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const contentLength = Number(req.headers.get('content-length') ?? '0');
  if (contentLength > MAX_BODY_BYTES) {
    return errorResponse(413, 'PAYLOAD_TOO_LARGE', 'Request is too large.');
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorResponse(400, 'INVALID_JSON', 'Request body must be valid JSON.');
  }

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      400,
      'VALIDATION_ERROR',
      'Please send a valid chat message (up to 1000 characters).'
    );
  }

  const messages = parsed.data.messages as ChatMessage[];
  const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user');
  if (!lastUserMessage) {
    return errorResponse(400, 'VALIDATION_ERROR', 'At least one user message is required.');
  }

  const rate = await checkRateLimit(clientIp(req));
  if (!rate.allowed) {
    return errorResponse(
      429,
      'RATE_LIMITED',
      'You are sending messages too quickly. Please wait a little and try again.',
      { 'Retry-After': String(rate.retryAfterSeconds) }
    );
  }

  const openai = getOpenAI();
  if (!openai) {
    return errorResponse(
      503,
      'CHAT_NOT_CONFIGURED',
      'The Bazaario assistant is not available right now.'
    );
  }

  try {
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages.slice(-HISTORY_LIMIT).map((m) => ({
          role: m.role,
          content: m.content,
        })),
      ],
      max_completion_tokens: 500,
      temperature: 0.3,
    });

    const reply = completion.choices[0]?.message?.content?.trim();
    if (!reply) {
      return errorResponse(502, 'CHAT_UNAVAILABLE', 'The assistant could not generate a reply.');
    }

    return NextResponse.json({
      reply,
      links: suggestLinksFor(lastUserMessage.content),
    });
  } catch (err) {
    console.error('[chat] provider request failed', {
      name: err instanceof Error ? err.name : 'UnknownError',
      status: (err as { status?: number })?.status,
    });
    return errorResponse(
      502,
      'CHAT_UNAVAILABLE',
      'The assistant is having trouble right now. Please try again in a moment.'
    );
  }
}
