import { generateContentViaProxy, generateContentBatch, extractTextFromResponse, type BatchRequest } from '../../geminiProxyService';
import { buildInlineRefParts, buildRefHeader, parseGeminiJson } from '../../modelPictureService';
import { generateImageWithOpenAI } from '../../openaiImageService';
import { applyProductAudiencePlaceholders, getProductAudienceSubject, withProductAudienceInstruction, type ProductAudience } from '../../productAudience';
import type { PicturePrompt, RunOpts } from '../types';
import { generateDynamicAllegroComposite } from './dynamicAllegro';
import { productFidelityPromptContract, productFidelityRenderLock } from './productFidelity';

export interface CatalogFlowConfig {
  id: string;
  subject: string;
  refSubject: string;
  promptTemplate: string;
  allegroTemplate: string;
  allowedPoses: string[];
  defaultAudience?: ProductAudience;
  forceAudience?: ProductAudience;
  openAiSubject?: string;
  expectedPromptCount?: number;
  audienceMode?: 'wearable' | 'object';
}

const base64ToObjectURL = (base64Data: string, mimeType: string = 'image/png'): string => {
  const byteCharacters = atob(base64Data);
  const byteArray = new Uint8Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) byteArray[i] = byteCharacters.charCodeAt(i);
  return URL.createObjectURL(new Blob([byteArray], { type: mimeType }));
};

const effectiveAudience = (config: CatalogFlowConfig, audience?: ProductAudience): ProductAudience | undefined =>
  config.audienceMode === 'object'
    ? undefined
    : config.forceAudience ?? audience ?? config.defaultAudience;

const withAudienceIfNeeded = (prompt: string, config: CatalogFlowConfig, audience?: ProductAudience): string =>
  config.audienceMode === 'object'
    ? prompt
    : withProductAudienceInstruction(prompt, audience, config.subject);

const subjectLabel = (config: CatalogFlowConfig, audience?: ProductAudience): string =>
  config.audienceMode === 'object'
    ? (config.openAiSubject || config.subject)
    : getProductAudienceSubject(audience, config.openAiSubject || config.subject);

const modelAspectRatioForGemini = (config: CatalogFlowConfig): string =>
  config.audienceMode === 'object' ? '1:1' : '3:4';

const modelAspectInstruction = (config: CatalogFlowConfig): string =>
  config.audienceMode === 'object'
    ? 'Generate a SQUARE 1:1 catalog image.'
    : 'Generate a PORTRAIT 3:4 vertical catalog image suitable for Model Pictures.';

const aspectRatioFromSize = (size?: string): '1:1' | '3:4' | '4:3' => {
  if (!size || size === 'auto') return '1:1';
  const [width, height] = size.split('x').map(Number);
  if (!width || !height) return '1:1';
  if (width === height) return '1:1';
  return height > width ? '3:4' : '4:3';
};

const finalAllegroCanvasInstruction = (size?: string): string => {
  const aspectRatio = aspectRatioFromSize(size);
  if (aspectRatio === '1:1') return '';

  return `\n\nFINAL OUTPUT OVERRIDE:
- Render the final image as a portrait ${aspectRatio} marketplace/list image, not a square image.
- Keep the same Allegro product-poster concept, but adapt it to a vertical canvas with one dominant model/product hero and clean product-only packshot/detail callout zones.
- Do not crop important product details. The product must remain large, readable, and faithful in every zone.`;
};

const allegroPromptCanvasInstruction = (size?: string): string => {
  const aspectRatio = aspectRatioFromSize(size);
  if (aspectRatio === '1:1') return '';

  return `\n\nCANVAS CONTRACT FOR THE FINAL PROMPT:
- The final prompt you return must describe a portrait ${aspectRatio} marketplace/list image, not a square image.
- If the base template mentions a square Allegro poster or square layout, override it.
- Keep the same marketplace concept, but adapt it to a vertical canvas with one dominant model/product hero and clean product-only packshot/detail callout zones.
- Do not use square-only wording such as "1:1 square" in the final prompt.`;
};

