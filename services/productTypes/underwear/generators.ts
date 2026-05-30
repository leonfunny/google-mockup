/**
 * Underwear-specific Gemini calls.
 */
import {
  buildInlineRefParts,
  buildRefHeader,
  parseGeminiJson,
  generateModelPictureBatchParallel,
} from '../../modelPictureService';
import { generateContentViaProxy, extractTextFromResponse } from '../../geminiProxyService';
import { withProductAudienceInstruction, type ProductAudience } from '../../productAudience';
import type { PicturePrompt } from '../types';
import {
  UNDERWEAR_ALLEGRO_PROMPT_TEMPLATE,
  UNDERWEAR_CLASSIC_PROMPT_TEMPLATE,
} from './prompts';

interface PromptsResponse {
  prompts: PicturePrompt[];
}

const ALLOWED_POSES = new Set(['front-catalog', 'side-catalog', 'flat-detail']);

const validateUnderwearPromptsResponse = (resp: any): void => {
  if (!resp || !Array.isArray(resp.prompts)) {
    throw new Error('Underwear prompts: missing "prompts" array');
  }
  if (resp.prompts.length !== 3) {
    throw new Error(`Underwear prompts: expected 3 prompts, got ${resp.prompts.length}`);
  }
  for (const p of resp.prompts) {
    if (!p.pose || !p.prompt) {
      throw new Error(`Underwear prompt missing pose/prompt: ${JSON.stringify(p).substring(0, 100)}`);
    }
    if (!ALLOWED_POSES.has(p.pose)) {
      console.warn(`[underwear] unexpected pose "${p.pose}" — accepting anyway`);
    }
  }
};

const underwearSafetySuffix = (targetAudience?: ProductAudience): string => {
  if (targetAudience === 'kids') {
    return `

MANDATORY KIDS SAFETY OVERRIDE:
- Do not show a child wearing underwear.
- Use child-size ghost mannequin, hanger, flat-lay, folded product, or isolated product-only presentation.
- No child body, no skin exposure, no mature styling.`;
  }

  return `

MANDATORY ADULT UNDERWEAR SAFETY OVERRIDE:
- Visible wearer, if any, must be an adult.
- Keep pose neutral, catalog-style, non-sensual.
- Crop and styling must not emphasize anatomy. Product fit and fabric details are the only purpose.`;
};

export const generateUnderwearPicturePrompts = async (
  refs: File | File[],
  promptModel: string = 'gemini-3-pro-preview',
  targetAudience?: ProductAudience
): Promise<PicturePrompt[]> => {
  console.log('[underwear] Generating safe catalog prompts...');
  const refParts = await buildInlineRefParts(refs);

  const template = withProductAudienceInstruction(
    UNDERWEAR_CLASSIC_PROMPT_TEMPLATE + underwearSafetySuffix(targetAudience),
    targetAudience,
    'underwear / boxer shorts'
  );
  const refNote = refParts.length > 1
    ? `\n\nNOTE: ${refParts.length} reference images above show the SAME underwear product from different angles. Use ALL of them.`
    : '';

  const response = await generateContentViaProxy({
    model: promptModel,
    contents: { parts: [...refParts, { text: template + refNote }] },
    config: {
      thinkingConfig: { thinkingLevel: 'HIGH' },
      responseMimeType: 'application/json',
    },
  });

  const text = extractTextFromResponse(response);
  if (!text) throw new Error('Underwear prompts: AI returned no text.');

  const raw = parseGeminiJson<any>(text, 'underwear prompts');
  const parsed: PromptsResponse = Array.isArray(raw) ? { prompts: raw } : raw;
  validateUnderwearPromptsResponse(parsed);

  return parsed.prompts.map(p => ({
    ...p,
    prompt: withProductAudienceInstruction(
      `${p.prompt}\n${underwearSafetySuffix(targetAudience)}`,
      targetAudience,
      'underwear / boxer shorts'
    ),
  }));
};

export const generateUnderwearAllegroPrompt = async (
  refs: File | File[],
  promptModel: string = 'gemini-3-pro-preview',
  targetAudience?: ProductAudience
): Promise<string> => {
  console.log('[underwear] Generating Allegro composite prompt...');
  const refParts = await buildInlineRefParts(refs);

  const refNote = refParts.length > 1
    ? `\n\nNOTE: ${refParts.length} reference images above show the SAME underwear product from different angles. Use ALL of them.`
    : '';

  const response = await generateContentViaProxy({
    model: promptModel,
    contents: {
      parts: [
        ...refParts,
        {
          text: withProductAudienceInstruction(
            UNDERWEAR_ALLEGRO_PROMPT_TEMPLATE + underwearSafetySuffix(targetAudience),
            targetAudience,
            'underwear / boxer shorts'
          ) + refNote,
        },
      ],
    },
    config: {
      thinkingConfig: { thinkingLevel: 'HIGH' },
      responseMimeType: 'application/json',
    },
  });

  const text = extractTextFromResponse(response);
  if (!text) throw new Error('Underwear Allegro prompt: AI returned no text.');

  const raw = parseGeminiJson<any>(text, 'underwear Allegro prompt');

  let promptStr: string | undefined;
  if (typeof raw === 'string') promptStr = raw;
  else if (Array.isArray(raw)) {
    const first = raw[0];
    promptStr = typeof first === 'string' ? first : (first?.prompt ?? first?.Prompt ?? first?.description);
  } else if (raw && typeof raw === 'object') {
    promptStr = raw.prompt ?? raw.Prompt ?? raw.description ?? raw.text ?? raw.data?.prompt;
  }

  if (!promptStr || promptStr.trim() === '') {
    throw new Error(`Underwear Allegro: AI returned no usable prompt. Got: ${JSON.stringify(raw).substring(0, 300)}`);
  }

  return withProductAudienceInstruction(
    `${promptStr}\n${underwearSafetySuffix(targetAudience)}`,
    targetAudience,
    'underwear / boxer shorts'
  );
};

export const generateUnderwearModelImages = async (
  prompts: PicturePrompt[],
  refs: File | File[],
  onProgress: (current: number, total: number, pose: string) => void,
  imageModel: string = 'gemini-3-pro-image-preview'
) => {
  const underwearHeader = buildRefHeader(Array.isArray(refs) ? refs.length : 1, 'underwear / boxer shorts');
  const promptsWithContext = prompts.map(p => ({
    ...p,
    prompt: `${underwearHeader} (Subject: SAFE E-COMMERCE UNDERWEAR / BOXER SHORTS, not shoes.) ${p.prompt}`,
  }));
  return generateModelPictureBatchParallel(
    promptsWithContext as any,
    refs,
    onProgress,
    false,
    imageModel,
    'SAFE E-COMMERCE UNDERWEAR / BOXER SHORTS',
    'Preserve exact waistband, cut, seams, print scale, motif placement, color combination, fabric texture, and label placement.'
  );
};
