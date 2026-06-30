import {
  createApiClient,
  healthCheck,
  streamChat,
  type ApiClient,
  type StreamChunk,
} from '../api/index';

// Re-export types for consumers
export type { ApiClient, StreamChunk, HealthResponse } from '../api/index';

/* ---------- Storage Keys ---------- */

const STORAGE_KEYS = {
  BASE_URL: 'vela_base_url',
  API_TOKEN: 'vela_api_token',
  DEVICE_NAME: 'vela_device_name',
} as const;

/* ---------- State ---------- */

let currentClient: ApiClient | null = null;

export interface SettingsState {
  baseUrl: string;
  apiToken: string;
  deviceName: string;
}

/* ---------- Storage ---------- */

export function loadSettings(): SettingsState {
  return {
    baseUrl: localStorage.getItem(STORAGE_KEYS.BASE_URL) ?? '',
    apiToken: localStorage.getItem(STORAGE_KEYS.API_TOKEN) ?? '',
    deviceName: localStorage.getItem(STORAGE_KEYS.DEVICE_NAME) ?? 'mikes-kali',
  };
}

export function saveSettings(state: SettingsState): void {
  localStorage.setItem(STORAGE_KEYS.BASE_URL, state.baseUrl.trim());
  localStorage.setItem(STORAGE_KEYS.API_TOKEN, state.apiToken.trim());
  localStorage.setItem(STORAGE_KEYS.DEVICE_NAME, state.deviceName.trim() || 'mikes-kali');

  // Rebuild the API client with the new credentials
  if (state.baseUrl.trim() && state.apiToken.trim()) {
    currentClient = createApiClient(state.baseUrl.trim(), state.apiToken.trim());
  }
}

export function hasStoredSettings(): boolean {
  return !!(localStorage.getItem(STORAGE_KEYS.BASE_URL) && localStorage.getItem(STORAGE_KEYS.API_TOKEN));
}

/* ---------- Client ---------- */

/** Returns the current API client, or builds one from stored settings if none exists. */
export function getClient(): ApiClient | null {
  if (currentClient) return currentClient;

  const settings = loadSettings();
  if (settings.baseUrl && settings.apiToken) {
    currentClient = createApiClient(settings.baseUrl, settings.apiToken);
    return currentClient;
  }

  return null;
}

/** Initialize the API client from stored settings. Call on app start. */
export function initializeClient(): boolean {
  const settings = loadSettings();
  if (settings.baseUrl && settings.apiToken) {
    currentClient = createApiClient(settings.baseUrl, settings.apiToken);
    return true;
  }
  return false;
}

/* ---------- Chat / Stream ---------- */

/**
 * Send a message to the assistant and return the SSE generator for streaming responses.
 * Returns null if no client is configured.
 */
export function sendChatMessage(
  message: string,
  sessionId: string,
  signal?: AbortSignal,
): AsyncGenerator<StreamChunk> | null {
  const client = getClient();
  if (!client) return null;
  return streamChat(client, message, sessionId, signal);
}

/* ---------- Connection Test ---------- */

export interface ConnectionTestSuccess {
  ok: true;
  data: { status: string; uptime_seconds?: number };
}

export interface ConnectionTestFailure {
  ok: false;
  error: string;
}

export type ConnectionTestResult = ConnectionTestSuccess | ConnectionTestFailure;

/**
 * Tests the connection by making a health check call.
 * Does NOT save the settings — that's the caller's responsibility on success.
 */
export async function testConnection(
  baseUrl: string,
  apiToken: string,
  signal?: AbortSignal,
): Promise<ConnectionTestResult> {
  try {
    const client = createApiClient(baseUrl, apiToken);
    const health = await healthCheck(client, signal);

    if (health.status === 'ok') {
      return { ok: true, data: health };
    }

    return { ok: false, error: `Unexpected status: ${health.status}` };
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, error: 'Request timed out' };
    }
    if (err instanceof TypeError) {
      return {
        ok: false,
        error:
          'CORS blocked — the relay server must accept cross-origin requests.\n' +
          'Fix: add these response headers to the server:\n' +
          '  Access-Control-Allow-Origin: *\n' +
          '  Access-Control-Allow-Headers: x-secret\n' +
          '  Access-Control-Allow-Methods: GET, POST, OPTIONS',
      };
    }
    const message = err instanceof Error ? err.message : 'Unknown error';
    return { ok: false, error: message };
  }
}