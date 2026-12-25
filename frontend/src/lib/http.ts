const TOKEN_KEY = 'access_token';
const BASE = import.meta.env.VITE_API_BASE_URL || '/api/';

/** `status` is 0 when there was no answer at all. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }

  /** Nobody is behind the address: no answer, or a proxy saying the API is down. */
  get unreachable(): boolean {
    return this.status === 0 || (this.status >= 502 && this.status <= 504);
  }
}

export const token = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (value: string) => localStorage.setItem(TOKEN_KEY, value),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

let onExpired = () => {};
/** Called when the server rejects a token that was valid before. */
export function whenSessionExpires(action: () => void): void {
  onExpired = action;
}

export async function http<T>(method: string, path: string, body?: unknown): Promise<T> {
  const session = token.get();
  let response: Response;
  try {
    response = await fetch(BASE + path, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(session && { Authorization: `Bearer ${session}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new ApiError('The server is not answering. Try again in a moment.', 0);
  }

  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // a proxy error page, or index.html where the API should be
    throw new ApiError('The server gave an unexpected answer.', response.ok ? 502 : response.status);
  }
  if (response.ok) return data as T;

  if (response.status === 401 && session) onExpired();
  const message = (data as { message?: string | string[] } | null)?.message;
  throw new ApiError(
    (Array.isArray(message) ? message.join('. ') : message) || 'Something went wrong. Try again.',
    response.status,
  );
}
