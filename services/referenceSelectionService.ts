import { generateContentViaProxy, extractTextFromResponse } from './geminiProxyService';
import { buildInlineRefParts, parseGeminiJson } from './modelPictureService';

export interface ReferenceSelectionOptions {
  productId?: number | string;
  productName?: string;
  productType?: string;
  maxCount?: number;
  dimensions?: Array<{ width: number; height: number } | undefined>;
}

export interface ReferenceSelectionResult {
  selectedIndexes: number[];
  reason: string;
  source: 'ai' | 'fallback';
}

const DEFAULT_MAX_REFS = 2;

const uniqueValidIndexes = (indexes: unknown[], total: number, maxCount: number): number[] => {
  const out: number[] = [];
  for (const raw of indexes) {
    const n = typeof raw === 'number' ? raw : parseInt(String(raw), 10);
    if (!Number.isFinite(n)) continue;
    const idx = n >= 1 && n <= total ? n - 1 : n;
    if (idx < 0 || idx >= total) continue;
    if (out.includes(idx)) continue;
    out.push(idx);
    if (out.length >= maxCount) break;
  }
  return out;
};

export const fallbackReferenceIndexes = (files: File[], maxCount: number = DEFAULT_MAX_REFS): number[] => {
  return files.slice(0, Math.max(1, Math.min(maxCount, files.length))).map((_, index) => index);
};

const buildReferenceSelectionPrompt = (files: File[], options: Required<Pick<ReferenceSelectionOptions, 'maxCount'>> & ReferenceSelectionOptions): string => {
  const imageList = files.map((file, index) => {
    const dim = options.dimensions?.[index];
    const dimText = dim?.width && dim?.height ? ` · ${dim.width}x${dim.height}` : '';
    return `${index + 1}. ${file.name}${dimText}`;
  }).join('\n');

  return `You are selecting reference images for Royal Fashion AI product image generation.

Images are attached in the same order as this list:
${imageList}

Product context:
- product_id: ${options.productId ?? 'unknown'}
- product_name: ${options.productName ?? 'unknown'}
- product_type: ${options.productType ?? 'unknown'}

Select the best ${options.maxCount} image(s) to use as generation references. These selected images will be the product identity source of truth for Auto and Full Auto; do not choose images that could make the generator change product details.

Rules:
1. Prefer the clearest source-of-truth images for the exact same SKU: accurate color, shape, material, texture, stitching, hardware, logo/label, straps/handles/closures, sole/buckle/detail placement.
2. Do not select many similar duplicates. Pick one primary full-product/front or best hero view, then one complementary angle/detail view.
3. Avoid blurry, dark, overexposed, cropped, tiny, duplicate, packaging-only, label-only, watermark-heavy, or model/lifestyle images when clean product photos exist.
4. For bags, choose a full bag/front or 3/4 view plus one side/back/interior/strap/hardware view. This prevents the generator from inventing handles, pockets, closures, or hardware.
5. For belts, choose full length/buckle identity plus material/pattern/detail if available.
6. For shoes, choose the best pair/side/front identity plus outsole/back/detail if available.
7. Prefer a pair of references that together show all details needed to preserve the product unchanged; avoid any image where color, material, shape, or hardware looks distorted by lighting, pose, crop, or editing.
8. If fewer than ${options.maxCount} useful images exist, return only the useful images.

Respond ONLY with valid JSON:
{
  "selected_images": [1, 2],
  "reason": "Brief reason explaining why these images are enough and complementary"
}`;
};

export const selectReferenceImagesWithAi = async (
  files: File[],
  options: ReferenceSelectionOptions = {}
): Promise<ReferenceSelectionResult> => {
  if (files.length === 0) {
    return { selectedIndexes: [], reason: 'No files to select.', source: 'fallback' };
  }

  const maxCount = Math.max(1, Math.min(options.maxCount ?? DEFAULT_MAX_REFS, files.length));
  if (files.length <= maxCount) {
    return {
      selectedIndexes: fallbackReferenceIndexes(files, maxCount),
      reason: `Only ${files.length} image(s), using all available references.`,
      source: 'fallback',
    };
  }

  try {
    const refParts = await buildInlineRefParts(files, 1024, 0.82);
    const response = await generateContentViaProxy({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          ...refParts,
          { text: buildReferenceSelectionPrompt(files, { ...options, maxCount }) },
        ],
      },
      config: { responseMimeType: 'application/json' },
    });

    const text = extractTextFromResponse(response);
    if (!text) throw new Error('Reference selection: no response from AI');
    const raw = parseGeminiJson<any>(text, 'reference selection');
    const obj = Array.isArray(raw) ? raw[0] : raw;
    const selectedIndexes = uniqueValidIndexes(obj.selected_images || obj.selectedImages || obj.indexes || [], files.length, maxCount);

    if (selectedIndexes.length === 0) {
      throw new Error('Reference selection returned no valid image indexes');
    }

    return {
      selectedIndexes,
      reason: obj.reason || `Selected ${selectedIndexes.map(i => i + 1).join(', ')} as the most useful references.`,
      source: 'ai',
    };
  } catch (error) {
    console.warn('[reference-selection] AI selection failed, using fallback:', error);
    return {
      selectedIndexes: fallbackReferenceIndexes(files, maxCount),
      reason: `AI selection failed; fallback to first ${maxCount} image(s).`,
      source: 'fallback',
    };
  }
};
