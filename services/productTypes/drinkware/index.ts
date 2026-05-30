import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'drinkware',
  label: { vi: 'Cốc/Bình', en: 'Drinkware' },
  emoji: '☕',
  subject: 'DRINKWARE / THERMAL MUG',
  refSubject: 'thermal mug, cup, tumbler, bottle, or drinkware product',
  openAiSubject: 'drinkware product',
  audienceMode: 'object',
  productDescription: 'Drinkware products such as thermal mugs, tumblers, cups, bottles, travel mugs, insulated cups, and handled mugs.',
  analysisBullets: [
    'Drinkware type: thermal mug, tumbler, cup, bottle, travel mug, handled mug, insulated cup, or lid cup',
    'Body shape, lid, handle, straw, spout, button, seal, base, rim, interior, grip, and size proportions',
    'Color, print, logo, texture, stainless/plastic/ceramic finish, glossy/matte surface, gradient, or pattern',
    'Best hero view plus context on a clean desk/kitchen surface without distracting props',
    'Macro areas: lid seal, spout, handle, rim, button, interior, base, print, logo, or material texture',
  ],
  preserveDetails: 'drinkware body shape, lid/handle/straw/spout, rim, base, color, print, logo, material finish, and proportions',
  avoidText: 'a cosmetic bottle, vase, toy, bag, clothing item, shoe, or unrelated product',
  detailExamples: 'lid, seal, spout, handle, rim, straw, button, interior, print, logo, base, or material finish',
  poseInstructions: [
    {
      id: 'hero-angle',
      descriptionVi: 'Góc cốc chính',
      instruction: 'Product-only 3/4 hero angle on white studio background showing full body, lid/handle/straw/spout, rim, base, color, and print.',
    },
    {
      id: 'desk-context',
      descriptionVi: 'Bối cảnh bàn',
      instruction: 'Clean desk or kitchen counter context with the exact drinkware as the focal product. Minimal props, light background, full silhouette visible.',
    },
    {
      id: 'detail-macro',
      descriptionVi: 'Cận nắp/miệng cốc',
      instruction: 'Macro detail of lid, seal, spout, handle, rim, straw, button, interior, print, logo, base, or material finish.',
    },
  ],
  threeDDetailPrompt: 'Generate a drinkware detail composite on white: show front, side, top/lid, open/rim detail, handle/straw/spout, base, material finish, and print/logo.',
});
