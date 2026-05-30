/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

export interface Asset {
  id: string;
  type: 'logo' | 'product';
  name: string;
  data: string; // Base64
  mimeType: string;
}

export interface PlacedLayer {
  uid: string; // unique instance id
  assetId: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  scale: number; // 1 = 100%
  rotation: number;
}

export interface GeneratedMockup {
  id: string;
  imageUrl: string;
  prompt: string;
  createdAt: number;
  layers?: PlacedLayer[]; // Store layout used
  productId?: string;
}

export type AppView = 'dashboard' | 'assets' | 'studio' | 'gallery' | 'try-on' | 'retouch' | 'auto-retouch' | 'banner';

export interface LoadingState {
  isGenerating: boolean;
  message: string;
}

export interface ProcessedResult {
  id: string;
  original_url: string;
  processed_url: string;
  mode: 'general' | 'shoe' | 'clothing' | 'packshot';
  filename: string;
  timestamp: string;
  score?: number;
  score_reason?: string;
  score_recommendation?: 'keep' | 'regenerate';
  evaluation_log_id?: number;
  gemma_score?: number;
  gemma_recommendation?: 'keep' | 'regenerate';
}

export interface PicturePrompt {
  pose: 'standing' | 'seated' | 'walking';
  description: string;
  prompt: string;
}

export interface ModelPictureResult {
  id: string;
  packshot_id: string;
  prompt: PicturePrompt;
  image_url: string;
  created_at: string;
  isEditable: boolean;
  error?: string;
  original_filename?: string;
  score?: number;
  score_reason?: string;
  score_recommendation?: 'keep' | 'regenerate';
  evaluation_log_id?: number;
  gemma_score?: number;
  gemma_recommendation?: 'keep' | 'regenerate';
}

export interface ModelPictureJob {
  id: string;
  packshot_id: string;
  status: 'generating_prompts' | 'generating_images' | 'completed' | 'error';
  progress: {
    current: number;
    total: number;
    step: string;
  };
  prompts?: PicturePrompt[];
  results?: ModelPictureResult[];
  error?: string;
}

// Re-export mode types
export * from './mode';
