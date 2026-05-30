/**
 * Upload Service - Individual upload functions for Model, Packshot, Allegro to IdoSell
 * Each function uploads a specific image type without deleting existing images
 *
 * Uses /api/mockup/queue-upload endpoint with X-Mockup-Api-Key auth
 */

const API_BASE = '/api/mockup';

function getApiKey(): string {
  return localStorage.getItem('mockup_api_key') || 'rf_mockup_361a27352e8e4e109af5f93c';
}

// Image type IDs (same as FindProductImages)
const IMAGE_TYPE = {
  PACKSHOT: 1,  // Packshot/Gallery
  MODEL: 2,     // Model/Main
  AUCTION: 4,   // Allegro/Auction
  GROUP: 5,     // Group
  ICON: 6,      // Icon/Shop
};

export interface UploadResult {
  success: boolean;
  uploaded: number;
  r2_uploaded?: number;
  message?: string;
  error?: string;
}

export interface QualityMetadata {
  log_id?: number;
  score?: number;
  recommendation?: 'keep' | 'regenerate';
  gemma_score?: number;
  gemma_recommendation?: 'keep' | 'regenerate';
}

export interface HatGalleryUploadResult {
  success: boolean;
  product_id?: number;
  code?: string;
  r2?: {
    model?: string;
    vertical_allegro?: string;
    square_allegro?: string;
    asset_ids?: Record<string, number | null>;
  };
  old_gallery_count_kept?: number;
  final_gallery_count?: number;
  final_gallery_urls?: string[];
  verified?: any;
  message?: string;
  error?: string;
}

/**
 * Helper: Get file extension from blob mimeType
 */
function getExtensionFromMimeType(mimeType: string): string {
  const mimeToExt: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/webp': 'webp',
    'image/gif': 'gif',
  };
  return mimeToExt[mimeType] || 'png';
}

/**
 * Helper: Convert blob URL to File object with correct extension
 */
async function blobUrlToFile(blobUrl: string, filename: string): Promise<File> {
  const response = await fetch(blobUrl);
  const blob = await response.blob();
  const ext = getExtensionFromMimeType(blob.type);
  const finalFilename = filename.replace(/\.[^.]+$/, '') + '.' + ext;
  return new File([blob], finalFilename, { type: blob.type });
}

/**
 * Upload images via /api/mockup/queue-upload endpoint
 * Uses X-Mockup-Api-Key auth (no Laravel session needed)
 * Backend saves files and dispatches UploadMockupImageToIaiJob
 */
