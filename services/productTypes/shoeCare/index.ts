import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'shoe-care',
  label: { vi: 'Chăm sóc giày', en: 'Shoe Care' },
  emoji: '🧴',
  subject: 'SHOE CARE PRODUCT',
  refSubject: 'shoe care product, polish, cleaner, brush, sponge, or insole accessory',
  openAiSubject: 'shoe care product',
  audienceMode: 'object',
  productDescription: 'Shoe care products such as polish, cleaners, sprays, brushes, sponges, protectors, insoles, laces, and small shoe accessories.',
  analysisBullets: [
    'Shoe care type: polish, cleaner, spray, protector, brush, sponge, cloth, insole, laces, or shoe accessory set',
    'Packaging shape, cap, nozzle, applicator, brush bristles, sponge texture, label, box, and set arrangement',
    'Color, material finish, logo/text placement, bristle density, insole shape, lace pattern, and functional details',
    'Best product-only hero view plus clean shoe-care context without making the shoe the main product',
    'Macro areas: brush bristles, sponge, cap/nozzle, label, applicator, insole surface, lace weave, or polish texture',
  ],
  preserveDetails: 'shoe care product shape, packaging/tool details, cap/nozzle/applicator, label layout, brush/sponge/insole/lace texture, and colors',
  avoidText: 'a shoe, beauty cosmetic, cleaning detergent, clothing item, toy, or unrelated accessory',
  detailExamples: 'brush bristles, sponge, cap, nozzle, applicator, label, insole surface, lace weave, polish texture, or box detail',
  poseInstructions: [
    {
      id: 'hero-packshot',
      descriptionVi: 'Packshot chăm sóc giày',
      instruction: 'Product-only hero packshot on white background showing exact shoe care item or set, packaging/tool details, label, and scale.',
    },
    {
      id: 'shoe-care-context',
      descriptionVi: 'Bối cảnh chăm sóc giày',
      instruction: 'Clean shoe-care surface context. A simple shoe may appear only as secondary scale/context; the exact care product remains the clear focal item.',
    },
    {
      id: 'detail-macro',
      descriptionVi: 'Cận chi tiết',
      instruction: 'Macro detail of brush bristles, sponge, cap/nozzle, applicator, label, insole surface, lace weave, polish texture, or box detail.',
    },
  ],
  threeDDetailPrompt: 'Generate a shoe care product detail composite on white: show front, side, applicator/cap/nozzle or tool texture, label/logo, set pieces, and macro material detail.',
});
