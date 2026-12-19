import { ApiError } from './api';
import { toQuery } from './listParams';

const today = () => new Date().toISOString().slice(0, 10);

/** Saves an admin API file under this name. Same-origin path: src/proxy.ts forwards it to the backend
 *  with the session cookie (like every other call in src/lib/api.ts), so no backend URL lives in the browser. */
export async function downloadFile(path: string, filename: string) {
  let res: Response;
  try {
    res = await fetch(`/api/v1/admin${path}`, { credentials: 'same-origin' });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your internet and try again.');
  }
  if (!res.ok) {
    if (res.status === 401) window.dispatchEvent(new Event('auth:expired'));
    const body = await res.json().catch(() => null);
    const e = body?.error;
    throw new ApiError(
      res.status,
      e?.code ?? 'DOWNLOAD_FAILED',
      e?.message ?? `Download failed (${res.status})`,
      [],
      body?.requestId,
    );
  }
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  // give the browser a moment to start the download before the URL goes away
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const downloadLeads = (filters: Record<string, unknown>, type: 'csv' | 'xlsx' = 'csv') =>
  downloadFile(`/leads/export.${type}${toQuery(filters)}`, `leads-${today()}.${type}`);

export const downloadApplications = (filters: Record<string, unknown>, type: 'csv' | 'xlsx') =>
  downloadFile(`/careers/applications/export.${type}${toQuery(filters)}`, `applications-${today()}.${type}`);
