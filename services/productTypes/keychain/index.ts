import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'keychain',
  label: { vi: 'Móc khóa', en: 'Keychain' },
  emoji: '🔑',
  subject: 'KEYCHAIN / BAG CHARM',
  refSubject: 'keychain or bag charm',
  openAiSubject: 'keychain or bag charm',
  productDescription: 'Small keychains, charms, bag charms, decorative pendants, and similar clipped accessories.',
  analysisBullets: [
    'Accessory type: keychain, bag charm, pendant, charm set, tassel charm, plush charm, or decorative clip',
    'Shape, character/motif, ring, chain, clasp, hook, clip, pendant, tassel, and connection parts',
    'Color, material, print, embroidery, metal finish, enamel, faux fur, leather-like strap, or silicone/plastic texture',
    'Scale and how the accessory hangs from keys, a bag, or product-only arrangement',
    'Small details that must stay sharp: ring, chain links, clasp, charm face, stitching, print, or hardware',
  ],
  preserveDetails: 'keychain shape, charm motif, ring, chain, clasp/hook, color, material texture, print, stitching, and hardware',
  avoidText: 'a wallet, bag, jewelry item, toy, belt, clothing item, shoe, or unrelated accessory',
  detailExamples: 'ring, chain links, clasp/hook, charm motif, tassel, stitching, enamel, print, or metal hardware',
  defaultAudience: 'female',
  poseInstructions: [
    {
      id: 'hanging-context',
      descriptionVi: 'Treo móc khóa',
      instruction: 'Clean context shot of the exact keychain hanging from keys or a simple neutral bag edge. Product centered, ring/clip visible, no busy background.',
    },
    {
      id: 'flat-lay',
      descriptionVi: 'Flat lay móc khóa',
      instruction: 'Product-only flat lay on a white surface showing the entire keychain, charm, ring, chain, clasp, and scale.',
    },
    {
      id: 'detail-macro',
      descriptionVi: 'Cận chi tiết móc',
      instruction: 'Macro detail of the most important small feature: clasp, ring, chain links, charm face, tassel, stitching, enamel, print, or hardware finish.',
    },
  ],
});
