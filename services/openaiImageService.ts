/**
 * OpenAI GPT-Image proxy client.
 * Server holds API key in .env; we send multipart with files + params.
 */

const API_BASE = '/api/mockup';

function getApiKey(): string {
  return localStorage.getItem('mockup_api_key') || 'rf_mockup_361a27352e8e4e109af5f93c';
}

export type OpenAIImageModel = 'gpt-image-2' | 'gpt-image-1.5' | 'gpt-image-1' | 'gpt-image-1-mini';
export type OpenAIImageQuality = 'low' | 'medium' | 'high' | 'auto';
export type OpenAIImageSize =
  | '896x1200'
  | '1024x1024'
  | '1536x1024'
  | '1024x1536'
  | '2048x2048'
  | '2048x1152'
  | '3840x2160'
  | '2160x3840'
  | 'auto';

export type GeminiImageModel =
  | 'gemini-3.1-flash-image-preview'
  | 'gemini-3-pro-image-preview';

export interface ProductTypeImageDefaults {
  provider: 'gemini' | 'openai';
  geminiModel: GeminiImageModel;
  openaiModel: OpenAIImageModel;
  openaiQuality: Exclude<OpenAIImageQuality, 'auto'>;
  openaiModelSize: Exclude<OpenAIImageSize, 'auto'>;
  openaiAllegroSize: Exclude<OpenAIImageSize, 'auto'>;
  reasonVi: string;
}

export const OPENAI_IMAGE_MODEL_OPTIONS: Array<{
  value: OpenAIImageModel;
  label: string;
  desc: string;
  badge: string;
}> = [
  {
    value: 'gpt-image-2',
    label: 'Pro Image 3',
    desc: 'Best quality, flexible output sizes up to 4K. Cost is token-based and changes sharply by size.',
    badge: 'new',
  },
  {
    value: 'gpt-image-1.5',
    label: 'GPT Image 1.5',
    desc: 'Strong previous model. Cheaper than Pro Image 3 for high square outputs.',
    badge: 'balanced',
  },
  {
    value: 'gpt-image-1',
    label: 'GPT Image 1',
    desc: 'Legacy model. Kept for compatibility with older workflows.',
    badge: 'legacy',
  },
  {
    value: 'gpt-image-1-mini',
    label: 'GPT Image 1 Mini',
    desc: 'Lowest OpenAI image cost. Useful for drafts and batch tests.',
    badge: 'cheap',
  },
];

const LEGACY_SIZE_OPTIONS: Array<{ value: OpenAIImageSize; label: string; desc: string }> = [
  { value: '1024x1024', label: '1:1 square', desc: '1024 x 1024' },
  { value: '1536x1024', label: '3:2 landscape', desc: '1536 x 1024' },
  { value: '1024x1536', label: '2:3 portrait', desc: '1024 x 1536' },
];

const GPT_IMAGE_2_SIZE_OPTIONS: Array<{ value: OpenAIImageSize; label: string; desc: string }> = [
  { value: '896x1200', label: 'Hat portrait', desc: '896 x 1200' },
  ...LEGACY_SIZE_OPTIONS,
  { value: '2048x2048', label: '2K square', desc: '2048 x 2048' },
  { value: '2048x1152', label: '2K wide', desc: '2048 x 1152' },
  { value: '3840x2160', label: '4K wide', desc: '3840 x 2160' },
  { value: '2160x3840', label: '4K portrait', desc: '2160 x 3840' },
];

const OPENAI_LEGACY_OUTPUT_COSTS: Record<
  Exclude<OpenAIImageModel, 'gpt-image-2'>,
  Record<Exclude<OpenAIImageQuality, 'auto'>, Partial<Record<OpenAIImageSize, number>>>
> = {
  'gpt-image-1.5': {
    low: { '1024x1024': 0.009, '1536x1024': 0.013, '1024x1536': 0.013 },
    medium: { '1024x1024': 0.034, '1536x1024': 0.05, '1024x1536': 0.05 },
    high: { '1024x1024': 0.133, '1536x1024': 0.2, '1024x1536': 0.2 },
  },
  'gpt-image-1': {
    low: { '1024x1024': 0.011, '1536x1024': 0.016, '1024x1536': 0.016 },
    medium: { '1024x1024': 0.042, '1536x1024': 0.063, '1024x1536': 0.063 },
    high: { '1024x1024': 0.167, '1536x1024': 0.25, '1024x1536': 0.25 },
  },
  'gpt-image-1-mini': {
    low: { '1024x1024': 0.005, '1536x1024': 0.006, '1024x1536': 0.006 },
    medium: { '1024x1024': 0.011, '1536x1024': 0.015, '1024x1536': 0.015 },
    high: { '1024x1024': 0.036, '1536x1024': 0.052, '1024x1536': 0.052 },
  },
};