async function uploadToMockupEndpoint(
  productId: number,
  blobUrls: string[],
  typeId: number,
  onProgress?: (step: string, detail: string) => void,
  removeBackground = false,
  patchAllegro = false,
  qualityMetadata: QualityMetadata[] = []
): Promise<UploadResult> {
  try {
    if (!blobUrls || blobUrls.length === 0) {
      console.error('[Upload] No images provided');
      return { success: false, uploaded: 0, error: 'No images provided' };
    }

    const typeLabelMap: Record<number, string> = { 1: 'packshot', 2: 'model', 4: 'allegro', 5: 'group', 6: 'icon' };
    const typeLabel = typeLabelMap[typeId] ?? 'model';

    console.log(`[Upload] Starting ${typeLabel} upload: ${blobUrls.length} images, product ${productId}`);
    console.log('[Upload] URLs:', blobUrls.map(u => u.substring(0, 60)));

    const formData = new FormData();

    for (let i = 0; i < blobUrls.length; i++) {
      onProgress?.('uploading', `Processing image ${i + 1}/${blobUrls.length}...`);

      const filename = `${productId}_${typeLabel}_${i + 1}`;
      const file = await blobUrlToFile(blobUrls[i], filename);
      console.log(`[Upload] File ${i + 1}: ${file.name}, size=${file.size}, type=${file.type}`);

      if (file.size === 0) {
        console.error(`[Upload] File ${i + 1} is empty! Blob URL may have been revoked.`);
        return { success: false, uploaded: 0, error: `Image ${i + 1} is empty (blob URL may be expired). Try downloading and re-uploading.` };
      }

      formData.append('files[]', file);
      formData.append('types[]', typeLabel);
      formData.append('type_ids[]', String(typeId));
      if (qualityMetadata[i]) {
        formData.append('quality_metadata[]', JSON.stringify(qualityMetadata[i]));
      }
    }

    formData.append('product_id', String(productId));
    formData.append('photographer_id', '375'); // Masood
    formData.append('remove_background', removeBackground ? 'true' : 'false');
    formData.append('patch_allegro', patchAllegro ? '1' : '0');
    if (qualityMetadata.length > 0) {
      formData.append('enforce_quality_gate', '1');
    }

    onProgress?.('uploading', 'Uploading to IdoSell...');

    console.log(`[Upload] POST ${API_BASE}/queue-upload`);
    const response = await fetch(`${API_BASE}/queue-upload`, {
      method: 'POST',
      headers: {
        'X-Mockup-Api-Key': getApiKey(),
      },
      body: formData,
    });

    console.log(`[Upload] Response status: ${response.status}`);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errMsg = errorData.message || `Upload failed: ${response.status}`;
      console.error('[Upload] Server error:', errMsg);
      throw new Error(errMsg);
    }

    const data = await response.json();
    console.log('[Upload] Success:', data);

    onProgress?.('complete', 'Queued for IdoSell upload.');

    return {
      success: data.success,
      uploaded: data.queued || blobUrls.length,
      r2_uploaded: data.r2_uploaded ?? 0,
      message: data.message || `Queued ${blobUrls.length} image(s) for IdoSell upload`
    };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('[Upload] Error:', errorMessage);
    return { success: false, uploaded: 0, error: errorMessage };
  }
}

/**
 * Upload raw File[] (from drag-and-drop input) to IdoSell as a given image type.
 * Bypasses blob URL fetch — sends the real File objects straight to the backend.
 */
export async function uploadSourceFilesToIai(
  productId: number,
  files: File[],
  typeId: number,
  onProgress?: (step: string, detail: string) => void,
  patchAllegro = false
): Promise<UploadResult> {
  try {
    if (!files || files.length === 0) {
      return { success: false, uploaded: 0, error: 'No images provided' };
    }
    const typeLabelMap: Record<number, string> = { 1: 'packshot', 2: 'model', 4: 'allegro', 5: 'group', 6: 'icon' };
    const typeLabel = typeLabelMap[typeId] ?? 'packshot';

    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      onProgress?.('uploading', `Preparing ${i + 1}/${files.length}…`);
      const original = files[i];
      const ext = getExtensionFromMimeType(original.type);
      const baseName = original.name.replace(/\.[^.]+$/, '') || `${productId}_${typeLabel}_${i + 1}`;
      const finalName = `${baseName}.${ext}`;
      const renamed = new File([original], finalName, { type: original.type });
      formData.append('files[]', renamed);
      formData.append('types[]', typeLabel);
      formData.append('type_ids[]', String(typeId));
    }
    formData.append('product_id', String(productId));
    formData.append('photographer_id', '375');
    formData.append('remove_background', 'false');
    formData.append('patch_allegro', patchAllegro ? '1' : '0');

    onProgress?.('uploading', 'Uploading to IdoSell…');
    const response = await fetch(`${API_BASE}/queue-upload`, {
      method: 'POST',
      headers: { 'X-Mockup-Api-Key': getApiKey() },
      body: formData,
    });
    if (!response.ok) {
      const txt = await response.text().catch(() => '');
      return { success: false, uploaded: 0, error: `HTTP ${response.status}: ${txt.substring(0, 200)}` };
    }
    const data = await response.json();
    onProgress?.('complete', 'Queued for IdoSell upload.');
    return {
      success: data.success,
      uploaded: data.queued || files.length,
      r2_uploaded: data.r2_uploaded ?? 0,
      message: data.message,
    };
  } catch (e) {
    return { success: false, uploaded: 0, error: e instanceof Error ? e.message : String(e) };
  }
}

