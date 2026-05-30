/**
 * Belt-specific Gemini calls — analyze belt + generate prompts.
 */
import {
  buildInlineRefParts,
  buildRefHeader,
  parseGeminiJson,
  generateModelPictureBatchParallel,
} from '../../modelPictureService';
import { generateContentViaProxy, extractTextFromResponse } from '../../geminiProxyService';
import {
  BELT_CLASSIC_PROMPT_TEMPLATE,
  BELT_DYNAMIC_PROMPT_TEMPLATE,
  BELT_ALLEGRO_PROMPT_TEMPLATE,
} from './prompts';
import type { PicturePrompt } from '../types';
import { withProductAudienceInstruction, type ProductAudience } from '../../productAudience';

interface PromptsResponse {
  prompts: PicturePrompt[];
}

const ALLOWED_CLASSIC_POSES = new Set(['standing', 'seated', 'walking']);
const ALLOWED_DYNAMIC_POSES = new Set(['standing-on-block', 'step-forward', 'seated-casual', 'standing-on-block-alt']);

const validateBeltPromptsResponse = (resp: any, style: 'classic' | 'dynamic'): void => {
  if (!resp || !Array.isArray(resp.prompts)) {
    throw new Error('Belt prompts: missing "prompts" array');
  }
  const expectedCount = style === 'classic' ? 3 : 4;
  if (resp.prompts.length !== expectedCount) {
    throw new Error(`Belt prompts: expected ${expectedCount} poses, got ${resp.prompts.length}`);
  }
  const allowed = style === 'classic' ? ALLOWED_CLASSIC_POSES : ALLOWED_DYNAMIC_POSES;
  for (const p of resp.prompts) {
    if (!p.pose || !p.prompt) {
      throw new Error(`Belt prompt missing pose/prompt: ${JSON.stringify(p).substring(0, 100)}`);
    }
    if (!allowed.has(p.pose)) {
      console.warn(`[belt] unexpected pose "${p.pose}" — accepting anyway`);
    }
  }
};

/**
 * Analyze belt reference(s) → generate 3 (classic) or 4 (dynamic) pose prompts.
 */
export const generateBeltPicturePrompts = async (
  refs: File | File[],
  style: 'classic' | 'dynamic' = 'classic',
  promptModel: string = 'gemini-3-pro-preview',
  targetAudience?: ProductAudience,
  referenceRoleInstruction?: string,
  modelPromptContract?: string
): Promise<PicturePrompt[]> => {
  console.log(`[belt] Generating ${style} pose prompts...`);
  const refParts = await buildInlineRefParts(refs);
  console.log(`[belt] Using ${refParts.length} reference image(s) for prompt analysis`);

  const template = withProductAudienceInstruction(
    style === 'dynamic' ? BELT_DYNAMIC_PROMPT_TEMPLATE : BELT_CLASSIC_PROMPT_TEMPLATE,
    targetAudience,
    'belt'
  );
  const roleLock = referenceRoleInstruction?.trim()
    ? `\n\nREFERENCE ROLE LOCK:\n${referenceRoleInstruction.trim()}\n`
    : '';
  const modelContract = modelPromptContract?.trim()
    ? `\n\n${modelPromptContract.trim()}\n`
    : '';
  const refNote = refParts.length > 1
    ? referenceRoleInstruction?.trim()
      ? `\n\nNOTE: ${refParts.length} reference images are supplied with explicit roles below. Follow REFERENCE ROLE LOCK for which references control product identity, model identity, staging, lighting, or layout.`
      : `\n\nNOTE: ${refParts.length} reference images above show the SAME belt from different angles. Use ALL of them.`
    : '';

  const response = await generateContentViaProxy({
    model: promptModel,
    contents: { parts: [...refParts, { text: template + refNote + roleLock + modelContract }] },
    config: {
      thinkingConfig: { thinkingLevel: 'HIGH' },
      responseMimeType: 'application/json',
    },
  });

  const text = extractTextFromResponse(response);
  if (!text) throw new Error('Belt prompts: AI returned no text (image may have been blocked).');

  // Tolerate array-wrapped response (Gemini drift)
  const raw = parseGeminiJson<any>(text, 'belt prompts');
  const parsed: PromptsResponse = Array.isArray(raw) ? { prompts: raw } : raw;

  validateBeltPromptsResponse(parsed, style);
  console.log(`[belt] Generated ${parsed.prompts.length} pose prompts`);
  const finalPromptPrefix = [roleLock.trim(), modelContract.trim()].filter(Boolean).join('\n\n');
  return parsed.prompts.map(p => ({
    ...p,
    prompt: withProductAudienceInstruction(
      finalPromptPrefix ? `${finalPromptPrefix}\n\n${p.prompt}` : p.prompt,
      targetAudience,
      'belt'
    ),
  }));
};

