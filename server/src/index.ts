// Cadence API proxy (Cloudflare Worker).
//
// Keeps the DeepSeek key on the server, enforces request limits, and receives
// AI-content reports. The app talks to two endpoints:
//   POST /v1/chat    – OpenAI-compatible chat completion (subset)
//   POST /v1/report  – user report about generated content
//   GET  /health

export interface Env {
  DEEPSEEK_API_KEY: string;
  DEEPSEEK_MODEL?: string;
  DEEPSEEK_BASE_URL?: string;
  ALLOWED_ORIGINS?: string;
  REPORT_WEBHOOK_URL?: string;
  RATE_LIMITER?: { limit(opts: { key: string }): Promise<{ success: boolean }> };
}

const MAX_MESSAGES = 24;
const MAX_CHARS = 40_000;
const MAX_TOKENS = 8_000;
const UPSTREAM_TIMEOUT_MS = 170_000;

// Fallback limiter (per isolate) when no Rate Limiting binding is configured.
const hits = new Map<string, { count: number; reset: number }>();
function memoryLimit(key: string, limit = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    if (hits.size > 5000) hits.clear();
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

function corsHeaders(req: Request, env: Env): Record<string, string> {
  const origin = req.headers.get('Origin');
  if (!origin) return {};
  const allowed = (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (!allowed.includes(origin) && !allowed.includes('*')) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Client',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(body: unknown, status: number, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...extra },
  });
}

async function rateLimited(req: Request, env: Env, bucket: string): Promise<boolean> {
  const ip = req.headers.get('CF-Connecting-IP') ?? 'unknown';
  const key = `${bucket}:${ip}`;
  if (env.RATE_LIMITER) {
    try {
      const { success } = await env.RATE_LIMITER.limit({ key });
      return !success;
    } catch {
      // fall through to memory limiter
    }
  }
  return !memoryLimit(key);
}

interface ChatBody {
  messages?: { role?: string; content?: string }[];
  temperature?: number;
  max_tokens?: number;
  response_format?: { type?: string };
}

async function handleChat(req: Request, env: Env, cors: Record<string, string>): Promise<Response> {
  if (!env.DEEPSEEK_API_KEY) return json({ error: 'server_not_configured' }, 500, cors);
  if (await rateLimited(req, env, 'chat')) return json({ error: 'rate_limited' }, 429, cors);

  let body: ChatBody;
  try {
    body = (await req.json()) as ChatBody;
  } catch {
    return json({ error: 'invalid_json' }, 400, cors);
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  if (messages.length === 0 || messages.length > MAX_MESSAGES) return json({ error: 'invalid_messages' }, 400, cors);
  let chars = 0;
  const clean: { role: string; content: string }[] = [];
  for (const m of messages) {
    if (!m || typeof m.content !== 'string' || !['system', 'user', 'assistant'].includes(String(m.role))) {
      return json({ error: 'invalid_messages' }, 400, cors);
    }
    chars += m.content.length;
    clean.push({ role: String(m.role), content: m.content });
  }
  if (chars > MAX_CHARS) return json({ error: 'too_large' }, 413, cors);

  const payload: Record<string, unknown> = {
    model: env.DEEPSEEK_MODEL || 'deepseek-chat',
    messages: clean,
    temperature: Math.min(1.5, Math.max(0, Number(body.temperature ?? 0.7))),
    max_tokens: Math.min(MAX_TOKENS, Math.max(16, Number(body.max_tokens ?? 800))),
    stream: false,
  };
  if (body.response_format?.type === 'json_object') payload.response_format = { type: 'json_object' };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const upstream = await fetch(`${env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com'}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.DEEPSEEK_API_KEY}` },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (upstream.status === 429) return json({ error: 'rate_limited' }, 429, cors);
    if (!upstream.ok) {
      const text = await upstream.text().catch(() => '');
      console.error('upstream_error', upstream.status, text.slice(0, 500));
      return json({ error: 'upstream_error', status: upstream.status }, 502, cors);
    }
    const data = (await upstream.json()) as { choices?: { message?: { content?: string } }[]; usage?: unknown };
    const content = data.choices?.[0]?.message?.content ?? '';
    // Return only what the app needs.
    return json({ choices: [{ message: { role: 'assistant', content } }], usage: data.usage }, 200, cors);
  } catch (err) {
    const aborted = err instanceof Error && err.name === 'AbortError';
    console.error('upstream_exception', String(err));
    return json({ error: aborted ? 'upstream_timeout' : 'upstream_unreachable' }, aborted ? 504 : 502, cors);
  } finally {
    clearTimeout(timer);
  }
}

async function handleReport(req: Request, env: Env, cors: Record<string, string>): Promise<Response> {
  if (await rateLimited(req, env, 'report')) return json({ error: 'rate_limited' }, 429, cors);
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return json({ error: 'invalid_json' }, 400, cors);
  }
  const str = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : '');
  const report = {
    at: new Date().toISOString(),
    reason: str(body.reason, 32),
    courseTitle: str(body.courseTitle, 200),
    topic: str(body.topic, 500),
    sectionTitle: str(body.sectionTitle, 200),
    excerpt: str(body.excerpt, 1500),
    comment: str(body.comment, 1000),
  };
  if (!report.reason) return json({ error: 'invalid_report' }, 400, cors);
  console.log('content_report', JSON.stringify(report));
  if (env.REPORT_WEBHOOK_URL) {
    try {
      await fetch(env.REPORT_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(report),
      });
    } catch (err) {
      console.error('report_webhook_failed', String(err));
    }
  }
  return new Response(null, { status: 204, headers: cors });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const cors = corsHeaders(req, env);

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    // Browsers from non-allowed origins get no CORS headers and are blocked client-side;
    // reject them here too so the key can't be used from arbitrary websites.
    if (req.headers.get('Origin') && Object.keys(cors).length === 0) {
      return json({ error: 'origin_not_allowed' }, 403);
    }

    if (url.pathname === '/health') return json({ ok: true }, 200, cors);
    if (req.method === 'POST' && url.pathname === '/v1/chat') return handleChat(req, env, cors);
    if (req.method === 'POST' && url.pathname === '/v1/report') return handleReport(req, env, cors);
    return json({ error: 'not_found' }, 404, cors);
  },
};
