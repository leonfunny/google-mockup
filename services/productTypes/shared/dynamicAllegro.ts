import { generateContentViaProxy, extractTextFromResponse } from '../../geminiProxyService';
import { buildInlineRefParts, buildRefHeader, parseGeminiJson } from '../../modelPictureService';
import { generateImageWithOpenAI } from '../../openaiImageService';
import { getProductAudienceSubject, type ProductAudience } from '../../productAudience';
import type { RunOpts } from '../types';
import { productFidelityPromptContract, productFidelityRenderLock } from './productFidelity';

type AudienceMode = 'wearable' | 'object';
type HumanPolicy = 'no_human' | 'adult_model' | 'ghost_mannequin' | 'lower_legs_only' | 'adult_torso_crop' | 'child_hand_only';

export interface DynamicAllegroProfile {
  id: string;
  subject: string;
  refSubject: string;
  audienceMode?: AudienceMode;
  defaultAudience?: ProductAudience;
  forceAudience?: ProductAudience;
  openAiSubject?: string;
  subtypeHints?: string[];
  hardRules?: string[];
}

interface ProductAnalysis {
  product_type: string;
  subtype: string;
  audience: 'female' | 'male' | 'kids' | 'unisex' | 'unknown';
  display_mode: string;
  human_policy: HumanPolicy;
  colors: string[];
  materials: string[];
  identity_features: string[];
  panel_focus: {
    hero: string;
    detail: string;
    secondary: string;
  };
  label_text_policy: string;
  unsafe_or_wrong_modes: string[];
}

const base64ToObjectURL = (base64Data: string, mimeType: string = 'image/png'): string => {
  const byteCharacters = atob(base64Data);
  const byteArray = new Uint8Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) byteArray[i] = byteCharacters.charCodeAt(i);
  return URL.createObjectURL(new Blob([byteArray], { type: mimeType }));
};

const safeList = (items?: string[]): string => (items && items.length ? items.join(', ') : 'not clearly visible');

const effectiveAudience = (profile: DynamicAllegroProfile, targetAudience?: ProductAudience): ProductAudience | undefined =>
  profile.audienceMode === 'object'
    ? undefined
    : profile.forceAudience ?? targetAudience ?? profile.defaultAudience;

const subjectLabel = (profile: DynamicAllegroProfile, audience?: ProductAudience): string =>
  profile.audienceMode === 'object'
    ? (profile.openAiSubject || profile.subject)
    : getProductAudienceSubject(audience, profile.openAiSubject || profile.subject);

const imageRefsForRender = (refs: File[], opts: RunOpts): File[] =>
  opts.modelReferenceFile ? [...refs, opts.modelReferenceFile] : refs;

const referenceRoleInstruction = (opts: RunOpts): string => {
  const text = opts.referenceRoleInstruction?.trim();
  return text ? `\n\nREFERENCE ROLE LOCK:\n${text}\n` : '';
};

const selectedModelInstruction = (opts: RunOpts, profile: DynamicAllegroProfile): string => {
  if (!opts.modelReferenceFile || !opts.modelProfile) return '';
  const negatives = opts.modelProfile.negative_terms?.length
    ? ` Avoid: ${opts.modelProfile.negative_terms.join(', ')}.`
    : '';
  const profileInstruction = profile.id === 'belt'
    ? 'Belt model override: use the selected model for person identity only. Frame the wearer from upper/lower chest to mid-thigh with the waist/belt centered and unobstructed; ignore any headwear/hat-specific instruction from the fallback model profile.'
    : opts.modelProfile.prompt_instruction;
  return `\n\nSELECTED MODEL REFERENCE LOCK:
- The last reference image is the selected model identity, not a product reference.
- Use the same person from that model reference in every human/model panel.
- Preserve same face, hair length, hairstyle, hair color, skin tone, age range, and general expression.
- Do not shorten, lengthen, recolor, restyle, hide, or replace the selected model's hair.
- If any later prompt text describes a generic model or conflicting face/hair/body traits, ignore that conflicting text; the last reference image wins for model identity.
- Ignore any product, accessory, belt, bag, jewelry, or clothing visible in the selected model reference unless it is also present in the product references.
- Category model profile: ${opts.modelProfile.label_en || opts.modelProfile.label_vi}; crop=${opts.modelProfile.crop_policy}; human_policy=${opts.modelProfile.human_policy}.
- ${profileInstruction}${negatives}
`;
};

