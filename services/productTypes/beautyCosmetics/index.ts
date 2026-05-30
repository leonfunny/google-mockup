import type { ProductTypeModule, RunOpts, PicturePrompt } from '../types';
import { runCatalogModelFlow, type CatalogFlowConfig } from '../shared/catalogFlow';
import { generateDynamicAllegroComposite } from '../shared/dynamicAllegro';
import { BEAUTY_COSMETICS_ALLEGRO_PROMPT_TEMPLATE, BEAUTY_COSMETICS_CLASSIC_PROMPT_TEMPLATE } from './prompts';

const BEAUTY_COSMETICS_3D_PROMPT =
  'Generate a beauty / cosmetics product detail composite on a white background: show front, side, cap/pump/lid/dropper/atomizer, label/logo layout, box or set arrangement if present, packaging material, embossing/foil, glass/plastic reflections, product shade, and texture/product surface. Preserve exact packaging identity and do not invent readable claims or new text.';

const BEAUTY_COSMETICS_CONFIG: CatalogFlowConfig = {
  id: 'beauty-cosmetics',
  subject: 'BEAUTY / COSMETICS PRODUCT',
  refSubject: 'cosmetic, perfume, skincare, mask, soap, or beauty product',
  openAiSubject: 'beauty product',
  promptTemplate: BEAUTY_COSMETICS_CLASSIC_PROMPT_TEMPLATE,
  allegroTemplate: BEAUTY_COSMETICS_ALLEGRO_PROMPT_TEMPLATE,
  allowedPoses: ['hero-packshot', 'angle-set-view', 'texture-detail-macro'],
  audienceMode: 'object',
};

const beautyCosmetics: ProductTypeModule = {
  id: 'beauty-cosmetics',
  label: { vi: 'Mỹ phẩm', en: 'Beauty' },
  emoji: '🧴',
  capabilities: {
    poseStyles: [
      { id: 'classic', label: { vi: 'Beauty catalog 3 shot', en: 'Beauty catalog 3-shot' }, poseCount: 3 },
    ],
    leatherMode: false,
    threeDDetail: { prompt: BEAUTY_COSMETICS_3D_PROMPT },
    packshotEnabled: true,
  },

  async runModelFlow(refs: File[], opts: RunOpts): Promise<Array<{ prompt: PicturePrompt; image_url: string }>> {
    return runCatalogModelFlow(refs, opts, BEAUTY_COSMETICS_CONFIG);
  },

  async runAllegroFlow(refs: File[], opts: RunOpts) {
    return generateDynamicAllegroComposite(refs, opts, {
      id: 'beauty-cosmetics',
      subject: 'BEAUTY / COSMETICS PRODUCT',
      refSubject: 'cosmetic, perfume, skincare, mask, soap, or beauty product',
      audienceMode: 'object',
      openAiSubject: 'beauty product',
      subtypeHints: ['perfume', 'skincare bottle', 'serum', 'cream jar', 'tube', 'mask pack', 'soap', 'lip balm', 'cosmetic box', 'beauty set'],
      hardRules: [
        'Use product-only marketplace-safe cosmetics photography. No model, no hands, no face, no skin application, no before/after, no medical or skin-result visualization.',
        'Hero panel should be a clean primary packshot on pure white or very light studio background; product should fill roughly 75-90% of the panel while remaining fully visible.',
        'Preserve exact packaging shape, cap/pump/lid/dropper/atomizer, label layout, logo/text placement, box design, seals, color palette, material finish, transparent liquid color, product shade, embossing/foil, and set arrangement.',
        'Do not invent readable label text, claims, certification marks, SPF numbers, ingredient text, scent names, capacities, awards, barcode overlays, promotional badges, price tags, watermarks, or extra brand logos.',
        'If small label text cannot be reproduced accurately, keep the same layout and approximate neutral micro-text style; never replace it with unrelated readable words.',
        'Right-side panels should show packaging angle/detail plus macro texture/detail or a minimal product swatch only when truthful for the product type; no lifestyle props or clutter.',
      ],
    });
  },
};

export default beautyCosmetics;
