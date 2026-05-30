import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'socks-hosiery',
  label: { vi: 'Tất/Vớ', en: 'Socks & Hosiery' },
  emoji: '🧦',
  subject: 'SOCKS / HOSIERY',
  refSubject: 'socks, tights, stockings, or hosiery',
  openAiSubject: 'socks or hosiery',
  productDescription: 'Socks, ankle socks, crew socks, tights, stockings, knee-high socks, thermal socks, and kids hosiery.',
  analysisBullets: [
    'Hosiery type: ankle socks, crew socks, knee-high socks, tights, stockings, patterned socks, thermal socks, or kids socks',
    'Length, rib cuff, toe/heel construction, waistband for tights, knit density, transparency, compression, seam placement, and pair orientation',
    'Color, pattern, print, stripe, lace, mesh, embroidery, logo, texture, and material finish',
    'Fit on feet/legs plus flat lay arrangement that shows full length and pair symmetry',
    'Macro areas: rib cuff, knit texture, toe seam, heel shape, lace/mesh, print, waistband, or transparency',
  ],
  preserveDetails: 'socks/hosiery length, pair shape, cuff/waistband, toe/heel, knit texture, color, pattern, transparency, and decorative details',
  avoidText: 'shoes, gloves, underwear, leggings, pants, scarf, toy, or unrelated accessory',
  detailExamples: 'rib cuff, knit texture, toe seam, heel, lace, mesh, print, waistband, logo, or transparency',
  defaultAudience: 'female',
  poseInstructions: [
    {
      id: 'worn-feet-legs',
      descriptionVi: 'Mang trên chân',
      instruction: 'Target-audience feet or lower legs wearing the exact socks/hosiery. Crop cleanly, no shoe distraction, show length, fit, cuff/waistband, pattern, and texture.',
    },
    {
      id: 'pair-flat-lay',
      descriptionVi: 'Flat lay một đôi',
      instruction: 'Product-only flat lay on white showing the full pair or hosiery length, cuff/waistband, toe/heel, pattern, symmetry, and scale.',
    },
    {
      id: 'texture-detail',
      descriptionVi: 'Cận chất liệu',
      instruction: 'Macro detail of rib cuff, knit texture, toe seam, heel shape, lace/mesh, print, logo, waistband, or transparent material.',
    },
  ],
  threeDDetailPrompt: 'Generate a socks / hosiery detail composite on white: show worn feet/legs, full pair flat lay, cuff/waistband, toe/heel, knit texture, pattern, transparency, and seam details.',
});
