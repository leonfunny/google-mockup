/**
 * Underwear / boxer shorts product type module.
 */
import type { PicturePrompt, ProductTypeModule, RunOpts } from '../types';
import { runUnderwearAllegroFlow, runUnderwearModelFlow } from './flows';

const underwear: ProductTypeModule = {
  id: 'underwear',
  label: { vi: 'Đồ lót / Boxer', en: 'Underwear / Boxers' },
  emoji: '🩲',
  capabilities: {
    poseStyles: [
      { id: 'classic', label: { vi: 'Catalog 3 ảnh', en: 'Catalog 3-shot' }, poseCount: 3 },
    ],
    leatherMode: false,
    threeDDetail: false,
    packshotEnabled: true,
  },

  async runModelFlow(refs: File[], opts: RunOpts): Promise<Array<{ prompt: PicturePrompt; image_url: string }>> {
    return runUnderwearModelFlow(refs, opts);
  },

  async runAllegroFlow(refs: File[], opts: RunOpts) {
    return runUnderwearAllegroFlow(refs, opts);
  },
};

export default underwear;
