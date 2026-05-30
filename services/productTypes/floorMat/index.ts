import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'floor-mat',
  label: { vi: 'Thảm', en: 'Floor Mat' },
  emoji: '▥',
  subject: 'FLOOR MAT / DOORMAT',
  refSubject: 'floor mat, doormat, rug, or small mat',
  openAiSubject: 'floor mat',
  audienceMode: 'object',
  productDescription: 'Floor mats, doormats, small rugs, bathroom mats, entrance mats, and decorative mats.',
  analysisBullets: [
    'Mat type: doormat, floor mat, bathroom mat, rug, entrance mat, absorbent mat, or decorative mat',
    'Shape, size, thickness, pile, woven/rubber backing, edge binding, corners, texture, and anti-slip surface',
    'Color, print, pattern, text, border, fibers, tufting, embossed detail, and material finish',
    'Best flat product view plus doorway/bathroom/floor context showing scale and thickness',
    'Macro areas: pile, fibers, rubber backing, edge binding, print, border, corner, or anti-slip texture',
  ],
  preserveDetails: 'mat shape, size, thickness, pile/fiber texture, backing, edge binding, color, print, pattern, and border',
  avoidText: 'a blanket, towel, clothing textile, scarf, home decor flower, or unrelated product',
  detailExamples: 'pile, fibers, rubber backing, edge binding, print, border, corner, anti-slip texture, or woven detail',
  poseInstructions: [
    {
      id: 'flat-product',
      descriptionVi: 'Thảm nhìn từ trên',
      instruction: 'Product-only top-down or slight 3/4 view on white background showing full mat shape, print, border, corners, and thickness.',
    },
    {
      id: 'floor-context',
      descriptionVi: 'Bối cảnh sàn',
      instruction: 'Clean doorway, bathroom, or floor context with the exact mat as the focal product. Show scale, shape, edge, and pattern clearly.',
    },
    {
      id: 'texture-detail',
      descriptionVi: 'Cận chất liệu',
      instruction: 'Macro detail of pile, fibers, rubber backing, edge binding, print, border, corner, anti-slip texture, or woven detail.',
    },
  ],
  threeDDetailPrompt: 'Generate a floor mat detail composite on white: show full top view, side thickness, backing, edge binding, pile/fibers, print/pattern, and floor context crop.',
});
