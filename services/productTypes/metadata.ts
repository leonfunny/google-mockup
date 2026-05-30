export type ProductTypeId =
  | 'shoe'
  | 'dress'
  | 'cardigan'
  | 'clothing'
  | 'belt'
  | 'underwear'
  | 'toy'
  | 'kids-bag'
  | 'neckwear'
  | 'headwear'
  | 'jewelry'
  | 'bag'
  | 'keychain'
  | 'bag-strap'
  | 'rainwear'
  | 'plush-toy'
  | 'wallet'
  | 'phone-lanyard'
  | 'hair-accessory'
  | 'eyewear'
  | 'gloves'
  | 'socks-hosiery'
  | 'beauty-cosmetics'
  | 'drinkware'
  | 'home-fragrance'
  | 'home-textile'
  | 'home-decor-floral'
  | 'household-cleaning'
  | 'floor-mat'
  | 'shoe-care';

export type DetectedProductType = ProductTypeId | 'kids_bag' | 'bag_strap' | 'plush_toy' | 'phone_lanyard' | 'hair_accessory' | 'socks_hosiery' | 'beauty_cosmetics' | 'home_fragrance' | 'home_textile' | 'home_decor_floral' | 'household_cleaning' | 'floor_mat' | 'shoe_care' | 'other';

export type AudienceMode = 'wearable' | 'kids-forced' | 'object';

export interface ProductTypeMetadata {
  id: ProductTypeId;
  detectValue: Exclude<DetectedProductType, 'other'>;
  registryId: string;
  audienceMode: AudienceMode;
  classifierDescription: string;
  aliases: string[];
  contextPatterns: RegExp[];
}

