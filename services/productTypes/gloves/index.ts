import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'gloves',
  label: { vi: 'Găng tay', en: 'Gloves' },
  emoji: '🧤',
  subject: 'GLOVES / MITTENS',
  refSubject: 'gloves, mittens, or fingerless gloves',
  openAiSubject: 'gloves',
  productDescription: 'Gloves, mittens, fingerless gloves, winter gloves, fashion gloves, and kids gloves.',
  analysisBullets: [
    'Glove type: full-finger gloves, mittens, fingerless gloves, winter gloves, fashion gloves, touchscreen gloves, or kids gloves',
    'Finger shape, cuff length, ribbing, opening, palm side, thumb construction, seams, stitching, buttons, bows, fur trim, or grip details',
    'Color, knit pattern, leather-like grain, suede, fleece, wool, plush, matte/gloss finish, embroidery, print, or applique',
    'Pair symmetry, fit on hand, and product-only arrangement showing both front/back or palm/top sides',
    'Macro areas: cuff, rib knit, seam, stitching, button, bow, fur trim, palm grip, or material texture',
  ],
  preserveDetails: 'glove shape, finger/thumb construction, cuff, stitching, color, material texture, trim, buttons/bows, and pair symmetry',
  avoidText: 'socks, shoes, scarf, clothing item, jewelry, toy, bag, or unrelated accessory',
  detailExamples: 'cuff, rib knit, seam, stitching, button, bow, fur trim, palm grip, embroidery, or material texture',
  defaultAudience: 'female',
  poseInstructions: [
    {
      id: 'worn-hands',
      descriptionVi: 'Đeo trên tay',
      instruction: 'Target-audience hands wearing the exact gloves on a white studio background. Show fit, finger shape, cuff, trim, and material clearly.',
    },
    {
      id: 'pair-flat-lay',
      descriptionVi: 'Flat lay một đôi',
      instruction: 'Product-only flat lay showing both gloves as a neat pair, with top/palm side details, cuff, shape, stitching, and symmetry visible.',
    },
    {
      id: 'detail-macro',
      descriptionVi: 'Cận chất liệu',
      instruction: 'Macro detail of cuff, rib knit, seam, stitching, button, bow, fur trim, palm grip, embroidery, or material texture.',
    },
  ],
  threeDDetailPrompt: 'Generate a gloves detail composite on white: show worn hand, pair flat lay, palm/top side, cuff, seams, stitching, trim/buttons, and material texture.',
});
