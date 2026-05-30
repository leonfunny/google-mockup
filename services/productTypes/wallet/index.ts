import { createAccessoryProductModule } from '../shared/accessoryModuleFactory';

export default createAccessoryProductModule({
  id: 'wallet',
  label: { vi: 'Ví', en: 'Wallet' },
  emoji: '👛',
  subject: 'WALLET',
  refSubject: 'wallet, purse, or card holder',
  openAiSubject: 'wallet',
  productDescription: 'Wallets, purses, card holders, coin purses, zip wallets, flap wallets, and small money accessories.',
  analysisBullets: [
    'Wallet type: bifold, trifold, zip wallet, flap wallet, card holder, coin purse, mini purse, or clutch wallet',
    'Shape, size, zipper, snap, clasp, flap, stitching, card slots, coin pocket, lining, logo, and hardware',
    'Color, material grain, quilting, print, embossing, applique, decorative trim, and edge finish',
    'Closed and open/inside details if visible in references',
    'Macro areas: zipper teeth, snap/clasp, card slots, stitching, logo, lining, edge paint, or material grain',
  ],
  preserveDetails: 'wallet shape, size, closure, zipper/snap/clasp, card slots, coin pocket, stitching, logo, color, material grain, and hardware',
  avoidText: 'a handbag, bag strap, jewelry item, belt, clothing item, shoe, toy, or unrelated accessory',
  detailExamples: 'zipper, snap, clasp, card slots, coin pocket, lining, stitching, logo, edge finish, or material grain',
  defaultAudience: 'female',
  poseInstructions: [
    {
      id: 'hero-angle',
      descriptionVi: 'Ví góc 3/4',
      instruction: 'Product-only 3/4 hero angle of the exact wallet closed or partially opened as appropriate. Show shape, closure, logo, material grain, and soft shadow.',
    },
    {
      id: 'open-detail',
      descriptionVi: 'Bên trong ví',
      instruction: 'Open or inside view showing card slots, coin pocket, lining, zipper/snap/clasp, and functional layout while preserving exact design.',
    },
    {
      id: 'macro-detail',
      descriptionVi: 'Cận chi tiết ví',
      instruction: 'Macro detail of zipper, snap/clasp, stitching, logo, card slot edge, lining, material grain, embossing, or hardware.',
    },
  ],
  threeDDetailPrompt: 'Generate a wallet detail composite on white: show closed front, open interior, zipper/snap/clasp, card slots, coin pocket, stitching, logo, material grain, edges, and hardware.',
});