export const PRODUCT_TYPE_METADATA: ProductTypeMetadata[] = [
  {
    id: 'shoe',
    detectValue: 'shoe',
    registryId: 'shoes',
    audienceMode: 'wearable',
    classifierDescription: '"shoe" - footwear: sneakers, sandals, slippers, boots, heels, loafers',
    aliases: ['shoe', 'shoes', 'footwear', 'sneakers', 'sandals', 'boots', 'heels', 'loafers', 'obuwie', 'buty', 'sandały', 'sandaly', 'botki', 'kozaki', 'mokasyny', 'klapki'],
    contextPatterns: [/\b(buty|obuwie|sandały|sandaly|botki|kozaki|mokasyny|klapki|trampki|sneakers|boots|heels|loafers)\b/u],
  },
  {
    id: 'dress',
    detectValue: 'dress',
    registryId: 'dress',
    audienceMode: 'wearable',
    classifierDescription: '"dress" - dresses/sukienki: mini, midi, maxi, floral, summer, strap dress',
    aliases: ['dress', 'dresses', 'sukienka', 'sukienki'],
    contextPatterns: [/\b(sukienka|sukienki|dress|dresses)\b/u],
  },
  {
    id: 'cardigan',
    detectValue: 'cardigan',
    registryId: 'cardigan',
    audienceMode: 'wearable',
    classifierDescription: '"cardigan" - cardigan/narzutka/sweter: tied/open-front sweater layer or cover-up',
    aliases: ['cardigan', 'kardigan', 'narzutka', 'sweter', 'swetry'],
    contextPatterns: [/\b(kardigan|cardigan|narzutka|sweter|swetry)\b/u],
  },
  {
    id: 'clothing',
    detectValue: 'clothing',
    registryId: 'clothing',
    audienceMode: 'wearable',
    classifierDescription: '"clothing" - apparel worn on body that is not clearly dress/cardigan: top, pants, jacket, skirt',
    aliases: ['clothing', 'apparel', 'clothes', 'top', 'pants', 'jacket', 'skirt', 'odzież', 'odziez', 'bluzka', 'spodnie', 'spódnica', 'spodnica', 'kurtka'],
    contextPatterns: [/\b(bluzka|spodnie|spódnica|spodnica|kurtka|koszula|top|legginsy|odzież|odziez|clothing|apparel)\b/u],
  },
  {
    id: 'belt',
    detectValue: 'belt',
    registryId: 'belt',
    audienceMode: 'wearable',
    classifierDescription: '"belt" - waist belt, strap belt, pasek',
    aliases: ['belt', 'belts', 'pasek', 'paski'],
    contextPatterns: [/\b(pasek|paski|belt|belts)\b/u],
  },
  {
    id: 'underwear',
    detectValue: 'underwear',
    registryId: 'underwear',
    audienceMode: 'wearable',
    classifierDescription: '"underwear" - underwear, boxer shorts, briefs, panties. Polish hints: bokserki, majtki, bielizna',
    aliases: ['underwear', 'boxer', 'boxers', 'boxer shorts', 'briefs', 'panties', 'bokserki', 'majtki', 'majtki meskie', 'majtki męskie', 'bielizna'],
    contextPatterns: [/\b(bokserki|majtki|bielizna|underwear|boxer|boxers|briefs|panties)\b/u],
  },
  {
    id: 'toy',
    detectValue: 'toy',
    registryId: 'toy',
    audienceMode: 'kids-forced',
    classifierDescription: '"toy" - children\'s toy or kids accessory. Polish hints: zabawki, zabawka, gry i zabawki, opaska ledowa, zegarek zabawka',
    aliases: ['toy', 'toys', "children's toy", 'childrens toy', 'children toy', 'kids accessory', 'zabawka', 'zabawki', 'opaska ledowa', 'watch toy', 'toy watch'],
    contextPatterns: [/(opaska ledowa|zabawka|zabawki|gry i zabawki|toy watch|watch toy)/u],
  },
  {
    id: 'kids-bag',
    detectValue: 'kids_bag',
    registryId: 'kids-bag',
    audienceMode: 'kids-forced',
    classifierDescription: '"kids_bag" - children\'s novelty bag / toy-like purse. Polish hints: torebka in Gry i zabawki, torebka w kształcie misia, torebka z pączkiem',
    aliases: ['kids_bag', 'kids bag', 'children bag', 'childrens bag', 'children purse', 'kids purse', 'novelty bag', 'torebka dziecięca', 'torebka dziecieca'],
    contextPatterns: [/(torebka dzieci|dziecieca torebka|dziecięca torebka|kids bag|children bag|novelty bag|bear bag|donut bag|misia|pączkiem|paczek)/u],
  },
  {
    id: 'neckwear',
    detectValue: 'neckwear',
    registryId: 'neckwear',
    audienceMode: 'wearable',
    classifierDescription: '"neckwear" - scarf/shawl/snood/bandana/neck warmer. Polish hints: szalik, chusta, komin, apaszka, bandamka',
    aliases: ['neckwear', 'scarf', 'scarves', 'shawl', 'snood', 'bandana', 'wrap', 'szalik', 'szaliki', 'chusta', 'chusty', 'komin', 'apaszka', 'bandamka'],
    contextPatterns: [/(szalik|szaliki|chusta|chusty|komin|kominy|apaszka|bandamka|scarf|shawl|snood|neckwear)/u],
  },
  {
    id: 'headwear',
    detectValue: 'headwear',
    registryId: 'headwear',
    audienceMode: 'wearable',
    classifierDescription: '"headwear" - hat/cap/visor/beanie/beret/bucket hat. Polish hints: czapka, kapelusz, kaszkiet, daszek',
    aliases: ['headwear', 'hat', 'hats', 'cap', 'caps', 'visor', 'beanie', 'beret', 'bucket hat', 'czapka', 'czapki', 'kapelusz', 'kapelusze', 'kaszkiet', 'daszek'],
    contextPatterns: [/(czapka|czapki|kapelusz|kapelusze|kaszkiet|daszek|beret|hat|cap|visor|beanie|headwear|bucket hat)/u],
  },
  {
    id: 'jewelry',
    detectValue: 'jewelry',
    registryId: 'jewelry',
    audienceMode: 'wearable',
    classifierDescription: '"jewelry" - bracelet/necklace/ring/earrings/jewelry set. Polish hints: bransoletka, kolczyki, pierścionek, naszyjnik, biżuteria',
    aliases: ['jewelry', 'jewellery', 'bracelet', 'bracelets', 'earrings', 'ring', 'rings', 'necklace', 'bransoletka', 'bransoletki', 'kolczyki', 'pierscionek', 'pierścionek', 'naszyjnik', 'bizuteria', 'biżuteria'],
    contextPatterns: [/(bransoletka|bransoletki|kolczyki|pierścionek|pierscionek|naszyjnik|bizuteria|biżuteria|jewelry|jewellery|bracelet|earrings|ring|necklace)/u],
  },
  {
    id: 'bag',
    detectValue: 'bag',
    registryId: 'bag',
    audienceMode: 'wearable',
    classifierDescription: '"bag" - adult fashion bag: handbag, shoulder bag, crossbody, shopper, backpack, waist bag, phone bag. Polish hints: torebka, torba, plecak, nerka',
    aliases: ['bag', 'bags', 'handbag', 'purse', 'shoulder bag', 'crossbody bag', 'shopper', 'backpack', 'waist bag', 'phone bag', 'torba', 'torebka', 'plecak', 'nerka'],
    contextPatterns: [/(torebka|torba|plecak|nerka|shopper|handbag|shoulder bag|crossbody bag|backpack|waist bag|phone bag)/u],
  },
  {
    id: 'keychain',
    detectValue: 'keychain',
    registryId: 'keychain',
    audienceMode: 'wearable',
    classifierDescription: '"keychain" - keychain/bag charm/clipped charm. Polish hints: brelok, breloki, breloczek',
    aliases: ['keychain', 'key chain', 'bag charm', 'charm', 'brelok', 'breloki', 'breloczek'],
    contextPatterns: [/(brelok|breloki|breloczek|keychain|key chain|bag charm)/u],
  },
  {
    id: 'bag-strap',
    detectValue: 'bag_strap',
    registryId: 'bag-strap',
    audienceMode: 'wearable',
    classifierDescription: '"bag_strap" - replacement/decorative handbag strap. Polish hints: pasek do torebki, paski do torebek. This is NOT a waist belt.',
    aliases: ['bag_strap', 'bag strap', 'handbag strap', 'replacement strap', 'shoulder strap', 'crossbody strap', 'pasek do torebki', 'paski do torebek'],
    contextPatterns: [/(pasek do torebki|paski do torebek|bag strap|replacement strap|shoulder strap|crossbody strap)/u],
  },
  {
    id: 'rainwear',
    detectValue: 'rainwear',
    registryId: 'rainwear',
    audienceMode: 'wearable',
    classifierDescription: '"rainwear" - raincoat/rain poncho/waterproof cape. Polish hints: płaszcz przeciwdeszczowy, ponczo przeciwdeszczowe',
    aliases: ['rainwear', 'raincoat', 'rain poncho', 'poncho', 'waterproof cape', 'plaszcz przeciwdeszczowy', 'płaszcz przeciwdeszczowy', 'ponczo przeciwdeszczowe'],
    contextPatterns: [/(płaszcz przeciwdeszczowy|plaszcz przeciwdeszczowy|ponczo przeciwdeszczowe|raincoat|rain poncho|rainwear|waterproof cape)/u],
  },
  {
    id: 'plush-toy',
    detectValue: 'plush_toy',
    registryId: 'plush-toy',
    audienceMode: 'kids-forced',
    classifierDescription: '"plush_toy" - plush toy/stuffed toy/mascot. Polish hints: pluszak, maskotka',
    aliases: ['plush_toy', 'plush toy', 'stuffed toy', 'mascot', 'pluszak', 'pluszaki', 'maskotka', 'maskotki'],
    contextPatterns: [/(pluszak|pluszaki|maskotka|maskotki|plush toy|stuffed toy)/u],
  },
  {
    id: 'wallet',
    detectValue: 'wallet',
    registryId: 'wallet',
    audienceMode: 'wearable',
    classifierDescription: '"wallet" - wallet/card holder/coin purse. Polish hints: portfel, portmonetka',
    aliases: ['wallet', 'card holder', 'coin purse', 'purse wallet', 'portfel', 'portfele', 'portmonetka'],
    contextPatterns: [/(portfel|portfele|portmonetka|wallet|card holder|coin purse)/u],
  },
  {
    id: 'phone-lanyard',
    detectValue: 'phone_lanyard',
    registryId: 'phone-lanyard',
    audienceMode: 'wearable',
    classifierDescription: '"phone_lanyard" - phone strap/phone cord/phone lanyard. Polish hints: smycz do telefonu',
    aliases: ['phone_lanyard', 'phone lanyard', 'phone strap', 'phone cord', 'crossbody phone strap', 'smycz do telefonu', 'smycze do telefonu'],
    contextPatterns: [/(smycz do telefonu|smycze do telefonu|phone lanyard|phone strap|phone cord|crossbody phone strap)/u],
  },
  {
    id: 'hair-accessory',
    detectValue: 'hair_accessory',
    registryId: 'hair-accessory',
    audienceMode: 'wearable',
    classifierDescription: '"hair_accessory" - hair clip/headband/scrunchie/hair claw/bow. Polish hints: opaska do włosów, spinka, gumka, kokarda',
    aliases: ['hair_accessory', 'hair accessory', 'hair clip', 'headband', 'scrunchie', 'hair claw', 'barrette', 'opaska do wlosow', 'opaska do włosów', 'spinka', 'gumka', 'kokarda'],
    contextPatterns: [/(opaska do włosów|opaska do wlosow|spinka|gumka|kokarda|hair accessory|hair clip|scrunchie|hair claw|barrette)/u],
  },
  {
    id: 'eyewear',
    detectValue: 'eyewear',
    registryId: 'eyewear',
    audienceMode: 'wearable',
    classifierDescription: '"eyewear" - sunglasses or glasses. Polish hints: okulary, okulary przeciwsłoneczne',
    aliases: ['eyewear', 'sunglasses', 'glasses', 'okulary', 'okulary przeciwsłoneczne', 'okulary przeciwsloneczne'],
    contextPatterns: [/(okulary|przeciwsłoneczne|przeciwsloneczne|sunglasses|glasses|eyewear)/u],
  },
  {
    id: 'gloves',
    detectValue: 'gloves',
    registryId: 'gloves',
    audienceMode: 'wearable',
    classifierDescription: '"gloves" - gloves, mittens, fingerless gloves. Polish hints: rękawiczki, rekawiczki, mitenki',
    aliases: ['gloves', 'glove', 'mittens', 'fingerless gloves', 'rękawiczki', 'rekawiczki', 'mitenki'],
    contextPatterns: [/(rękawiczki|rekawiczki|mitenki|gloves|glove|mittens|fingerless gloves)/u],
  },
  {
    id: 'socks-hosiery',
    detectValue: 'socks_hosiery',
    registryId: 'socks-hosiery',
    audienceMode: 'wearable',
    classifierDescription: '"socks_hosiery" - socks, tights, stockings, hosiery. Polish hints: skarpetki, rajstopy, pończochy',
    aliases: ['socks_hosiery', 'socks-hosiery', 'socks', 'sock', 'hosiery', 'tights', 'stockings', 'skarpetki', 'skarpety', 'rajstopy', 'pończochy', 'ponczochy'],
    contextPatterns: [/(skarpetki|skarpety|rajstopy|pończochy|ponczochy|socks|sock|hosiery|tights|stockings)/u],
  },
  {
    id: 'beauty-cosmetics',
    detectValue: 'beauty_cosmetics',
    registryId: 'beauty-cosmetics',
    audienceMode: 'object',
    classifierDescription: '"beauty_cosmetics" - cosmetics, perfume, skincare, masks, soap, lip balm. Polish hints: kosmetyki, perfumy, maseczka, krem, mydło',
    aliases: ['beauty_cosmetics', 'beauty-cosmetics', 'beauty', 'cosmetics', 'cosmetic', 'perfume', 'skincare', 'mask', 'soap', 'lip balm', 'cream', 'serum', 'kosmetyki', 'kosmetyk', 'perfumy', 'maseczka', 'maseczki', 'krem', 'mydło', 'mydlo', 'balsam do ust'],
    contextPatterns: [/(kosmetyki|kosmetyk|perfumy|perfum|maseczka|maseczki|skincare|krem|serum|mydło|mydlo|balsam do ust|lip balm|beauty|cosmetic|cosmetics|soap|cream)/u],
  },
  {
    id: 'drinkware',
    detectValue: 'drinkware',
    registryId: 'drinkware',
    audienceMode: 'object',
    classifierDescription: '"drinkware" - mugs, thermal mugs, tumblers, cups, bottles. Polish hints: kubek, kubki termiczne, bidon',
    aliases: ['drinkware', 'thermal mug', 'tumbler', 'cup', 'mug', 'bottle', 'travel mug', 'kubek', 'kubki', 'kubek termiczny', 'kubki termiczne', 'bidon', 'butelka'],
    contextPatterns: [/(kubek|kubki|termiczn|bidon|butelka|thermal mug|tumbler|travel mug|drinkware|cup|mug|bottle)/u],
  },
  {
    id: 'home-fragrance',
    detectValue: 'home_fragrance',
    registryId: 'home-fragrance',
    audienceMode: 'object',
    classifierDescription: '"home_fragrance" - candles, wax melts, diffusers, home scent products. Polish hints: świeca, świece, wosk zapachowy, zapach do domu',
    aliases: ['home_fragrance', 'home-fragrance', 'candle', 'candles', 'wax melt', 'wax melts', 'diffuser', 'home scent', 'fragrance', 'świeca', 'swieca', 'świece', 'swiece', 'wosk zapachowy', 'woski zapachowe', 'zapach do domu'],
    contextPatterns: [/(świeca|swieca|świece|swiece|wosk zapachowy|woski zapachowe|zapach do domu|candle|candles|wax melt|diffuser|home scent|home fragrance)/u],
  },
  {
    id: 'home-textile',
    detectValue: 'home_textile',
    registryId: 'home-textile',
    audienceMode: 'object',
    classifierDescription: '"home_textile" - bedding, blankets, towels, pillowcases, cushion covers. Polish hints: pościel, koc, ręcznik, poszewka',
    aliases: ['home_textile', 'home-textile', 'bedding', 'blanket', 'towel', 'pillowcase', 'cushion cover', 'throw', 'sheet', 'pościel', 'posciel', 'koc', 'koce', 'ręcznik', 'recznik', 'ręczniki', 'reczniki', 'poszewka', 'poszewki'],
    contextPatterns: [/(pościel|posciel|koc|koce|ręcznik|recznik|ręczniki|reczniki|poszewka|poszewki|bedding|blanket|towel|pillowcase|cushion cover|home textile|throw|sheet)/u],
  },
  {
    id: 'home-decor-floral',
    detectValue: 'home_decor_floral',
    registryId: 'home-decor-floral',
    audienceMode: 'object',
    classifierDescription: '"home_decor_floral" - flowerbox, artificial roses, floral/seasonal home decor. Polish hints: flowerbox, róże, sztuczne kwiaty, dekoracje świąteczne',
    aliases: ['home_decor_floral', 'home-decor-floral', 'home decor', 'floral decor', 'flowerbox', 'artificial roses', 'artificial flowers', 'seasonal decor', 'ornament', 'róże', 'roze', 'sztuczne kwiaty', 'dekoracje', 'dekoracja', 'dekoracje świąteczne', 'ozdoba'],
    contextPatterns: [/(flowerbox|róże|roze|sztuczne kwiaty|artificial flowers|artificial roses|floral decor|home decor|dekoracje|dekoracja|dekoracje świąteczne|swiateczne|ozdoba|ornament|stroik)/u],
  },
  {
    id: 'household-cleaning',
    detectValue: 'household_cleaning',
    registryId: 'household-cleaning',
    audienceMode: 'object',
    classifierDescription: '"household_cleaning" - detergents, cleaning foam, stain remover, sponges, cleaning tools. Polish hints: detergent, środek czyszczący, odplamiacz',
    aliases: ['household_cleaning', 'household-cleaning', 'cleaning', 'detergent', 'cleaning foam', 'stain remover', 'sponge', 'brush', 'wipes', 'środek czyszczący', 'srodek czyszczacy', 'odplamiacz', 'detergent', 'pianka czyszcząca', 'gąbka'],
    contextPatterns: [/(środek czyszczący|srodek czyszczacy|odplamiacz|detergent|pianka czyszcząca|pianka czyszczaca|cleaning foam|stain remover|household cleaning|gąbka|gabka|sponge|brush|wipes)/u],
  },
  {
    id: 'floor-mat',
    detectValue: 'floor_mat',
    registryId: 'floor-mat',
    audienceMode: 'object',
    classifierDescription: '"floor_mat" - floor mats, doormats, rugs, bathroom mats. Polish hints: wycieraczka, dywanik, mata',
    aliases: ['floor_mat', 'floor-mat', 'floor mat', 'doormat', 'rug', 'bathroom mat', 'entrance mat', 'wycieraczka', 'dywanik', 'mata', 'mata łazienkowa'],
    contextPatterns: [/(wycieraczka|wycieraczki|dywanik|dywaniki|mata łazienkowa|mata lazienkowa|floor mat|doormat|bathroom mat|entrance mat|rug)/u],
  },
  {
    id: 'shoe-care',
    detectValue: 'shoe_care',
    registryId: 'shoe-care',
    audienceMode: 'object',
    classifierDescription: '"shoe_care" - shoe polish, shoe cleaner, protector, brush, sponge, laces, insoles. Polish hints: pasta do butów, czyścik do obuwia, wkładki, sznurówki',
    aliases: ['shoe_care', 'shoe-care', 'shoe care', 'shoe polish', 'shoe cleaner', 'shoe protector', 'shoe brush', 'shoe sponge', 'laces', 'insoles', 'pasta do butów', 'pasta do butow', 'czyścik do obuwia', 'czyscik do obuwia', 'wkładki', 'wkladki', 'sznurówki', 'sznurowki'],
    contextPatterns: [/(pasta do butów|pasta do butow|czyścik do obuwia|czyscik do obuwia|shoe care|shoe polish|shoe cleaner|shoe protector|shoe brush|shoe sponge|wkładki|wkladki|sznurówki|sznurowki|insoles|laces)/u],
  },
];

