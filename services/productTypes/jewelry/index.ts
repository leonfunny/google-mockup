import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'jewelry',
  label: { vi: 'Trang sức', en: 'Jewelry' },
  emoji: '💍',
  subject: 'JEWELRY',
  refSubject: 'jewelry accessory',
  openAiSubject: 'jewelry',
  productDescription: 'Jewelry products such as bracelets, necklaces, rings, earrings, anklets, charms, and matching sets.',
  analysisBullets: [
    'Jewelry type: bracelet, necklace, ring, earrings, anklet, charm, brooch, or set',
    'Metal color, plating, stones, pearls, beads, chain links, clasp, pendant, charm, and symmetry',
    'Shape, scale, finish, shine, engraving, texture, and any paired/set arrangement',
    'How the piece is worn or presented without hiding small details',
    'Potential fragile areas that need macro clarity: clasp, stone setting, link joints, pendant, charm, or beadwork',
  ],
  preserveDetails: 'jewelry type, metal color, stones/pearls/beads, chain, clasp, pendant/charm, engraving, scale, shine, and arrangement',
  avoidText: 'a bag, belt, clothing item, shoe, headwear item, toy, or unrelated accessory',
  detailExamples: 'stone setting, chain links, clasp, pendant, charm, pearl/bead surface, engraving, or polished metal finish',
  defaultAudience: 'female',
  poseInstructions: [
    {
      id: 'worn-context',
      descriptionVi: 'Đeo trên người',
      instruction: 'Clean worn-context catalog shot showing the exact jewelry on the relevant body area. Crop tightly and tastefully, avoid face emphasis, keep product as the focal point.',
    },
    {
      id: 'flat-lay',
      descriptionVi: 'Flat lay trang sức',
      instruction: 'Product-only flat lay on white studio surface. Arrange the exact piece or set neatly so chain, clasp, pendant, stones, and symmetry are visible.',
    },
    {
      id: 'macro-detail',
      descriptionVi: 'Cận chi tiết',
      instruction: 'Extreme macro detail of the most valuable feature: stone setting, chain link, clasp, pearl/bead, pendant, charm, engraving, or polished metal finish.',
    },
  ],
  threeDDetailPrompt: 'Generate a jewelry detail composite on white background with macro clarity: show clasp, chain links, stone settings, pendant/charm, metal finish, scale, and exact arrangement from multiple clean catalog angles.',
});
