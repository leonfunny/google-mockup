import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'rainwear',
  label: { vi: 'Áo mưa', en: 'Rainwear' },
  emoji: '☔',
  subject: 'RAINWEAR / RAIN PONCHO',
  refSubject: 'raincoat, rain poncho, or waterproof cape',
  openAiSubject: 'rainwear',
  productDescription: 'Rainwear such as rain ponchos, waterproof capes, lightweight raincoats, and foldable protective outerwear.',
  analysisBullets: [
    'Rainwear type: poncho, raincoat, waterproof cape, hooded coat, foldable rain jacket, or kids rainwear',
    'Hood, front closure, sleeves/open sides, hem length, drawstrings, snaps, zipper, buttons, pockets, and seams',
    'Color, print, transparency, reflective details, trim, logo, and waterproof surface texture',
    'Fit, drape, coverage, and whether the product is adult or kids sized',
    'Folded/packable detail if visible: pouch, snap, zipper, plastic texture, or seam sealing',
  ],
  preserveDetails: 'rainwear shape, hood, closure, sleeves/open sides, hem, color, print, waterproof texture, seams, and coverage',
  avoidText: 'a dress, cardigan, regular clothing item, scarf, bag, toy, belt, or unrelated accessory',
  detailExamples: 'hood, snap, zipper, seam, waterproof texture, print, drawstring, pocket, folded pouch, or reflective trim',
  defaultAudience: 'female',
  poseInstructions: [
    {
      id: 'front-worn',
      descriptionVi: 'Mặc chính diện',
      instruction: 'Target-audience model wearing the exact rainwear front-facing on a white studio background. Show hood, closure, sleeves/open sides, length, and coverage.',
    },
    {
      id: 'side-worn',
      descriptionVi: 'Mặc góc nghiêng',
      instruction: 'Side or 3/4 worn view showing drape, waterproof surface, hood profile, hem length, and coverage around the body.',
    },
    {
      id: 'folded-detail',
      descriptionVi: 'Cận chi tiết áo mưa',
      instruction: 'Product detail or folded/packable view showing waterproof material, seam, snap/zipper/drawstring, pouch, print, or hood construction.',
    },
  ],
  threeDDetailPrompt: 'Generate a rainwear detail composite on a white background: show hood, front closure, side profile, waterproof texture, seams, snaps/zipper, hem, folded/packable detail, and coverage.',
});