const normalizeAnalysis = (raw: any, profile: DynamicAllegroProfile): ProductAnalysis => ({
  product_type: String(raw?.product_type || profile.subject || 'product'),
  subtype: String(raw?.subtype || 'unspecified'),
  audience: ['female', 'male', 'kids', 'unisex', 'unknown'].includes(raw?.audience) ? raw.audience : 'unknown',
  display_mode: String(raw?.display_mode || 'product_only'),
  human_policy: ['no_human', 'adult_model', 'ghost_mannequin', 'lower_legs_only', 'adult_torso_crop', 'child_hand_only'].includes(raw?.human_policy)
    ? raw.human_policy
    : 'no_human',
  colors: Array.isArray(raw?.colors) ? raw.colors.map(String).filter(Boolean).slice(0, 8) : [],
  materials: Array.isArray(raw?.materials) ? raw.materials.map(String).filter(Boolean).slice(0, 8) : [],
  identity_features: Array.isArray(raw?.identity_features) ? raw.identity_features.map(String).filter(Boolean).slice(0, 14) : [],
  panel_focus: {
    hero: String(raw?.panel_focus?.hero || 'best faithful hero view of the exact product'),
    detail: String(raw?.panel_focus?.detail || 'most distinctive visible construction detail'),
    secondary: String(raw?.panel_focus?.secondary || 'secondary product-only angle showing scale or back/side construction'),
  },
  label_text_policy: String(raw?.label_text_policy || 'preserve layout and color style, do not invent readable replacement text'),
  unsafe_or_wrong_modes: Array.isArray(raw?.unsafe_or_wrong_modes) ? raw.unsafe_or_wrong_modes.map(String).filter(Boolean).slice(0, 12) : [],
});

const analysisInstruction = (profile: DynamicAllegroProfile, audience?: ProductAudience): string => {
  const modeRule = profile.audienceMode === 'object'
    ? 'This is an object product. Do not propose a person wearing it.'
    : 'This may be wearable only if the product type truly supports wearing or carrying.';
  const hints = profile.subtypeHints?.length ? `\nSubtype hints to consider: ${profile.subtypeHints.join(', ')}` : '';
  const hardRules = profile.hardRules?.length ? `\nHard rules:\n- ${profile.hardRules.join('\n- ')}` : '';

  return `Analyze the reference image(s) before image generation. Return only JSON.

Subject expected by the UI: ${profile.subject}.
Target audience setting: ${audience || 'auto'}.
${modeRule}${hints}${hardRules}

Classify the exact product and decide the correct marketplace-photo strategy. Be specific about colors, materials, visible construction, label/text layout, and what must not be invented.
When listing identity_features, include every visible product detail that must stay unchanged.

Human policy rules:
- Cosmetics, cleaning products, drinkware, home fragrance, home textiles, floor mats, decor, shoe-care packs, and most packaged goods: "no_human".
- Toys: usually "no_human"; use "child_hand_only" only for wrist-worn or hand-carried kids accessories. Never use adult model styling for kids toys.
- Shoes: "lower_legs_only".
- Clothing, dresses, cardigans, rainwear, headwear, gloves, scarves, bags, belts, jewelry, hair accessories, socks/hosiery: use the narrowest truthful crop such as "adult_model", "adult_torso_crop", "lower_legs_only", "ghost_mannequin", or "child_hand_only" based on product and audience.
- Underwear: prefer "ghost_mannequin" or safe adult cropped catalog fit only; never sensual styling.

Return this exact JSON shape:
{
  "product_type": "",
  "subtype": "",
  "audience": "female|male|kids|unisex|unknown",
  "display_mode": "product_only|model_worn|body_crop|ghost_mannequin|flat_lay|use_context|child_hand_crop",
  "human_policy": "no_human|adult_model|ghost_mannequin|lower_legs_only|adult_torso_crop|child_hand_only",
  "colors": [],
  "materials": [],
  "identity_features": [],
  "panel_focus": {
    "hero": "",
    "detail": "",
    "secondary": ""
  },
  "label_text_policy": "preserve layout/color/style; do not invent readable new text; omit unreadable micro-text when needed",
  "unsafe_or_wrong_modes": []
}`;
};

const enforceHumanPolicy = (analysis: ProductAnalysis, profile: DynamicAllegroProfile): ProductAnalysis => {
  const subject = `${profile.id} ${profile.subject} ${analysis.product_type} ${analysis.subtype}`.toLowerCase();
  if (profile.audienceMode === 'object' || /(cosmetic|beauty|cleaning|drinkware|fragrance|textile|decor|mat|shoe-care|household|candle|mug|bottle)/.test(subject)) {
    return { ...analysis, human_policy: 'no_human', display_mode: 'product_only' };
  }
  if (/(shoe|footwear|sandal|boot|heel|loafer|sneaker)/.test(subject)) {
    return { ...analysis, human_policy: 'lower_legs_only', display_mode: 'body_crop' };
  }
  if (/(underwear|boxer|brief|panties|hosiery|sock|tight|stocking)/.test(subject)) {
    return { ...analysis, human_policy: analysis.audience === 'kids' ? 'ghost_mannequin' : analysis.human_policy, display_mode: 'body_crop' };
  }
  if (/(toy|plush|doll|blocks|puzzle|car)/.test(subject)) {
    const wristOrCarry = /(watch|wrist|bracelet|band|bag|purse|hand)/.test(`${analysis.subtype} ${analysis.product_type}`.toLowerCase());
    return {
      ...analysis,
      human_policy: wristOrCarry ? 'child_hand_only' : 'no_human',
      display_mode: wristOrCarry ? 'child_hand_crop' : 'product_only',
    };
  }
  return analysis;
};

