/**
 * Product type module interface — plugin pattern for /auto generation flows.
 *
 * Each product type (shoe, clothing, belt, future: bag, jewelry, hat...) implements
 * this interface and registers itself in registry.ts. App.tsx dispatches by lookup,
 * eliminating per-type branching.
 */
import type { ProductAudience } from '../productAudience';
import type { OpenAIImageModel, OpenAIImageQuality, OpenAIImageSize } from '../openaiImageService';

export interface ProgressEvent {
  step: string;
  current?: number;
  total?: number;
  detail?: string;
}
export type ProgressCallback = (e: ProgressEvent) => void;

export interface PicturePrompt {
  pose: string;            // Loose: per-module validator enforces own subset
  description: string;
  prompt: string;
}

export interface PoseStyleSpec {
  id: 'classic' | 'dynamic';
  label: { vi: string; en: string };
  poseCount: number;
  poseIds?: string[];      // For dynamic pose picker (Allegro source pose)
}

export type ImageProvider = 'gemini' | 'openai';

export interface RunOpts {
  poseStyle: 'classic' | 'dynamic';
  onProgress: ProgressCallback;
  imageModel: string;
  promptModel: string;
  poseId?: string;         // Dynamic-style Allegro pose selection
  leatherMode?: boolean;
  // Provider routing for IMAGE GEN step (prompt analysis stays on Gemini for thinking-mode)
  imageProvider?: ImageProvider;
  openaiModel?: OpenAIImageModel;
  openaiQuality?: OpenAIImageQuality;
  openaiSize?: OpenAIImageSize;
  openaiModelSize?: OpenAIImageSize;
  openaiAllegroSize?: OpenAIImageSize;
  modelLimit?: number;
  modelOffset?: number;
  modelPoseId?: string;
  referenceRoleInstruction?: string;
  targetAudience?: ProductAudience;
  modelReferenceFile?: File | null;
  modelProfile?: {
    id: number;
    profile_key: string;
    product_type: string;
    label_vi: string;
    label_en?: string | null;
    crop_policy: string;
    human_policy: string;
    prompt_instruction: string;
    negative_terms?: string[];
  } | null;
}

export interface ModuleCapabilities {
  poseStyles: PoseStyleSpec[];
  leatherMode: boolean;
  threeDDetail: false | { prompt: string };
  packshotEnabled: boolean;
}

export interface ProductTypeModule {
  id: string;
  label: { vi: string; en: string };
  emoji: string;
  capabilities: ModuleCapabilities;
  runModelFlow: (refs: File[], opts: RunOpts) => Promise<Array<{ prompt: PicturePrompt; image_url: string }>>;
  runAllegroFlow: (refs: File[], opts: RunOpts) => Promise<{ prompt: string; image_url: string }>;
}
