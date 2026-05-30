import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'household-cleaning',
  label: { vi: 'Tẩy rửa', en: 'Cleaning' },
  emoji: '🧽',
  subject: 'HOUSEHOLD CLEANING PRODUCT',
  refSubject: 'detergent, cleaning foam, stain remover, or household cleaning product',
  openAiSubject: 'household cleaning product',
  audienceMode: 'object',
  productDescription: 'Household cleaning products such as detergents, cleaning foam, stain removers, sprays, gels, sponges, wipes, and cleaning packs.',
  analysisBullets: [
    'Cleaning product type: detergent bottle, spray, foam, gel, stain remover, wipes, sponge, brush, or cleaning set',
    'Packaging shape, cap, trigger, nozzle, label, box, sachet, bottle transparency, and fill color',
    'Logo/text placement, safety icons, color palette, plastic finish, liquid/foam texture, and set arrangement',
    'Best product-only hero angle plus a clean utility/kitchen/bathroom surface context',
    'Macro areas: trigger, nozzle, cap, label, sponge texture, brush bristles, foam texture, or safety icon',
  ],
  preserveDetails: 'packaging shape, cap/trigger/nozzle, label layout, colors, logo/text placement, material finish, and cleaning tool texture',
  avoidText: 'a beauty cosmetic, drinkware, food, clothing item, toy, or unrelated home decor item',
  detailExamples: 'trigger, nozzle, cap, label, logo, sponge texture, brush bristles, foam, safety icon, or plastic finish',
  poseInstructions: [
    {
      id: 'hero-packshot',
      descriptionVi: 'Packshot tẩy rửa',
      instruction: 'Product-only hero packshot on white background showing exact packaging, cap/trigger/nozzle, label, color, and full shape.',
    },
    {
      id: 'utility-context',
      descriptionVi: 'Bối cảnh sử dụng',
      instruction: 'Clean kitchen, bathroom, or utility-surface context with the exact cleaning product as the focal item. Minimal props, no messy dirt scene.',
    },
    {
      id: 'detail-macro',
      descriptionVi: 'Cận chi tiết',
      instruction: 'Macro detail of trigger, nozzle, cap, label, logo, sponge texture, brush bristles, foam, safety icon, or plastic finish.',
    },
  ],
  threeDDetailPrompt: 'Generate a household cleaning product detail composite on white: show front, side, cap/trigger/nozzle, label/logo, texture, safety icons, and set arrangement.',
});
