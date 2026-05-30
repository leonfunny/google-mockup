import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'home-fragrance',
  label: { vi: 'Nến/Sáp thơm', en: 'Home Fragrance' },
  emoji: '🕯️',
  subject: 'HOME FRAGRANCE PRODUCT',
  refSubject: 'candle, wax melt, diffuser, scent product, or home fragrance item',
  openAiSubject: 'home fragrance product',
  audienceMode: 'object',
  productDescription: 'Home fragrance products such as scented candles, wax melts, fragrance jars, aroma products, diffusers, and scent sets.',
  analysisBullets: [
    'Fragrance type: candle, wax melt, jar candle, tealight, diffuser, aroma bottle, scented wax pack, or fragrance set',
    'Container shape, wick, wax surface, lid, label, box, reeds, jar, glass/metal/ceramic finish, and set arrangement',
    'Color, scent cues, texture, label text placement, logo, decorative wrap, cap, seal, or embossed detail',
    'Best product-only hero angle plus a tasteful clean home context on a light surface',
    'Macro areas: wax texture, wick, label, lid, jar rim, reeds, cap, glass edge, or scent pack detail',
  ],
  preserveDetails: 'container shape, wax/reeds/lid/label, scent pack arrangement, color, logo/text placement, material finish, and decorative details',
  avoidText: 'a beauty cosmetic, drinkware, food, clothing item, toy, or unrelated decor product',
  detailExamples: 'wax texture, wick, label, lid, jar rim, reeds, cap, glass edge, seal, or decorative wrap',
  poseInstructions: [
    {
      id: 'hero-packshot',
      descriptionVi: 'Packshot nến/sáp',
      instruction: 'Product-only hero packshot on white or very light studio background showing container, wax/reeds/lid/label, color, and full shape.',
    },
    {
      id: 'home-context',
      descriptionVi: 'Bối cảnh nhà',
      instruction: 'Clean home shelf/table context with the exact home fragrance product as the focal item. Soft natural light, minimal props, label still readable.',
    },
    {
      id: 'detail-macro',
      descriptionVi: 'Cận chất liệu/mùi',
      instruction: 'Macro detail of wax texture, wick, label, lid, jar rim, reeds, cap, glass edge, seal, scent pack, or decorative wrap.',
    },
  ],
  threeDDetailPrompt: 'Generate a home fragrance detail composite on white: show front, side, top/wax or reeds, lid/cap, label/logo, material finish, and set arrangement.',
});
