const API_URL = import.meta.env.VITE_API_URL ?? '';

export async function api<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_URL}/api${path}`, { ...options, headers });
  const body = await response.json().catch(() => null) as
    | { message?: string | string[] }
    | null;
  if (!response.ok) {
    const message = body && 'message' in body ? body.message : undefined;
    throw new Error(Array.isArray(message) ? message.join(' ') : message ?? `Falha na requisição (${response.status}).`);
  }
  return body as T;
}

export function postJson(body: unknown): RequestInit {
  return { method: 'POST', body: JSON.stringify(body) };
}

export function putJson(body: unknown): RequestInit {
  return { method: 'PUT', body: JSON.stringify(body) };
}
