import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'bag-strap',
  label: { vi: 'Dây túi', en: 'Bag Strap' },
  emoji: '🎒',
  subject: 'BAG STRAP',
  refSubject: 'replacement bag strap',
  openAiSubject: 'bag strap',
  productDescription: 'Replacement or decorative straps for handbags and shoulder bags. This is not a waist belt.',
  analysisBullets: [
    'Strap type: replacement shoulder strap, crossbody strap, chain strap, woven strap, guitar-style strap, or decorative bag strap',
    'Length, width, woven pattern, color, stitching, edge finish, holes, adjuster, buckle, clips, hooks, and metal hardware',
    'Material finish: textile, canvas, faux leather, chain, braided, smooth, grained, matte, or glossy',
    'How it attaches to a bag and how the full length should be displayed',
    'Macro areas: clip/hook, adjuster, buckle, stitching, woven pattern, holes, edge paint, or hardware finish',
  ],
  preserveDetails: 'bag strap length, width, pattern, color, clips/hooks, adjuster, buckle, stitching, holes, edge finish, and hardware',
  avoidText: 'a waist belt, handbag, clothing item, shoe, jewelry item, toy, or unrelated accessory',
  detailExamples: 'clip, hook, adjuster, buckle, woven pattern, stitching, holes, edge finish, or metal hardware',
  defaultAudience: 'female',
  poseInstructions: [
    {
      id: 'attached-to-bag',
      descriptionVi: 'Gắn vào túi',
      instruction: 'Catalog context shot showing the exact BAG STRAP attached to a simple neutral bag edge. Strap pattern and clips visible, bag kept minimal and secondary.',
    },
    {
      id: 'flat-lay',
      descriptionVi: 'Flat lay dây túi',
      instruction: 'Product-only flat lay showing the full strap length neatly curved or folded, with clips/hooks, adjuster, holes, and pattern visible.',
    },
    {
      id: 'detail-macro',
      descriptionVi: 'Cận khóa dây',
      instruction: 'Macro detail of the clip/hook, adjuster, buckle, stitching, woven pattern, edge finish, or metal hardware.',
    },
  ],
  threeDDetailPrompt: 'Generate a product detail composite for this BAG STRAP: show full length, clip/hook ends, adjuster, buckle, stitching, holes, woven pattern, edge finish, and hardware from multiple clean catalog angles on white.',
});