const ALIAS_TO_TYPE = new Map<string, DetectedProductType>();
for (const item of PRODUCT_TYPE_METADATA) {
  ALIAS_TO_TYPE.set(item.id.replace(/-/g, '_'), item.detectValue);
  ALIAS_TO_TYPE.set(item.detectValue, item.detectValue);
  for (const alias of item.aliases) {
    ALIAS_TO_TYPE.set(alias.toLowerCase().trim().replace(/-/g, '_'), item.detectValue);
  }
}

export const DETECTED_PRODUCT_TYPE_VALUES = [
  ...PRODUCT_TYPE_METADATA.map(item => item.detectValue),
  'other',
] as const;

export const productTypeClassifierList = (): string =>
  PRODUCT_TYPE_METADATA.map(item => `- ${item.classifierDescription}`).join('\n');

export const productTypeJsonUnion = (): string =>
  DETECTED_PRODUCT_TYPE_VALUES.map(value => `"${value}"`).join(' | ');

export const normalizeDetectedProductType = (raw: unknown): DetectedProductType => {
  const value = String(raw || '').toLowerCase().trim().replace(/-/g, '_');
  return ALIAS_TO_TYPE.get(value) ?? 'other';
};

export const mapDetectedProductTypeToRegistryId = (type: DetectedProductType): string => {
  if (type === 'other') return '';
  const meta = PRODUCT_TYPE_METADATA.find(item => item.detectValue === type || item.id === type);
  return meta?.registryId ?? '';
};