const shouldAppendModelReference = (prompt?: PicturePrompt): boolean => {
  if (!prompt) return true;
  const haystack = `${prompt.pose || ''} ${prompt.description || ''} ${prompt.prompt || ''}`.toLowerCase();
  if (/(studio-packshot|product-only|packshot only|no model|no hands)/.test(haystack)) return false;
  return true;
};

const imageRefsForModel = (refs: File[], opts: RunOpts, includeModelReference = true): File[] =>
  includeModelReference && opts.modelReferenceFile ? [...refs, opts.modelReferenceFile] : refs;

const referenceRoleInstruction = (opts: RunOpts): string => {
  const text = opts.referenceRoleInstruction?.trim();
  return text ? `\n\nREFERENCE ROLE LOCK:\n${text}\n` : '';
};

const referenceNote = (refCount: number, opts: RunOpts): string => {
  if (refCount <= 1) return '';
  if (opts.referenceRoleInstruction?.trim()) {
    return `\n\nNOTE: ${refCount} reference images are supplied with explicit role instructions below. Follow REFERENCE ROLE LOCK for which references control product identity, staging, person, lighting, or layout.`;
  }
  return `\n\nNOTE: ${refCount} reference images above show the SAME product from different angles. Use ALL of them.`;
};

const selectedModelInstruction = (opts: RunOpts): string => {
  if (!opts.modelReferenceFile || !opts.modelProfile) return '';
  const negatives = opts.modelProfile.negative_terms?.length
    ? ` Avoid: ${opts.modelProfile.negative_terms.join(', ')}.`
    : '';
  return `\n\nSELECTED MODEL REFERENCE LOCK:
  - The last reference image is the selected model identity, not a product reference.
  - Use the same person from the selected model reference for every model/worn output.
  - Preserve the same face, hair color, hair length, hairstyle, hair part, hair volume, skin tone, age range, and general expression; vary only pose/camera angle lightly.
  - Do not shorten, lengthen, recolor, restyle, hide, or replace the selected model's hair.
  - If any later prompt text describes a generic model or conflicting face/hair/body traits, ignore that conflicting text; the last reference image wins for model identity.
  - Ignore any product, bag, accessory, or clothing visible in the selected model reference unless it is also present in the product references.
  - Category model profile: ${opts.modelProfile.label_en || opts.modelProfile.label_vi}; crop=${opts.modelProfile.crop_policy}; human_policy=${opts.modelProfile.human_policy}.
  - ${opts.modelProfile.prompt_instruction}${negatives}
  `;
};

const selectedModelPromptContract = (opts: RunOpts): string => {
  if (!opts.modelReferenceFile || !opts.modelProfile) return '';
  const profileLabel = opts.modelProfile.label_en || opts.modelProfile.label_vi;
  return `\n\nMODEL IDENTITY CONTRACT FOR THE FINAL PROMPT:
- The image render step will append the selected model reference as the last reference image.
- For any final prompt that includes a visible model/person/hands/worn/carry context, explicitly say to use the last reference image as the same person/model.
- For product-only packshot/detail prompts, keep the output product-only and ignore the selected model reference.
- Do not invent or describe a different generic model in model/person prompts. Do not specify new face shape, hair length, hairstyle, hair color, skin tone, age range, or expression.
- If model traits are needed, write: "same face, hair length, hairstyle, hair color, skin tone, age range, and expression as the last selected model reference."
- The selected model reference controls only the person; product identity remains controlled by the product references.
- Model profile: ${profileLabel}; crop=${opts.modelProfile.crop_policy}; human_policy=${opts.modelProfile.human_policy}.
`;
};

