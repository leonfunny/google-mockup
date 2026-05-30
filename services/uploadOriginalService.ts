/**
 * Upload original (raw input) images to Cloudflare R2 + media_assets table.
 * Single endpoint — POST 1 file at a time so UI can show per-file progress.
 */

const API_BASE = '/api/mockup';

function getApiKey(): string {
  return localStorage.getItem('mockup_api_key') || 'rf_mockup_361a27352e8e4e109af5f93c';
}

export interface UploadOriginalResult {
  ok: boolean;
  index: number;
  filename: string;
  r2_url?: string;
  asset_id?: number;
  asset_role?: string;
  error?: string;
}

export interface UploadOriginalResponse {
  success: boolean;
  uploaded: number;
  total: number;
  results: UploadOriginalResult[];
}

/**
 * Upload a SINGLE file to R2 + media_assets. Call N times for per-file progress.
 */
export const uploadOneOriginalToR2 = async (
  file: File,
  productId: number | string | null,
  assetRole: string = 'other',
  description?: string,
  archiveKind: 'original' | 'generated' = 'original'
): Promise<UploadOriginalResult> => {
  const fd = new FormData();
  fd.append('files[]', file, file.name);
  if (productId) fd.append('product_id', String(productId));
  fd.append('asset_role', assetRole);
  fd.append('archive_kind', archiveKind);
  if (description) fd.append('description', description);

  const resp = await fetch(`${API_BASE}/upload-original`, {
    method: 'POST',
    headers: { 'X-Mockup-Api-Key': getApiKey() },
    body: fd,
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    return { ok: false, index: 0, filename: file.name, error: `HTTP ${resp.status}: ${text.substring(0, 200)}` };
  }

  const data: UploadOriginalResponse = await resp.json();
  return data.results[0] ?? { ok: false, index: 0, filename: file.name, error: 'No result returned' };
};