/**
 * Analyze belt → generate Allegro grid composite prompt.
 */
export const generateBeltAllegroPrompt = async (
  refs: File | File[],
  promptModel: string = 'gemini-3-pro-preview',
  targetAudience?: ProductAudience,
  referenceRoleInstruction?: string,
  modelPromptContract?: string
): Promise<string> => {
  console.log('[belt] Generating Allegro composite prompt...');
  const refParts = await buildInlineRefParts(refs);
  console.log(`[belt] Using ${refParts.length} reference image(s)`);

  const roleLock = referenceRoleInstruction?.trim()
    ? `\n\nREFERENCE ROLE LOCK:\n${referenceRoleInstruction.trim()}\n`
    : '';
  const modelContract = modelPromptContract?.trim()
    ? `\n\n${modelPromptContract.trim()}\n`
    : '';
  const refNote = refParts.length > 1
    ? referenceRoleInstruction?.trim()
      ? `\n\nNOTE: ${refParts.length} reference images are supplied with explicit roles below. Follow REFERENCE ROLE LOCK.`
      : `\n\nNOTE: ${refParts.length} reference images above show the SAME belt from different angles. Use ALL of them.`
    : '';

  const response = await generateContentViaProxy({
    model: promptModel,
    contents: {
      parts: [
        ...refParts,
        { text: withProductAudienceInstruction(BELT_ALLEGRO_PROMPT_TEMPLATE, targetAudience, 'belt') + refNote + roleLock + modelContract },
      ],
    },
    config: {
      thinkingConfig: { thinkingLevel: 'HIGH' },
      responseMimeType: 'application/json',
    },
  });

  const text = extractTextFromResponse(response);
  if (!text) throw new Error('Belt Allegro prompt: AI returned no text.');

  const raw = parseGeminiJson<any>(text, 'belt Allegro prompt');

  // Tolerate schema drift
  let promptStr: string | undefined;
  if (typeof raw === 'string') promptStr = raw;
  else if (Array.isArray(raw)) {
    const first = raw[0];
    promptStr = typeof first === 'string' ? first : (first?.prompt ?? first?.Prompt ?? first?.description);
  } else if (raw && typeof raw === 'object') {
    promptStr = raw.prompt ?? raw.Prompt ?? raw.description ?? raw.text ?? raw.data?.prompt;
  }

  if (!promptStr || promptStr.trim() === '') {
    throw new Error(`Belt Allegro: AI returned no usable prompt. Got: ${JSON.stringify(raw).substring(0, 300)}`);
  }
  const finalPromptPrefix = [roleLock.trim(), modelContract.trim()].filter(Boolean).join('\n\n');
  return withProductAudienceInstruction(
    finalPromptPrefix ? `${finalPromptPrefix}\n\n${promptStr}` : promptStr,
    targetAudience,
    'belt'
  );
};

/**
 * Generate the model picture batch (3 or 4 poses) for belts.
 * Reuses generateModelPictureBatchParallel which already handles File | File[].
 */
export const generateBeltModelImages = async (
  prompts: PicturePrompt[],
  refs: File | File[],
  onProgress: (current: number, total: number, pose: string) => void,
  imageModel: string = 'gemini-3-pro-image-preview',
  renderInstruction: string = '',
  productReferenceCount?: number
) => {
  // Override the "shoe" subject in headers — generateModelPictureBatchParallel uses
  // buildRefHeader('shoe') internally. We can't easily change that without refactoring,
  // so we modify each prompt to override the leading sentence.
  const beltOverrideHeader = buildRefHeader(productReferenceCount ?? (Array.isArray(refs) ? refs.length : 1), 'belt');
  const roleLock = renderInstruction.trim();
  const promptsWithBeltContext = prompts.map(p => ({
    ...p,
    prompt: `${beltOverrideHeader} ${roleLock ? `${roleLock} ` : ''}(Subject: BELT, not shoe.) ${p.prompt}`,
  }));
  // Cast: legacy PicturePrompt uses strict pose union; our loose type drops 'standing-on-block-alt'
  return generateModelPictureBatchParallel(
    promptsWithBeltContext as any,
    refs,
    onProgress,
    false,
    imageModel,
    'belt',
    'Preserve exact strap width, buckle, prong, holes, stitching, logo, edge finish, hardware, material, color, and proportions.'
  );
};