const validatePrompts = (config: CatalogFlowConfig, resp: any): void => {
  if (!resp || !Array.isArray(resp.prompts)) {
    throw new Error(`${config.id} prompts: missing "prompts" array`);
  }
  const expected = config.expectedPromptCount ?? config.allowedPoses.length;
  if (resp.prompts.length !== expected) {
    throw new Error(`${config.id} prompts: expected ${expected} prompts, got ${resp.prompts.length}`);
  }
  const allowed = new Set(config.allowedPoses);
  for (const p of resp.prompts) {
    if (!p.pose || !p.prompt) {
      throw new Error(`${config.id} prompt missing pose/prompt: ${JSON.stringify(p).substring(0, 100)}`);
    }
    if (!allowed.has(p.pose)) {
      console.warn(`[${config.id}] unexpected pose "${p.pose}" - accepting anyway`);
    }
  }
};

const generatePrompts = async (
  refs: File | File[],
  opts: RunOpts,
  config: CatalogFlowConfig
): Promise<PicturePrompt[]> => {
  const audience = effectiveAudience(config, opts.targetAudience);
  const refParts = await buildInlineRefParts(refs);
  const refNote = referenceNote(refParts.length, opts);
  const fidelityContract = productFidelityPromptContract(config.subject);

  const response = await generateContentViaProxy({
    model: opts.promptModel,
    contents: {
      parts: [
        ...refParts,
        {
          text: withAudienceIfNeeded(config.promptTemplate, config, audience) + fidelityContract + refNote + referenceRoleInstruction(opts) + selectedModelPromptContract(opts),
        },
      ],
    },
    config: {
      thinkingConfig: { thinkingLevel: 'HIGH' },
      responseMimeType: 'application/json',
    },
  });

  const text = extractTextFromResponse(response);
  if (!text) throw new Error(`${config.id} prompts: AI returned no text.`);

  const raw = parseGeminiJson<any>(text, `${config.id} prompts`);
  const parsed = Array.isArray(raw) ? { prompts: raw } : raw;
  validatePrompts(config, parsed);

  return parsed.prompts.map((p: PicturePrompt) => ({
    ...p,
    prompt: withAudienceIfNeeded(p.prompt, config, audience),
  }));
};

const generateAllegroPrompt = async (
  refs: File | File[],
  opts: RunOpts,
  config: CatalogFlowConfig,
  selectedSize?: string
): Promise<string> => {
  const audience = effectiveAudience(config, opts.targetAudience);
  const refParts = await buildInlineRefParts(refs);
  const refNote = referenceNote(refParts.length, opts);
  const fidelityContract = productFidelityPromptContract(config.subject);

  const response = await generateContentViaProxy({
    model: opts.promptModel,
    contents: {
      parts: [
        ...refParts,
        {
          text: withAudienceIfNeeded(config.allegroTemplate, config, audience) + fidelityContract + allegroPromptCanvasInstruction(selectedSize) + refNote + referenceRoleInstruction(opts) + selectedModelPromptContract(opts),
        },
      ],
    },
    config: {
      thinkingConfig: { thinkingLevel: 'HIGH' },
      responseMimeType: 'application/json',
    },
  });

  const text = extractTextFromResponse(response);
  if (!text) throw new Error(`${config.id} Allegro prompt: AI returned no text.`);
  const raw = parseGeminiJson<any>(text, `${config.id} Allegro prompt`);
  const promptStr = typeof raw === 'string'
    ? raw
    : Array.isArray(raw)
      ? (typeof raw[0] === 'string' ? raw[0] : raw[0]?.prompt)
      : raw?.prompt;

  if (!promptStr || String(promptStr).trim() === '') {
    throw new Error(`${config.id} Allegro: AI returned no usable prompt. Got: ${JSON.stringify(raw).substring(0, 300)}`);
  }

  // The Allegro prompt generator already receives the audience override above.
  // Do not prepend that override again to the final render prompt, because it
  // can overpower product/model-specific layout instructions.
  return config.audienceMode === 'object'
    ? String(promptStr)
    : applyProductAudiencePlaceholders(String(promptStr), audience);
};

