import type { ProductTypeModule, RunOpts, PicturePrompt } from '../types';
import { runCatalogAllegroFlow, runCatalogModelFlow, type CatalogFlowConfig } from '../shared/catalogFlow';
import { CARDIGAN_ALLEGRO_PROMPT_TEMPLATE, CARDIGAN_CLASSIC_PROMPT_TEMPLATE } from './prompts';

const CARDIGAN_CONFIG: CatalogFlowConfig = {
  id: 'cardigan',
  subject: "WOMEN'S CARDIGAN / COVER-UP",
  refSubject: 'cardigan / cover-up',
  openAiSubject: 'cardigan',
  promptTemplate: CARDIGAN_CLASSIC_PROMPT_TEMPLATE,
  allegroTemplate: CARDIGAN_ALLEGRO_PROMPT_TEMPLATE,
  allowedPoses: ['front-open', 'side-layer', 'back-detail'],
  defaultAudience: 'female',
};

const cardigan: ProductTypeModule = {
  id: 'cardigan',
  label: { vi: 'Cardigan', en: 'Cardigan' },
  emoji: '🧥',
  capabilities: {
    poseStyles: [
      { id: 'classic', label: { vi: 'Catalog 3 shot', en: 'Catalog 3-shot' }, poseCount: 3 },
    ],
    leatherMode: false,
    threeDDetail: false,
    packshotEnabled: true,
  },

  async runModelFlow(refs: File[], opts: RunOpts): Promise<Array<{ prompt: PicturePrompt; image_url: string }>> {
    return runCatalogModelFlow(refs, opts, CARDIGAN_CONFIG);
  },

  async runAllegroFlow(refs: File[], opts: RunOpts) {
    return runCatalogAllegroFlow(refs, opts, CARDIGAN_CONFIG);
  },
};

export default cardigan;
