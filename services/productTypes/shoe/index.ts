/**
 * Shoe product type — adapter wrapping legacy modelPictureService functions.
 * Internals will be migrated into this folder in Phase 5 (later session).
 */
import {
  createPictureModelCompleteParallel,
  generatePicturePrompts,
} from '../../modelPictureService';
import { generateImageWithOpenAI } from '../../openaiImageService';
import type { ProductTypeModule, RunOpts, PicturePrompt } from '../types';
import { generateDynamicAllegroComposite } from '../shared/dynamicAllegro';
import { productFidelityRenderLock } from '../shared/productFidelity';

const SHOE_3D_PROMPT =
  'Generate a professional 3D picture showing every detail and construction of this shoe with detailed descriptions in English. Highlight stitching, sole, vamp, heel, and material texture from multiple synthesized angles in a single composite.';

const shoe: ProductTypeModule = {
  id: 'shoe',
  label: { vi: 'Giày dép', en: 'Shoes' },
  emoji: '🥿',
  capabilities: {
    poseStyles: [
      { id: 'classic', label: { vi: 'Classic 3 pose', en: 'Classic 3-pose' }, poseCount: 3 },
      {
        id: 'dynamic',
        label: { vi: 'Dynamic 4 pose', en: 'Dynamic 4-pose' },
        poseCount: 4,
        // Match legacy createAllegroDynamicPrompt + ALLEGRO_DYNAMIC_POSES keys
        poseIds: ['cross-legs', 'step-forward', 'one-leg-up', 'sitting-extended'],
      },
    ],
    leatherMode: true,
    threeDDetail: { prompt: SHOE_3D_PROMPT },
    packshotEnabled: true,
  },

  async runModelFlow(refs: File[], opts: RunOpts) {
    if (opts.imageProvider === 'openai') {
      opts.onProgress({ step: 'prompts', detail: '[shoe] Generating shoe prompts...' });
      const prompts = await generatePicturePrompts(refs, opts.poseStyle, opts.promptModel, opts.targetAudience);
      const limitedPrompts = prompts.slice(0, Math.max(1, Math.min(opts.modelLimit || prompts.length, prompts.length)));
      const out: Array<{ prompt: PicturePrompt; image_url: string }> = [];
      const renderLock = productFidelityRenderLock('FOOTWEAR / SHOES', refs.length, 'Preserve exact toe shape, sole profile, heel height, upper panels, closures, laces, straps, buckles, logo placement, colorway, and material texture.');
      for (let i = 0; i < limitedPrompts.length; i++) {
        const prompt = limitedPrompts[i] as PicturePrompt;
        opts.onProgress({ step: 'images', current: i, total: limitedPrompts.length, detail: `[shoe/openai] ${prompt.pose}` });
        try {
          const r = await generateImageWithOpenAI({
            prompt: `Subject: FOOTWEAR / SHOES. ${renderLock} ${prompt.prompt}`,
            refs,
            model: opts.openaiModel || 'gpt-image-2',
            quality: opts.openaiQuality || 'medium',
            size: opts.openaiModelSize || opts.openaiSize || '1024x1536',
          });
          out.push({ prompt, image_url: r.objectUrl });
        } catch (error) {
          console.error(`[shoe/openai] ${prompt.pose} failed`, error);
        }
      }
      opts.onProgress({ step: 'images', current: limitedPrompts.length, total: limitedPrompts.length, detail: '[shoe/openai] done' });
      return out;
    }

    const results = await createPictureModelCompleteParallel(
      refs,
      (step, current, total, detail) => opts.onProgress({ step, current, total, detail }),
      opts.poseStyle,
      !!opts.leatherMode,
      opts.imageModel,
      opts.promptModel,
      opts.targetAudience
    );
    const limit = Math.max(1, Math.min(opts.modelLimit || results.length, results.length));
    return results.slice(0, limit) as Array<{ prompt: PicturePrompt; image_url: string }>;
  },

  async runAllegroFlow(refs: File[], opts: RunOpts) {
    return generateDynamicAllegroComposite(refs, opts, {
      id: 'shoe',
      subject: 'FOOTWEAR / SHOES',
      refSubject: 'shoe',
      audienceMode: 'wearable',
      defaultAudience: opts.targetAudience,
      subtypeHints: ['sneakers', 'sandals', 'slippers', 'boots', 'heels', 'loafers', 'kids shoes'],
      hardRules: [
        'Hero panel should use lower legs/feet only; no full model face.',
        'Preserve exact toe shape, upper panels, sole profile, heel height, closure, laces/straps/buckles, colorway, logo placement, and material texture.',
        opts.leatherMode ? 'If leather-like, increase material clarity but do not change the shoe design.' : 'Do not apply leather reinterpretation unless visible in the reference.',
      ],
    });
  },
};

export default shoe;
