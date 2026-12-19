export type FieldIssue = { path: string; message: string };
/**
 * A page of an admin list: nextCursor / prevCursor go back as ?cursor= for the page after or before
 * (null: there is none). Mappings with an entityType also sends counts.
 */
export type ListMeta = {
  limit: number;
  total: number;
  nextCursor: string | null;
  prevCursor: string | null;
  counts?: { featured: number; onHome: number };
};

// Same origin: src/proxy.ts forwards this path to the backend
const BASE = '/api/v1/admin';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details: FieldIssue[] = [],
    public requestId?: string,
  ) {
    super(message);
  }
}

async function request(path: string, init: RequestInit = {}) {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      credentials: 'same-origin', // exp_admin cookie goes with every call
      headers: {
        // a form with files: the browser writes its own Content-Type (with the boundary)
        ...(init.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your internet and try again.');
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    const e = body?.error ?? {
      code: `HTTP_${res.status}`,
      message: 'The server is not responding right now.',
    };
    // The login page handles its own 401. Anywhere else 401 means the session ended.
    if (res.status === 401 && path !== '/auth/login') window.dispatchEvent(new Event('auth:expired'));
    throw new ApiError(res.status, e.code, e.message, e.details ?? [], body?.requestId);
  }
  return body;
}

export const api = {
  get: async <T>(path: string) => (await request(path)).data as T,
  list: async <T>(path: string) => {
    const b = await request(path);
    return { data: b.data as T[], meta: b.meta as ListMeta };
  },
  post: async <T>(path: string, data?: unknown) =>
    (await request(path, { method: 'POST', body: data === undefined ? undefined : JSON.stringify(data) }))
      .data as T,
  postForm: async <T>(path: string, data: FormData) =>
    (await request(path, { method: 'POST', body: data })).data as T,
  put: async <T>(path: string, data: unknown) =>
    (await request(path, { method: 'PUT', body: JSON.stringify(data) })).data as T,
  patch: async <T>(path: string, data: unknown) =>
    (await request(path, { method: 'PATCH', body: JSON.stringify(data) })).data as T,
  del: async <T>(path: string) => (await request(path, { method: 'DELETE' })).data as T,
};
