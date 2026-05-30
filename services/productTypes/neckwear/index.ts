import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'neckwear',
  label: { vi: 'Khăn', en: 'Neckwear' },
  emoji: '🧣',
  subject: 'SCARF / SHAWL / NECKWEAR',
  refSubject: 'scarf, shawl, snood, bandana, or neckwear accessory',
  openAiSubject: 'scarf or neckwear accessory',
  productDescription: 'Scarves, shawls, snoods, bandanas, wraps, and similar neck accessories sold as fashion catalog products.',
  analysisBullets: [
    'Accessory type: scarf, shawl, snood, bandana, wrap, neck warmer, or lightweight foulard',
    'Shape, length, width, edge finish, fringe, tassels, hem, folds, and drape',
    'Color palette, print, woven pattern, knit, embroidery, logo, texture, and transparency',
    'Material look: satin, viscose, cotton, wool, knit, chiffon, plush, ribbed, matte, or glossy',
    'Best wearing style and product-only arrangement that shows the full design',
  ],
  preserveDetails: 'neckwear shape, size, edge finish, color, print, fabric texture, fringe/tassels, and drape',
  avoidText: 'a hat, bag, belt, clothing item, jewelry, toy, or unrelated accessory',
  detailExamples: 'fabric weave, print, fringe, tassels, hem, logo, knit texture, or color transition',
  defaultAudience: 'female',
  poseInstructions: [
    {
      id: 'worn-neck',
      descriptionVi: 'Model đeo khăn',
      instruction: 'Adult target-audience model wearing the exact scarf/neckwear around the neck or shoulders. Crop from head/shoulders to chest, neutral styling, product clearly visible.',
    },
    {
      id: 'flat-lay',
      descriptionVi: 'Flat lay toàn bộ khăn',
      instruction: 'Product-only flat lay on a white studio surface. Arrange folds neatly so the full shape, print, edge finish, and length are readable.',
    },
    {
      id: 'texture-detail',
      descriptionVi: 'Cận chất liệu',
      instruction: 'Macro detail of the most distinctive fabric/edge feature such as weave, print, fringe, tassel, hem, or knit texture.',
    },
  ],
  threeDDetailPrompt: 'Generate a clean product detail composite for this scarf / shawl / neckwear accessory: show fabric weave, edge finish, fringe or tassels, drape, folds, and print alignment from multiple angles on a white background.',
});
