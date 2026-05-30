import type { ProductTypeModule, RunOpts, PicturePrompt } from '../types';
import { runCatalogModelFlow, type CatalogFlowConfig } from '../shared/catalogFlow';
import { generateDynamicAllegroComposite } from '../shared/dynamicAllegro';
import { HEADWEAR_ALLEGRO_PROMPT_TEMPLATE, HEADWEAR_CLASSIC_PROMPT_TEMPLATE } from './prompts';

const HEADWEAR_3D_PROMPT =
  'Generate a professional product detail composite for this hat / cap / headwear: show front, side, back, crown, brim/visor, stitching, strap/buckle or trim, embroidery/logo patch, and material texture on a white background.';

const HEADWEAR_CONFIG: CatalogFlowConfig = {
  id: 'headwear',
  subject: 'HAT / CAP / HEADWEAR',
  refSubject: 'hat, cap, visor, beanie, beret, or headwear accessory',
  openAiSubject: 'hat or cap',
  promptTemplate: HEADWEAR_CLASSIC_PROMPT_TEMPLATE,
  allegroTemplate: HEADWEAR_ALLEGRO_PROMPT_TEMPLATE,
  allowedPoses: ['front-worn', 'side-worn', 'seated-worn'],
  defaultAudience: 'female',
};

const headwear: ProductTypeModule = {
  id: 'headwear',
  label: { vi: 'Mũ/Nón', en: 'Headwear' },
  emoji: '🧢',
  capabilities: {
    poseStyles: [
      { id: 'classic', label: { vi: 'Brand model 3 pose', en: 'Brand model 3-pose' }, poseCount: 3 },
    ],
    leatherMode: false,
    threeDDetail: { prompt: HEADWEAR_3D_PROMPT },
    packshotEnabled: true,
  },

  async runModelFlow(refs: File[], opts: RunOpts): Promise<Array<{ prompt: PicturePrompt; image_url: string }>> {
    return runCatalogModelFlow(refs, opts, HEADWEAR_CONFIG);
  },

  async runAllegroFlow(refs: File[], opts: RunOpts) {
    return generateDynamicAllegroComposite(refs, opts, {
      id: 'headwear',
      subject: 'HAT / CAP / HEADWEAR',
      refSubject: 'hat, cap, visor, beanie, beret, or headwear accessory',
      audienceMode: 'wearable',
      defaultAudience: opts.targetAudience || 'female',
      openAiSubject: 'hat or cap',
      subtypeHints: ['cap', 'baseball cap', 'visor', 'beanie', 'beret', 'bucket hat', 'straw hat', 'felt hat', 'winter hat', 'casquette'],
      hardRules: [
        'Use the same clean Royal Fashion white-studio standard as the footwear and bag model images: white backdrop, white blocks/steps when useful, crisp diffused light, subtle light-grey shadow depth, premium e-commerce styling.',
        'Hero panel should use the narrowest truthful target-audience head-and-shoulders or upper-chest crop wearing the exact headwear; product must be more important than face, hair, makeup, or outfit.',
        'Headwear plus the necessary head/shoulder area should occupy roughly 60-70% of the hero panel; keep crown, brim/visor, logo/patch/embroidery, strap, and material readable.',
        'Preserve exact crown shape, brim/visor curve, panel layout, seams, stitching, strap/buckle/back closure, button, embroidery/patch/logo placement, colorway, trim, and material texture.',
        'Right-side panels should show product-only 3/4/front view plus macro or secondary side/back detail; no lifestyle props, no marketplace logos, no price tags.',
      ],
    });
  },
};

export default headwear;
