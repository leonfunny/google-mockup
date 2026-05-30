/**
 * Belt product type module — full new implementation.
 */
import type { ProductTypeModule, RunOpts, PicturePrompt } from '../types';
import { runBeltModelFlow, runBeltAllegroFlow } from './flows';

const BELT_3D_PROMPT =
  'Generate a professional 3D detail visualization of the belt buckle assembly mechanism, edge stitching pattern, hole punches with reinforced eyelets, and material grain texture (leather pores or weave fibers). Single composite image showing buckle from multiple synthesized angles. Hyper-realistic 8K, microscopic clarity. White background.';

const belt: ProductTypeModule = {
  id: 'belt',
  label: { vi: 'Thắt lưng', en: 'Belt' },
  emoji: '🪢',
  capabilities: {
    poseStyles: [
      { id: 'classic', label: { vi: 'Brand model 3 pose', en: 'Brand model 3-pose' }, poseCount: 3 },
      {
        id: 'dynamic',
        label: { vi: 'Brand dynamic 4 pose', en: 'Brand dynamic 4-pose' },
        poseCount: 4,
        poseIds: ['standing-on-block', 'step-forward', 'seated-casual', 'standing-on-block-alt'],
      },
    ],
    leatherMode: false, // belts are usually already leather-friendly in base prompt
    threeDDetail: { prompt: BELT_3D_PROMPT },
    packshotEnabled: true,
  },

  async runModelFlow(refs: File[], opts: RunOpts): Promise<Array<{ prompt: PicturePrompt; image_url: string }>> {
    return runBeltModelFlow(refs, opts);
  },

  async runAllegroFlow(refs: File[], opts: RunOpts) {
    return runBeltAllegroFlow(refs, opts);
  },
};

export default belt;
