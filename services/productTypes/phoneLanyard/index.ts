import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'phone-lanyard',
  label: { vi: 'Dây điện thoại', en: 'Phone Lanyard' },
  emoji: '📱',
  subject: 'PHONE LANYARD',
  refSubject: 'phone lanyard, phone strap, or phone cord',
  openAiSubject: 'phone lanyard',
  productDescription: 'Phone lanyards, phone straps, crossbody phone cords, wrist straps, and phone charm cords.',
  analysisBullets: [
    'Accessory type: phone lanyard, crossbody phone strap, wrist strap, phone cord, charm cord, or case strap',
    'Cord/strap length, width, color, braid, pattern, adjuster, connector tab, hook, ring, clasp, bead, and charm',
    'Material finish: woven textile, rope, silicone, faux leather, chain, braided cord, matte, glossy, or metallic',
    'How it attaches to a phone/case and how the full length should be displayed',
    'Macro areas: connector tab, hook, clasp, adjuster, knot, bead, charm, braid, or metal hardware',
  ],
  preserveDetails: 'phone lanyard cord/strap length, color, pattern, connector tab, hooks/clasps, adjuster, beads/charms, braid, and hardware',
  avoidText: 'a bag strap, waist belt, jewelry item, keychain, clothing item, shoe, toy, or unrelated accessory',
  detailExamples: 'connector tab, hook, clasp, adjuster, knot, bead, charm, braided cord, stitching, or metal hardware',
  defaultAudience: 'female',
  poseInstructions: [
    {
      id: 'phone-attached',
      descriptionVi: 'Gắn với điện thoại',
      instruction: 'Clean context shot showing the exact PHONE LANYARD attached to a simple neutral phone/case. Phone is secondary, connector and strap path visible.',
    },
    {
      id: 'flat-lay',
      descriptionVi: 'Flat lay dây điện thoại',
      instruction: 'Product-only flat lay showing the full lanyard/strap length, connector tab, hooks/clasps, adjuster, beads/charms, and cord pattern.',
    },
    {
      id: 'detail-macro',
      descriptionVi: 'Cận đầu nối',
      instruction: 'Macro detail of connector tab, hook, clasp, adjuster, bead/charm, knot, braid, stitching, or metal hardware.',
    },
  ],
  threeDDetailPrompt: 'Generate a phone lanyard detail composite on white: show full strap/cord, phone connector tab, hooks/clasps, adjuster, beads/charms, braid/pattern, and hardware from multiple clean catalog angles.',
});
