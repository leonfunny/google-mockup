import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'home-textile',
  label: { vi: 'Đồ vải nhà', en: 'Home Textile' },
  emoji: '🛏️',
  subject: 'HOME TEXTILE PRODUCT',
  refSubject: 'bedding, blanket, towel, pillowcase, cushion cover, or home textile',
  openAiSubject: 'home textile',
  audienceMode: 'object',
  productDescription: 'Home textile products such as bedding, blankets, towels, pillowcases, cushion covers, throws, sheets, and fabric home goods.',
  analysisBullets: [
    'Textile type: bedding, blanket, towel, pillowcase, cushion cover, throw, sheet, duvet cover, or fabric set',
    'Shape, size, fold, edge finish, hem, zipper/buttons, pile, weave, quilting, seams, thickness, and set pieces',
    'Color, print, pattern, texture, embroidery, label, border, fringe, and material look',
    'Best folded product view plus bed/sofa/bathroom context that shows use without clutter',
    'Macro areas: fabric weave, pile, hem, seam, zipper/button, quilting, print, embroidery, or edge finish',
  ],
  preserveDetails: 'textile shape, set pieces, folds, edge finish, seams, weave/pile, color, print, pattern, and material texture',
  avoidText: 'a clothing item, scarf, floor mat, toy, bag, beauty product, or unrelated decor item',
  detailExamples: 'fabric weave, pile, hem, seam, zipper/button, quilting, embroidery, print, fringe, or edge finish',
  poseInstructions: [
    {
      id: 'folded-packshot',
      descriptionVi: 'Gấp gọn',
      instruction: 'Product-only folded packshot on white background showing textile thickness, folded edges, pattern, color, set pieces, and material texture.',
    },
    {
      id: 'home-context',
      descriptionVi: 'Bối cảnh giường/sofa',
      instruction: 'Clean bed, sofa, or bathroom context depending on product type. Show the exact textile in use, full pattern readable, minimal neutral setting.',
    },
    {
      id: 'texture-detail',
      descriptionVi: 'Cận chất vải',
      instruction: 'Macro detail of fabric weave, pile, hem, seam, zipper/button, quilting, embroidery, print, fringe, or edge finish.',
    },
  ],
  threeDDetailPrompt: 'Generate a home textile detail composite on white: show folded product, use context crop, edge/hem, seams, weave/pile, pattern alignment, and set pieces.',
});
