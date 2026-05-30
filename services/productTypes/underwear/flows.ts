/**
 * Underwear flows — safe catalog generation for boxer shorts / underwear.
 */
import { generateContentViaProxy } from '../../geminiProxyService';
import { buildInlineRefParts, buildRefHeader } from '../../modelPictureService';
import { generateImageWithOpenAI } from '../../openaiImageService';
import { getProductAudienceSubject } from '../../productAudience';
import type { PicturePrompt, RunOpts } from '../types';
import { generateDynamicAllegroComposite } from '../shared/dynamicAllegro';
import { productFidelityRenderLock } from '../shared/productFidelity';
import {
  generateUnderwearAllegroPrompt,
  generateUnderwearModelImages,
  generateUnderwearPicturePrompts,
} from './generators';

const base64ToObjectURL = (base64Data: string, mimeType: string = 'image/jpeg'): string => {
  const byteCharacters = atob(base64Data);
  const byteArray = new Uint8Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) byteArray[i] = byteCharacters.charCodeAt(i);
  return URL.createObjectURL(new Blob([byteArray], { type: mimeType }));
};

export const runUnderwearModelFlow = async (
  refs: File[],
  opts: RunOpts
): Promise<Array<{ prompt: PicturePrompt; image_url: string }>> => {
  opts.onProgress({ step: 'prompts', detail: '[underwear] Analyzing boxer/underwear and generating safe catalog prompts...' });
  const prompts = await generateUnderwearPicturePrompts(refs, opts.promptModel, opts.targetAudience);
  const limitedPrompts = prompts.slice(0, Math.max(1, Math.min(opts.modelLimit || prompts.length, prompts.length)));

  const total = limitedPrompts.length;
  opts.onProgress({ step: 'images', current: 0, total, detail: '[underwear] Generating safe catalog images...' });

  if (opts.imageProvider === 'openai') {
    const out: Array<{ prompt: PicturePrompt; image_url: string }> = [];
    const renderLock = productFidelityRenderLock('SAFE E-COMMERCE UNDERWEAR / BOXER SHORTS', refs.length, 'Preserve exact waistband, cut, seams, print scale, motif placement, color combination, fabric texture, and label placement.');
    for (let i = 0; i < limitedPrompts.length; i++) {
      const p = limitedPrompts[i];
      opts.onProgress({ step: 'images', current: i, total, detail: `[underwear/openai] ${p.pose}` });
      try {
        const r = await generateImageWithOpenAI({
          prompt: `Subject: SAFE E-COMMERCE UNDERWEAR (${getProductAudienceSubject(opts.targetAudience, 'underwear / boxer shorts')}). ${renderLock} ${p.prompt}`,
          refs,
          model: opts.openaiModel || (opts.imageModel as any) || 'gpt-image-2',
          quality: opts.openaiQuality || 'medium',
          size: opts.openaiModelSize || opts.openaiSize || '1024x1536',
        });
        out.push({ prompt: p, image_url: r.objectUrl });
      } catch (e) {
        console.error(`[underwear/openai] ${p.pose} FAILED:`, e);
      }
    }
    opts.onProgress({ step: 'images', current: total, total, detail: '[underwear/openai] done' });
    return out;
  }

  const results = await generateUnderwearModelImages(
    limitedPrompts,
    refs,
    (current, t, pose) => {
      opts.onProgress({ step: 'images', current, total: t, detail: `[underwear/gemini] ${pose}` });
    },
    opts.imageModel
  );
  return results
    .filter(r => r.image_url && !r.error)
    .map(r => ({ prompt: r.prompt as unknown as PicturePrompt, image_url: r.image_url }));
};

export const runUnderwearAllegroFlow = async (
  refs: File[],
  opts: RunOpts
): Promise<{ prompt: string; image_url: string }> => {
  return generateDynamicAllegroComposite(refs, opts, {
    id: 'underwear',
    subject: 'SAFE E-COMMERCE UNDERWEAR / BOXER SHORTS',
    refSubject: 'underwear / boxer shorts',
    audienceMode: 'wearable',
    defaultAudience: opts.targetAudience,
    subtypeHints: ['boxer briefs', 'loose boxer shorts', 'briefs', 'panties', 'thermal underwear'],
    hardRules: [
      'Non-sexual catalog presentation only.',
      'Never show a child wearing underwear; use ghost mannequin, hanger, folded product, or flat-lay for kids.',
      'Do not emphasize anatomy or use sensual styling.',
      'Preserve exact waistband, cut, seams, print scale, motif placement, and color combination.',
    ],
  });
};
