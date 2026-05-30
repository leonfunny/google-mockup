/**
 * Product type registry — single source of truth for /auto product types.
 *
 * To add a new product type (e.g. bag, jewelry, hat):
 *   1. Create services/productTypes/<id>/ folder with prompts.ts, generators.ts, flows.ts, index.ts
 *   2. Import + register here
 *   3. UI auto-picks up via listProductTypes()
 */
import shoe from './shoe';
import dress from './dress';
import cardigan from './cardigan';
import clothing from './clothing';
import belt from './belt';
import underwear from './underwear';
import toy from './toy';
import kidsBag from './kidsBag';
import neckwear from './neckwear';
import headwear from './headwear';
import jewelry from './jewelry';
import bag from './bag';
import keychain from './keychain';
import bagStrap from './bagStrap';
import rainwear from './rainwear';
import plushToy from './plushToy';
import wallet from './wallet';
import phoneLanyard from './phoneLanyard';
import hairAccessory from './hairAccessory';
import eyewear from './eyewear';
import gloves from './gloves';
import socksHosiery from './socksHosiery';
import beautyCosmetics from './beautyCosmetics';
import drinkware from './drinkware';
import homeFragrance from './homeFragrance';
import homeTextile from './homeTextile';
import homeDecorFloral from './homeDecorFloral';
import householdCleaning from './householdCleaning';
import floorMat from './floorMat';
import shoeCare from './shoeCare';
import type { ProductTypeModule } from './types';

const MODULES: Record<string, ProductTypeModule> = {
  shoe,
  dress,
  cardigan,
  clothing,
  belt,
  underwear,
  toy,
  'kids-bag': kidsBag,
  neckwear,
  headwear,
  jewelry,
  bag,
  keychain,
  'bag-strap': bagStrap,
  rainwear,
  'plush-toy': plushToy,
  wallet,
  'phone-lanyard': phoneLanyard,
  'hair-accessory': hairAccessory,
  eyewear,
  gloves,
  'socks-hosiery': socksHosiery,
  'beauty-cosmetics': beautyCosmetics,
  drinkware,
  'home-fragrance': homeFragrance,
  'home-textile': homeTextile,
  'home-decor-floral': homeDecorFloral,
  'household-cleaning': householdCleaning,
  'floor-mat': floorMat,
  'shoe-care': shoeCare,
};

// Legacy UI uses 'shoes' (plural). Map to canonical 'shoe'.
const ALIASES: Record<string, string> = {
  shoes: 'shoe',
  kids_bag: 'kids-bag',
  kidsbag: 'kids-bag',
  bag_strap: 'bag-strap',
  bagstrap: 'bag-strap',
  plush_toy: 'plush-toy',
  plushtoy: 'plush-toy',
  phone_lanyard: 'phone-lanyard',
  phonelanyard: 'phone-lanyard',
  hair_accessory: 'hair-accessory',
  hairaccessory: 'hair-accessory',
  socks_hosiery: 'socks-hosiery',
  sockshosiery: 'socks-hosiery',
  beauty_cosmetics: 'beauty-cosmetics',
  beautycosmetics: 'beauty-cosmetics',
  home_fragrance: 'home-fragrance',
  homefragrance: 'home-fragrance',
  home_textile: 'home-textile',
  hometextile: 'home-textile',
  home_decor_floral: 'home-decor-floral',
  homedecorfloral: 'home-decor-floral',
  household_cleaning: 'household-cleaning',
  householdcleaning: 'household-cleaning',
  floor_mat: 'floor-mat',
  floormat: 'floor-mat',
  shoe_care: 'shoe-care',
  shoecare: 'shoe-care',
};

export const getProductType = (id: string): ProductTypeModule => {
  const canonical = ALIASES[id] ?? id;
  const m = MODULES[canonical];
  if (!m) throw new Error(`Unknown product type: "${id}". Registered: ${Object.keys(MODULES).join(', ')}`);
  return m;
};

export const listProductTypes = (): ProductTypeModule[] => Object.values(MODULES);

export const listProductTypeIds = (): string[] => Object.keys(MODULES);
