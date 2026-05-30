import type { ProductTypeModule, RunOpts, PicturePrompt } from '../types';
import { runCatalogModelFlow, runCatalogAllegroFlow, type CatalogFlowConfig } from '../shared/catalogFlow';
import { generateDynamicAllegroComposite } from '../shared/dynamicAllegro';
import { BAG_ALLEGRO_PROMPT_TEMPLATE, BAG_CLASSIC_PROMPT_TEMPLATE } from './prompts';

const BAG_3D_PROMPT =
  'Generate a professional product detail composite for this handbag / bag: show front, side, back, inside/closure, strap/handle attachments, hardware, seams, base, material grain, and scale on a white background.';

const BAG_CONFIG: CatalogFlowConfig = {
  id: 'bag',
  subject: 'HANDBAG / BAG',
  refSubject: 'handbag, shoulder bag, backpack, shopper, or fashion bag',
  openAiSubject: 'fashion bag',
  promptTemplate: BAG_CLASSIC_PROMPT_TEMPLATE,
  allegroTemplate: BAG_ALLEGRO_PROMPT_TEMPLATE,
  allowedPoses: ['studio-packshot', 'front-carry', 'model-packshot-composite'],
  defaultAudience: 'female',
};

const bag: ProductTypeModule = {
  id: 'bag',
  label: { vi: 'Túi xách', en: 'Bag' },
  emoji: '👜',
  capabilities: {
    poseStyles: [
      { id: 'classic', label: { vi: 'Brand model 3 pose', en: 'Brand model 3-pose' }, poseCount: 3 },
    ],
    leatherMode: false,
    threeDDetail: { prompt: BAG_3D_PROMPT },
    packshotEnabled: true,
  },

  async runModelFlow(refs: File[], opts: RunOpts): Promise<Array<{ prompt: PicturePrompt; image_url: string }>> {
    return runCatalogModelFlow(refs, opts, BAG_CONFIG);
  },

  async runAllegroFlow(refs: File[], opts: RunOpts) {
    return runCatalogAllegroFlow(refs, opts, BAG_CONFIG);
  },
};

export default bag;