/**
 * Upload Model images to IdoSell (type 2 - main images)
 * Uses /pictures endpoint for 100% compatibility with FindProductImages
 */
export async function uploadModelToIai(
  productId: number,
  imageUrls: string[],
  onProgress?: (step: string, detail: string) => void,
  patchAllegro = false,
  qualityMetadata: QualityMetadata[] = []
): Promise<UploadResult> {
  return uploadToMockupEndpoint(productId, imageUrls, IMAGE_TYPE.MODEL, onProgress, false, patchAllegro, qualityMetadata);
}

/**
 * Upload Packshot images to IdoSell (type 1 - gallery images)
 * Uses /pictures endpoint for 100% compatibility with FindProductImages
 */
export async function uploadPackshotToIai(
  productId: number,
  imageUrls: string[],
  onProgress?: (step: string, detail: string) => void,
  patchAllegro = false,
  qualityMetadata: QualityMetadata[] = []
): Promise<UploadResult> {
  return uploadToMockupEndpoint(productId, imageUrls, IMAGE_TYPE.PACKSHOT, onProgress, false, patchAllegro, qualityMetadata);
}

/**
 * Upload Allegro image to IdoSell (type 4 - auction)
 * Pass removeBackground=true to trigger PhotoRoom background removal (matches studio flow)
 */
export async function uploadAllegroToIai(
  productId: number,
  imageUrl: string,
  onProgress?: (step: string, detail: string) => void,
  removeBackground = false,
  patchAllegro = false,
  qualityMetadata?: QualityMetadata
): Promise<UploadResult> {
  return uploadToMockupEndpoint(productId, [imageUrl], IMAGE_TYPE.AUCTION, onProgress, removeBackground, patchAllegro, qualityMetadata ? [qualityMetadata] : []);
}

/**
 * Upload Group image to IdoSell (type 5 - group)
 */
export async function uploadGroupToIai(
  productId: number,
  imageUrl: string,
  onProgress?: (step: string, detail: string) => void,
  patchAllegro = false
): Promise<UploadResult> {
  return uploadToMockupEndpoint(productId, [imageUrl], IMAGE_TYPE.GROUP, onProgress, false, patchAllegro);
}

/**
 * REPLACE mode — delete existing IdoSell images of given type(s), then upload new ones.
 * Backend: POST /api/mockup/replace-images
 *
 * @param productId   IdoSell product id
 * @param imageGroups Array of { typeId, urls } — each group is one type (Packshot/Model/Allegro)
 */
export interface ReplaceGroup {
  typeId: number; // 1=packshot, 2=model, 4=auction, 5=group, 6=icon
  typeLabel: string; // 'packshot' | 'model' | 'allegro' | 'group' | 'icon'
  urls: string[];
}

export interface ReplaceResult {
  success: boolean;
  deleted_count: number;
  queued_count: number;
  r2_uploaded?: number;
  error?: string;
}

