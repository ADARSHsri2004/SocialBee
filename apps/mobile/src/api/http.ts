import * as SecureStore from 'expo-secure-store';
import type { AuthTokens } from '@socialbee/shared';

// Dev default is localhost: run `adb reverse tcp:3000 tcp:3000 && adb reverse tcp:9000 tcp:9000` for an emulator or USB phone.
// (10.0.2.2 is unreliable behind a VPN.) Set EXPO_PUBLIC_API_URL for a deployed API.
export const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/v1';
const TIMEOUT_MS = 15_000;
const timed = (url: string, init: RequestInit) => {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), TIMEOUT_MS);
  return fetch(url, { ...init, signal: c.signal }).finally(() => clearTimeout(t));
};
const KEY = 'sb.tokens';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

let tokens: AuthTokens | null = null;
let onAuthLost: () => void = () => {};
export const setAuthLostHandler = (fn: () => void) => {
  onAuthLost = fn;
};
export const hasTokens = () => !!tokens;

export async function loadTokens() {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    tokens = raw ? JSON.parse(raw) : null;
  } catch {
    tokens = null;
  }
  return tokens;
}
export async function saveTokens(t: AuthTokens | null) {
  tokens = t;
  try {
    if (t) await SecureStore.setItemAsync(KEY, JSON.stringify(t));
    else await SecureStore.deleteItemAsync(KEY);
  } catch {
    /* keep the in-memory copy */
  }
}
export const currentRefreshToken = () => tokens?.refreshToken;

const messageOf = (body: unknown, status: number) => {
  const m = (body as { message?: unknown })?.message;
  if (typeof m === 'string' && m) return m;
  return status === 429
    ? 'Too many tries. Wait a minute and try again.'
    : status >= 500
      ? 'Something went wrong on our side. Try again.'
      : 'Something went wrong. Try again.';
};

// One refresh at a time: parallel 401s share a single rotation, otherwise the second would replay a used token and end the session.
let refreshing: Promise<boolean> | null = null;
function refresh() {
  refreshing ??= (async () => {
    if (!tokens) return false;
    try {
      const res = await timed(`${BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ refreshToken: tokens.refreshToken }),
      });
      if (res.ok) {
        await saveTokens(await res.json());
        return true;
      }
      if (res.status === 401) {
        await saveTokens(null);
        onAuthLost();
      }
      return false;
    } catch {
      return false;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

export async function http<T>(method: string, path: string, body?: unknown, opts: { auth?: boolean } = {}): Promise<T> {
  const send = () =>
    timed(`${BASE_URL}${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(opts.auth !== false && tokens ? { authorization: `Bearer ${tokens.accessToken}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  let res: Response;
  try {
    res = await send();
  } catch {
    throw new ApiError(0, 'Can’t reach SocialBee. Check your connection and try again.');
  }
  if (res.status === 401 && opts.auth !== false && tokens && (await refresh())) res = await send();
  const text = await res.text();
  const data = text ? JSON.parse(text) : undefined;
  if (!res.ok) throw new ApiError(res.status, messageOf(data, res.status));
  return data as T;
}
