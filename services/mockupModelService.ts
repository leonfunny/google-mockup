import { generateContentViaProxy } from './geminiProxyService';

const API_BASE = '/api/mockup';

function getApiKey(): string {
  return localStorage.getItem('mockup_api_key') || 'rf_mockup_361a27352e8e4e109af5f93c';
}

export interface MockupModelReference {
  id: number;
  media_asset_id?: number | null;
  product_id?: number | null;
  name?: string | null;
  image_url?: string | null;
  source: string;
  is_default: boolean;
  usage_count: number;
  quality_score?: number | null;
  identity_traits?: Record<string, unknown> | unknown[];
}

export interface MockupModelProfile {
  id: number;
  profile_key: string;
  product_type: string;
  label_vi: string;
  label_en?: string | null;
  crop_policy: string;
  human_policy: string;
  default_size: string;
  prompt_instruction: string;
  negative_terms: string[];
  references: MockupModelReference[];
}

export interface GeneratedModelCandidate {
  id: string;
  objectUrl: string;
  file: File;
}

const dataUrlToFile = async (dataUrl: string, filename: string): Promise<File> => {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], filename, { type: blob.type || 'image/png' });
};

export const loadMockupModelProfiles = async (
  productType?: string,
  productName?: string
): Promise<MockupModelProfile[]> => {
  const params = new URLSearchParams();
  if (productType) params.set('product_type', productType);
  if (productName) params.set('product_name', productName);

  const resp = await fetch(`${API_BASE}/model-profiles?${params.toString()}`, {
    headers: {
      Accept: 'application/json',
      'X-Mockup-Api-Key': getApiKey(),
    },
  });
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`Load model profiles failed: HTTP ${resp.status} ${text.substring(0, 200)}`);
  }
  const data = await resp.json();
  return data.profiles || [];
};

export const storeMockupModelReference = async (payload: {
  profile_id: number;
  media_asset_id?: number;
  product_id?: number | null;
  name?: string;
  image_url?: string;
  is_default?: boolean;
  quality_score?: number;
  identity_traits?: Record<string, unknown>;
}): Promise<MockupModelReference> => {
  const resp = await fetch(`${API_BASE}/model-references`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Mockup-Api-Key': getApiKey(),
    },
    body: JSON.stringify({
      ...payload,
      source: payload.media_asset_id ? 'media_asset' : 'external',
      status: 'approved',
    }),
  });
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`Save model reference failed: HTTP ${resp.status} ${text.substring(0, 200)}`);
  }
  const data = await resp.json();
  return data.reference;
};

export const generateModelCandidate = async (
  profile: MockupModelProfile,
  index: number,
  model = 'gemini-3-pro-image-preview'
): Promise<GeneratedModelCandidate> => {
  const prompt = `Create one reusable ecommerce AI model reference photo for Royal Fashion.

Model profile: ${profile.label_en || profile.label_vi}
Product category: ${profile.product_type}
Crop policy: ${profile.crop_policy}
Human policy: ${profile.human_policy}

Composition:
${profile.prompt_instruction}

Important:
- This is ONLY the clean model reference, without any product.
- Neutral white/light grey studio background, soft commercial lighting.
- No logos, no text, no watermark, no busy outfit, no props.
- Keep the crop exactly suitable for this product category.
- Candidate variation number ${index}: vary face/hair/styling slightly from other candidates while staying commercial and reusable.

Output one photorealistic portrait/reference image.`;

  const response = await generateContentViaProxy({
    model,
    contents: { parts: [{ text: prompt }] },
    config: {
      responseModalities: ['IMAGE'],
      imageConfig: {
        aspectRatio: profile.crop_policy === 'product_only' ? '1:1' : '3:4',
        imageSize: '2K',
      },
    },
  });

  const candidates = (response as any).candidates;
  if (candidates && candidates[0]?.content?.parts) {
    for (const part of candidates[0].content.parts) {
      if (part.inlineData?.data) {
        const mime = part.inlineData.mimeType || 'image/png';
        const dataUrl = `data:${mime};base64,${part.inlineData.data}`;
        const file = await dataUrlToFile(dataUrl, `model_candidate_${profile.profile_key}_${index}.png`);
        return {
          id: `${profile.profile_key}_${Date.now()}_${index}`,
          objectUrl: URL.createObjectURL(file),
          file,
        };
      }
    }
  }

  throw new Error('Model candidate generation returned no image.');
};