export async function replaceImagesOnIai(
  productId: number,
  imageGroups: ReplaceGroup[],
  patchAllegro = false
): Promise<ReplaceResult> {
  try {
    const formData = new FormData();
    let fileIdx = 0;
    const allTypeIds = new Set<number>();
    for (const grp of imageGroups) {
      allTypeIds.add(grp.typeId);
      for (let i = 0; i < grp.urls.length; i++) {
        const filename = `${productId}_${grp.typeLabel}_${fileIdx + 1}`;
        const file = await blobUrlToFile(grp.urls[i], filename);
        if (file.size === 0) {
          return { success: false, deleted_count: 0, queued_count: 0, error: `Empty blob for ${grp.typeLabel} #${i + 1}` };
        }
        formData.append('files[]', file);
        formData.append('types[]', grp.typeLabel);
        formData.append('type_ids[]', String(grp.typeId));
        fileIdx++;
      }
    }
    formData.append('product_id', String(productId));
    formData.append('delete_type_ids', Array.from(allTypeIds).join(','));
    formData.append('patch_allegro', patchAllegro ? '1' : '0');

    const resp = await fetch(`${API_BASE}/replace-images`, {
      method: 'POST',
      headers: { 'X-Mockup-Api-Key': getApiKey() },
      body: formData,
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      return { success: false, deleted_count: 0, queued_count: 0, error: `HTTP ${resp.status}: ${txt.substring(0, 200)}` };
    }
    const data = await resp.json();
    return {
      success: data.success,
      deleted_count: data.deleted_count ?? 0,
      queued_count: data.queued_count ?? 0,
      r2_uploaded: data.r2_uploaded ?? 0,
      error: data.message,
    };
  } catch (e) {
    return { success: false, deleted_count: 0, queued_count: 0, error: String(e) };
  }
}

/**
 * Upload Icon image to IdoSell (type 6 - shop icon)
 */
export async function uploadIconToIai(
  productId: number,
  imageUrl: string,
  onProgress?: (step: string, detail: string) => void
): Promise<UploadResult> {
  return uploadToMockupEndpoint(productId, [imageUrl], IMAGE_TYPE.ICON, onProgress);
}

export type UploadPipelinePhase =
  | 'idle'
  | 'preparing'      // FE: blob → File conversion
  | 'uploading'      // FE: POST in-flight, waiting for first server progress
  | 'validate'
  | 'fetch_product'
  | 'r2_archive'
  | 'build_gallery'
  | 'soap_push'
  | 'media_sync'
  | 'verify'
  | 'allegro_patch'
  | 'done'
  | 'error';

export interface AllegroPatchResult {
  success: boolean;
  message?: string;
  total?: number;
  updated?: number;
  skipped?: number;
  failed?: number;
  cdn_urls?: string[];
  offers?: Array<{ offer_id: string; status: 'updated' | 'skipped' | 'failed'; [k: string]: any }>;
  skipped_reason?: string;
  exception?: boolean;
}

export interface UploadPipelineState {
  phase: UploadPipelinePhase;
  detail: string;
  progress: number; // 0..1
  updated_at?: number;
  started_at?: number;
  total_files?: number;
  elapsed?: number;
  r2_errors?: any[];
  soap_errors?: any[];
  exception?: string;
}

/** Poll progress endpoint until phase becomes done/error or abort signal fires. */
export async function pollUploadProgress(
  id: string,
  onUpdate: (state: UploadPipelineState) => void,
  signal: AbortSignal,
  intervalMs = 700
): Promise<void> {
  while (!signal.aborted) {
    try {
      const resp = await fetch(`${API_BASE}/upload-progress/${encodeURIComponent(id)}`, {
        method: 'GET',
        headers: { 'X-Mockup-Api-Key': getApiKey() },
        signal,
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data.exists && data.state) {
          onUpdate(data.state);
          if (data.state.phase === 'done' || data.state.phase === 'error') return;
        }
      }
    } catch (e) {
      if ((e as any)?.name === 'AbortError') return;
      // transient — keep polling
    }
    await new Promise(r => setTimeout(r, intervalMs));
  }
}

export interface UploadAllOrderedResult {
  success: boolean;
  product_id?: number;
  code?: string;
  elapsed_seconds?: number;
  resize?: { max_dimension: number; jpeg_quality: number };
  r2?: {
    model_urls?: string[];
    packshot_urls?: string[];
    allegro_vertical_url?: string;
    allegro_square_url?: string;
    errors?: any[];
  };
  icons?: { list_icon?: string; group_icon?: string; auction_icon?: string };
  soap_duplicates?: number;
  soap_errors?: any[];
  old_gallery_count_kept?: number;
  final_gallery_count?: number;
  final_gallery_urls?: string[];
  marketplace_sync_note?: string;
  allegro_patch?: AllegroPatchResult | null;
  message?: string;
  error?: string;
}

/**
 * Atomic ordered gallery upload to IdoSell.
 * Gallery priority: [models..., packshots..., allegro] then old gallery preserved.
 * Icon slots: list+group = first model (fallback packshot→allegro), auction = square if provided, otherwise allegro.
 * Server resizes every image to max 1600px long-side @ JPEG q88 before pushing.
 */
export async function uploadAllOrderedGalleryToIai(args: {
  productId: number;
  modelBlobUrls: string[];
  packshotBlobUrls: string[];
  modelQualityMetadata?: QualityMetadata[];
  packshotQualityMetadata?: QualityMetadata[];
  packshotSourceFiles?: File[]; // direct File[] (avoid blob-URL roundtrip when source images used)
  allegroVerticalBlobUrl?: string | null;
  allegroSquareBlobUrl?: string | null;
  allegroVerticalQualityMetadata?: QualityMetadata | null;
  allegroSquareQualityMetadata?: QualityMetadata | null;
  dropGeneratedOld?: boolean;
  maxDimension?: number;
  jpegQuality?: number;
  progressId?: string;
  patchAllegro?: boolean;
}): Promise<UploadAllOrderedResult> {
  try {
    const fd = new FormData();
    fd.append('product_id', String(args.productId));
    fd.append('drop_generated_old', args.dropGeneratedOld === false ? '0' : '1');
    if (args.maxDimension) fd.append('max_dimension', String(args.maxDimension));
    if (args.jpegQuality) fd.append('jpeg_quality', String(args.jpegQuality));
    if (args.progressId) fd.append('progress_id', args.progressId);
    fd.append('patch_allegro', args.patchAllegro ? '1' : '0');
    const hasQualityMetadata =
      (args.modelQualityMetadata?.length ?? 0) > 0 ||
      (args.packshotQualityMetadata?.length ?? 0) > 0 ||
      !!args.allegroVerticalQualityMetadata ||
      !!args.allegroSquareQualityMetadata;
    if (hasQualityMetadata) fd.append('enforce_quality_gate', '1');

    for (let i = 0; i < args.modelBlobUrls.length; i++) {
      const f = await blobUrlToFile(args.modelBlobUrls[i], `${args.productId}_model_${i + 1}`);
      if (f.size === 0) return { success: false, error: `Empty model #${i + 1}` };
      fd.append('model_files[]', f);
      if (args.modelQualityMetadata?.[i]) {
        fd.append('model_quality_metadata[]', JSON.stringify(args.modelQualityMetadata[i]));
      }
    }
    for (let i = 0; i < args.packshotBlobUrls.length; i++) {
      const f = await blobUrlToFile(args.packshotBlobUrls[i], `${args.productId}_packshot_${i + 1}`);
      if (f.size === 0) return { success: false, error: `Empty packshot #${i + 1}` };
      fd.append('packshot_files[]', f);
      if (args.packshotQualityMetadata?.[i]) {
        fd.append('packshot_quality_metadata[]', JSON.stringify(args.packshotQualityMetadata[i]));
      }
    }
    // Source-file packshots (no blob roundtrip)
    if (args.packshotSourceFiles && args.packshotSourceFiles.length > 0) {
      const ext = (file: File) => {
        const mime = file.type;
        const map: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/webp': 'webp' };
        return map[mime] || 'jpg';
      };
      args.packshotSourceFiles.forEach((src, i) => {
        const base = src.name.replace(/\.[^.]+$/, '') || `${args.productId}_packshot_src_${i + 1}`;
        const renamed = new File([src], `${base}.${ext(src)}`, { type: src.type });
        fd.append('packshot_files[]', renamed);
      });
    }
    if (args.allegroVerticalBlobUrl) {
      const f = await blobUrlToFile(args.allegroVerticalBlobUrl, `${args.productId}_allegro_vertical`);
      if (f.size === 0) return { success: false, error: 'Empty allegro vertical' };
      fd.append('allegro_vertical_file', f);
      if (args.allegroVerticalQualityMetadata) {
        fd.append('allegro_vertical_quality_metadata[]', JSON.stringify(args.allegroVerticalQualityMetadata));
      }
    }
    if (args.allegroSquareBlobUrl) {
      const f = await blobUrlToFile(args.allegroSquareBlobUrl, `${args.productId}_allegro_square`);
      if (f.size === 0) return { success: false, error: 'Empty allegro square' };
      fd.append('allegro_square_file', f);
      if (args.allegroSquareQualityMetadata) {
        fd.append('allegro_square_quality_metadata[]', JSON.stringify(args.allegroSquareQualityMetadata));
      }
    }

    const resp = await fetch(`${API_BASE}/upload-all-ordered`, {
      method: 'POST',
      headers: { 'X-Mockup-Api-Key': getApiKey() },
      body: fd,
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      return { success: false, error: `HTTP ${resp.status}: ${txt.substring(0, 300)}` };
    }
    return await resp.json();
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/**
 * Upload raw File[] (from drag-and-drop input) to IdoSell as a given image type.
 * (existing function continues below)
 */

export async function uploadHatGalleryToIai(
  productId: number,
  modelUrl: string,
  verticalAllegroUrl: string,
  squareAllegroUrl: string,
  onProgress?: (step: string, detail: string) => void,
  patchAllegro = false
): Promise<HatGalleryUploadResult> {
  try {
    onProgress?.('uploading', 'Preparing hat workflow files...');
    const [modelFile, verticalFile, squareFile] = await Promise.all([
      blobUrlToFile(modelUrl, `${productId}_hat_model_896x1200`),
      blobUrlToFile(verticalAllegroUrl, `${productId}_hat_allegro_896x1200`),
      blobUrlToFile(squareAllegroUrl, `${productId}_hat_allegro_1024x1024`),
    ]);

    const formData = new FormData();
    formData.append('product_id', String(productId));
    formData.append('model_file', modelFile);
    formData.append('vertical_allegro_file', verticalFile);
    formData.append('square_allegro_file', squareFile);
    formData.append('drop_generated_old', 'true');
    formData.append('patch_allegro', patchAllegro ? '1' : '0');

    onProgress?.('uploading', 'Uploading hat workflow to R2 + IdoSell full gallery...');
    const resp = await fetch(`${API_BASE}/hat-gallery-upload`, {
      method: 'POST',
      headers: { 'X-Mockup-Api-Key': getApiKey() },
      body: formData,
    });

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.success) {
      return {
        success: false,
        error: data.message || `HTTP ${resp.status}`,
        message: data.message,
      };
    }

    onProgress?.('complete', 'Hat gallery uploaded and verified.');
    return data;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return { success: false, error: errorMessage };
  }
}

// ============================================
// LEGACY FUNCTIONS (kept for backward compatibility)
// ============================================

/**
 * Helper: Convert blob URL to GCS URL (LEGACY)
 * If URL is not a blob, returns it as-is
 */
async function uploadBlobToGCS(blobUrl: string): Promise<string> {
  // If not a blob URL, return as-is
  if (!blobUrl.startsWith('blob:')) {
    return blobUrl;
  }

  try {
    // Fetch blob data
    const response = await fetch(blobUrl);
    const blob = await response.blob();

    // Get correct extension from blob mimeType
    const ext = getExtensionFromMimeType(blob.type);

    // Create form data with correct extension
    const formData = new FormData();
    formData.append('file', blob, `upload_${Date.now()}.${ext}`);
    formData.append('folder', 'mockup_uploads');

    // Upload to GCS
    const result = await fetch(`${API_BASE}/upload-to-gcs`, {
      method: 'POST',
      headers: { 'X-Mockup-Api-Key': getApiKey() },
      body: formData
    });

    if (!result.ok) {
      throw new Error(`GCS upload failed: ${result.status}`);
    }

    const data = await result.json();

    if (!data.success || !data.url) {
      throw new Error(data.message || 'GCS upload failed');
    }

    return data.url;
  } catch (error) {
    console.error('uploadBlobToGCS error:', error);
    throw error;
  }
}

/**
 * LEGACY: Upload Model images via GCS (old method)
 */
export async function uploadModelToIaiViaGCS(
  productId: number,
  imageUrls: string[],
  onProgress?: (step: string, detail: string) => void
): Promise<UploadResult> {
  try {
    if (!imageUrls || imageUrls.length === 0) {
      return { success: false, uploaded: 0, error: 'No images provided' };
    }

    onProgress?.('preparing', 'Converting images to GCS URLs...');

    // Convert all blob URLs to GCS URLs
    const gcsUrls: string[] = [];
    for (let i = 0; i < imageUrls.length; i++) {
      onProgress?.('uploading', `Processing image ${i + 1}/${imageUrls.length}...`);
      const gcsUrl = await uploadBlobToGCS(imageUrls[i]);
      gcsUrls.push(gcsUrl);
    }

    onProgress?.('uploading', 'Uploading to IdoSell...');

    // Call API
    const response = await fetch(`${API_BASE}/upload-model`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        product_id: productId,
        images: gcsUrls
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || `API error: ${response.status}`);
    }

    onProgress?.('complete', 'Model images uploaded!');

    return {
      success: data.success,
      uploaded: data.uploaded || 0,
      message: data.message
    };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('uploadModelToIaiViaGCS error:', errorMessage);
    return { success: false, uploaded: 0, error: errorMessage };
  }
}

// ============================================================================
// Allegro live offer main-image replacement
// ============================================================================

export interface AllegroOfferPreview {
  offer_id: string;
  name: string;
  main_image_url: string | null;
  image_count: number;
}

export interface AllegroOffersListResult {
  success: boolean;
  product_id: number;
  offers: AllegroOfferPreview[];
  count: number;
  message?: string;
}

export interface AllegroReplaceResult {
  success: boolean;
  product_id?: number;
  total?: number;
  updated?: number;
  failed?: number;
  allegro_cdn_url?: string;
  offers?: Array<{ offer_id: string; status: 'updated' | 'skipped' | 'failed'; reason?: string; errors?: any[] }>;
  message?: string;
}

/**
 * List ACTIVE Allegro offers for a product with current main image preview.
 * Used to show a confirm dialog before patching live offers.
 */
export async function listAllegroOffersForProduct(productId: string | number): Promise<AllegroOffersListResult> {
  try {
    const r = await fetch(`${API_BASE}/allegro-offers-for-product?product_id=${encodeURIComponent(String(productId))}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json', 'X-Mockup-Api-Key': getApiKey() },
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      return { success: false, product_id: Number(productId), offers: [], count: 0, message: data.message || `HTTP ${r.status}` };
    }
    return data as AllegroOffersListResult;
  } catch (err) {
    return { success: false, product_id: Number(productId), offers: [], count: 0, message: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Replace main image (images[0]) on all ACTIVE Allegro offers for a product.
 * Uploads the blob to GCS, then backend pushes to Allegro CDN + PATCHes each offer.
 */
export async function replaceAllegroMainImage(productId: string | number, imageBlobUrl: string): Promise<AllegroReplaceResult> {
  try {
    const resp = await fetch(imageBlobUrl);
    if (!resp.ok) {
      return { success: false, message: `Failed to read image: HTTP ${resp.status}` };
    }
    const blob = await resp.blob();
    const ext = blob.type.includes('png') ? 'png' : blob.type.includes('webp') ? 'webp' : 'jpg';
    const file = new File([blob], `${productId}_allegro_main.${ext}`, { type: blob.type || 'image/jpeg' });

    const fd = new FormData();
    fd.append('product_id', String(productId));
    fd.append('file', file);

    const r = await fetch(`${API_BASE}/replace-allegro-main-image`, {
      method: 'POST',
      headers: { 'X-Mockup-Api-Key': getApiKey() },
      body: fd,
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      return { success: false, message: data.message || `HTTP ${r.status}`, ...(data || {}) };
    }
    return data as AllegroReplaceResult;
  } catch (err) {
    return { success: false, message: err instanceof Error ? err.message : String(err) };
  }
}
