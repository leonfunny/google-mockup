import type { ProductTypeModule, RunOpts, PicturePrompt } from '../types';
import { runCatalogAllegroFlow, runCatalogModelFlow, type CatalogFlowConfig } from '../shared/catalogFlow';
import { DRESS_ALLEGRO_PROMPT_TEMPLATE, DRESS_CLASSIC_PROMPT_TEMPLATE } from './prompts';

const DRESS_CONFIG: CatalogFlowConfig = {
  id: 'dress',
  subject: "WOMEN'S DRESS",
  refSubject: 'dress',
  openAiSubject: 'dress',
  promptTemplate: DRESS_CLASSIC_PROMPT_TEMPLATE,
  allegroTemplate: DRESS_ALLEGRO_PROMPT_TEMPLATE,
  allowedPoses: ['front', 'side', 'back'],
  defaultAudience: 'female',
};

const dress: ProductTypeModule = {
  id: 'dress',
  label: { vi: 'Váy', en: 'Dress' },
  emoji: '👗',
  capabilities: {
    poseStyles: [
      { id: 'classic', label: { vi: 'Catalog 3 shot', en: 'Catalog 3-shot' }, poseCount: 3 },
    ],
    leatherMode: false,
    threeDDetail: false,
    packshotEnabled: true,
  },

  async runModelFlow(refs: File[], opts: RunOpts): Promise<Array<{ prompt: PicturePrompt; image_url: string }>> {
    return runCatalogModelFlow(refs, opts, DRESS_CONFIG);
  },

  async runAllegroFlow(refs: File[], opts: RunOpts) {
    return runCatalogAllegroFlow(refs, opts, DRESS_CONFIG);
  },
};

export default dress;
