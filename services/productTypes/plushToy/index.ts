import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'plush-toy',
  label: { vi: 'Thú bông', en: 'Plush Toy' },
  emoji: '🧸',
  subject: 'PLUSH TOY',
  refSubject: 'plush toy or stuffed toy',
  openAiSubject: 'plush toy',
  productDescription: 'Soft plush toys, stuffed animals, mascot toys, plush characters, and cuddly kids gift products.',
  analysisBullets: [
    'Toy type: plush animal, stuffed mascot, character toy, soft pillow toy, or cuddly figure',
    'Character species/theme, face shape, eyes, nose, mouth, ears, limbs, tail, clothing/accessories, and proportions',
    'Color, fur direction, pile length, fabric texture, embroidery, applique, stitching, seams, tags, and stuffing shape',
    'Scale and stable product-only pose that keeps the toy child-safe and sellable',
    'Macro details: fur texture, embroidered face, applique, seam, tag, paw/ear detail, or accessory',
  ],
  preserveDetails: 'plush toy character shape, face, eyes, ears, limbs, color, fur texture, embroidery, applique, seams, and proportions',
  avoidText: 'a real animal, adult accessory, bag, clothing item, shoe, jewelry item, or unrelated product',
  detailExamples: 'fur texture, embroidered face, eyes, nose, ear, paw, applique, seam, tag, or accessory detail',
  forceAudience: 'kids',
  poseInstructions: [
    {
      id: 'hero-front',
      descriptionVi: 'Thú bông chính diện',
      instruction: 'Product-only front hero shot of the exact PLUSH TOY sitting or standing naturally on a white studio surface. Child-safe catalog style, no child model.',
    },
    {
      id: 'side-profile',
      descriptionVi: 'Góc nghiêng thú bông',
      instruction: 'Side or 3/4 profile showing body depth, limbs, tail/ears, stuffing shape, and plush proportions.',
    },
    {
      id: 'texture-detail',
      descriptionVi: 'Cận lông và mặt',
      instruction: 'Macro detail of fur texture, embroidered face, applique, seam, paw/ear, tag, or accessory while preserving exact character identity.',
    },
  ],
  threeDDetailPrompt: 'Generate a plush toy detail composite on a white background: show front, side, back, face embroidery, fur texture, seams, tag, limbs, ears/tail, stuffing shape, and accessory details. Child-safe catalog style.',
});
