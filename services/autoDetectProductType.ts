/**
 * Auto-detect product type from a sample image
 * using cheap Gemini Flash for classification.
 */
import { generateContentViaProxy, extractTextFromResponse } from './geminiProxyService';
import { buildInlineRefParts, parseGeminiJson } from './modelPictureService';
import type { ProductAudience } from './productAudience';
import {
  type DetectedProductType,
  normalizeDetectedProductType,
  productTypeClassifierList,
  productTypeJsonUnion,
} from './productTypes/metadata';

const DETECT_PROMPT = `You are a product type router for Royal Fashion's AI image-generation workflow.

Your output controls which generation module will run. Be conservative and choose the most specific supported branch, not a broad fallback.

Look at the image and classify BOTH product type and target audience.

Product type must be EXACTLY ONE of these categories:
${productTypeClassifierList()}
- "other" — anything else

Decision rules:
1. Choose the most specific branch first:
   - shoe_care is polish/cleaner/brush/laces/insoles, NOT shoe.
   - bag_strap is a detachable strap, NOT belt and NOT bag.
   - kids_bag is a child novelty purse/bag, NOT adult bag.
   - plush_toy is a soft stuffed toy/mascot, NOT generic toy.
   - floor_mat is mat/doormat/rug, NOT home_textile.
   - home_fragrance is candle/diffuser/wax, NOT beauty_cosmetics.
   - household_cleaning is detergent/cleaner/sponge/tool, NOT cosmetics.
2. If the product is worn on the body, prefer the exact wearable branch: shoe, dress, cardigan, clothing, belt, underwear, neckwear, headwear, jewelry, bag, rainwear, eyewear, gloves, socks_hosiery.
3. If the product is an object/accessory, prefer the exact object branch: toy, kids_bag, plush_toy, keychain, bag_strap, wallet, phone_lanyard, hair_accessory, beauty_cosmetics, drinkware, home_fragrance, home_textile, home_decor_floral, household_cleaning, floor_mat, shoe_care.
4. Use "clothing" only for apparel that is not clearly dress/cardigan/underwear/rainwear/neckwear/headwear/gloves/socks_hosiery.
5. Use "other" only when none of the supported branches fits.

Target audience must be EXACTLY ONE of these categories:
- "female" — adult women's product, feminine design, women's sizing/styling
- "male" — adult men's product, masculine design, men's sizing/styling
- "kids" — children's product, child sizing/proportions/styling

Do NOT output "unisex". If the item looks neutral or ambiguous, choose the most likely selling target. For Royal Fashion, default ambiguous adult fashion items to "female" unless there are clear male or kids signals.

Respond ONLY with valid JSON, no other text:

{
  "product_type": ${productTypeJsonUnion()},
  "target_audience": "female" | "male" | "kids",
  "confidence": 0.0-1.0,
  "audience_confidence": 0.0-1.0,
  "reason": "Brief 1-line reason in English explaining both choices"
}`;

export type { DetectedProductType };

export interface DetectedType {
  productType: DetectedProductType;
  targetAudience: ProductAudience;
  confidence: number;
  audienceConfidence: number;
  reason: string;
}

const normalizeAudience = (raw: unknown): ProductAudience => {
  if (raw === 'male' || raw === 'men' || raw === 'mens') return 'male';
  if (raw === 'kids' || raw === 'kid' || raw === 'children' || raw === 'child') return 'kids';
  return 'female';
};

/**
 * Send 1 sample image to Gemini Flash 2.5 for cheap classification (~$0.0002).
 */
export const autoDetectProductType = async (sampleImage: File): Promise<DetectedType> => {
  const refParts = await buildInlineRefParts([sampleImage], 1024, 0.85);
  const response = await generateContentViaProxy({
    model: 'gemini-2.5-flash',
    contents: { parts: [...refParts, { text: DETECT_PROMPT }] },
    config: { responseMimeType: 'application/json' },
  });
  const text = extractTextFromResponse(response);
  if (!text) throw new Error('Auto-detect: no response from AI');
  const raw = parseGeminiJson<any>(text, 'auto-detect');
  const obj = Array.isArray(raw) ? raw[0] : raw;
  return {
    productType: normalizeDetectedProductType(obj.product_type || obj.productType),
    targetAudience: normalizeAudience(obj.target_audience || obj.targetAudience || obj.audience),
    confidence: parseFloat(obj.confidence) || 0,
    audienceConfidence: parseFloat(obj.audience_confidence || obj.audienceConfidence) || parseFloat(obj.confidence) || 0,
    reason: obj.reason || '',
  };
};
