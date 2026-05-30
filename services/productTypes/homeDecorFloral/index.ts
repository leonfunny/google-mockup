import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'home-decor-floral',
  label: { vi: 'Hoa/Decor', en: 'Decor Floral' },
  emoji: '🌹',
  subject: 'HOME DECOR / FLORAL DECORATION',
  refSubject: 'flowerbox, artificial roses, seasonal decoration, or home decor item',
  openAiSubject: 'home decor floral product',
  audienceMode: 'object',
  productDescription: 'Decorative home products including flowerboxes, artificial roses, preserved-looking roses, seasonal decor, gift decor, ornaments, and tabletop decorations.',
  analysisBullets: [
    'Decor type: flowerbox, artificial roses, floral arrangement, ornament, seasonal decoration, gift decor, tabletop decor, or festive item',
    'Arrangement shape, box/vase/base, petals, leaves, ribbon, wrapping, ornaments, lights, texture, and construction',
    'Color palette, materials, decorative finish, glitter, flocking, print, logo, tag, pattern, and seasonal cues',
    'Best product-only hero view plus clean table/shelf context showing scale and arrangement',
    'Macro areas: flower petals, leaves, ribbon, box edge, ornament texture, glitter, tag, wrapping, or base detail',
  ],
  preserveDetails: 'decor arrangement, flower/ornament shape, base/box/vase, colors, materials, ribbon/wrapping, texture, and seasonal decorative details',
  avoidText: 'a beauty product, clothing item, toy, food, candle, drinkware, or unrelated household item',
  detailExamples: 'flower petals, leaves, ribbon, box edge, ornament texture, glitter, tag, wrapping, base, or material finish',
  poseInstructions: [
    {
      id: 'hero-arrangement',
      descriptionVi: 'Góc decor chính',
      instruction: 'Product-only hero arrangement on white or very light studio background showing full decor shape, box/base, colors, flowers/ornaments, and scale.',
    },
    {
      id: 'table-context',
      descriptionVi: 'Bối cảnh bàn/kệ',
      instruction: 'Clean table or shelf context with the exact home decor item as the focal product. Minimal neutral setting, arrangement and silhouette fully readable.',
    },
    {
      id: 'detail-macro',
      descriptionVi: 'Cận chi tiết decor',
      instruction: 'Macro detail of flower petals, leaves, ribbon, box edge, ornament texture, glitter, tag, wrapping, base, or material finish.',
    },
  ],
  threeDDetailPrompt: 'Generate a home decor floral detail composite on white: show front, side, top arrangement, base/box/vase, petals/leaves/ribbon, ornaments, material texture, and scale.',
});
