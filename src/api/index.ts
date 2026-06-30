/**
 * Pure HTTP API layer.
 * No state, no localStorage — just makes fetch calls.
 */

function normalizeBaseUrl(raw: string): string {
  let url = raw.trim();
  if (!url) throw new Error('Base URL is required');
  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }
  return url.replace(/\/+$/, '');
}

export interface ApiClient {
  readonly baseUrl: string;
  readonly token: string;
  fetch(path: string, init?: RequestInit): Promise<Response>;
}

export function createApiClient(baseUrl: string, token: string): ApiClient {
  const normalized = normalizeBaseUrl(baseUrl);

  return {
    baseUrl: normalized,
    token,
    async fetch(path: string, init?: RequestInit): Promise<Response> {
      const url = `${normalized}${path.startsWith('/') ? path : `/${path}`}`;
      const headers = new Headers(init?.headers ?? {});
      headers.set('X-Secret', token);

      const response = await fetch(url, { ...init, headers });

      if (!response.ok) {
        const body = await response.text().catch(() => '');
        let message: string;
        if (response.status === 401 || response.status === 403) {
          message = 'Invalid API token';
        } else if (response.status >= 500) {
          message = 'Server error — agent may be unreachable';
        } else {
          message = `HTTP ${response.status}`;
        }
        throw new Error(message + (body ? `: ${body.slice(0, 200)}` : ''));
      }

      return response;
    },
  };
}

export interface HealthResponse {
  status: string;
  uptime_seconds?: number;
}

export async function healthCheck(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<HealthResponse> {
  const response = await client.fetch('/health', { signal });
  const data: unknown = await response.json();

  if (
    typeof data === 'object' &&
    data !== null &&
    typeof (data as Record<string, unknown>).status === 'string'
  ) {
    return data as HealthResponse;
  }

  throw new Error('Unexpected health response format');
}

/* ---------- SSE / Stream ---------- */

export interface StreamChunk {
  type: string;
  data: unknown;
}

/**
 * Posts a message to the assistant/stream endpoint and parses SSE events.
 * The SSE format uses `event:` lines for the type and `data:` lines for JSON:
 *
 *   event: content
 *   data: {"text": "..."}
 *
 *   event: done
 *   data: {}
 */
export async function* streamChat(
  client: ApiClient,
  message: string,
  sessionId: string,
  signal?: AbortSignal,
): AsyncGenerator<StreamChunk> {
  const response = await client.fetch('/assistant/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Session-ID': sessionId,
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({ message }),
    signal,
  });

  const reader = response.body?.getReader();
  if (!reader) throw new Error('Response body is not readable');

  const decoder = new TextDecoder();
  let buffer = '';
  let currentEvent = 'message'; // default SSE event type

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    // SSE events are separated by blank lines (\n\n)
    while (true) {
      const doubleNewline = buffer.indexOf('\n\n');
      if (doubleNewline === -1) break;

      const rawEvent = buffer.slice(0, doubleNewline);
      buffer = buffer.slice(doubleNewline + 2);

      if (!rawEvent.trim()) continue;

      // Parse the event block
      let type = currentEvent;
      let dataLine = '';

      for (const line of rawEvent.split('\n')) {
        if (line.startsWith('event: ')) {
          type = line.slice(7).trim();
        } else if (line.startsWith('data: ')) {
          dataLine = line.slice(6);
        }
      }

      // Yield the parsed event
      if (dataLine) {
        try {
          const json = JSON.parse(dataLine) as Record<string, unknown>;
          yield { type, data: json };
        } catch {
          // Skip malformed JSON
        }
      }

      // Reset for next event
      currentEvent = 'message';
    }
  }
}