export const inferProductTypeFromText = (text: string): DetectedProductType | null => {
  const haystack = text.toLowerCase();

  // Category paths can contain broad parent labels such as
  // "Bielizna i skarpety" (underwear and socks). Explicit product words must
  // win over those parents, otherwise boxer shorts are routed to socks-hosiery.
  if (/\b(bokserki|majtki|boxer|boxers|boxer shorts|briefs|panties)\b/u.test(haystack)) {
    return 'underwear';
  }

  // Specific accessory phrases must win over broader categories like belt or bag.
  const priority = [
    'kids-bag',
    'bag-strap',
    'phone-lanyard',
    'hair-accessory',
    'socks-hosiery',
    'beauty-cosmetics',
    'home-fragrance',
    'home-textile',
    'home-decor-floral',
    'household-cleaning',
    'floor-mat',
    'shoe-care',
    'drinkware',
    'plush-toy',
    'rainwear',
    'eyewear',
    'gloves',
    'neckwear',
    'headwear',
    'jewelry',
    'keychain',
    'wallet',
    'dress',
    'cardigan',
    'toy',
    'bag',
    'underwear',
    'belt',
    'shoe',
    'clothing',
  ];

  for (const id of priority) {
    const meta = PRODUCT_TYPE_METADATA.find(item => item.id === id);
    if (meta?.contextPatterns.some(pattern => pattern.test(haystack))) {
      return meta.detectValue;
    }
  }

  return null;
};
