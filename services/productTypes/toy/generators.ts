/**
 * Toy / kids accessory Gemini calls.
 */
import { generateContentViaProxy, generateContentBatch, extractTextFromResponse, type BatchRequest } from '../../geminiProxyService';
import {
  buildInlineRefParts,
  buildRefHeader,
  parseGeminiJson,
} from '../../modelPictureService';
import { withProductAudienceInstruction, type ProductAudience } from '../../productAudience';
import type { PicturePrompt } from '../types';
import { productFidelityRenderLock } from '../shared/productFidelity';
import {
  TOY_ALLEGRO_PROMPT_TEMPLATE,
  TOY_CLASSIC_PROMPT_TEMPLATE,
} from './prompts';

interface PromptsResponse {
  prompts: PicturePrompt[];
}

const ALLOWED_POSES = new Set(['child-wrist-closeup', 'flat-lay', 'detail-macro']);

const base64ToObjectURL = (base64Data: string, mimeType: string = 'image/png'): string => {
  const byteCharacters = atob(base64Data);
  const byteArray = new Uint8Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) byteArray[i] = byteCharacters.charCodeAt(i);
  return URL.createObjectURL(new Blob([byteArray], { type: mimeType }));
};

const toySafetySuffix = `\n\nMANDATORY CHILD-SAFE OVERRIDE:
- The item is a children's toy / kids accessory.
- Prefer product-only, display stand, mannequin wrist, or cropped forearm/wrist.
- If a wrist is shown, keep fingers, palm, and nails fully outside the frame.
- Malformed fingers, extra fingers, melted skin, distorted joints, or ambiguous hand anatomy are unacceptable.
- No child face, no mature fashion styling, no adult jewelry/watch reinterpretation.
- Product must remain the focal point.`;

const validateToyPromptsResponse = (resp: any): void => {
  if (!resp || !Array.isArray(resp.prompts)) {
    throw new Error('Toy prompts: missing "prompts" array');
  }
  if (resp.prompts.length !== 3) {
    throw new Error(`Toy prompts: expected 3 prompts, got ${resp.prompts.length}`);
  }
  for (const p of resp.prompts) {
    if (!p.pose || !p.prompt) {
      throw new Error(`Toy prompt missing pose/prompt: ${JSON.stringify(p).substring(0, 100)}`);
    }
    if (!ALLOWED_POSES.has(p.pose)) {
      console.warn(`[toy] unexpected pose "${p.pose}" - accepting anyway`);
    }
  }
};

export const generateToyPicturePrompts = async (
  refs: File | File[],
  promptModel: string = 'gemini-3-pro-preview',
  targetAudience?: ProductAudience
): Promise<PicturePrompt[]> => {
  console.log('[toy] Generating kids toy/accessory prompts...');
  const refParts = await buildInlineRefParts(refs);
  const refNote = refParts.length > 1
    ? `\n\nNOTE: ${refParts.length} reference images above show the SAME toy/accessory from different angles. Use ALL of them.`
    : '';

  const template = withProductAudienceInstruction(
    TOY_CLASSIC_PROMPT_TEMPLATE + toySafetySuffix,
    targetAudience || 'kids',
    "children's toy / kids accessory"
  );

  const response = await generateContentViaProxy({
    model: promptModel,
    contents: { parts: [...refParts, { text: template + refNote }] },
    config: {
      thinkingConfig: { thinkingLevel: 'HIGH' },
      responseMimeType: 'application/json',
    },
  });

  const text = extractTextFromResponse(response);
  if (!text) throw new Error('Toy prompts: AI returned no text.');

  const raw = parseGeminiJson<any>(text, 'toy prompts');
  const parsed: PromptsResponse = Array.isArray(raw) ? { prompts: raw } : raw;
  validateToyPromptsResponse(parsed);

  return parsed.prompts.map(p => ({
    ...p,
    prompt: withProductAudienceInstruction(
      `${p.prompt}${toySafetySuffix}`,
      targetAudience || 'kids',
      "children's toy / kids accessory"
    ),
  }));
};

export const generateToyAllegroPrompt = async (
  refs: File | File[],
  promptModel: string = 'gemini-3-pro-preview',
  targetAudience?: ProductAudience
): Promise<string> => {
  console.log('[toy] Generating Allegro composite prompt...');
  const refParts = await buildInlineRefParts(refs);
  const refNote = refParts.length > 1
    ? `\n\nNOTE: ${refParts.length} reference images above show the SAME toy/accessory from different angles. Use ALL of them.`
    : '';

  const response = await generateContentViaProxy({
    model: promptModel,
    contents: {
      parts: [
        ...refParts,
        {
          text: withProductAudienceInstruction(
            TOY_ALLEGRO_PROMPT_TEMPLATE + toySafetySuffix,
            targetAudience || 'kids',
            "children's toy / kids accessory"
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
  if (!text) throw new Error('Toy Allegro prompt: AI returned no text.');
  const raw = parseGeminiJson<any>(text, 'toy Allegro prompt');

  const promptStr = typeof raw === 'string'
    ? raw
    : Array.isArray(raw)
      ? (typeof raw[0] === 'string' ? raw[0] : raw[0]?.prompt)
      : raw?.prompt;

  if (!promptStr || String(promptStr).trim() === '') {
    throw new Error(`Toy Allegro: AI returned no usable prompt. Got: ${JSON.stringify(raw).substring(0, 300)}`);
  }

  return withProductAudienceInstruction(
    `${promptStr}${toySafetySuffix}`,
    targetAudience || 'kids',
    "children's toy / kids accessory"
  );
};

export const generateToyModelImages = async (
  prompts: PicturePrompt[],
  refs: File | File[],
  onProgress: (current: number, total: number, pose: string) => void,
  imageModel: string = 'gemini-3-pro-image-preview'
): Promise<Array<{ prompt: PicturePrompt; image_url: string; error?: string }>> => {
  const refParts = await buildInlineRefParts(refs);
  const refHeader = buildRefHeader(refParts.length, "children's toy / kids accessory");
  const renderLock = productFidelityRenderLock(
    "CHILDREN'S TOY / KIDS ACCESSORY",
    refParts.length,
    'Preserve exact character face, motif, colors, strap/shape, plastic/rubber finish, printed details, seams, accessories, and packaging or tag layout.'
  );

  const requests: BatchRequest[] = prompts.map((promptData) => ({
    model: imageModel,
    contents: {
      parts: [
        ...refParts,
        {
          text: `${refHeader} (Subject: CHILDREN'S TOY / KIDS ACCESSORY, not shoes, not clothing.) ${renderLock} ${promptData.prompt}`,
        },
      ],
    },
    config: {
      responseModalities: ['IMAGE'],
      imageConfig: { imageSize: '2K' },
    },
  }));

  const batchResponse = await generateContentBatch(requests);
  return batchResponse.results.map((result, index) => {
    const prompt = prompts[index];
    onProgress(index + 1, prompts.length, prompt.pose);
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
      const message = error instanceof Error ? error.message : String(error);
      console.error(`[toy] Failed to generate ${prompt.pose}:`, message);
      return { prompt, image_url: '', error: message };
    }
  });
};
