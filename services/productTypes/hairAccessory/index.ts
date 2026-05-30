import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'hair-accessory',
  label: { vi: 'Phụ kiện tóc', en: 'Hair Accessory' },
  emoji: '🎀',
  subject: 'HAIR ACCESSORY',
  refSubject: 'hair accessory',
  openAiSubject: 'hair accessory',
  productDescription: 'Hair accessories such as headbands, clips, hair claws, elastics, scrunchies, bows, pins, and decorative hair pieces.',
  analysisBullets: [
    'Accessory type: headband, hair clip, claw clip, elastic, scrunchie, bow, pin, comb, barrette, or decorative hair piece',
    'Shape, teeth, hinge, clasp, elastic band, bow loops, knot, padding, beads, rhinestones, pearls, applique, and trim',
    'Color, print, fabric texture, plastic/acrylic finish, metal finish, sparkle, embroidery, or pattern',
    'Best worn context without hiding the product and product-only arrangement showing full shape',
    'Macro areas: hinge, teeth, clasp, bow knot, elastic, stitching, rhinestones, pearls, applique, or material texture',
  ],
  preserveDetails: 'hair accessory shape, clasp/hinge/elastic/teeth, bow or decoration, color, print, material texture, stones/pearls, stitching, and trim',
  avoidText: 'a toy watch, jewelry item, scarf, hat, clothing item, bag, shoe, or unrelated accessory',
  detailExamples: 'clasp, hinge, teeth, bow knot, elastic, rhinestones, pearls, applique, stitching, fabric, or acrylic finish',
  defaultAudience: 'female',
  poseInstructions: [
    {
      id: 'worn-hair',
      descriptionVi: 'Cài trên tóc',
      instruction: 'Clean worn-context shot showing the exact HAIR ACCESSORY placed in simple neat hair. Crop tightly around hair/product, no face emphasis, product fully readable.',
    },
    {
      id: 'flat-lay',
      descriptionVi: 'Flat lay phụ kiện tóc',
      instruction: 'Product-only flat lay on white surface showing full shape, clasp/hinge/elastic/teeth, bow/decorations, and scale.',
    },
    {
      id: 'detail-macro',
      descriptionVi: 'Cận chi tiết tóc',
      instruction: 'Macro detail of clasp, hinge, teeth, bow knot, elastic, rhinestones, pearls, applique, stitching, fabric, or acrylic finish.',
    },
  ],
  threeDDetailPrompt: 'Generate a hair accessory detail composite on white: show worn placement, full product flat lay, clasp/hinge/elastic/teeth, bow/decorations, material texture, stones/pearls, and scale.',
});
