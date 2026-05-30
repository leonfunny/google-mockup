/**
 * Evaluate Service - Auto-score AI generated images using Gemini Vision
 * Calls /api/mockup/evaluate to get quality score (1-10)
 */

const API_BASE = '/api/mockup';

export interface EvaluationResult {
  score: number;
  is_physically_correct: boolean;
  has_text_hallucination?: boolean;
  hallucination_detail?: string;
  reason_vi: string;
  recommendation: 'keep' | 'regenerate';
  gemma_score?: number;
  gemma_recommendation?: 'keep' | 'regenerate';
  log_id?: number;
  auto_published?: boolean;
}

export interface EvaluationMetadata {
  productCategory?: string;
  promptUsed?: string;
  modelProfileId?: number | null;
  modelReferenceId?: number | null;
  modelCropPolicy?: string | null;
  productTypeHint?: string | null;
}

/**
 * Convert blob URL to base64 string (without data: prefix)
 */
async function blobUrlToBase64(blobUrl: string): Promise<string> {
  const response = await fetch(blobUrl);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      // Remove "data:image/png;base64," prefix
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Evaluate a single image
 */
export async function evaluateImage(
  imageUrl: string,
  productId?: number,
  flowType?: string,
  metadata: EvaluationMetadata = {}
): Promise<EvaluationResult> {
  try {
    const base64 = await blobUrlToBase64(imageUrl);
    const apiKey = localStorage.getItem('mockup_api_key') || 'rf_mockup_361a27352e8e4e109af5f93c';

    const response = await fetch(`${API_BASE}/evaluate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Mockup-Api-Key': apiKey,
      },
      body: JSON.stringify({
        base64,
        product_id: productId,
        flow_type: flowType,
        product_category: metadata.productCategory,
        prompt_used: metadata.promptUsed,
        model_profile_id: metadata.modelProfileId,
        model_reference_id: metadata.modelReferenceId,
        model_crop_policy: metadata.modelCropPolicy,
        product_type_hint: metadata.productTypeHint,
      }),
    });

    if (!response.ok) {
      throw new Error(`Evaluate API error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('evaluateImage error:', error);
    return {
      score: 0,
      is_physically_correct: false,
      reason_vi: 'Không thể đánh giá: ' + String(error),
      recommendation: 'regenerate',
    };
  }
}

/**
 * Evaluate multiple images in parallel (max 3 concurrent)
 */
export async function evaluateImages(
  images: { url: string; id: string; flowType: string }[],
  productId: number,
  onProgress?: (done: number, total: number) => void
): Promise<Map<string, EvaluationResult>> {
  const results = new Map<string, EvaluationResult>();
  const concurrency = 3;
  let done = 0;

  const chunks: typeof images[] = [];
  for (let i = 0; i < images.length; i += concurrency) {
    chunks.push(images.slice(i, i + concurrency));
  }

  for (const chunk of chunks) {
    const chunkResults = await Promise.all(
      chunk.map(async (img) => {
        const result = await evaluateImage(img.url, productId, img.flowType);
        done++;
        onProgress?.(done, images.length);
        return { id: img.id, result };
      })
    );

    for (const { id, result } of chunkResults) {
      results.set(id, result);
    }
  }

  return results;
}

/**
 * Get score color class
 */
export function getScoreColor(score: number): string {
  if (score >= 8) return 'bg-green-500';
  if (score >= 5) return 'bg-yellow-500';
  return 'bg-red-500';
}

/**
 * Get score text color
 */
export function getScoreTextColor(score: number): string {
  if (score >= 8) return 'text-green-400';
  if (score >= 5) return 'text-yellow-400';
  return 'text-red-400';
}
