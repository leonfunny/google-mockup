import type { ProductTypeModule, RunOpts, PicturePrompt } from '../types';
import { runCatalogAllegroFlow, runCatalogModelFlow, type CatalogFlowConfig } from '../shared/catalogFlow';
import { KIDS_BAG_ALLEGRO_PROMPT_TEMPLATE, KIDS_BAG_CLASSIC_PROMPT_TEMPLATE } from './prompts';

const KIDS_BAG_CONFIG: CatalogFlowConfig = {
  id: 'kids-bag',
  subject: "CHILDREN'S NOVELTY BAG",
  refSubject: "children's novelty bag",
  openAiSubject: 'kids novelty bag',
  promptTemplate: KIDS_BAG_CLASSIC_PROMPT_TEMPLATE,
  allegroTemplate: KIDS_BAG_ALLEGRO_PROMPT_TEMPLATE,
  allowedPoses: ['child-hand-carry', 'flat-lay', 'detail-macro'],
  forceAudience: 'kids',
};

const kidsBag: ProductTypeModule = {
  id: 'kids-bag',
  label: { vi: 'Túi trẻ em', en: 'Kids Bag' },
  emoji: '👜',
  capabilities: {
    poseStyles: [
      { id: 'classic', label: { vi: 'Catalog 3 shot', en: 'Catalog 3-shot' }, poseCount: 3 },
    ],
    leatherMode: false,
    threeDDetail: false,
    packshotEnabled: true,
  },

  async runModelFlow(refs: File[], opts: RunOpts): Promise<Array<{ prompt: PicturePrompt; image_url: string }>> {
    return runCatalogModelFlow(refs, { ...opts, targetAudience: 'kids' }, KIDS_BAG_CONFIG);
  },

  async runAllegroFlow(refs: File[], opts: RunOpts) {
    return runCatalogAllegroFlow(refs, { ...opts, targetAudience: 'kids' }, KIDS_BAG_CONFIG);
  },
};

export default kidsBag;