const generateGeminiImages = async (
  prompts: PicturePrompt[],
  refs: File[],
  opts: RunOpts,
  config: CatalogFlowConfig
): Promise<Array<{ prompt: PicturePrompt; image_url: string }>> => {
  const refHeader = buildRefHeader(refs.length, config.refSubject);
  const renderLock = productFidelityRenderLock(config.subject, refs.length);
  const requests: BatchRequest[] = await Promise.all(prompts.map(async promptData => {
    const includeModelReference = shouldAppendModelReference(promptData);
    const renderRefs = imageRefsForModel(refs, opts, includeModelReference);
    const refParts = await buildInlineRefParts(renderRefs);
    return {
      model: opts.imageModel,
      contents: {
        parts: [
          ...refParts,
          {
            text: `${refHeader} ${referenceRoleInstruction(opts)} (Subject: ${config.subject}, not shoes, not unrelated product types.) ${modelAspectInstruction(config)} ${includeModelReference ? selectedModelInstruction(opts) : ''} ${renderLock} ${promptData.prompt}`,
          },
        ],
      },
      config: {
        responseModalities: ['IMAGE'],
        imageConfig: { aspectRatio: modelAspectRatioForGemini(config), imageSize: '2K' },
      },
    };
  }));

  const batchResponse = await generateContentBatch(requests);
  return batchResponse.results.map((result, index) => {
    const prompt = prompts[index];
    opts.onProgress({ step: 'images', current: index + 1, total: prompts.length, detail: `[${config.id}/gemini] ${prompt.pose}` });
    try {
      if (result.status !== 'success' || !result.data) {
        throw new Error(result.error || 'Batch image request failed');
      }
      const response = result.data;
      const candidates = (response as any).candidates;
      if (candidates && candidates[0]?.content?.parts) {
        for (const part of candidates[0].content.parts) {
          if (part.inlineData?.data) {
            return {
              prompt,
              image_url: base64ToObjectURL(part.inlineData.data, part.inlineData.mimeType || 'image/png'),
            };
          }
        }
      }
      throw new Error('No image returned from AI');
    } catch (error) {
      console.error(`[${config.id}] Failed to generate ${prompt.pose}:`, error);
      return { prompt, image_url: '' };
    }
  }).filter(r => r.image_url);
};

export const runCatalogModelFlow = async (
  refs: File[],
  opts: RunOpts,
  config: CatalogFlowConfig
): Promise<Array<{ prompt: PicturePrompt; image_url: string }>> => {
  opts.onProgress({ step: 'prompts', detail: `[${config.id}] Analyzing product and generating prompts...` });
  const prompts = await generatePrompts(refs, opts, config);
  const limitedPrompts = opts.modelPoseId
    ? prompts.filter(p => p.pose === opts.modelPoseId).slice(0, 1)
    : prompts.slice(opts.modelOffset || 0, (opts.modelOffset || 0) + (opts.modelLimit || prompts.length));
  if (opts.modelPoseId && limitedPrompts.length === 0) {
    throw new Error(`${config.id} prompts: requested pose "${opts.modelPoseId}" not found`);
  }
  const total = limitedPrompts.length;
  opts.onProgress({ step: 'images', current: 0, total, detail: `[${config.id}] Generating images...` });

  if (opts.imageProvider === 'openai') {
    const out: Array<{ prompt: PicturePrompt; image_url: string }> = [];
    const audience = effectiveAudience(config, opts.targetAudience);
    const renderLock = productFidelityRenderLock(config.subject, refs.length);
    for (let i = 0; i < limitedPrompts.length; i++) {
      const p = limitedPrompts[i];
      opts.onProgress({ step: 'images', current: i, total, detail: `[${config.id}/openai] ${p.pose}` });
      try {
        const includeModelReference = shouldAppendModelReference(p);
        const renderRefs = imageRefsForModel(refs, opts, includeModelReference);
        const refHeader = buildRefHeader(refs.length, config.refSubject);
        const r = await generateImageWithOpenAI({
          prompt: `${refHeader} ${referenceRoleInstruction(opts)} Subject: ${config.subject} (${subjectLabel(config, audience)}). ${includeModelReference ? selectedModelInstruction(opts) : ''} ${renderLock} ${p.prompt}`,
          refs: renderRefs,
          model: opts.openaiModel || (opts.imageModel as any) || 'gpt-image-2',
          quality: opts.openaiQuality || 'medium',
          size: opts.openaiModelSize || opts.openaiSize || '1024x1024',
        });
        out.push({ prompt: p, image_url: r.objectUrl });
      } catch (e) {
        console.error(`[${config.id}/openai] ${p.pose} FAILED:`, e);
      }
    }
    opts.onProgress({ step: 'images', current: total, total, detail: `[${config.id}/openai] done` });
    return out;
  }

  return generateGeminiImages(limitedPrompts, refs, opts, config);
};