const OPENAI_IMAGE_TOKEN_RATES_PER_1M: Record<
  OpenAIImageModel,
  { textInput: number; imageInput: number; imageOutput: number }
> = {
  'gpt-image-2': { textInput: 5, imageInput: 8, imageOutput: 30 },
  'gpt-image-1.5': { textInput: 5, imageInput: 8, imageOutput: 32 },
  'gpt-image-1': { textInput: 5, imageInput: 10, imageOutput: 40 },
  'gpt-image-1-mini': { textInput: 2, imageInput: 2.5, imageOutput: 8 },
};

export const DEFAULT_OPENAI_IMAGE_PROMPT_TOKENS = 1000;
export const DEFAULT_OPENAI_IMAGE_INPUT_TOKENS = 4354; // 1024x1024 high-fidelity edit input estimate.

export const getOpenAIImageSizeOptionsForModel = (model: OpenAIImageModel) =>
  model === 'gpt-image-2' ? GPT_IMAGE_2_SIZE_OPTIONS : LEGACY_SIZE_OPTIONS;

const canonicalProductType = (productType: string): string => {
  const aliases: Record<string, string> = {
    shoes: 'shoe',
    kids_bag: 'kids-bag',
    bag_strap: 'bag-strap',
    plush_toy: 'plush-toy',
    phone_lanyard: 'phone-lanyard',
    hair_accessory: 'hair-accessory',
    socks_hosiery: 'socks-hosiery',
    beauty_cosmetics: 'beauty-cosmetics',
    home_fragrance: 'home-fragrance',
    home_textile: 'home-textile',
    home_decor_floral: 'home-decor-floral',
    household_cleaning: 'household-cleaning',
    floor_mat: 'floor-mat',
    shoe_care: 'shoe-care',
  };
  return aliases[productType] || productType;
};

const PRO_FASHION_DEFAULT: ProductTypeImageDefaults = {
  provider: 'gemini',
  geminiModel: 'gemini-3-pro-image-preview',
  openaiModel: 'gpt-image-2',
  openaiQuality: 'medium',
  openaiModelSize: '1024x1536',
  openaiAllegroSize: '1024x1024',
  reasonVi: 'Sản phẩm mặc/đeo trên người cần giữ form, chất liệu và pose phức tạp. Dùng Pro cho ảnh final; Pro Image 3 fallback portrait cho model, square cho Allegro.',
};

const HEADWEAR_DEFAULT: ProductTypeImageDefaults = {
  provider: 'gemini',
  geminiModel: 'gemini-3-pro-image-preview',
  openaiModel: 'gpt-image-2',
  openaiQuality: 'medium',
  openaiModelSize: '896x1200',
  openaiAllegroSize: '896x1200',
  reasonVi: 'Mũ/nón dùng workflow mặc định: Pro Image 3, crop từ ngực trở lên, model 896x1200 và Allegro dọc 896x1200; ảnh vuông Allegro 1024x1024 được tạo thêm để làm auction icon.',
};

const BAG_WORKFLOW_DEFAULT: ProductTypeImageDefaults = {
  provider: 'gemini',
  geminiModel: 'gemini-3-pro-image-preview',
  openaiModel: 'gpt-image-2',
  openaiQuality: 'medium',
  openaiModelSize: '896x1200',
  openaiAllegroSize: '896x1200',
  reasonVi: 'Túi xách dùng workflow Allegro: default model reference làm input, model 896x1200, Allegro dọc 896x1200; ảnh vuông 1024x1024 được tạo thêm cho auction icon.',
};

const FLASH_CATALOG_DEFAULT: ProductTypeImageDefaults = {
  provider: 'gemini',
  geminiModel: 'gemini-3.1-flash-image-preview',
  openaiModel: 'gpt-image-2',
  openaiQuality: 'medium',
  openaiModelSize: '1024x1024',
  openaiAllegroSize: '1024x1024',
  reasonVi: 'Sản phẩm catalog/object ít cần pose người mẫu. Flash 3.1 cân bằng chất lượng, tốc độ và chi phí; cả ảnh catalog và Allegro ưu tiên square.',
};