const heroInstruction = (analysis: ProductAnalysis, profile: DynamicAllegroProfile): string => {
  switch (analysis.human_policy) {
    case 'lower_legs_only':
      return `Clean lower-legs product crop wearing the exact ${profile.subject}. Show only lower legs/feet, no face, no unrelated styling. ${analysis.panel_focus.hero}`;
    case 'adult_torso_crop':
      return `Adult target-audience torso/waist/shoulder crop wearing the exact ${profile.subject}. Product is the focal point, face optional only if needed and neutral. ${analysis.panel_focus.hero}`;
    case 'adult_model':
      return `Adult target-audience model wearing or carrying the exact ${profile.subject} in a clean catalog crop. Product is the focal point. ${analysis.panel_focus.hero}`;
    case 'ghost_mannequin':
      return `Ghost mannequin, hanger, flat-lay, or product-only catalog presentation of the exact ${profile.subject}. No live child body, no sensual styling. ${analysis.panel_focus.hero}`;
    case 'child_hand_only':
      return `Child-safe display wrist, mannequin wrist, or cropped forearm/wrist with the exact ${profile.subject}; keep fingers, palm, nails, and face outside the frame; no malformed anatomy, no body emphasis, no mature styling. ${analysis.panel_focus.hero}`;
    default:
      return `Product-only hero packshot of the exact ${profile.subject}; no model, no hands unless visible use context is essential. ${analysis.panel_focus.hero}`;
  }
};

export const buildDynamicAllegroPrompt = (
  profile: DynamicAllegroProfile,
  analysis: ProductAnalysis,
  audience?: ProductAudience
): string => {
  const wrongModes = [
    ...analysis.unsafe_or_wrong_modes,
    profile.audienceMode === 'object' ? 'person wearing the product' : '',
    analysis.human_policy === 'no_human' ? 'hands, model, face, lifestyle scene as main subject' : '',
  ].filter(Boolean);

  return `Dynamic Allegro marketplace render plan.

SUBJECT: ${profile.subject} (${subjectLabel(profile, audience)})
DETECTED PRODUCT: ${analysis.product_type}
DETECTED SUBTYPE: ${analysis.subtype}
DISPLAY MODE: ${analysis.display_mode}
HUMAN POLICY: ${analysis.human_policy}
COLORS FROM REFERENCE: ${safeList(analysis.colors)}
MATERIALS FROM REFERENCE: ${safeList(analysis.materials)}
IDENTITY FEATURES TO PRESERVE: ${safeList(analysis.identity_features)}

PRODUCT IDENTITY LOCK:
- The generated product must be the SAME SKU as the reference images, not a similar replacement.
- Preserve exact shape, proportions, color or color combination, material finish, construction, closure/hardware, stitching/seams, print scale, motif placement, label layout, packaging shape, and distinctive details visible in the reference.
- Do not invent a new product, new subtype, new colorway, new motif, new logo, new readable text, different packaging, different silhouette, or unrelated accessory.
- If a visible label or tiny text cannot be reproduced accurately, preserve the same layout, color blocks, placement, and approximate style, or omit unreadable micro-text. Never replace it with unrelated readable words.
${productFidelityPromptContract(profile.subject)}

WRONG MODES TO AVOID: ${safeList(wrongModes)}

REQUIRED OUTPUT: one 1:1 square Allegro collage with exactly 3 non-overlapping panels:

LEFT 60% x 100% HERO PANEL:
- ${heroInstruction(analysis, profile)}
- Clean white or very light grey studio background.
- Product must be fully readable and must match the reference identity.

RIGHT TOP 40% x 50% DETAIL PANEL:
- Macro/detail view: ${analysis.panel_focus.detail}.
- White background, extreme clarity, no labels or arrows added.

RIGHT BOTTOM 40% x 50% SECONDARY PANEL:
- Secondary view: ${analysis.panel_focus.secondary}.
- Product-only or allowed human crop according to HUMAN POLICY. White/light background, soft shadow.

LAYOUT RULES:
- Square 1:1 canvas, 1024x1024 or 2048x2048.
- Left panel is one uninterrupted full-height panel. Right side has exactly two stacked panels.
- Seamless white separation or very thin white gaps only. No black borders, no dark dividers, no empty panel, no four-quadrant layout.
- No marketplace logos, price tags, watermarks, badges, or explanatory text.

RETOUCH PHASE:
Render the product pristine and sellable. Remove dust, scratches, lint, fingerprints, loose threads, dirty edges, dents, glue marks, warped packaging, and accidental deformation while preserving real construction.

SHARPENING PHASE:
Microscopic clarity on material texture, stitching, seams, hardware, print edges, label/packaging edges, decorative elements, and color boundaries.

REFERENCE FIDELITY:
Use the reference images as source of truth. If unsure, simplify and preserve visible details instead of guessing.`;
};

