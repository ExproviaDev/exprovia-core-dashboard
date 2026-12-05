import { ApiError } from './api';
import { toQuery } from './listParams';

/** Same-origin path: src/proxy.ts forwards it to the backend with the session cookie
 *  (like every other call in src/lib/api.ts), so no backend URL lives in the browser. */
export async function downloadLeads(filters: Record<string, unknown>, type: 'csv' | 'xlsx' = 'csv') {
  let res: Response;
  try {
    res = await fetch(`/api/v1/admin/leads/export.${type}${toQuery(filters)}`, {
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your internet and try again.');
  }
  if (!res.ok) {
    if (res.status === 401) window.dispatchEvent(new Event('auth:expired'));
    const e = (await res.json().catch(() => null))?.error;
    throw new ApiError(res.status, e?.code ?? 'EXPORT_FAILED', e?.message ?? `Export failed (${res.status})`);
  }
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement('a'), {
    href: url,
    download: `leads-${new Date().toISOString().slice(0, 10)}.${type}`,
  });
  document.body.append(a);
  a.click();
  a.remove();
  // give the browser a moment to start the download before the URL goes away
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
