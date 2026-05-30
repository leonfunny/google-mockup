/**
 * Toy / kids accessory flows for /auto.
 */
import { generateContentViaProxy } from '../../geminiProxyService';
import { buildInlineRefParts, buildRefHeader } from '../../modelPictureService';
import { generateImageWithOpenAI } from '../../openaiImageService';
import { getProductAudienceSubject } from '../../productAudience';
import type { RunOpts, PicturePrompt } from '../types';
import { generateDynamicAllegroComposite } from '../shared/dynamicAllegro';
import { productFidelityRenderLock } from '../shared/productFidelity';
import {
  generateToyAllegroPrompt,
  generateToyModelImages,
  generateToyPicturePrompts,
} from './generators';

const base64ToObjectURL = (base64Data: string, mimeType: string = 'image/png'): string => {
  const byteCharacters = atob(base64Data);
  const byteArray = new Uint8Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) byteArray[i] = byteCharacters.charCodeAt(i);
  return URL.createObjectURL(new Blob([byteArray], { type: mimeType }));
};

export const runToyModelFlow = async (
  refs: File[],
  opts: RunOpts
): Promise<Array<{ prompt: PicturePrompt; image_url: string }>> => {
  opts.onProgress({ step: 'prompts', detail: '[toy] Analyzing toy/accessory and generating prompts...' });
  const prompts = await generateToyPicturePrompts(refs, opts.promptModel, opts.targetAudience || 'kids');
  const limitedPrompts = prompts.slice(0, Math.max(1, Math.min(opts.modelLimit || prompts.length, prompts.length)));

  const total = limitedPrompts.length;
  opts.onProgress({ step: 'images', current: 0, total, detail: '[toy] Generating product images...' });

  if (opts.imageProvider === 'openai') {
    const out: Array<{ prompt: PicturePrompt; image_url: string }> = [];
    const renderLock = productFidelityRenderLock("CHILDREN'S TOY / KIDS ACCESSORY", refs.length, 'Preserve exact character face, motif, colors, strap/shape, plastic/rubber finish, printed details, seams, accessories, and packaging or tag layout.');
    for (let i = 0; i < limitedPrompts.length; i++) {
      const p = limitedPrompts[i];
      opts.onProgress({ step: 'images', current: i, total, detail: `[toy/openai] ${p.pose}` });
      try {
        const r = await generateImageWithOpenAI({
          prompt: `Subject: CHILDREN'S TOY / KIDS ACCESSORY (${getProductAudienceSubject(opts.targetAudience || 'kids', 'toy accessory')}). ${renderLock} ${p.prompt}`,
          refs,
          model: opts.openaiModel || (opts.imageModel as any) || 'gpt-image-2',
          quality: opts.openaiQuality || 'medium',
          size: opts.openaiModelSize || opts.openaiSize || '1024x1024',
        });
        out.push({ prompt: p, image_url: r.objectUrl });
        console.log(`[toy/openai] ${p.pose} OK ${r.elapsedMs}ms ~$${r.costUsd.toFixed(3)}`);
      } catch (e) {
        console.error(`[toy/openai] ${p.pose} FAILED:`, e);
      }
    }
    opts.onProgress({ step: 'images', current: total, total, detail: '[toy/openai] done' });
    return out;
  }

  const results = await generateToyModelImages(
    limitedPrompts,
    refs,
    (current, t, pose) => opts.onProgress({ step: 'images', current, total: t, detail: `[toy/gemini] ${pose}` }),
    opts.imageModel
  );

  return results
    .filter(r => r.image_url && !r.error)
    .map(r => ({ prompt: r.prompt, image_url: r.image_url }));
};

export const runToyAllegroFlow = async (
  refs: File[],
  opts: RunOpts
): Promise<{ prompt: string; image_url: string }> => {
  return generateDynamicAllegroComposite(refs, { ...opts, targetAudience: opts.targetAudience || 'kids' }, {
    id: 'toy',
    subject: "CHILDREN'S TOY / KIDS ACCESSORY",
    refSubject: "children's toy / kids accessory",
    audienceMode: 'wearable',
    forceAudience: 'kids',
    subtypeHints: ['toy watch', 'LED wristband', 'bracelet toy', 'plush toy', 'doll', 'toy car', 'blocks', 'puzzle', 'novelty band'],
    hardRules: [
      'Most toys are product-only; use child hand/wrist crop only for wrist-worn or hand-carried toys.',
      'Never show child face or body emphasis.',
      'Do not turn a toy into adult jewelry, a smartwatch, shoes, clothing, or a fashion accessory.',
      'Preserve exact character face, motif, colors, strap/shape, plastic/rubber finish, and printed details.',
    ],
  });
};
