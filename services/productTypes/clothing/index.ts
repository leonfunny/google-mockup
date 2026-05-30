/**
 * Clothing product type — adapter wrapping legacy createClothingComplete.
 *
 * NOTE: Legacy clothing flow is bundled (createClothingComplete returns packshot+model+allegro
 * in 1 call). Adapter splits the bundled response into separate flow calls. This means
 * runModelFlow and runAllegroFlow each invoke the bundled function — wasteful but matches
 * legacy behavior. Phase 5 migrate will split into independent calls.
 */
import {
  createClothingComplete,
  generateClothingModelPrompts,
} from '../../modelPictureService';
import { generateImageWithOpenAI } from '../../openaiImageService';
import type { ProductTypeModule, RunOpts, PicturePrompt } from '../types';
import { generateDynamicAllegroComposite } from '../shared/dynamicAllegro';
import { productFidelityRenderLock } from '../shared/productFidelity';

const clothing: ProductTypeModule = {
  id: 'clothing',
  label: { vi: 'Quần áo', en: 'Clothing' },
  emoji: '👗',
  capabilities: {
    poseStyles: [
      { id: 'classic', label: { vi: 'Classic 3 pose', en: 'Classic 3-pose' }, poseCount: 3 },
    ],
    leatherMode: false,
    threeDDetail: false,
    packshotEnabled: true,
  },

  async runModelFlow(refs: File[], opts: RunOpts) {
    if (opts.imageProvider === 'openai') {
      const file = refs[0];
      opts.onProgress({ step: 'prompts', detail: '[clothing] Generating model prompts...' });
      const prompts = await generateClothingModelPrompts(file, opts.promptModel, opts.targetAudience);
      const limitedPrompts = prompts.slice(0, Math.max(1, Math.min(opts.modelLimit || prompts.length, prompts.length)));
      const out: Array<{ prompt: PicturePrompt; image_url: string }> = [];
      const renderLock = productFidelityRenderLock('CLOTHING / APPAREL', refs.length, 'Preserve exact garment type, silhouette, length, neckline, sleeves, closure, pockets, seams, print, colorway, fabric texture, trim, and label placement.');
      for (let i = 0; i < limitedPrompts.length; i++) {
        const prompt = limitedPrompts[i] as unknown as PicturePrompt;
        opts.onProgress({ step: 'images', current: i, total: limitedPrompts.length, detail: `[clothing/openai] ${prompt.pose}` });
        try {
          const r = await generateImageWithOpenAI({
            prompt: `Subject: CLOTHING / APPAREL. ${renderLock} ${prompt.prompt}`,
            refs,
            model: opts.openaiModel || 'gpt-image-2',
            quality: opts.openaiQuality || 'medium',
            size: opts.openaiModelSize || opts.openaiSize || '1024x1536',
          });
          out.push({ prompt, image_url: r.objectUrl });
        } catch (error) {
          console.error(`[clothing/openai] ${prompt.pose} failed`, error);
        }
      }
      opts.onProgress({ step: 'images', current: limitedPrompts.length, total: limitedPrompts.length, detail: '[clothing/openai] done' });
      return out;
    }

    // Legacy clothing returns bundled. Take only model part for this flow.
    const file = refs[0]; // Legacy still single-file
    const bundled = await createClothingComplete(
      file,
      (step, current, total, detail) => opts.onProgress({ step, current, total, detail }),
      opts.imageModel,
      opts.promptModel,
      opts.targetAudience
    );
    return bundled.model
      .filter(r => r.image_url && !r.error)
      .slice(0, Math.max(1, Math.min(opts.modelLimit || bundled.model.length, bundled.model.length)))
      .map(r => ({ prompt: r.prompt as unknown as PicturePrompt, image_url: r.image_url }));
  },

  async runAllegroFlow(refs: File[], opts: RunOpts) {
    return generateDynamicAllegroComposite(refs, opts, {
      id: 'clothing',
      subject: 'CLOTHING / APPAREL',
      refSubject: 'clothing item',
      audienceMode: 'wearable',
      defaultAudience: opts.targetAudience,
      subtypeHints: ['top', 'pants', 'jacket', 'skirt', 'shirt', 'leggings', 'set', 'ghost mannequin if needed'],
      hardRules: [
        'Use adult/child model only when the garment is meant to be worn; otherwise use ghost mannequin or flat-lay.',
        'Preserve exact garment type, silhouette, length, neckline, sleeves, closure, pockets, seams, print, colorway, and fabric texture.',
        'Do not turn one garment subtype into another.',
      ],
    });
  },
};

export default clothing;
