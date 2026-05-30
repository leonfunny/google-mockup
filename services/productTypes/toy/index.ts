/**
 * Toy / kids accessory product type.
 */
import type { ProductTypeModule, RunOpts, PicturePrompt } from '../types';
import { runToyAllegroFlow, runToyModelFlow } from './flows';

const TOY_3D_PROMPT =
  "Generate a professional product detail visualization of this children's toy / kids accessory. Show construction details such as plastic/rubber strap, clasp, holes, LED/light window, character face, rounded edges, color layers, and material finish from multiple synthesized angles in one clean white-background composite. Child-safe catalog style, hyper-realistic, razor-sharp.";

const toy: ProductTypeModule = {
  id: 'toy',
  label: { vi: 'Đồ chơi', en: 'Toy' },
  emoji: '🧸',
  capabilities: {
    poseStyles: [
      { id: 'classic', label: { vi: 'Catalog 3 shot', en: 'Catalog 3-shot' }, poseCount: 3 },
    ],
    leatherMode: false,
    threeDDetail: { prompt: TOY_3D_PROMPT },
    packshotEnabled: true,
  },

  async runModelFlow(refs: File[], opts: RunOpts): Promise<Array<{ prompt: PicturePrompt; image_url: string }>> {
    return runToyModelFlow(refs, { ...opts, targetAudience: 'kids' });
  },

  async runAllegroFlow(refs: File[], opts: RunOpts) {
    return runToyAllegroFlow(refs, { ...opts, targetAudience: 'kids' });
  },
};

export default toy;