export const runCatalogAllegroFlow = async (
  refs: File[],
  opts: RunOpts,
  config: CatalogFlowConfig
): Promise<{ prompt: string; image_url: string }> => {
  // 2026-05-11: If a template is provided, use the template-driven flow (High-Fidelity)
  // instead of the generic thinking-based generator.
  if (config.allegroTemplate) {
    opts.onProgress({ step: 'prompts', detail: `[${config.id}] Generating Allegro template prompt...` });
    const selectedSize = opts.openaiAllegroSize || opts.openaiSize || '1024x1024';
    const prompt = await generateAllegroPrompt(refs, opts, config, selectedSize);
    const renderLock = productFidelityRenderLock(config.subject, refs.length);
    const fullPrompt = `Subject: ${config.subject}. ${referenceRoleInstruction(opts)} ${selectedModelInstruction(opts)} ${renderLock} ${prompt}${finalAllegroCanvasInstruction(selectedSize)}`;
    
    opts.onProgress({ step: 'images', current: 0, total: 1, detail: `[${config.id}] Rendering Allegro image...` });
    
    if (opts.imageProvider === 'openai') {
      const renderRefs = imageRefsForModel(refs, opts);
      const refHeader = buildRefHeader(refs.length, config.refSubject);
      const r = await generateImageWithOpenAI({
        prompt: `${refHeader} ${fullPrompt}`,
        refs: renderRefs,
        model: opts.openaiModel || 'gpt-image-2',
        quality: opts.openaiQuality || 'medium',
        size: selectedSize,
      });
      opts.onProgress({ step: 'images', current: 1, total: 1, detail: `[${config.id}/openai] Complete` });
      return { prompt, image_url: r.objectUrl };
    }

    // Gemini Image Gen
    const renderRefs = imageRefsForModel(refs, opts);
    const refParts = await buildInlineRefParts(renderRefs);
    const response = await generateContentViaProxy({
      model: opts.imageModel,
      contents: {
        parts: [
          ...refParts,
          { text: `${buildRefHeader(refs.length, config.refSubject)} ${fullPrompt}` },
        ],
      },
      config: {
        responseModalities: ['IMAGE'],
        imageConfig: { aspectRatio: aspectRatioFromSize(selectedSize), imageSize: '2K' },
      },
    });

    const candidates = (response as any).candidates;
    if (candidates && candidates[0]?.content?.parts) {
      for (const part of candidates[0].content.parts) {
        if (part.inlineData?.data) {
          opts.onProgress({ step: 'images', current: 1, total: 1, detail: `[${config.id}] Complete` });
          return {
            prompt,
            image_url: base64ToObjectURL(part.inlineData.data, part.inlineData.mimeType || 'image/png'),
          };
        }
      }
    }
    throw new Error(`${config.id} Allegro: no image returned from AI`);
  }

  // Fallback to legacy dynamic logic if no template exists
  return generateDynamicAllegroComposite(refs, opts, {
    id: config.id,
    subject: config.subject,
    refSubject: config.refSubject,
    audienceMode: config.audienceMode,
    defaultAudience: config.defaultAudience,
    forceAudience: config.forceAudience,
    openAiSubject: config.openAiSubject,
    hardRules: [
      `This product is ${config.subject}; do not turn it into shoes or unrelated product types.`,
    ],
  });
};