const PRODUCT_TYPE_IMAGE_DEFAULTS: Record<string, ProductTypeImageDefaults> = {
  shoe: PRO_FASHION_DEFAULT,
  dress: PRO_FASHION_DEFAULT,
  cardigan: PRO_FASHION_DEFAULT,
  clothing: PRO_FASHION_DEFAULT,
  belt: PRO_FASHION_DEFAULT,
  underwear: PRO_FASHION_DEFAULT,
  neckwear: PRO_FASHION_DEFAULT,
  headwear: HEADWEAR_DEFAULT,
  bag: BAG_WORKFLOW_DEFAULT,
  rainwear: PRO_FASHION_DEFAULT,
  eyewear: PRO_FASHION_DEFAULT,
  gloves: PRO_FASHION_DEFAULT,
  'socks-hosiery': PRO_FASHION_DEFAULT,
  jewelry: FLASH_CATALOG_DEFAULT,
  wallet: FLASH_CATALOG_DEFAULT,
  keychain: FLASH_CATALOG_DEFAULT,
  'bag-strap': FLASH_CATALOG_DEFAULT,
  'phone-lanyard': FLASH_CATALOG_DEFAULT,
  'hair-accessory': FLASH_CATALOG_DEFAULT,
  'kids-bag': FLASH_CATALOG_DEFAULT,
  toy: FLASH_CATALOG_DEFAULT,
  'plush-toy': FLASH_CATALOG_DEFAULT,
  'beauty-cosmetics': FLASH_CATALOG_DEFAULT,
  drinkware: FLASH_CATALOG_DEFAULT,
  'home-fragrance': FLASH_CATALOG_DEFAULT,
  'home-textile': FLASH_CATALOG_DEFAULT,
  'home-decor-floral': FLASH_CATALOG_DEFAULT,
  'household-cleaning': FLASH_CATALOG_DEFAULT,
  'floor-mat': FLASH_CATALOG_DEFAULT,
  'shoe-care': FLASH_CATALOG_DEFAULT,
};

export const getProductTypeImageDefaults = (productType: string): ProductTypeImageDefaults =>
  PRODUCT_TYPE_IMAGE_DEFAULTS[canonicalProductType(productType)] || FLASH_CATALOG_DEFAULT;

export const getOpenAIImageRatesPer1M = (model: OpenAIImageModel) => OPENAI_IMAGE_TOKEN_RATES_PER_1M[model];

export const estimateOpenAIImageInputTokens = (width = 1024, height = 1024): number => {
  if (!width || !height) return DEFAULT_OPENAI_IMAGE_INPUT_TOKENS;

  const baseTokens = 65;
  const tileTokens = 129;
  const maxEdge = Math.max(width, height);
  const fitScale = maxEdge > 2048 ? 2048 / maxEdge : 1;
  let scaledWidth = width * fitScale;
  let scaledHeight = height * fitScale;
  const shortestSide = Math.min(scaledWidth, scaledHeight);

  if (shortestSide > 0) {
    const shortestSideScale = 512 / shortestSide;
    scaledWidth *= shortestSideScale;
    scaledHeight *= shortestSideScale;
  }

  const tiles = Math.ceil(scaledWidth / 512) * Math.ceil(scaledHeight / 512);
  const aspectRatio = width / height;
  const highFidelityExtra = Math.abs(1 - aspectRatio) <= 0.15 ? 4160 : 6240;

  return baseTokens + (tiles * tileTokens) + highFidelityExtra;
};

export const getOpenAIImageOutputTokens = (
  model: OpenAIImageModel,
  quality: OpenAIImageQuality,
  size: OpenAIImageSize
): number | null => {
  if (model !== 'gpt-image-2' || quality === 'auto' || size === 'auto') return null;
  const [widthRaw, heightRaw] = size.split('x').map(Number);
  if (!widthRaw || !heightRaw) return null;
  const qualitySteps: Record<Exclude<OpenAIImageQuality, 'auto'>, number> = { low: 16, medium: 48, high: 96 };
  const longEdge = Math.max(widthRaw, heightRaw);
  const shortEdge = Math.min(widthRaw, heightRaw);
  const qualityStep = qualitySteps[quality];
  const scaledShort = Math.round((qualityStep * shortEdge) / longEdge);
  const widthUnits = widthRaw >= heightRaw ? qualityStep : scaledShort;
  const heightUnits = widthRaw >= heightRaw ? scaledShort : qualityStep;
  const unitArea = widthUnits * heightUnits;
  return Math.ceil((unitArea * (2_000_000 + widthRaw * heightRaw)) / 4_000_000);
};

export const estimateOpenAIImageOutputCost = (
  model: OpenAIImageModel,
  quality: OpenAIImageQuality,
  size: OpenAIImageSize
): number | null => {
  if (quality === 'auto' || size === 'auto') return null;
  if (model === 'gpt-image-2') {
    const outputTokens = getOpenAIImageOutputTokens(model, quality, size);
    return outputTokens === null ? null : (outputTokens * 30) / 1_000_000;
  }
  return OPENAI_LEGACY_OUTPUT_COSTS[model]?.[quality]?.[size] ?? null;
};

