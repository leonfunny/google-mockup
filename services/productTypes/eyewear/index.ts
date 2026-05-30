import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'eyewear',
  label: { vi: 'Kính', en: 'Eyewear' },
  emoji: '🕶️',
  subject: 'EYEWEAR / SUNGLASSES',
  refSubject: 'eyewear, sunglasses, or glasses',
  openAiSubject: 'eyewear',
  productDescription: 'Eyewear products such as sunglasses, fashion glasses, and protective-style glasses sold as catalog accessories.',
  analysisBullets: [
    'Eyewear type: sunglasses, fashion glasses, aviator, cat-eye, round, square, oversized, sport, or kids glasses',
    'Frame shape, bridge, nose pads, temples/arms, hinges, screws, lens shape, lens tint, gradient, and transparency',
    'Color, pattern, logo, metal/plastic finish, glossy/matte texture, rhinestones, trim, or decorative accents',
    'Best front and 3/4 angles that show symmetry, frame thickness, lens tint, and side arm design',
    'Macro areas: hinge, nose pad, temple logo, frame texture, lens edge, screw, or decorative detail',
  ],
  preserveDetails: 'eyewear frame shape, lens tint, bridge, arms, hinges, nose pads, color, material finish, logo, and decorative details',
  avoidText: 'a headwear item, jewelry item, toy, bag, clothing item, shoe, or unrelated accessory',
  detailExamples: 'hinge, nose pad, lens tint, frame edge, temple logo, screw, rhinestone, pattern, or material finish',
  defaultAudience: 'female',
  poseInstructions: [
    {
      id: 'worn-face-crop',
      descriptionVi: 'Đeo kính',
      instruction: 'Target-audience model wearing the exact eyewear in a clean face crop. Keep expression neutral, show frame symmetry, lens tint, bridge, and side arms clearly.',
    },
    {
      id: 'product-angle',
      descriptionVi: 'Góc sản phẩm',
      instruction: 'Product-only 3/4 angle on white studio background showing full frame shape, lens tint, bridge, temples/arms, hinges, and soft shadow.',
    },
    {
      id: 'detail-macro',
      descriptionVi: 'Cận chi tiết kính',
      instruction: 'Macro detail of hinge, nose pad, lens edge/tint, temple logo, screw, frame texture, rhinestone, pattern, or decorative accent.',
    },
  ],
  threeDDetailPrompt: 'Generate an eyewear detail composite on white: show front, side, 3/4 angle, folded arms, hinges, nose pads, lens tint, frame texture, logo, and material finish.',
});