export const analyzeProductForAllegro = async (
  refs: File[],
  opts: RunOpts,
  profile: DynamicAllegroProfile
): Promise<ProductAnalysis> => {
  const audience = effectiveAudience(profile, opts.targetAudience);
  const refParts = await buildInlineRefParts(refs);
  const refNote = refParts.length > 1
    ? `\n\nNOTE: ${refParts.length} reference images show the SAME product from different angles. Use all of them as one SKU.`
    : '';

  const response = await generateContentViaProxy({
    model: opts.promptModel,
    contents: {
      parts: [
        ...refParts,
        { text: analysisInstruction(profile, audience) + refNote },
      ],
    },
    config: {
      thinkingConfig: { thinkingLevel: 'HIGH' },
      responseMimeType: 'application/json',
    },
  });

  const text = extractTextFromResponse(response);
  if (!text) throw new Error(`${profile.id} dynamic Allegro analysis: AI returned no text.`);
  return enforceHumanPolicy(normalizeAnalysis(parseGeminiJson<any>(text, `${profile.id} dynamic Allegro analysis`), profile), profile);
};

export const generateDynamicAllegroComposite = async (
  refs: File[],
  opts: RunOpts,
  profile: DynamicAllegroProfile
): Promise<{ prompt: string; image_url: string }> => {
  opts.onProgress({ step: 'prompts', detail: `[${profile.id}] Dynamic product analysis...` });
  const audience = effectiveAudience(profile, opts.targetAudience);
  const analysis = await analyzeProductForAllegro(refs, opts, profile);
  const renderLock = productFidelityRenderLock(profile.subject, refs.length);
  const prompt = buildDynamicAllegroPrompt(profile, analysis, audience) + referenceRoleInstruction(opts) + selectedModelInstruction(opts, profile) + renderLock;

  opts.onProgress({ step: 'images', current: 0, total: 1, detail: `[${profile.id}] Dynamic Allegro composite...` });

  if (opts.imageProvider === 'openai') {
    const selectedSize = opts.openaiAllegroSize || opts.openaiSize || '1024x1024';
    const outputInstruction = selectedSize === '1024x1024' || selectedSize === '2048x2048'
      ? 'Generate a SQUARE 1:1 image.'
      : `OVERRIDE CANVAS: generate the final image at ${selectedSize} portrait ratio, not square. Keep the same marketplace concept but adapt it to a portrait Allegro-style composition: one dominant model/product hero plus two clean packshot/detail product panels. Do not crop important product details.`;
    const r = await generateImageWithOpenAI({
      prompt: `${prompt}\n\n${outputInstruction}`,
      refs: imageRefsForRender(refs, opts),
      model: opts.openaiModel || (opts.imageModel as any) || 'gpt-image-2',
      quality: opts.openaiQuality || 'medium',
      size: selectedSize,
    });
    opts.onProgress({ step: 'images', current: 1, total: 1, detail: `[${profile.id}/openai] done` });
    return { prompt, image_url: r.objectUrl };
  }

  const renderRefs = imageRefsForRender(refs, opts);
  const refParts = await buildInlineRefParts(renderRefs);
  const refHeader = buildRefHeader(refs.length, profile.refSubject);
  const response = await generateContentViaProxy({
    model: opts.imageModel,
    contents: {
      parts: [
        ...refParts,
        {
          text: `${refHeader} ${prompt}

CRITICAL OUTPUT REQUIREMENT:
- Generate a SQUARE image (1:1 aspect ratio) at 2K resolution
- Image dimensions: 2048x2048 pixels
- Do NOT generate rectangular images`,
        },
      ],
    },
    config: {
      responseModalities: ['IMAGE'],
      imageConfig: { aspectRatio: '1:1', imageSize: '2K' },
    },
  });

  const candidates = (response as any).candidates;
  if (candidates && candidates[0]?.content?.parts) {
    for (const part of candidates[0].content.parts) {
      if (part.inlineData?.data) {
        opts.onProgress({ step: 'images', current: 1, total: 1, detail: `[${profile.id}] Complete` });
        return {
          prompt,
          image_url: base64ToObjectURL(part.inlineData.data, part.inlineData.mimeType || 'image/png'),
        };
      }
    }
  }

  throw new Error(`${profile.id} dynamic Allegro: no image returned from AI`);
};