export interface OpenAIImageCostBreakdown {
  promptTokens: number;
  inputImageCount: number;
  inputImageTokens: number;
  outputTokens: number | null;
  promptInputCost: number;
  imageInputCost: number;
  imageOutputCost: number | null;
  totalCost: number | null;
}

export const estimateOpenAIImageRequestCostBreakdown = (
  model: OpenAIImageModel,
  quality: OpenAIImageQuality,
  size: OpenAIImageSize,
  options: {
    promptTokens?: number;
    inputImageCount?: number;
    inputImageTokens?: number;
  } = {}
): OpenAIImageCostBreakdown => {
  const rates = getOpenAIImageRatesPer1M(model);
  const promptTokens = options.promptTokens ?? DEFAULT_OPENAI_IMAGE_PROMPT_TOKENS;
  const inputImageCount = Math.max(1, options.inputImageCount ?? 1);
  const minimumInputImageTokens = DEFAULT_OPENAI_IMAGE_INPUT_TOKENS * inputImageCount;
  const inputImageTokens = Math.max(minimumInputImageTokens, options.inputImageTokens ?? minimumInputImageTokens);
  const imageOutputCost = estimateOpenAIImageOutputCost(model, quality, size);
  const outputTokens =
    model === 'gpt-image-2'
      ? getOpenAIImageOutputTokens(model, quality, size)
      : imageOutputCost === null
        ? null
        : Math.round((imageOutputCost * 1_000_000) / rates.imageOutput);

  const promptInputCost = (promptTokens * rates.textInput) / 1_000_000;
  const imageInputCost = (inputImageTokens * rates.imageInput) / 1_000_000;

  return {
    promptTokens,
    inputImageCount,
    inputImageTokens,
    outputTokens,
    promptInputCost,
    imageInputCost,
    imageOutputCost,
    totalCost: imageOutputCost === null ? null : promptInputCost + imageInputCost + imageOutputCost,
  };
};

export const formatOpenAIImageCost = (cost: number | null): string =>
  cost === null ? 'usage' : `$${cost < 0.01 ? cost.toFixed(4) : cost.toFixed(3)}`;

export interface OpenAIImageRequest {
  prompt: string;
  refs: File[];
  model?: OpenAIImageModel;
  size?: OpenAIImageSize;
  quality?: OpenAIImageQuality;
}

export interface OpenAIImageResponse {
  objectUrl: string;
  costUsd: number;
  elapsedMs: number;
  model: string;
}

const base64ToObjectURL = (b64: string, mime: string = 'image/png'): string => {
  const bytes = atob(b64);
  const arr = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
  return URL.createObjectURL(new Blob([arr], { type: mime }));
};

/**
 * Generate an image with GPT-Image given prompt + reference image(s).
 */
export const generateImageWithOpenAI = async (req: OpenAIImageRequest): Promise<OpenAIImageResponse> => {
  if (!req.refs || req.refs.length === 0) throw new Error('OpenAI: at least 1 reference image required');
  if (!req.prompt || req.prompt.trim().length === 0) throw new Error('OpenAI: prompt is empty');

  const fd = new FormData();
  fd.append('prompt', req.prompt);
  fd.append('model', req.model || 'gpt-image-2');
  fd.append('size', req.size || '1024x1024');
  fd.append('quality', req.quality || 'medium');
  for (const f of req.refs) {
    fd.append('image[]', f, f.name);
  }

  const startMs = performance.now();
  const resp = await fetch(`${API_BASE}/openai-image`, {
    method: 'POST',
    headers: { 'X-Mockup-Api-Key': getApiKey() },
    body: fd,
  });
  const elapsedMs = performance.now() - startMs;

  if (!resp.ok) {
    const txt = await resp.text().catch(() => '');
    throw new Error(`OpenAI proxy HTTP ${resp.status}: ${txt.substring(0, 300)}`);
  }
  const data = await resp.json();
  if (!data.ok || !data.image_b64) {
    throw new Error(`OpenAI image gen failed: ${data.error || 'unknown'} ${data.detail || ''}`);
  }
  return {
    objectUrl: base64ToObjectURL(data.image_b64, data.mime_type || 'image/png'),
    costUsd: data.cost_usd ?? 0,
    elapsedMs: data.elapsed_ms ?? Math.round(elapsedMs),
    model: data.model,
  };
};
