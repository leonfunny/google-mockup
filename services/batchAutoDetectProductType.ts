/**
 * Batch product classification for existing RFTools products.
 *
 * Unlike manual auto-detect, batch mode has concise database context
 * (product name + short description). Keep this separate so upload-only
 * auto-detect remains image-only.
 */
import { generateContentViaProxy, extractTextFromResponse } from './geminiProxyService';
import { buildInlineRefParts, parseGeminiJson } from './modelPictureService';
import type { DetectedProductType, DetectedType } from './autoDetectProductType';
import type { ProductAudience } from './productAudience';
import type { ProductClassificationContext } from './productSearchService';
import {
  inferProductTypeFromText,
  normalizeDetectedProductType,
  productTypeClassifierList,
  productTypeJsonUnion,
} from './productTypes/metadata';

const normalizeAudience = (raw: unknown): ProductAudience => {
  const value = String(raw || '').toLowerCase().trim();
  if (value === 'male' || value === 'men' || value === 'mens' || value === 'man') return 'male';
  if (value === 'kids' || value === 'kid' || value === 'children' || value === 'child') return 'kids';
  return 'female';
};

const compactContext = (context?: ProductClassificationContext): Record<string, unknown> => {
  if (!context) return {};

  return Object.fromEntries(
    Object.entries(context).filter(([, value]) => {
      if (Array.isArray(value)) return value.length > 0;
      return value !== null && value !== undefined && String(value).trim() !== '';
    })
  );
};

const inferProductTypeFromContext = (context?: ProductClassificationContext): DetectedProductType | null => {
  if (!context) return null;
  const haystack = [
    context.name,
    context.short_description,
  ].filter(Boolean).join(' ').toLowerCase();

  return inferProductTypeFromText(haystack);
};

const buildPrompt = (context?: ProductClassificationContext): string => {
  const contextJson = JSON.stringify(compactContext(context), null, 2);

  return `You are a product type router for Royal Fashion existing database products.

You have TWO evidence sources:
1. Product image(s)
2. RFTools database context for the exact product ID

Your output controls which AI image-generation module will run. Use the database context as a strong signal for product type and audience. It contains only the product name and short description to avoid noisy parent categories or marketplace metadata.

Database context:
${contextJson || '{}'}

Classify BOTH product type and target audience.

Product type must be EXACTLY ONE:
${productTypeClassifierList()}
- "other" - anything else

Decision rules:
1. Choose the most specific supported branch. Do not collapse into a broad category when a precise branch exists.
2. High-priority disambiguation:
   - shoe_care: polish, cleaner, brush, sponge, laces, insoles. This is NOT shoe.
   - bag_strap: detachable/replacement handbag strap. This is NOT belt and NOT bag.
   - kids_bag: child novelty purse/bag. This is NOT adult bag.
   - plush_toy: soft stuffed toy/mascot. This is NOT generic toy.
   - floor_mat: mat/doormat/rug/bathroom mat. This is NOT home_textile.
   - home_fragrance: candle/diffuser/wax/home scent. This is NOT beauty_cosmetics.
   - household_cleaning: detergent/cleaner/stain remover/sponge/cleaning tool. This is NOT cosmetics.
3. Use clothing only for apparel that is not clearly dress, cardigan, underwear, rainwear, neckwear, headwear, gloves, or socks_hosiery.
4. If image and DB context disagree, trust explicit product name/short description unless the image clearly shows the context is wrong.
5. If the item is supported but image is unclear, use name/short description and lower confidence instead of returning other.

Target audience must be EXACTLY ONE:
- "female" - adult women's product. Polish hints: damskie, damska, kobiece, kobieta, dla kobiet
- "male" - adult men's product. Polish hints: meskie, meska, mezczyzna, dla mezczyzn
- "kids" - children's product. Polish hints: dzieciece, dzieci, chlopiece, dziewczece, junior

Do NOT output "unisex". If context/image is neutral or ambiguous, choose the most likely selling target. For Royal Fashion, default ambiguous adult fashion to "female" unless clear male or kids signals exist.

When context and image disagree:
- Use product category/name/description for audience unless the image clearly contradicts it.
- Use image shape plus category/name for product type.
- Explain the main deciding evidence in the reason.

Respond ONLY with valid JSON:

{
  "product_type": ${productTypeJsonUnion()},
  "target_audience": "female" | "male" | "kids",
  "confidence": 0.0-1.0,
  "audience_confidence": 0.0-1.0,
  "reason": "Brief 1-line reason in English mentioning image/context evidence"
}`;
};

export const autoDetectBatchProductType = async (
  sampleImage: File,
  context?: ProductClassificationContext
): Promise<DetectedType> => {
  const refParts = await buildInlineRefParts([sampleImage], 1024, 0.85);
  const response = await generateContentViaProxy({
    model: 'gemini-2.5-flash',
    contents: { parts: [...refParts, { text: buildPrompt(context) }] },
    config: { responseMimeType: 'application/json' },
  });

  const text = extractTextFromResponse(response);
  if (!text) throw new Error('Batch auto-detect: no response from AI');

  const raw = parseGeminiJson<any>(text, 'batch auto-detect');
  const obj = Array.isArray(raw) ? raw[0] : raw;

  const normalizedType = normalizeDetectedProductType(obj.product_type || obj.productType);
  const contextType = inferProductTypeFromContext(context);

  return {
    productType: contextType ?? normalizedType,
    targetAudience: normalizeAudience(obj.target_audience || obj.targetAudience || obj.audience),
    confidence: parseFloat(obj.confidence) || 0,
    audienceConfidence: parseFloat(obj.audience_confidence || obj.audienceConfidence) || parseFloat(obj.confidence) || 0,
    reason: obj.reason || '',
  };
};
