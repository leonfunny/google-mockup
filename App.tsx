/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useRef } from 'react';
import { Layout, Box, Image as ImageIcon, Wand2, Layers, Plus, Trash2, Download, History, Sparkles, Shirt, Move, Maximize, RotateCcw, Zap, Cpu, ArrowRight, Globe, Scan, Camera, Aperture, Repeat, SprayCan, Triangle, Package, Menu, X, Check, CheckCircle, MousePointer2, Upload, Loader2, User, Edit3, Search } from 'lucide-react';
import { Button } from './components/Button';
import { FileUploader } from './components/FileUploader';
import { generateMockup, generateAsset, generateRealtimeComposite } from './services/geminiService';
import { enhanceImageBatch, enhanceImageBatchParallelChunked } from './services/retouchService';
import { createPictureModelComplete, createPictureModelCompleteParallel, generateModelPicture, createAllegroImagesParallel, createAllegroCompositeImage, generateBannerIdeas, generateBannerImages, type BannerIdea, createClothingComplete, type ClothingPrompt } from './services/modelPictureService';
import { loadProductImages, getImageDimensions, type LoadedProductInfo } from './services/productSearchService';
import { getProductType, listProductTypes } from './services/productTypes/registry';
import { inferProductTypeFromText, mapDetectedProductTypeToRegistryId } from './services/productTypes/metadata';
import { uploadOneOriginalToR2 } from './services/uploadOriginalService';
import {
  generateModelCandidate,
  loadMockupModelProfiles,
  storeMockupModelReference,
  type GeneratedModelCandidate,
  type MockupModelProfile,
  type MockupModelReference,
} from './services/mockupModelService';
import { autoDetectProductType } from './services/autoDetectProductType';
import { autoDetectBatchProductType } from './services/batchAutoDetectProductType';
import {
  DEFAULT_OPENAI_IMAGE_PROMPT_TOKENS,
  OPENAI_IMAGE_MODEL_OPTIONS,
  estimateOpenAIImageInputTokens,
  estimateOpenAIImageRequestCostBreakdown,
  formatOpenAIImageCost,
  getOpenAIImageSizeOptionsForModel,
  getProductTypeImageDefaults,
  type OpenAIImageModel,
  type OpenAIImageQuality,
  type OpenAIImageSize,
} from './services/openaiImageService';
import {
  DEFAULT_PRODUCT_AUDIENCE,
  PRODUCT_AUDIENCE_OPTIONS,
  getProductAudienceOption,
  type ProductAudience,
} from './services/productAudience';
import {
  type BatchQueueState,
  EMPTY_BATCH,
  extractProductIds,
  formatBatchProgress,
  buildBatch,
  beginBatch,
  advanceBatch,
  getCurrentItem,
  remainingCount,
  isBatchFinished,
} from './services/batchQueue';
import { selectReferenceImagesWithAi, fallbackReferenceIndexes } from './services/referenceSelectionService';
import { uploadModelToIai, uploadPackshotToIai, uploadAllegroToIai, uploadGroupToIai, uploadIconToIai, uploadSourceFilesToIai, uploadAllOrderedGalleryToIai, pollUploadProgress, replaceImagesOnIai, listAllegroOffersForProduct, replaceAllegroMainImage, type ReplaceGroup, type AllegroOfferPreview, type UploadPipelineState, type UploadPipelinePhase, type QualityMetadata } from './services/uploadService';
import { evaluateImage, getScoreColor } from './services/evaluateService';
import {
  generateBannerImage,
  buildBannerPrompt,
  POST_VERSIONS,
  BANNER_VERSIONS,
  ALL_VERSIONS,
  autoGenerateBannerContent,
  SUPPORTED_LANGUAGES,
  DEFAULT_LANGUAGE,
  type BannerContent,
  type BannerVersion,
  type VersionName,
} from './services/bannerService';
import { Asset, GeneratedMockup, AppView, LoadingState, PlacedLayer, ProcessedResult, PicturePrompt, ModelPictureResult, ModelPictureJob } from './core/types';
import { useApiKey } from './core/hooks/useApiKey';
import ApiKeyDialog from './components/ApiKeyDialog';
import { initializeModes, modeRegistry } from './modules';

type AutoUploadLanguage = 'vi' | 'en';
type ImageDimensions = { width: number; height: number };
type ProductLoadOptions = { selectRefs?: 'none' | 'all' };
type ProductLoadResult = { success: boolean; targetType: string | null };
type BatchFinalStatus = 'done' | 'skipped' | 'failed';
type AutoRetouchProcessOptions = {
  skipConfirm?: boolean;
  suppressSuccessAlert?: boolean;
  autoSelectAllRefs?: boolean;
  referenceIndexes?: number[];
};
type UploadAllOrderedOptions = { suppressSound?: boolean };
type FullAutoBatchOptions = { forceInputQueue?: boolean };
type FullAutoBatchPhase =
  | 'idle'
  | 'loading'
  | 'generating'
  | 'uploading'
  | 'advancing'
  | 'done'
  | 'error';

const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

const formatOriginalSizeLabel = (dim?: ImageDimensions | null): string => {
  if (!dim?.width || !dim?.height) return 'Original size: ...';
  const orientation = dim.width === dim.height ? 'square' : dim.height > dim.width ? 'portrait' : 'landscape';
  return `Original ${dim.width}×${dim.height} · ${orientation}`;
};

const AUTO_UPLOAD_COPY: Record<AutoUploadLanguage, {
  languageLabel: string;
  sourceImagesTitle: string;
  sourceDropText: string;
  sourceHelpText: string;
  originalsTitle: string;
  originalsDescription: string;
  originalsButton: string;
  originalsLoadingPrefix: string;
  idosellTitle: string;
  idosellDescription: string;
  appendButton: string;
  appendLoading: string;
  appendHint: string;
  replaceButton: string;
  replaceLoading: string;
  replaceHint: string;
  advancedShow: string;
  advancedHide: string;
  downloadAll: string;
  uploadPackshot: string;
  uploadModel: string;
  uploadAllegro: string;
  uploadedTitle: string;
  feedbackTitle: string;
  uploadSourceButton: string;
  uploadSourceLoading: string;
  uploadSourceHint: string;
  uploadSourceEmpty: string;
  uploadAllOrderedButton: string;
  uploadAllOrderedLoading: string;
  uploadAllOrderedHint: string;
  uploadAllOrderedEmpty: string;
}> = {
  vi: {
    languageLabel: 'Ngôn ngữ nút',
    sourceImagesTitle: 'Chọn ảnh đầu vào',
    sourceDropText: 'Kéo thả ảnh vào đây hoặc click để chọn',
    sourceHelpText: 'PNG, JPEG, WEBP - có thể chọn nhiều ảnh',
    originalsTitle: 'Lưu ảnh gốc vào Cloudflare R2',
    originalsDescription: 'Lưu nguyên bản ảnh đầu vào vào R2 + media_assets. Nếu tên file có mã sản phẩm, mỗi ảnh sẽ tự gắn đúng product_id.',
    originalsButton: 'Lưu ảnh gốc',
    originalsLoadingPrefix: 'Đang lưu',
    idosellTitle: 'Đẩy ảnh lên IdoSell',
    idosellDescription: 'Dùng "Thêm ảnh mới" để giữ ảnh cũ. Dùng "Thay ảnh cũ" để xóa ảnh cũ cùng loại rồi upload ảnh mới. Marketplace sẽ tự sync sau đó.',
    appendButton: 'Thêm ảnh mới (giữ ảnh cũ)',
    appendLoading: 'Đang thêm ảnh...',
    appendHint: 'Không xóa ảnh hiện tại.',
    replaceButton: 'Thay ảnh cũ bằng ảnh mới',
    replaceLoading: 'Đang thay ảnh...',
    replaceHint: 'Xóa ảnh cũ theo loại có output mới.',
    advancedShow: 'Hiện upload nâng cao',
    advancedHide: 'Ẩn upload nâng cao',
    downloadAll: 'Tải tất cả',
    uploadPackshot: 'Queue Packshot',
    uploadModel: 'Queue Model',
    uploadAllegro: 'Queue Allegro',
    uploadedTitle: 'Đã queue lên IdoSell',
    feedbackTitle: 'Trạng thái',
    uploadSourceButton: 'Upload ảnh source đã chọn lên IdoSell (packshot)',
    uploadSourceLoading: 'Đang upload ảnh source...',
    uploadSourceHint: 'Lấy ảnh đã click chọn ở grid bên trên (autoRefSelected) và push thẳng lên IdoSell type=packshot, không xóa ảnh cũ.',
    uploadSourceEmpty: 'Chưa chọn ảnh source nào để upload. Click vào thumbnail ở grid bên trên.',
    uploadAllOrderedButton: '🚀 Upload All (model → packshot → allegro)',
    uploadAllOrderedLoading: 'Đang resize + push gallery có thứ tự...',
    uploadAllOrderedHint: 'Resize 1600px JPEG q88 → R2/media_assets → 1 SOAP call atomic. Gallery priority: model → packshot → allegro, rồi ảnh cũ preserve sau. Ảnh source load từ IdoSell không upload lại. Icon menu+màu = model[0] (fallback packshot/allegro). Patch Allegro là live action tùy chọn.',
    uploadAllOrderedEmpty: 'Chưa có model/packshot/allegro để upload. Generate trước hoặc chọn ảnh source.',
  },
  en: {
    languageLabel: 'Button language',
    sourceImagesTitle: 'Select source images',
    sourceDropText: 'Drag and drop images here or click to browse',
    sourceHelpText: 'PNG, JPEG, WEBP - multi-select supported',
    originalsTitle: 'Save originals to Cloudflare R2',
    originalsDescription: 'Archive untouched source images to R2 + media_assets. If filenames contain product IDs, each image is attached to its own product_id.',
    originalsButton: 'Save originals',
    originalsLoadingPrefix: 'Saving',
    idosellTitle: 'Send images to IdoSell',
    idosellDescription: 'Use "Add new images" to keep old images. Use "Replace old images" to delete old images of the same output types before uploading the new ones. Marketplaces will sync afterward.',
    appendButton: 'Add new images (keep old)',
    appendLoading: 'Adding images...',
    appendHint: 'Does not delete current images.',
    replaceButton: 'Replace old images with new',
    replaceLoading: 'Replacing images...',
    replaceHint: 'Deletes old images for output types being uploaded.',
    advancedShow: 'Show advanced uploads',
    advancedHide: 'Hide advanced uploads',
    downloadAll: 'Download all',
    uploadPackshot: 'Queue Packshot',
    uploadModel: 'Queue Model',
    uploadAllegro: 'Queue Allegro',
    uploadedTitle: 'Queued to IdoSell',
    feedbackTitle: 'Status',
    uploadSourceButton: 'Upload selected source images to IdoSell (packshot)',
    uploadSourceLoading: 'Uploading source images...',
    uploadSourceHint: 'Sends the source images you clicked-to-select in the grid above straight to IdoSell as packshot. Does not delete existing images.',
    uploadSourceEmpty: 'No source images selected. Click thumbnails in the grid above.',
    uploadAllOrderedButton: '🚀 Upload All (model → packshot → allegro)',
    uploadAllOrderedLoading: 'Resizing + pushing ordered gallery...',
    uploadAllOrderedHint: 'Resize 1600px JPEG q88 → R2/media_assets → 1 atomic SOAP call. Gallery priority: model → packshot → allegro, then existing gallery preserved. Source images loaded from IdoSell are not uploaded again. List+group icon = model[0] (fallback packshot/allegro). Allegro patch is an optional live action.',
    uploadAllOrderedEmpty: 'No model/packshot/allegro available. Generate first or select source images.',
  },
};

// --- Intro Animation Component ---

const IntroSequence = ({ onComplete }: { onComplete: () => void }) => {
  const [phase, setPhase] = useState<'enter' | 'wait' | 'spray' | 'admire' | 'exit' | 'prism' | 'explode'>('enter');

  useEffect(() => {
    // Cinematic Timeline
    const schedule = [
      { t: 100, fn: () => setPhase('enter') },      // Bot walks in
      { t: 1800, fn: () => setPhase('wait') },      // Stops, looks around
      { t: 2400, fn: () => setPhase('spray') },     // Spray can enters & sprays
      { t: 4000, fn: () => setPhase('admire') },    // Spray done, bot looks at self
      { t: 5000, fn: () => setPhase('exit') },      // Bot runs away
      { t: 5600, fn: () => setPhase('prism') },     // Logo forms
      { t: 7800, fn: () => setPhase('explode') },   // Boom
      { t: 8500, fn: () => onComplete() }           // Done
    ];

    const timers = schedule.map(s => setTimeout(s.fn, s.t));
    return () => timers.forEach(clearTimeout);
  }, [onComplete]);

  return (
    <div className={`fixed inset-0 z-[100] bg-black flex items-center justify-center overflow-hidden font-sans select-none
      ${phase === 'explode' ? 'animate-[fadeOut_1s_ease-out_forwards] pointer-events-none' : ''}
    `}>
      {/* Flash Overlay for Explosion */}
      <div className={`absolute inset-0 bg-white pointer-events-none z-50 transition-opacity duration-300 ease-out ${phase === 'explode' ? 'opacity-100' : 'opacity-0'}`}></div>

      {/* Background Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:60px_60px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]"></div>

      {/* STAGE AREA - Scaled for mobile */}
      <div className="relative w-full max-w-4xl h-96 flex items-center justify-center scale-[0.6] md:scale-100">

        {/* --- CHARACTER: THE BOX BOT --- */}
        {(phase !== 'prism' && phase !== 'explode') && (
          <div className={`relative z-10 flex flex-col items-center transition-transform will-change-transform
             ${phase === 'enter' ? 'animate-[hopIn_1.6s_cubic-bezier(0.34,1.56,0.64,1)_forwards]' : ''}
             ${phase === 'exit' ? 'animate-[anticipateSprint_0.8s_ease-in_forwards]' : ''}
          `}>
             {/* Body */}
             <div className={`w-32 h-36 bg-zinc-100 rounded-xl relative overflow-hidden shadow-2xl transition-all duration-300 border-4
                ${phase === 'spray' || phase === 'admire' || phase === 'exit' 
                  ? 'border-indigo-500 shadow-[0_0_40px_rgba(99,102,241,0.5)]' 
                  : 'border-zinc-300'}
             `}>
                
                {/* Blank Package Tape (Hidden after spray) */}
                <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-8 h-full bg-zinc-200/50 border-x border-zinc-300/50 transition-opacity duration-200 ${phase === 'spray' || phase === 'admire' || phase === 'exit' ? 'opacity-0' : 'opacity-100'}`}></div>

                {/* Face Screen */}
                <div className="absolute top-6 left-1/2 -translate-x-1/2 w-20 h-10 bg-zinc-800 rounded-md flex items-center justify-center gap-4 overflow-hidden border border-zinc-700 shadow-inner z-20">
                   {/* Eyes */}
                   <div className={`w-2 h-2 bg-cyan-400 rounded-full transition-all duration-300 ${phase === 'spray' ? 'scale-y-10 bg-yellow-400' : 'animate-pulse'}`}></div>
                   <div className={`w-2 h-2 bg-cyan-400 rounded-full transition-all duration-300 ${phase === 'spray' ? 'scale-y-10 bg-yellow-400' : 'animate-pulse'}`}></div>
                </div>

                {/* BRAND REVEAL: Logo & Color Gradient */}
                <div className={`absolute inset-0 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 transition-opacity duration-500 ${phase === 'spray' || phase === 'admire' || phase === 'exit' ? 'opacity-100' : 'opacity-0'}`}></div>
                
                {/* White Flash on Transform */}
                <div className={`absolute inset-0 bg-white mix-blend-overlay pointer-events-none ${phase === 'spray' ? 'animate-[flash_0.2s_ease-out]' : 'opacity-0'}`}></div>

                {/* Logo Icon */}
                <div className={`absolute bottom-6 left-1/2 -translate-x-1/2 transition-all duration-500 transform z-20
                   ${phase === 'spray' || phase === 'admire' || phase === 'exit' ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-50 translate-y-4'}
                `}>
                   <div className="w-10 h-10 bg-white text-indigo-600 rounded flex items-center justify-center shadow-lg">
                      <Package size={24} strokeWidth={3} />
                   </div>
                </div>
             </div>

             {/* Legs */}
             <div className="flex gap-10 -mt-1 z-0">
                <div className={`w-3 h-8 bg-zinc-800 rounded-b-full origin-top ${phase === 'enter' ? 'animate-[legMove_0.2s_infinite_alternate]' : ''} ${phase === 'exit' ? 'animate-[legMove_0.1s_infinite_alternate]' : ''}`}></div>
                <div className={`w-3 h-8 bg-zinc-800 rounded-b-full origin-top ${phase === 'enter' ? 'animate-[legMove_0.2s_infinite_alternate-reverse]' : ''} ${phase === 'exit' ? 'animate-[legMove_0.1s_infinite_alternate-reverse]' : ''}`}></div>
             </div>
          </div>
        )}

        {/* --- SPRAY CAN ACTOR --- */}
        {phase === 'spray' && (
          <div className="absolute z-20 animate-[swoopIn_0.4s_cubic-bezier(0.17,0.67,0.83,0.67)_forwards]" style={{ right: '22%', top: '5%' }}>
             <div className="relative animate-[shake_0.15s_infinite]">
                <SprayCan size={80} className="text-zinc-300 fill-zinc-800 rotate-[-15deg] drop-shadow-2xl" />
                
                {/* Spray Nozzle Mist */}
                <div className="absolute top-0 -left-4 w-6 h-6 bg-white rounded-full blur-md animate-ping"></div>
                
                {/* Particle Stream */}
                <div className="absolute top-4 -left-8 w-40 h-40 pointer-events-none overflow-visible">
                   {[...Array(20)].map((_, i) => (
                      <div 
                        key={i}
                        className="absolute w-2 h-2 bg-gradient-to-r from-indigo-400 to-purple-400 rounded-full animate-[sprayParticle_0.4s_linear_forwards]"
                        style={{ 
                           top: Math.random() * 20, 
                           left: 0,
                           animationDelay: `${Math.random() * 0.3}s`,
                        }}
                      />
                   ))}
                </div>
             </div>
          </div>
        )}

        {/* --- FINALE --- */}
        {(phase === 'prism' || phase === 'explode') && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-8">
             {/* Logo Icon */}
             <div className={`relative w-32 h-32 animate-[spinAppear_1.5s_cubic-bezier(0.34,1.56,0.64,1)_forwards]`}>
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_50px_rgba(99,102,241,0.5)]">
                   <defs>
                      <linearGradient id="prismStroke" x1="0" y1="0" x2="1" y2="1">
                         <stop offset="0%" stopColor="#6366f1" />
                         <stop offset="100%" stopColor="#a855f7" />
                      </linearGradient>
                   </defs>
                   <path 
                      d="M50 10 L90 85 L10 85 Z" 
                      fill="none" 
                      stroke="url(#prismStroke)" 
                      strokeWidth="4" 
                      strokeLinejoin="round"
                      className="animate-[drawStroke_1s_ease-out_forwards]"
                   />
                   <path 
                      d="M50 10 L50 85 M50 50 L90 85 M50 50 L10 85" 
                      stroke="url(#prismStroke)" 
                      strokeWidth="1.5" 
                      className="opacity-40"
                   />
                </svg>
             </div>
             
             {/* Text Reveal */}
             <div className="text-center animate-[popIn_0.8s_cubic-bezier(0.17,0.67,0.83,0.67)_0.5s_forwards] opacity-0">
                <h1 className="text-5xl font-black text-white tracking-tighter mb-2">ZIRA IMAGE</h1>
                <p className="text-sm text-indigo-400 font-mono tracking-[0.3em] uppercase">AI Product Visualization</p>
             </div>
          </div>
        )}

      </div>
    </div>
  );
};

// --- UI Components ---

const NavButton = ({ icon, label, active, onClick, number }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void, number?: number }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 group
      ${active ? 'bg-indigo-500/10 text-white border-l-2 border-indigo-500' : 'text-zinc-500 hover:bg-zinc-900 hover:text-zinc-200'}`}
  >
    <span className={`${active ? 'text-indigo-400' : 'text-zinc-600 group-hover:text-zinc-400'} transition-colors`}>
      {icon}
    </span>
    <span className="font-medium text-sm tracking-wide flex-1 text-left">{label}</span>
    {number && (
      <span className={`text-xs font-bold font-mono px-1.5 py-0.5 rounded min-w-[1.5rem] text-center transition-colors ${active ? 'bg-indigo-500 text-white' : 'bg-zinc-800 text-zinc-500'}`}>
        {number}
      </span>
    )}
  </button>
);

const WorkflowStepper = ({ currentView, onViewChange }: { currentView: AppView, onViewChange: (view: AppView) => void }) => {
  const steps = [
    { id: 'assets', label: 'Upload Assets', number: 1 },
    { id: 'studio', label: 'Design Mockup', number: 2 },
    { id: 'gallery', label: 'Download Result', number: 3 },
  ];

  const viewOrder = ['assets', 'studio', 'gallery'];
  const currentIndex = viewOrder.indexOf(currentView);
  const progress = Math.max(0, (currentIndex / (steps.length - 1)) * 100);

  return (
    <div className="w-full max-w-2xl mx-auto mb-12 hidden md:block animate-fade-in px-4">
      <div className="relative">
         {/* Background Track */}
         <div className="absolute top-1/2 left-0 right-0 h-1 bg-zinc-800 -translate-y-1/2 rounded-full"></div>
         
         {/* Active Progress Bar */}
         <div 
            className="absolute top-1/2 left-0 h-1 bg-gradient-to-r from-indigo-600 to-purple-600 -translate-y-1/2 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
         ></div>

         <div className="relative flex justify-between w-full">
            {steps.map((step, index) => {
               const isCompleted = currentIndex > index;
               const isCurrent = currentIndex === index;
               
               return (
                  <button 
                    key={step.id}
                    onClick={() => onViewChange(step.id as AppView)}
                    className={`group flex flex-col items-center focus:outline-none relative z-10 cursor-pointer`}
                  >
                     <div className={`
                        w-10 h-10 rounded-full flex items-center justify-center border-[3px] transition-all duration-300 bg-zinc-950
                        ${isCurrent 
                           ? 'border-indigo-500 text-white shadow-[0_0_20px_rgba(99,102,241,0.5)] scale-110' 
                           : isCompleted 
                              ? 'border-indigo-600 bg-indigo-600 text-white' 
                              : 'border-zinc-800 text-zinc-600 group-hover:border-zinc-600 group-hover:text-zinc-400'}
                     `}>
                        {isCompleted ? (
                           <Check size={18} strokeWidth={3} />
                        ) : (
                           <span className="text-sm font-bold font-mono">{step.number}</span>
                        )}
                     </div>
                     <span className={`
                        absolute top-14 text-xs font-medium tracking-wider transition-all duration-300 whitespace-nowrap
                        ${isCurrent ? 'text-indigo-400 opacity-100 transform translate-y-0' : isCompleted ? 'text-zinc-400 opacity-80' : 'text-zinc-600 opacity-60 group-hover:opacity-100'}
                     `}>
                        {step.label}
                     </span>
                  </button>
               )
            })}
         </div>
      </div>
    </div>
  )
};

// Helper component for Asset Sections
const AssetSection = ({ 
  title, 
  icon, 
  type, 
  assets, 
  onAdd, 
  onRemove,
  validateApiKey,
  onApiError
}: { 
  title: string, 
  icon: React.ReactNode, 
  type: 'logo' | 'product', 
  assets: Asset[], 
  onAdd: (a: Asset) => void, 
  onRemove: (id: string) => void,
  validateApiKey: () => Promise<boolean>,
  onApiError: (e: any) => void
}) => {
  const [mode, setMode] = useState<'upload' | 'generate'>('upload');
  const [genPrompt, setGenPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = async () => {
    if (!genPrompt) return;
    
    // Validate API key first
    if (!(await validateApiKey())) return;

    setIsGenerating(true);
    try {
      const b64 = await generateAsset(genPrompt, type);
      onAdd({
        id: Math.random().toString(36).substring(7),
        type,
        name: `AI Generated ${type}`,
        data: b64,
        mimeType: 'image/png'
      });
      setGenPrompt('');
    } catch (e: any) {
      console.error(e);
      onApiError(e);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="glass-panel p-6 rounded-2xl h-full flex flex-col">
      <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold flex items-center gap-2">{icon} {title}</h2>
          <span className="text-xs bg-zinc-800 px-2 py-1 rounded text-zinc-400">{assets.length} items</span>
      </div>

      {/* Asset Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6 overflow-y-auto max-h-[400px] pr-2">
          {assets.map(asset => (
            <div key={asset.id} className="relative group aspect-square bg-zinc-900 rounded-lg overflow-hidden border border-zinc-700">
                <img src={asset.data} className="w-full h-full object-contain p-2" alt={asset.name} />
                <button onClick={() => onRemove(asset.id)} className="absolute top-1 right-1 p-1 bg-red-500/80 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                  <Trash2 size={12} />
                </button>
            </div>
          ))}
          {assets.length === 0 && (
            <div className="col-span-2 sm:col-span-3 flex flex-col items-center justify-center h-32 text-zinc-500 border border-dashed border-zinc-800 rounded-lg">
              <p className="text-sm">No {type}s yet</p>
            </div>
          )}
      </div>

      {/* Creation Area */}
      <div className="mt-auto pt-4 border-t border-zinc-800">
        <div className="flex gap-4 mb-4">
           <button 
             onClick={() => setMode('upload')}
             className={`text-sm font-medium pb-1 border-b-2 transition-colors ${mode === 'upload' ? 'border-indigo-500 text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
           >
             Upload
           </button>
           <button 
             onClick={() => setMode('generate')}
             className={`text-sm font-medium pb-1 border-b-2 transition-colors ${mode === 'generate' ? 'border-indigo-500 text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
           >
             Generate with AI
           </button>
        </div>

        {mode === 'upload' ? (
           <FileUploader label={`Upload ${type}`} onFileSelect={(f) => {
              const reader = new FileReader();
              reader.onload = (e) => {
                onAdd({
                  id: Math.random().toString(36).substring(7),
                  type,
                  name: f.name,
                  data: e.target?.result as string,
                  mimeType: f.type
                });
              };
              reader.readAsDataURL(f);
           }} />
        ) : (
           <div className="space-y-3">
              <textarea 
                value={genPrompt}
                onChange={(e) => setGenPrompt(e.target.value)}
                placeholder={`Describe the ${type} you want to create...`}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-3 text-base text-white focus:ring-2 focus:ring-indigo-500 resize-none h-24 placeholder:text-zinc-600"
              />
              <Button 
                onClick={handleGenerate} 
                isLoading={isGenerating} 
                disabled={!genPrompt}
                className="w-full"
                icon={<Sparkles size={16} />}
              >
                Generate {type}
              </Button>
           </div>
        )}
      </div>
    </div>
  );
};


// --- Upload Pipeline Display ---
// Shows where the atomic upload-all-ordered is currently working (or stuck).
// Phases come from backend cache (polled @ 700ms) plus 2 FE-only phases at the start.

const PIPELINE_PHASES: { key: UploadPipelinePhase; label: string; icon: string }[] = [
  { key: 'preparing',    label: 'Prepare',       icon: '📋' },
  { key: 'uploading',    label: 'POST upload',   icon: '📡' },
  { key: 'validate',     label: 'Validate',      icon: '🔍' },
  { key: 'fetch_product', label: 'Fetch IdoSell', icon: '📥' },
  { key: 'r2_archive',   label: 'R2 + media_assets', icon: '☁️' },
  { key: 'build_gallery', label: 'Build gallery', icon: '🧩' },
  { key: 'soap_push',    label: 'SOAP push',     icon: '📤' },
  { key: 'media_sync',   label: 'Roles sync',    icon: '💾' },
  { key: 'verify',       label: 'Verify',        icon: '✓' },
  { key: 'allegro_patch', label: 'Allegro patch', icon: '🟠' },
];

const UploadPipelineDisplay: React.FC<{
  state: UploadPipelineState | null;
  startTs: number | null;
  active: boolean;
  productId: number | null;
}> = ({ state, startTs, active, productId }) => {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!active && state?.phase !== 'error') return;
    const id = setInterval(() => setTick(t => t + 1), 500);
    return () => clearInterval(id);
  }, [active, state?.phase]);

  if (!state && !active) return null;
  const currentKey = state?.phase ?? 'preparing';
  const currentIdx = PIPELINE_PHASES.findIndex(p => p.key === currentKey);
  const isError = currentKey === 'error';
  const isDone = currentKey === 'done';
  const elapsedSec = startTs ? Math.floor((Date.now() - startTs) / 1000) : 0;
  const sinceUpdate = state?.updated_at ? Math.floor((Date.now() / 1000 - state.updated_at)) : 0;
  const stuckWarn = active && !isDone && !isError && sinceUpdate > 30;

  return (
    <div className="mt-2 p-3 rounded-lg border border-indigo-500/30 bg-indigo-950/30 text-xs">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className={`font-semibold ${isError ? 'text-red-400' : isDone ? 'text-emerald-400' : 'text-indigo-300'}`}>
            {isError ? '❌ Pipeline ERROR' : isDone ? '✅ Pipeline DONE' : '⏳ Pipeline running'}
          </span>
          <span className="text-zinc-500">elapsed {elapsedSec}s</span>
          {stuckWarn && (
            <span className="text-yellow-400 font-semibold">⚠ stuck {sinceUpdate}s — check storage/logs/laravel.log</span>
          )}
        </div>
        <div className="text-zinc-400">
          {Math.round((state?.progress ?? 0) * 100)}%
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden mb-2">
        <div
          className={`h-full transition-all duration-300 ${isError ? 'bg-red-500' : isDone ? 'bg-emerald-500' : 'bg-gradient-to-r from-purple-500 to-indigo-500'}`}
          style={{ width: `${(state?.progress ?? 0) * 100}%` }}
        />
      </div>

      {/* Phase steps */}
      <div className="flex flex-wrap gap-1 mb-2">
        {PIPELINE_PHASES.map((p, i) => {
          const done = i < currentIdx || isDone;
          const activeStep = i === currentIdx && !isError && !isDone;
          const stepIsError = i === currentIdx && isError;
          return (
            <div
              key={p.key}
              className={`px-2 py-1 rounded text-[10px] flex items-center gap-1 border ${
                stepIsError ? 'border-red-500 bg-red-500/20 text-red-300' :
                activeStep ? 'border-indigo-400 bg-indigo-500/20 text-indigo-200 animate-pulse' :
                done ? 'border-emerald-700 bg-emerald-900/30 text-emerald-400' :
                'border-zinc-700 bg-zinc-900/30 text-zinc-500'
              }`}
              title={p.key}
            >
              <span>{stepIsError ? '✗' : done ? '✓' : activeStep ? '●' : p.icon}</span>
              <span>{p.label}</span>
            </div>
          );
        })}
      </div>

      {/* Current detail */}
      {state?.detail && (
        <div className={`text-[11px] ${isError ? 'text-red-300' : 'text-zinc-300'} font-mono break-all`}>
          {state.detail}
        </div>
      )}

      {/* IdoSell panel link — visible when done so user can verify gallery */}
      {isDone && productId && (
        <div className="mt-2 p-2 rounded bg-emerald-950/40 border border-emerald-700/40 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-[11px]">
            <span className="text-emerald-300 font-semibold">🔗 Verify trên IdoSell panel:</span>
            <a
              href={`https://client4901.idosell.com/panel/product.php?idt=${productId}#images`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-cyan-300 hover:text-cyan-200 underline break-all"
            >
              client4901.idosell.com/panel/product.php?idt={productId}#images
            </a>
          </div>
          <button
            type="button"
            onClick={() => {
              const url = `https://client4901.idosell.com/panel/product.php?idt=${productId}#images`;
              navigator.clipboard?.writeText(url).catch(() => {});
            }}
            className="px-2 py-1 text-[10px] rounded bg-emerald-700 hover:bg-emerald-600 text-white"
            title="Copy URL to clipboard"
          >
            Copy
          </button>
        </div>
      )}

      {/* Error payloads */}
      {state?.soap_errors && state.soap_errors.length > 0 && (
        <details className="mt-1">
          <summary className="text-red-400 cursor-pointer text-[11px]">SOAP errors ({state.soap_errors.length})</summary>
          <pre className="text-[10px] text-red-300 bg-black/40 p-1 rounded overflow-auto max-h-32">{JSON.stringify(state.soap_errors, null, 2)}</pre>
        </details>
      )}
      {state?.r2_errors && state.r2_errors.length > 0 && (
        <details className="mt-1">
          <summary className="text-red-400 cursor-pointer text-[11px]">R2 errors ({state.r2_errors.length})</summary>
          <pre className="text-[10px] text-red-300 bg-black/40 p-1 rounded overflow-auto max-h-32">{JSON.stringify(state.r2_errors, null, 2)}</pre>
        </details>
      )}

      {stuckWarn && (
        <div className="mt-2 text-[10px] text-yellow-300 bg-yellow-900/20 border border-yellow-700/50 rounded p-1.5">
          Stuck ở phase <span className="font-mono">{currentKey}</span>. SSH thử: <code className="bg-black/40 px-1 rounded">tail -f /var/www/www/rftools/storage/logs/laravel.log | grep MockupUpload</code>
        </div>
      )}
    </div>
  );
};


// --- App Component ---

interface AppProps {
  mode?: 'full' | 'auto' | 'banner';
}

export default function App({ mode = 'full' }: AppProps) {
  // Skip intro for auto/banner mode
  const [showIntro, setShowIntro] = useState(mode !== 'auto' && mode !== 'banner');
  // Set initial view based on mode
  const [view, setView] = useState<AppView>(
    mode === 'auto' ? 'auto-retouch' :
    mode === 'banner' ? 'banner' :
    'dashboard'
  );
  const [assets, setAssets] = useState<Asset[]>([]);
  const [generatedMockups, setGeneratedMockups] = useState<GeneratedMockup[]>([]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [selectedMockup, setSelectedMockup] = useState<GeneratedMockup | null>(null); // State for lightbox

  // Form states for generation
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [placedLogos, setPlacedLogos] = useState<PlacedLayer[]>([]);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState<LoadingState>({ isGenerating: false, message: '' });

  // Retouch Tab State
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [selectedMode, setSelectedMode] = useState<string | null>(null); // Changed to string for dynamic modes
  const [modeOptions, setModeOptions] = useState<Record<string, any>>({}); // Store mode-specific options
  const [isProcessing, setIsProcessing] = useState(false);
  const [processedResults, setProcessedResults] = useState<ProcessedResult[]>([]);
  const [zoomedImage, setZoomedImage] = useState<{ url: string; type: 'before' | 'after'; result: ProcessedResult } | null>(null);
  const [zoomedModelPicture, setZoomedModelPicture] = useState<{ result: ModelPictureResult; index: number } | null>(null);

  // Banner State
  const [bannerTheme, setBannerTheme] = useState<string>('');
  const [bannerSizes, setBannerSizes] = useState<{size2000x1000: boolean; size768x960: boolean}>({
    size2000x1000: true,
    size768x960: false
  });
  const [bannerIdeas, setBannerIdeas] = useState<BannerIdea[]>([]);
  const [bannerResults, setBannerResults] = useState<{ idea: BannerIdea; size: '2000x1000' | '768x960'; image_url: string }[]>([]);
  const [processingProgress, setProcessingProgress] = useState<{ current: number; total: number; filename: string } | null>(null);

  // Picture Model State
  const [modelPictureJobs, setModelPictureJobs] = useState<ModelPictureJob[]>([]);
  const [modelPictureResults, setModelPictureResults] = useState<ModelPictureResult[]>([]);
  const [selectedPromptForEdit, setSelectedPromptForEdit] = useState<{ result: ModelPictureResult; packshot: ProcessedResult } | null>(null);
  const [showPromptEditor, setShowPromptEditor] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);

  // Quick Upload State for Picture Model (bypass Luxury Packshot)
  const [quickUploadFile, setQuickUploadFile] = useState<File | null>(null);
  const [quickUploadPreview, setQuickUploadPreview] = useState<string | null>(null);

  // Ref for Quick Upload Zone (for scroll navigation)
  const quickUploadRef = useRef<HTMLDivElement>(null);

  // ============================================
  // AUTO RETOUCH STATE
  // ============================================
  const [autoRetouchFiles, setAutoRetouchFiles] = useState<File[]>([]);
  const [autoRetouchPreviews, setAutoRetouchPreviews] = useState<string[]>([]);
  const [autoRetouchDimensions, setAutoRetouchDimensions] = useState<{width: number; height: number}[]>([]);
  const [autoRetouchSourceOrigin, setAutoRetouchSourceOrigin] = useState<'manual' | 'idosell' | null>(null);
  const [autoReferenceSelecting, setAutoReferenceSelecting] = useState(false);
  const [autoReferenceSelectionNote, setAutoReferenceSelectionNote] = useState<string | null>(null);
  // Multi-ref selection: which uploaded images are sent to AI as joint references.
  // Default: all true. User toggles via checkbox on each thumbnail.
  const [autoRefSelected, setAutoRefSelected] = useState<boolean[]>([]);
  // Original-to-R2 upload state — per-image: 'idle' | 'uploading' | 'done' | 'error'
  const [autoOriginalR2Status, setAutoOriginalR2Status] = useState<Array<'idle' | 'uploading' | 'done' | 'error'>>([]);
  const [autoOriginalR2Loading, setAutoOriginalR2Loading] = useState(false);
  const [autoOriginalR2AssetRole, setAutoOriginalR2AssetRole] = useState<string>('other');
  const [selectedMasterIndex, setSelectedMasterIndex] = useState<number>(0);
  const [autoRetouchProcessing, setAutoRetouchProcessing] = useState(false);
  const [autoRetouchProgress, setAutoRetouchProgress] = useState<{
    step: 'idle' | 'packshot' | 'quick-model' | 'allegro' | 'evaluating' | 'done';
    current: number;
    total: number;
    detail: string;
  }>({ step: 'idle', current: 0, total: 0, detail: '' });

  // Auto Retouch Options
  const [autoProductType, setAutoProductType] = useState<string>('shoes'); // registry-driven product type id
  const [autoProductAudience, setAutoProductAudience] = useState<ProductAudience>(DEFAULT_PRODUCT_AUDIENCE);
  const [autoModelStyle, setAutoModelStyle] = useState<'classic' | 'dynamic'>('classic');
  // Batch queue — sequential workflow over many products
  const [batchQueue, setBatchQueue] = useState<BatchQueueState>(EMPTY_BATCH);
  const [batchInputText, setBatchInputText] = useState<string>('');
  const [batchPanelOpen, setBatchPanelOpen] = useState<boolean>(false);
  const [batchAutoDetect, setBatchAutoDetect] = useState<boolean>(true); // AI auto-detect product type on advance
  const [batchLastDetected, setBatchLastDetected] = useState<{ type: string; audience: ProductAudience; confidence: number; productId: number } | null>(null);
  const [fullAutoBatchRunning, setFullAutoBatchRunning] = useState<boolean>(false);
  const [fullAutoBatchPhase, setFullAutoBatchPhase] = useState<FullAutoBatchPhase>('idle');
  const [fullAutoBatchStatus, setFullAutoBatchStatus] = useState<string>('');
  const [fullAutoBatchError, setFullAutoBatchError] = useState<string | null>(null);
  const fullAutoBatchBusyRef = useRef(false);
  const fullAutoBatchStopRequestedRef = useRef(false);
  const batchInputIds = extractProductIds(batchInputText);
  const activeBatchRemainingCount = remainingCount(batchQueue);
  const canRunFullAutoBatch = !fullAutoBatchRunning && (activeBatchRemainingCount > 0 || batchInputIds.length > 0);

  // Image gen provider — Gemini (default) or OpenAI GPT-Image
  const [autoImageProvider, setAutoImageProvider] = useState<'gemini' | 'openai'>('gemini');
  const [autoOpenaiModel, setAutoOpenaiModel] = useState<OpenAIImageModel>('gpt-image-2');
  const [autoOpenaiQuality, setAutoOpenaiQuality] = useState<Exclude<OpenAIImageQuality, 'auto'>>('medium');
  const [autoOpenaiSize, setAutoOpenaiSize] = useState<Exclude<OpenAIImageSize, 'auto'>>('1024x1536');
  const [autoOpenaiAllegroSize, setAutoOpenaiAllegroSize] = useState<Exclude<OpenAIImageSize, 'auto'>>('1024x1024');
  const [autoPackshotEnabled, setAutoPackshotEnabled] = useState<boolean>(false); // default: DISABLED
  const [autoPackshotCount, setAutoPackshotCount] = useState<number>(1);
  const [autoModelEnabled, setAutoModelEnabled] = useState<boolean>(true); // Generate model pictures (3-4 poses)
  const [autoModelCount, setAutoModelCount] = useState<number>(3);
  const [autoAllegroEnabled, setAutoAllegroEnabled] = useState<boolean>(true); // Generate Allegro composite
  const [autoLeatherMode, setAutoLeatherMode] = useState<boolean>(false); // Leather material enhancement
  const [auto3DDetailEnabled, setAuto3DDetailEnabled] = useState<boolean>(false); // default: DISABLED
  const [mockupModelProfiles, setMockupModelProfiles] = useState<MockupModelProfile[]>([]);
  const [selectedMockupModelProfileId, setSelectedMockupModelProfileId] = useState<number | null>(null);
  const [mockupModelProfilesLoading, setMockupModelProfilesLoading] = useState(false);
  const [mockupModelReferenceFile, setMockupModelReferenceFile] = useState<File | null>(null);
  const [mockupModelReferencePreview, setMockupModelReferencePreview] = useState<string | null>(null);
  const [selectedMockupModelReferenceId, setSelectedMockupModelReferenceId] = useState<number | null>(null);
  const [mockupModelCandidates, setMockupModelCandidates] = useState<GeneratedModelCandidate[]>([]);
  const [mockupModelGenerating, setMockupModelGenerating] = useState(false);
  const [mockupModelSaving, setMockupModelSaving] = useState(false);
  // Image generation model for Auto Retouch flow (renders final images)
  // Default: Pro Image 3 (highest quality for image output)
  const [autoImageModel, setAutoImageModel] = useState<string>('gemini-3-pro-image-preview');
  // Prompt generation model for Auto Retouch flow (analyzes photo + writes generation prompts)
  // Default: Pro 3.1 Preview (highest reasoning quality for prompt generation)
  const [autoPromptModel, setAutoPromptModel] = useState<string>('gemini-3.1-pro-preview');
  // For Dynamic style: which model pose to use for Allegro (0-3: cross-legs, step-forward, one-leg-up, sitting-extended)
  const [selectedAllegroSourceIndex, setSelectedAllegroSourceIndex] = useState<number>(0);
  const [autoUploadLanguage, setAutoUploadLanguage] = useState<AutoUploadLanguage>('vi');
  const [showAdvancedUploadActions, setShowAdvancedUploadActions] = useState(false);
  const autoUploadCopy = AUTO_UPLOAD_COPY[autoUploadLanguage];
  const selectedMockupModelProfile =
    mockupModelProfiles.find(profile => profile.id === selectedMockupModelProfileId) || mockupModelProfiles[0] || null;
  const autoImageDefaults = getProductTypeImageDefaults(autoProductType);
  const autoExpectedModelOrientation = autoImageDefaults.openaiModelSize === '896x1200'
    ? 'Model Pictures: hat portrait / OpenAI 896×1200'
    : autoImageDefaults.openaiModelSize === '1024x1536'
      ? 'Model Pictures: portrait 3:4 / OpenAI 1024×1536'
      : 'Model Pictures: square 1:1 / OpenAI 1024×1024';
  const autoModelMaxCount = (() => {
    try {
      return getProductType(autoProductType).capabilities.poseStyles.find(p => p.id === autoModelStyle)?.poseCount ?? 3;
    } catch {
      return 3;
    }
  })();
  const autoPackshotMaxCount = Math.max(1, autoRefSelected.filter(Boolean).length || autoRetouchFiles.length || 1);
  const autoEffectivePackshotCount = Math.max(1, Math.min(autoPackshotCount, autoPackshotMaxCount));
  const autoEffectiveModelCount = Math.max(1, Math.min(autoModelCount, autoModelMaxCount));
  const autoSelectedOutputCount =
    (autoPackshotEnabled ? autoEffectivePackshotCount : 0) +
    (autoModelEnabled ? autoEffectiveModelCount : 0) +
    (autoAllegroEnabled ? (autoProductType === 'bag' ? 2 : 1) : 0) +
    (auto3DDetailEnabled && (() => {
      try {
        return !!getProductType(autoProductType).capabilities.threeDDetail;
      } catch {
        return false;
      }
    })() ? 1 : 0);
  const autoOpenaiSizeOptions = getOpenAIImageSizeOptionsForModel(autoOpenaiModel);
  const autoOpenaiModelOption = OPENAI_IMAGE_MODEL_OPTIONS.find(option => option.value === autoOpenaiModel) || OPENAI_IMAGE_MODEL_OPTIONS[0];
  const autoOpenaiModelImageCount = autoModelEnabled ? autoEffectiveModelCount : 0;
  const autoOpenaiAllegroImageCount = autoAllegroEnabled ? (autoProductType === 'bag' ? 2 : 1) : 0;
  const autoOpenaiEstimatedImageCount = autoOpenaiModelImageCount + autoOpenaiAllegroImageCount;
  const autoOpenaiEffectiveRefIndexes = autoRefSelected.some(Boolean)
    ? autoRefSelected.reduce<number[]>((acc, selected, index) => {
        if (selected) acc.push(index);
        return acc;
      }, [])
    : autoRetouchFiles.map((_, index) => index);
  const autoOpenaiModelReferenceInputCount = mockupModelReferenceFile && (autoModelEnabled || autoAllegroEnabled) ? 1 : 0;
  const autoOpenaiInputImageCount = Math.max(1, autoOpenaiEffectiveRefIndexes.length + autoOpenaiModelReferenceInputCount);
  const autoOpenaiInputImageTokens = autoOpenaiEffectiveRefIndexes.length > 0
    ? autoOpenaiEffectiveRefIndexes.reduce((sum, index) => {
        const dim = autoRetouchDimensions[index];
        return sum + estimateOpenAIImageInputTokens(dim?.width, dim?.height);
      }, autoOpenaiModelReferenceInputCount ? estimateOpenAIImageInputTokens(1024, 1536) : 0)
    : estimateOpenAIImageInputTokens();
  const autoOpenaiCostBreakdown = estimateOpenAIImageRequestCostBreakdown(autoOpenaiModel, autoOpenaiQuality, autoOpenaiSize, {
    promptTokens: DEFAULT_OPENAI_IMAGE_PROMPT_TOKENS,
    inputImageCount: autoOpenaiInputImageCount,
    inputImageTokens: autoOpenaiInputImageTokens,
  });
  const autoOpenaiAllegroCostBreakdown = estimateOpenAIImageRequestCostBreakdown(autoOpenaiModel, autoOpenaiQuality, autoOpenaiAllegroSize, {
    promptTokens: DEFAULT_OPENAI_IMAGE_PROMPT_TOKENS,
    inputImageCount: autoOpenaiInputImageCount,
    inputImageTokens: autoOpenaiInputImageTokens,
  });
  const autoOpenaiEstimatedRunCost = autoOpenaiCostBreakdown.totalCost === null
    ? null
    : (
        (autoOpenaiCostBreakdown.totalCost * autoOpenaiModelImageCount) +
        ((autoOpenaiAllegroCostBreakdown.totalCost ?? autoOpenaiCostBreakdown.totalCost) * autoOpenaiAllegroImageCount)
      );
  const autoOpenaiPriceRows = [
    {
      label: 'Prompt input',
      amount: formatOpenAIImageCost(autoOpenaiCostBreakdown.promptInputCost),
      meta: `${autoOpenaiCostBreakdown.promptTokens.toLocaleString()} text tokens`,
    },
    {
      label: 'Image input',
      amount: formatOpenAIImageCost(autoOpenaiCostBreakdown.imageInputCost),
      meta: `${autoOpenaiCostBreakdown.inputImageCount} ref img · ~${autoOpenaiCostBreakdown.inputImageTokens.toLocaleString()} img tokens`,
    },
    {
      label: 'Model output',
      amount: formatOpenAIImageCost(autoOpenaiCostBreakdown.imageOutputCost),
      meta: `${autoOpenaiSize} · ${autoOpenaiQuality}${autoOpenaiCostBreakdown.outputTokens ? ` · ~${autoOpenaiCostBreakdown.outputTokens.toLocaleString()} out tokens` : ''}`,
    },
    {
      label: 'Allegro output',
      amount: formatOpenAIImageCost(autoOpenaiAllegroCostBreakdown.imageOutputCost),
      meta: `${autoOpenaiAllegroSize} · ${autoOpenaiQuality}${autoOpenaiAllegroCostBreakdown.outputTokens ? ` · ~${autoOpenaiAllegroCostBreakdown.outputTokens.toLocaleString()} out tokens` : ''}`,
    },
  ];
  const autoOpenaiOverlayPreviewIndex = autoRetouchPreviews.length === 0
    ? -1
    : autoRefSelected.findIndex(Boolean) >= 0
      ? autoRefSelected.findIndex(Boolean)
      : 0;

  useEffect(() => {
    if (!autoOpenaiSizeOptions.some(option => option.value === autoOpenaiSize)) {
      setAutoOpenaiSize('1024x1024');
    }
    if (!autoOpenaiSizeOptions.some(option => option.value === autoOpenaiAllegroSize)) {
      setAutoOpenaiAllegroSize('1024x1024');
    }
  }, [autoOpenaiModel, autoOpenaiSize, autoOpenaiAllegroSize, autoOpenaiSizeOptions]);

  useEffect(() => {
    setAutoPackshotCount(prev => Math.max(1, Math.min(prev, autoPackshotMaxCount)));
  }, [autoPackshotMaxCount]);

  useEffect(() => {
    setAutoModelCount(prev => Math.max(1, Math.min(prev, autoModelMaxCount)));
  }, [autoModelMaxCount]);

  // Product Search State
  const [productSearchId, setProductSearchId] = useState<string>('');
  const [productSearchLoading, setProductSearchLoading] = useState(false);
  const [productSearchError, setProductSearchError] = useState<string | null>(null);
  const [loadedProductInfo, setLoadedProductInfo] = useState<LoadedProductInfo | null>(null);

  // Image Zoom/Preview State
  const [zoomImageUrl, setZoomImageUrl] = useState<string | null>(null);

  // Individual Upload States (Model, Packshot, Allegro, Group, Icon separately)
  const [modelUploadLoading, setModelUploadLoading] = useState(false);
  const [allUploadLoading, setAllUploadLoading] = useState(false);
  const [allOrderedLoading, setAllOrderedLoading] = useState(false);
  const [individualModelUploadLoading, setIndividualModelUploadLoading] = useState<Record<string, boolean>>({});
  const [packshotUploadLoading, setPackshotUploadLoading] = useState(false);
  const [allegroUploadLoading, setAllegroUploadLoading] = useState(false);
  const [allegroR2UploadLoading, setAllegroR2UploadLoading] = useState(false);
  const [allegroReplaceLoading, setAllegroReplaceLoading] = useState(false);
  const [allegroReplaceDialog, setAllegroReplaceDialog] = useState<null | {
    productId: string;
    offers: AllegroOfferPreview[];
  }>(null);
  const [allegroRemoveBackground, setAllegroRemoveBackground] = useState(false);
  const [groupUploadLoading, setGroupUploadLoading] = useState(false);
  const [iconUploadLoading, setIconUploadLoading] = useState<number | null>(null); // index of packshot being uploaded as icon
  const [uploadFeedback, setUploadFeedback] = useState<{ type: string; success: boolean; message: string } | null>(null);
  const [uploadedPreviews, setUploadedPreviews] = useState<{ type: string; imageUrl: string; productId: number }[]>([]);

  // Dynamic pose IDs for Allegro selection
  const DYNAMIC_POSE_IDS = ['cross-legs', 'step-forward', 'one-leg-up', 'sitting-extended'];

  // Auto Retouch Results
  const [autoPackshotResults, setAutoPackshotResults] = useState<ProcessedResult[]>([]);
  const [autoQuickModelResults, setAutoQuickModelResults] = useState<ModelPictureResult[]>([]);
  const [autoAllegroResult, setAutoAllegroResult] = useState<{ prompt: string; image_url: string; score?: number; score_reason?: string; score_recommendation?: 'keep' | 'regenerate'; evaluation_log_id?: number; gemma_score?: number; gemma_recommendation?: 'keep' | 'regenerate' } | null>(null);
  const [autoAllegroSquareResult, setAutoAllegroSquareResult] = useState<{ prompt: string; image_url: string; score?: number; score_reason?: string; score_recommendation?: 'keep' | 'regenerate'; evaluation_log_id?: number; gemma_score?: number; gemma_recommendation?: 'keep' | 'regenerate' } | null>(null);
  const [auto3DDetailResult, setAuto3DDetailResult] = useState<{ prompt: string; image_url: string; score?: number; score_reason?: string; score_recommendation?: 'keep' | 'regenerate'; evaluation_log_id?: number; gemma_score?: number; gemma_recommendation?: 'keep' | 'regenerate' } | null>(null);
  const [autoPackshotResultDimensions, setAutoPackshotResultDimensions] = useState<Record<string, ImageDimensions>>({});
  const [autoModelResultDimensions, setAutoModelResultDimensions] = useState<Record<string, ImageDimensions>>({});
  const [autoAllegroResultDimensions, setAutoAllegroResultDimensions] = useState<ImageDimensions | null>(null);
  const [autoAllegroSquareResultDimensions, setAutoAllegroSquareResultDimensions] = useState<ImageDimensions | null>(null);
  const [auto3DDetailResultDimensions, setAuto3DDetailResultDimensions] = useState<ImageDimensions | null>(null);
  const [evaluatingScores, setEvaluatingScores] = useState(false);
  const fullAutoSnapshotRef = useRef<{
    loadedProductInfo: LoadedProductInfo | null;
    autoRetouchFiles: File[];
    autoPackshotResults: ProcessedResult[];
    autoQuickModelResults: ModelPictureResult[];
    autoAllegroResult: typeof autoAllegroResult;
    autoAllegroSquareResult: typeof autoAllegroSquareResult;
    mockupModelProfilesLoading: boolean;
    autoProductType: string;
  }>({
    loadedProductInfo: null,
    autoRetouchFiles: [],
    autoPackshotResults: [],
    autoQuickModelResults: [],
    autoAllegroResult: null,
    autoAllegroSquareResult: null,
    mockupModelProfilesLoading: false,
    autoProductType: 'shoes',
  });
  const loadProductForAutoRetouchRef = useRef<((productIdOverride?: string | number, options?: ProductLoadOptions) => Promise<ProductLoadResult>) | null>(null);
  const handleAutoRetouchProcessRef = useRef<((options?: AutoRetouchProcessOptions) => Promise<boolean>) | null>(null);
  const handleUploadAllOrderedRef = useRef<((options?: UploadAllOrderedOptions) => Promise<boolean>) | null>(null);

  // Auto Retouch Edit/Regenerate State
  const [autoEditingPrompt, setAutoEditingPrompt] = useState<{
    type: 'quick-model' | 'allegro';
    index?: number;
    prompt: string;
    imageUrl: string;
  } | null>(null);
  const [autoRegenerating, setAutoRegenerating] = useState(false);

  // Hero Banner Generator States
  const [heroHeadline, setHeroHeadline] = useState('');
  const [heroSubheadline, setHeroSubheadline] = useState('');
  const [heroCTA, setHeroCTA] = useState('');
  const [heroVisualKey, setHeroVisualKey] = useState('');
  const [heroBranding, setHeroBranding] = useState('');
  const [heroLanguage, setHeroLanguage] = useState(DEFAULT_LANGUAGE); // Polish by default
  const [heroSelectedVersions, setHeroSelectedVersions] = useState<VersionName[]>([
    'post-landscape', 'banner-desktop' // Default: 1 post + 1 banner
  ]);
  const [heroResults, setHeroResults] = useState<Partial<Record<VersionName, string>>>({});
  const [heroProcessing, setHeroProcessing] = useState(false);
  const [heroProgress, setHeroProgress] = useState({ current: 0, total: 0, detail: '' });

  // Auto Fill Modal States
  const [showAutoFillModal, setShowAutoFillModal] = useState(false);
  const [autoFillIdea, setAutoFillIdea] = useState('');
  const [autoFillProductType, setAutoFillProductType] = useState(''); // e.g., "botki", "sukienki"
  const [autoFillProcessing, setAutoFillProcessing] = useState(false);
  const [autoFillRefImage, setAutoFillRefImage] = useState<File | null>(null);
  const [autoFillRefImagePreview, setAutoFillRefImagePreview] = useState<string | null>(null);
  const [autoFillRefImageUrl, setAutoFillRefImageUrl] = useState('');
  const [autoFillLoadingUrl, setAutoFillLoadingUrl] = useState(false);

  // Refs for cleanup on unmount only (to avoid revoking URLs still in use)
  const autoRetouchPreviewsRef = useRef<string[]>([]);
  const modelPictureResultsRef = useRef<typeof modelPictureResults>([]);
  const processedResultsRef = useRef<typeof processedResults>([]);
  const quickUploadPreviewRef = useRef<string | null>(null);
  const heroResultsRef = useRef<typeof heroResults>({});

  const applyImageDefaultsForProductType = (productType: string, options: { audience?: ProductAudience } = {}) => {
    const defaults = getProductTypeImageDefaults(productType);
    setAutoImageProvider(defaults.provider);
    setAutoImageModel(defaults.geminiModel);
    setAutoOpenaiModel(defaults.openaiModel);
    setAutoOpenaiQuality(defaults.openaiQuality);
    setAutoOpenaiSize(defaults.openaiModelSize);
    setAutoOpenaiAllegroSize(defaults.openaiAllegroSize);
    if (productType === 'headwear' || productType === 'bag' || productType === 'belt') {
      setAutoPackshotEnabled(false);
      setAutoModelEnabled(true);
      setAutoModelCount(3);
      setAutoAllegroEnabled(true);
      setAuto3DDetailEnabled(false);
      setAutoModelStyle('classic');
      setAutoProductAudience(options.audience ?? 'female');
    } else if (options.audience) {
      setAutoProductAudience(options.audience);
    }
  };

  useEffect(() => {
    let alive = true;
    setMockupModelProfilesLoading(true);
    loadMockupModelProfiles(autoProductType, loadedProductInfo?.name)
      .then((profiles) => {
        if (!alive) return;
        setMockupModelProfiles(profiles);
        setSelectedMockupModelProfileId((prev) => {
          if (prev && profiles.some(profile => profile.id === prev)) return prev;
          return profiles[0]?.id ?? null;
        });
      })
      .catch((error) => {
        console.warn('Load mockup model profiles failed:', error);
        if (alive) {
          setMockupModelProfiles([]);
          setSelectedMockupModelProfileId(null);
        }
      })
      .finally(() => {
        if (alive) setMockupModelProfilesLoading(false);
      });
    return () => { alive = false; };
  }, [autoProductType, loadedProductInfo?.name]);

  // Keep refs updated
  useEffect(() => {
    autoRetouchPreviewsRef.current = autoRetouchPreviews;
  }, [autoRetouchPreviews]);

  useEffect(() => {
    fullAutoSnapshotRef.current = {
      loadedProductInfo,
      autoRetouchFiles,
      autoPackshotResults,
      autoQuickModelResults,
      autoAllegroResult,
      autoAllegroSquareResult,
      mockupModelProfilesLoading,
      autoProductType,
    };
  }, [
    loadedProductInfo,
    autoRetouchFiles,
    autoPackshotResults,
    autoQuickModelResults,
    autoAllegroResult,
    autoAllegroSquareResult,
    mockupModelProfilesLoading,
    autoProductType,
  ]);

  // ===== Batch auto-detect product type + audience on advance =====
  // Batch products exist in RFTools, so use DB context in addition to the image.
  useEffect(() => {
    const cur = getCurrentItem(batchQueue);
    if (!cur || !batchAutoDetect) return;
    if (autoRetouchFiles.length === 0) return;
    if (loadedProductInfo?.id !== cur.productId) return;
    // Avoid re-detecting if already done for this productId
    if (batchLastDetected?.productId === cur.productId) return;

    const sample = autoRetouchFiles[0];
    autoDetectBatchProductType(sample, loadedProductInfo.classificationContext)
      .then(r => {
        const target = mapDetectedProductTypeToRegistryId(r.productType);
        console.log(`[batch/context-auto-detect] product ${cur.productId}: ${r.productType}/${r.targetAudience} (${(r.confidence * 100).toFixed(0)}%) - ${r.reason}`);
        setBatchLastDetected({ type: r.productType, audience: r.targetAudience, confidence: r.confidence, productId: cur.productId });
        if (target && r.confidence >= 0.6) {
          setAutoProductType(target);
          applyImageDefaultsForProductType(target, { audience: r.targetAudience });
        }
      })
      .catch(e => console.error('[batch/context-auto-detect] failed:', e));
  }, [autoRetouchFiles, loadedProductInfo, batchQueue.currentIndex, batchAutoDetect]);

  useEffect(() => {
    modelPictureResultsRef.current = modelPictureResults;
  }, [modelPictureResults]);

  useEffect(() => {
    processedResultsRef.current = processedResults;
  }, [processedResults]);

  useEffect(() => {
    let alive = true;
    if (autoPackshotResults.length === 0) {
      setAutoPackshotResultDimensions({});
      return;
    }
    Promise.all(autoPackshotResults.map(async result => {
      const dim = await getImageDimensions(result.processed_url);
      return [result.id, dim] as const;
    })).then(entries => {
      if (!alive) return;
      setAutoPackshotResultDimensions(Object.fromEntries(entries));
    });
    return () => { alive = false; };
  }, [autoPackshotResults]);

  useEffect(() => {
    let alive = true;
    if (autoQuickModelResults.length === 0) {
      setAutoModelResultDimensions({});
      return;
    }
    Promise.all(autoQuickModelResults.map(async result => {
      const dim = await getImageDimensions(result.image_url);
      return [result.id, dim] as const;
    })).then(entries => {
      if (!alive) return;
      setAutoModelResultDimensions(Object.fromEntries(entries));
    });
    return () => { alive = false; };
  }, [autoQuickModelResults]);

  useEffect(() => {
    let alive = true;
    if (!autoAllegroResult?.image_url) {
      setAutoAllegroResultDimensions(null);
      return;
    }
    getImageDimensions(autoAllegroResult.image_url).then(dim => {
      if (alive) setAutoAllegroResultDimensions(dim);
    });
    return () => { alive = false; };
  }, [autoAllegroResult?.image_url]);

  useEffect(() => {
    let alive = true;
    if (!autoAllegroSquareResult?.image_url) {
      setAutoAllegroSquareResultDimensions(null);
      return;
    }
    getImageDimensions(autoAllegroSquareResult.image_url).then(dim => {
      if (alive) setAutoAllegroSquareResultDimensions(dim);
    });
    return () => { alive = false; };
  }, [autoAllegroSquareResult?.image_url]);

  useEffect(() => {
    let alive = true;
    if (!auto3DDetailResult?.image_url) {
      setAuto3DDetailResultDimensions(null);
      return;
    }
    getImageDimensions(auto3DDetailResult.image_url).then(dim => {
      if (alive) setAuto3DDetailResultDimensions(dim);
    });
    return () => { alive = false; };
  }, [auto3DDetailResult?.image_url]);

  useEffect(() => {
    quickUploadPreviewRef.current = quickUploadPreview;
  }, [quickUploadPreview]);

  useEffect(() => {
    heroResultsRef.current = heroResults;
  }, [heroResults]);

  // Cleanup Object URLs on unmount ONLY (Fix memory leak without revoking active URLs)
  useEffect(() => {
    return () => {
      // Revoke all Object URLs to free memory
      modelPictureResultsRef.current.forEach(result => {
        if (result.image_url.startsWith('blob:')) {
          URL.revokeObjectURL(result.image_url);
        }
      });

      // Cleanup processedResults (includes quick upload packshots)
      processedResultsRef.current.forEach(result => {
        if (result.original_url.startsWith('blob:')) {
          URL.revokeObjectURL(result.original_url);
        }
        if (result.processed_url.startsWith('blob:')) {
          URL.revokeObjectURL(result.processed_url);
        }
      });

      // Cleanup quick upload preview
      if (quickUploadPreviewRef.current) {
        URL.revokeObjectURL(quickUploadPreviewRef.current);
      }

      // Cleanup auto retouch previews
      autoRetouchPreviewsRef.current.forEach(url => {
        if (url.startsWith('blob:')) {
          URL.revokeObjectURL(url);
        }
      });

      // Cleanup hero banner results
      Object.values(heroResultsRef.current).forEach((url: string | undefined) => {
        if (url && url.startsWith('blob:')) {
          URL.revokeObjectURL(url);
        }
      });
    };
  }, []); // Empty dependency - only run on unmount

  // API Key Management
  const { showApiKeyDialog, setShowApiKeyDialog, validateApiKey, handleApiKeyDialogContinue } = useApiKey();

  // Initialize all processing modes on startup
  useEffect(() => {
    initializeModes();
    console.log('✅ Modes initialized:', modeRegistry.getAllIds());
  }, []);

  // API Error Handling Logic
  const handleApiError = (error: any) => {
    const errorMessage = error instanceof Error ? error.message : String(error);
    let shouldOpenDialog = false;

    // Check for specific Server-side Error Signatures
    if (errorMessage.includes('Requested entity was not found')) {
      console.warn('Model not found - likely a billing/key issue');
      shouldOpenDialog = true;
    } else if (
      errorMessage.includes('API_KEY_INVALID') ||
      errorMessage.includes('API key not valid') ||
      errorMessage.includes('PERMISSION_DENIED') || 
      errorMessage.includes('403')
    ) {
      console.warn('Invalid API Key or Permissions');
      shouldOpenDialog = true;
    }

    if (shouldOpenDialog) {
      setShowApiKeyDialog(true);
    } else {
      alert(`Operation failed: ${errorMessage}`);
    }
  };

  // Download Helper Function - Auto-generates filename based on original file + suffix
  const downloadModelPicture = (result: ModelPictureResult, index: number = 0) => {
    let filename: string;

    if (result.original_filename) {
      // Extract base filename without extension
      const baseFilename = result.original_filename.replace(/\.[^/.]+$/, '');

      // Determine suffix based on prompt type
      let suffix: string;
      if (result.prompt.description?.includes('Allegro') || result.packshot_id.startsWith('allegro_')) {
        // Allegro flow: use index-based naming (allegro1, allegro2, etc.)
        suffix = `_allegro${index + 1}`;
      } else {
        // Quick Picture Model: use pose name (standing, seated, walking)
        suffix = `_${result.prompt.pose}`;
      }

      filename = `${baseFilename}${suffix}.jpg`;
    } else {
      // Fallback if original_filename is not available
      filename = `model_${result.prompt.pose}_${result.id}.jpg`;
    }

    // Trigger download
    const link = document.createElement('a');
    link.href = result.image_url;
    link.download = filename;
    link.click();
  };

  // Banner Download Helper Functions
  const downloadBannerAsFormat = async (
    imageUrl: string,
    filename: string,
    format: 'jpeg' | 'webp',
    quality: number = 1.0
  ) => {
    try {
      // Fetch the image blob
      const response = await fetch(imageUrl);
      const blob = await response.blob();

      // Create an image element
      const img = new Image();
      img.crossOrigin = 'anonymous';

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = reject;
        img.src = URL.createObjectURL(blob);
      });

      // Create canvas and draw image
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not get canvas context');
      ctx.drawImage(img, 0, 0);

      // Convert to desired format
      const mimeType = format === 'webp' ? 'image/webp' : 'image/jpeg';
      const extension = format === 'webp' ? 'webp' : 'jpg';

      canvas.toBlob(
        (outputBlob) => {
          if (!outputBlob) {
            alert('Failed to convert image');
            return;
          }

          // Download the blob
          const url = URL.createObjectURL(outputBlob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `${filename}.${extension}`;
          link.click();

          // Cleanup
          URL.revokeObjectURL(url);
          URL.revokeObjectURL(img.src);
        },
        mimeType,
        quality
      );
    } catch (error) {
      console.error('Failed to download banner:', error);
      alert('Failed to download banner');
    }
  };

  // Download as JPEG 100% quality
  const downloadBannerJpeg = (imageUrl: string, versionName: string) => {
    downloadBannerAsFormat(imageUrl, `banner-${versionName}`, 'jpeg', 1.0);
  };

  // Download as WebP 75% quality (optimal for hero banners - good balance of quality/size)
  const downloadBannerWebp = (imageUrl: string, versionName: string) => {
    downloadBannerAsFormat(imageUrl, `banner-${versionName}`, 'webp', 0.75);
  };

  // Format file size for display
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  // Get estimated file sizes for an image URL
  const [fileSizeEstimates, setFileSizeEstimates] = useState<Record<string, { jpeg: number; webp: number }>>({});

  const estimateFileSizes = async (imageUrl: string, key: string) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();

      const img = new Image();
      img.crossOrigin = 'anonymous';

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = reject;
        img.src = URL.createObjectURL(blob);
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);

      // Get JPEG size
      const jpegBlob = await new Promise<Blob | null>(resolve =>
        canvas.toBlob(resolve, 'image/jpeg', 1.0)
      );

      // Get WebP size
      const webpBlob = await new Promise<Blob | null>(resolve =>
        canvas.toBlob(resolve, 'image/webp', 0.75)
      );

      URL.revokeObjectURL(img.src);

      if (jpegBlob && webpBlob) {
        setFileSizeEstimates(prev => ({
          ...prev,
          [key]: { jpeg: jpegBlob.size, webp: webpBlob.size }
        }));
      }
    } catch (error) {
      console.error('Failed to estimate file sizes:', error);
    }
  };

  // State for Dragging
  const canvasRef = useRef<HTMLDivElement>(null);
  const [draggedItem, setDraggedItem] = useState<{ uid: string, startX: number, startY: number, initX: number, initY: number } | null>(null);

  // Demo assets on load
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowIntro(false);
    }, 9000);
    return () => clearTimeout(timer);
  }, []);

  // NOTE: Blob URL cleanup moved to single unmount effect using refs (line ~500)
  // This avoids revoking URLs that are still in use when state changes

  // Cost estimation function - now uses registry for modular modes
  const estimateProcessingCost = (fileCount: number, mode: string | null): string => {
    if (!mode) return '0.00';

    // For banner mode (not yet modularized), use legacy calculation
    if (mode === 'banner') {
      const selectedBannerCount = (bannerSizes.size2000x1000 ? 1 : 0) + (bannerSizes.size768x960 ? 1 : 0);
      if (selectedBannerCount === 0) return '0.00';
      // Ideas generation ($0.01) + image generation ($0.15 per banner)
      const bannerCost = 0.01 + (selectedBannerCount * 0.15);
      return bannerCost.toFixed(2);
    }

    // Try to get mode from registry (modular modes)
    const modeInstance = modeRegistry.get(mode);
    if (modeInstance) {
      const options = modeOptions[mode] || {};
      const cost = modeInstance.estimateCost(fileCount, options);
      return cost.toFixed(2);
    }

    // Fallback for legacy modes (shouldn't reach here if all modes are modularized)
    if (fileCount === 0) return '0.00';
    const baseCost = {
      general: 0.04,
      shoe: 0.06,
      clothing: 0.08,
      packshot: 0.10,
      'quick-model': 0.51,
      'dynamic-model-studio': 0.51,
      'allegro': 0.37,
      'banner': 0
    };

    const cost = baseCost[mode as keyof typeof baseCost] || 0;
    const totalCost = cost * fileCount;
    return totalCost.toFixed(2);
  };

  // -- LOGO PLACEMENT HANDLERS --

  const addLogoToCanvas = (assetId: string) => {
    // Add new instance of logo to canvas at center
    const newLayer: PlacedLayer = {
      uid: Math.random().toString(36).substr(2, 9),
      assetId,
      x: 50,
      y: 50,
      scale: 1,
      rotation: 0
    };
    setPlacedLogos(prev => [...prev, newLayer]);
  };

  const removeLogoFromCanvas = (uid: string, e?: React.MouseEvent | React.TouchEvent) => {
    e?.stopPropagation();
    setPlacedLogos(prev => prev.filter(l => l.uid !== uid));
  };

  const handleStart = (clientX: number, clientY: number, layer: PlacedLayer) => {
    setDraggedItem({
      uid: layer.uid,
      startX: clientX,
      startY: clientY,
      initX: layer.x,
      initY: layer.y
    });
  };

  const handleMouseDown = (e: React.MouseEvent, layer: PlacedLayer) => {
    e.preventDefault();
    e.stopPropagation();
    handleStart(e.clientX, e.clientY, layer);
  };

  const handleTouchStart = (e: React.TouchEvent, layer: PlacedLayer) => {
    e.stopPropagation(); // Prevent scrolling initiation if possible
    const touch = e.touches[0];
    handleStart(touch.clientX, touch.clientY, layer);
  };

  const handleWheel = (e: React.WheelEvent, layerId: string) => {
     e.stopPropagation();
     // Simple scale on scroll
     const delta = e.deltaY > 0 ? -0.1 : 0.1;
     setPlacedLogos(prev => prev.map(l => {
        if (l.uid !== layerId) return l;
        const newScale = Math.max(0.2, Math.min(3.0, l.scale + delta));
        return { ...l, scale: newScale };
     }));
  };

  // Global mouse/touch move for dragging
  useEffect(() => {
    const handleMove = (clientX: number, clientY: number) => {
      if (!draggedItem || !canvasRef.current) return;

      const rect = canvasRef.current.getBoundingClientRect();
      const deltaX = clientX - draggedItem.startX;
      const deltaY = clientY - draggedItem.startY;

      // Convert pixels to percentage
      const deltaXPercent = (deltaX / rect.width) * 100;
      const deltaYPercent = (deltaY / rect.height) * 100;

      setPlacedLogos(prev => prev.map(l => {
        if (l.uid !== draggedItem.uid) return l;
        return {
          ...l,
          x: Math.max(0, Math.min(100, draggedItem.initX + deltaXPercent)),
          y: Math.max(0, Math.min(100, draggedItem.initY + deltaYPercent))
        };
      }));
    };

    const onMouseMove = (e: MouseEvent) => {
      handleMove(e.clientX, e.clientY);
    };

    const onMouseUp = () => {
      setDraggedItem(null);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (draggedItem) {
         e.preventDefault(); // Prevent scrolling while dragging
         handleMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onTouchEnd = () => {
      setDraggedItem(null);
    };

    if (draggedItem) {
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
      window.addEventListener('touchmove', onTouchMove, { passive: false }); // passive: false needed for preventDefault
      window.addEventListener('touchend', onTouchEnd);
    }

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [draggedItem]);


  const handleGenerate = async () => {
    // We don't return early for empty selections here so we can give better user feedback
    if (!selectedProductId && placedLogos.length === 0) {
        // Although button is disabled, safety check
        return;
    }
    
    const product = assets.find(a => a.id === selectedProductId);
    if (!product) {
        alert("Selected product not found. Please select a product.");
        // Deselect the invalid ID so the UI updates
        setSelectedProductId(null);
        return;
    }

    // Prepare all layers
    const layers = placedLogos.map(layer => {
        const asset = assets.find(a => a.id === layer.assetId);
        return asset ? { asset, placement: layer } : null;
    }).filter(Boolean) as { asset: Asset, placement: PlacedLayer }[];

    if (layers.length === 0) {
         alert("No valid logos found on canvas. Please add a logo.");
         return;
    }

    // Check API Key before proceeding
    if (!(await validateApiKey())) {
      return;
    }

    const currentPrompt = prompt;

    setLoading({ isGenerating: true, message: 'Analyzing composite geometry...' });
    try {
      const resultImage = await generateMockup(product, layers, currentPrompt);
      
      const newMockup: GeneratedMockup = {
        id: Math.random().toString(36).substring(7),
        imageUrl: resultImage,
        prompt: currentPrompt,
        createdAt: Date.now(),
        layers: placedLogos, // Save the layout
        productId: selectedProductId
      };
      
      setGeneratedMockups(prev => [newMockup, ...prev]);
      setView('gallery');
    } catch (e: any) {
      console.error(e);
      handleApiError(e);
    } finally {
      setLoading({ isGenerating: false, message: '' });
    }
  };

  // -- RETOUCH PROCESSING HANDLER --
  const handleStartProcessing = async () => {
    // Validation
    if (!selectedMode) {
      alert('Please select a processing mode');
      return;
    }

    // Banner mode can work without uploaded files, other modes require files
    if (selectedMode !== 'banner' && uploadedFiles.length === 0) {
      alert('Please upload at least one image before processing');
      return;
    }

    // Check API key before processing
    if (!(await validateApiKey())) {
      return;
    }

    // Start processing
    setIsProcessing(true);
    setProcessingProgress({ current: 0, total: uploadedFiles.length, filename: '' });

    try {
      // LEGACY: Banner mode (not yet modularized)
      if (selectedMode === 'banner') {
        setProcessingProgress(null); // Clear progress

        const selectedBannerCount = (bannerSizes.size2000x1000 ? 1 : 0) + (bannerSizes.size768x960 ? 1 : 0);

        if (selectedBannerCount === 0) {
          alert('Please select at least one banner size');
          setIsProcessing(false);
          return;
        }

        const sizesText = [
          bannerSizes.size2000x1000 && '2000×1000 (Landscape)',
          bannerSizes.size768x960 && '768×960 (Portrait)'
        ].filter(Boolean).join(', ');

        const costPerIdea = 0.01;
        const costPerBanner = 0.15;
        const totalCost = costPerIdea + (selectedBannerCount * costPerBanner);

        const confirmGeneration = window.confirm(
          `Banner Generator - Polish Marketing Banners\n\n` +
          `• Theme: ${bannerTheme || 'Auto-detect upcoming event'}\n` +
          `• Image: ${uploadedFiles.length > 0 ? 'Yes (product-focused)' : 'No (generic design)'}\n` +
          `• Sizes: ${sizesText}\n` +
          `• Output: ${selectedBannerCount} banner(s)\n\n` +
          `Process:\n` +
          `1. Generate 3 creative ideas (Polish text)\n` +
          `2. Create ${selectedBannerCount} banner(s) with selected sizes\n\n` +
          `Estimated time: ~${30 + (selectedBannerCount * 30)}s\n` +
          `Estimated cost: $${totalCost.toFixed(2)}\n\n` +
          `Continue?`
        );

        if (!confirmGeneration) {
          setIsProcessing(false);
          return;
        }

        try {
          // Step 1: Generate banner ideas
          console.log('Step 1: Generating banner ideas...');
          const imageFile = uploadedFiles.length > 0 ? uploadedFiles[0] : null;

          const ideas = await generateBannerIdeas(imageFile, bannerTheme);
          setBannerIdeas(ideas);

          console.log('Generated 3 banner ideas:', ideas.map(i => i.title).join(', '));

          // Step 2: Generate banner images
          console.log('Step 2: Generating banner images...');
          const banners = await generateBannerImages(
            ideas,
            bannerSizes,
            (current, total, detail) => {
              console.log(`Progress: ${current}/${total} - ${detail}`);
            }
          );

          setBannerResults(banners);

          console.log(`Successfully generated ${banners.length} banner(s)!`);
          alert(`Successfully generated ${banners.length} banner(s)!\n\nScroll down to view and download your banners.`);

          // Clear uploaded files after processing
          setUploadedFiles([]);

        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          console.error('Banner generation failed:', errorMessage);
          alert(`Banner generation failed: ${errorMessage}`);
        } finally {
          setIsProcessing(false);
        }

        return; // Exit early for banner mode
      }

      // MODULAR MODES: Delegate to mode.processFiles()
      const mode = modeRegistry.get(selectedMode);

      if (!mode) {
        throw new Error(`Mode '${selectedMode}' not found in registry`);
      }

      console.log(`Processing with ${mode.config.name} mode...`);

      // Get mode-specific options
      const options = modeOptions[selectedMode] || {};

      // Delegate processing to the mode
      const results = await mode.processFiles(
        uploadedFiles,
        (step, current, total, detail) => {
          // Update progress callback
          setProcessingProgress({
            current: current || 0,
            total: total || uploadedFiles.length,
            filename: detail || ''
          });
        },
        options
      );

      // Store results
      setProcessedResults(results);

      // Success notification
      const successMessage = selectedMode === 'allegro'
        ? `ALLgro Flow complete! Generated ${results.length} image(s).`
        : selectedMode === 'quick-model' || selectedMode === 'dynamic-model-studio'
        ? `${mode.config.name} complete! Generated ${results.length} image(s) (packshots + models).`
        : `Successfully processed ${results.length} image(s) using ${mode.config.name} mode!`;

      alert(successMessage);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('Processing failed:', errorMessage);

      // Handle specific error types
      if (errorMessage.includes('API key')) {
        handleApiError(error);
      } else {
        alert(`Processing failed: ${errorMessage}. Please try again.`);
      }
    } finally {
      setIsProcessing(false);
      setProcessingProgress(null);
      setUploadedFiles([]); // Clear uploaded files after processing
    }
  };

  // Handle Picture Model Creation
  const handleCreatePictureModel = async (packshot: ProcessedResult) => {
    // Cost warning
    const confirmed = window.confirm(
      `Create Picture Model will:\n\n` +
      `• Generate 3 AI prompts (Step 1)\n` +
      `• Generate 3 model images (Step 2)\n\n` +
      `Estimated cost: $0.41\n` +
      `Processing time: ~2-3 minutes\n\n` +
      `Continue?`
    );

    if (!confirmed) return;

    // Check API key
    if (!(await validateApiKey())) {
      return;
    }

    // Create job
    const jobId = `job_${Date.now()}`;
    const job: ModelPictureJob = {
      id: jobId,
      packshot_id: packshot.id,
      status: 'generating_prompts',
      progress: {
        current: 0,
        total: 4, // 1 prompt generation + 3 image generations
        step: 'Generating AI prompts...'
      }
    };

    setModelPictureJobs(prev => [...prev, job]);

    try {
      // Get original packshot file from URL
      const response = await fetch(packshot.processed_url);
      const blob = await response.blob();
      const file = new File([blob], packshot.filename, { type: 'image/png' });

      // Run the complete flow with PARALLEL generation (3x faster with 3 API keys)
      const results = await createPictureModelCompleteParallel(
        file,
        (step, current, total, detail) => {
          // Update job progress
          setModelPictureJobs(prev => prev.map(j => {
            if (j.id !== jobId) return j;

            if (step === 'prompts') {
              return {
                ...j,
                status: 'generating_prompts',
                progress: {
                  current: 1,
                  total: 4,
                  step: 'Analyzing shoe and generating prompts...'
                }
              };
            } else {
              // Images step
              return {
                ...j,
                status: 'generating_images',
                progress: {
                  current: (current || 0) + 1, // +1 to account for prompt step
                  total: 4,
                  step: `Generating ${detail || 'model'} pose... (${current}/${total})`
                }
              };
            }
          }));
        }
      );

      // Format and save results
      const modelResults: ModelPictureResult[] = results.map((result, index) => ({
        id: `model_${Date.now()}_${index}`,
        packshot_id: packshot.id,
        prompt: result.prompt,
        image_url: result.image_url,
        created_at: new Date().toISOString(),
        isEditable: true,
        error: (result as any).error, // Include error message if generation failed
        original_filename: packshot.filename
      }));

      setModelPictureResults(prev => [...prev, ...modelResults]);

      // Update job as completed
      setModelPictureJobs(prev => prev.map(j => {
        if (j.id !== jobId) return j;
        return {
          ...j,
          status: 'completed',
          progress: {
            current: 4,
            total: 4,
            step: 'Complete!'
          },
          results: modelResults
        };
      }));

      alert(`Successfully generated ${modelResults.length} model pictures!`);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('Picture model creation failed:', errorMessage);

      // Update job as error
      setModelPictureJobs(prev => prev.map(j => {
        if (j.id !== jobId) return j;
        return {
          ...j,
          status: 'error',
          error: errorMessage
        };
      }));

      if (errorMessage.includes('API key')) {
        handleApiError(error);
      } else {
        alert(`Failed to create picture model: ${errorMessage}`);
      }
    }
  };

  // Handle Allegro Model Creation from Processed Result
  const handleCreateAllegroModel = async (packshot: ProcessedResult) => {
    // Cost warning
    const confirmed = window.confirm(
      `Create Allegro Model will:\n\n` +
      `• Generate 1 composite square image\n` +
      `• Split-screen layout with 3 views:\n` +
      `  - Model legs (low-angle shot)\n` +
      `  - Side profile\n` +
      `  - Top-down view\n\n` +
      `Estimated cost: $0.13\n` +
      `Processing time: ~45 seconds\n\n` +
      `Continue?`
    );

    if (!confirmed) return;

    // Check API key
    if (!(await validateApiKey())) {
      return;
    }

    // Create job
    const jobId = `allegro_job_${Date.now()}`;
    const job: ModelPictureJob = {
      id: jobId,
      packshot_id: packshot.id,
      status: 'generating_prompts',
      progress: {
        current: 0,
        total: 2, // 1 prompt generation + 1 composite image
        step: 'Generating Allegro composite prompt...'
      }
    };

    setModelPictureJobs(prev => [...prev, job]);

    try {
      // Get original packshot file from URL
      const response = await fetch(packshot.processed_url);
      const blob = await response.blob();
      const file = new File([blob], packshot.filename, { type: 'image/png' });

      // Generate Allegro composite image
      const allegroResult = await createAllegroCompositeImage(
        file,
        (step, current, total, detail) => {
          setModelPictureJobs(prev => prev.map(j =>
            j.id === jobId
              ? {
                ...j,
                status: step === 'prompts' ? 'generating_prompts' : 'generating_images',
                progress: {
                  current: step === 'prompts' ? 1 : 2,
                  total: 2,
                  step: step === 'prompts'
                    ? 'Generating composite prompt...'
                    : 'Generating composite image...'
                }
              }
              : j
          ));
        }
      );

      // Store result
      const allegroModelResult: ModelPictureResult = {
        id: `allegro_result_${Date.now()}`,
        packshot_id: packshot.id,
        prompt: {
          pose: 'standing',
          description: 'Allegro composite split-screen layout',
          prompt: allegroResult.prompt
        },
        image_url: allegroResult.image_url,
        created_at: new Date().toISOString(),
        isEditable: false,
        original_filename: packshot.filename
      };

      setModelPictureResults(prev => [...prev, allegroModelResult]);

      // Update job as completed
      setModelPictureJobs(prev => prev.map(j => {
        if (j.id !== jobId) return j;
        return {
          ...j,
          status: 'completed',
          progress: {
            current: 2,
            total: 2,
            step: 'Complete!'
          }
        };
      }));

      alert('Successfully generated Allegro composite image!');

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('Allegro model creation failed:', errorMessage);

      // Update job as error
      setModelPictureJobs(prev => prev.map(j => {
        if (j.id !== jobId) return j;
        return {
          ...j,
          status: 'error',
          error: errorMessage
        };
      }));

      if (errorMessage.includes('API key')) {
        handleApiError(error);
      } else {
        alert(`Failed to create Allegro model: ${errorMessage}`);
      }
    }
  };

  // Handle Regenerate Single Image
  const handleRegenerateImage = async (
    result: ModelPictureResult,
    packshot: ProcessedResult,
    editedPrompt: string
  ) => {
    setIsRegenerating(true);

    try {
      // Get original packshot file
      const response = await fetch(packshot.processed_url);
      const blob = await response.blob();
      const file = new File([blob], packshot.filename, { type: 'image/png' });

      // Generate new image
      const newImageUrl = await generateModelPicture(editedPrompt, file);

      // Update result
      setModelPictureResults(prev => prev.map(r => {
        if (r.id !== result.id) return r;
        return {
          ...r,
          image_url: newImageUrl,
          prompt: {
            ...r.prompt,
            prompt: editedPrompt
          }
        };
      }));

      alert('Image regenerated successfully!');

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('Regeneration failed:', errorMessage);

      if (errorMessage.includes('API key')) {
        handleApiError(error);
      } else {
        alert(`Failed to regenerate: ${errorMessage}`);
      }
    } finally {
      setIsRegenerating(false);
      setShowPromptEditor(false);
      setSelectedPromptForEdit(null);
    }
  };

  // Handle Quick Upload for Picture Model
  const handleQuickUpload = (files: File[]) => {
    if (files.length === 0) return;

    const file = files[0]; // Only take first file

    // Validate file type
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      alert('Please upload a valid image file (PNG, JPG, or WEBP)');
      return;
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      alert('File size must be less than 10MB');
      return;
    }

    // Set file and create preview
    setQuickUploadFile(file);
    const previewUrl = URL.createObjectURL(file);
    setQuickUploadPreview(previewUrl);
  };

  // Clear Quick Upload
  const handleClearQuickUpload = () => {
    if (quickUploadPreview) {
      URL.revokeObjectURL(quickUploadPreview);
    }
    setQuickUploadFile(null);
    setQuickUploadPreview(null);
  };

  // Scroll to Quick Upload Zone
  const scrollToQuickUpload = () => {
    quickUploadRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center'
    });
  };

  // Generate Picture Model from Quick Upload
  const handleQuickGenerate = async () => {
    if (!quickUploadFile) return;

    // Cost warning
    const confirmed = window.confirm(
      `Quick Picture Model Generation will:\n\n` +
      `• Analyze your shoe image (Step 1)\n` +
      `• Generate 3 AI prompts (Step 2)\n` +
      `• Generate 3 model images in parallel (Step 3)\n\n` +
      `Estimated cost: $0.41\n` +
      `Processing time: ~40 seconds (parallel mode)\n\n` +
      `Continue?`
    );

    if (!confirmed) return;

    // Check API key
    if (!(await validateApiKey())) {
      return;
    }

    // Create temporary packshot for tracking
    const tempPackshotId = `quick_${Date.now()}`;
    const jobId = `job_${Date.now()}`;
    const job: ModelPictureJob = {
      id: jobId,
      packshot_id: tempPackshotId,
      status: 'generating_prompts',
      progress: {
        current: 0,
        total: 4,
        step: 'Generating AI prompts...'
      }
    };

    setModelPictureJobs(prev => [...prev, job]);

    try {
      // Run the complete flow with PARALLEL generation
      const results = await createPictureModelCompleteParallel(
        quickUploadFile,
        (step, current, total, detail) => {
          setModelPictureJobs(prev => prev.map(j => {
            if (j.id !== jobId) return j;

            if (step === 'prompts') {
              return {
                ...j,
                status: 'generating_prompts',
                progress: {
                  current: 1,
                  total: 4,
                  step: 'Analyzing shoe and generating prompts...'
                }
              };
            } else {
              return {
                ...j,
                status: 'generating_images',
                progress: {
                  current: (current || 0) + 1,
                  total: 4,
                  step: `Generating ${detail || 'model'} pose... (${current}/${total})`
                }
              };
            }
          }));
        }
      );

      // Create a fake packshot result for display
      const fakePackshot: ProcessedResult = {
        id: tempPackshotId,
        original_url: quickUploadPreview!,
        processed_url: quickUploadPreview!,
        filename: quickUploadFile.name,
        mode: 'packshot',
        timestamp: new Date().toISOString()
      };

      // Add fake packshot to results for reference
      setProcessedResults(prev => [...prev, fakePackshot]);

      // Format and save model results
      const modelResults: ModelPictureResult[] = results.map((result, index) => ({
        id: `model_${Date.now()}_${index}`,
        packshot_id: tempPackshotId,
        prompt: result.prompt,
        image_url: result.image_url,
        created_at: new Date().toISOString(),
        isEditable: true,
        error: (result as any).error,
        original_filename: quickUploadFile.name
      }));

      setModelPictureResults(prev => [...prev, ...modelResults]);

      // Update job as completed
      setModelPictureJobs(prev => prev.map(j => {
        if (j.id !== jobId) return j;
        return {
          ...j,
          status: 'completed',
          progress: {
            current: 4,
            total: 4,
            step: 'Completed!'
          }
        };
      }));

      // Reset upload form (but keep preview URL for gallery display)
      // Don't revoke URL here - it's used by fakePackshot in gallery
      setQuickUploadFile(null);
      setQuickUploadPreview(null);

      alert('Picture models generated successfully!');

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('Quick generation failed:', errorMessage);

      setModelPictureJobs(prev => prev.map(j => {
        if (j.id !== jobId) return j;
        return {
          ...j,
          status: 'error',
          error: errorMessage
        };
      }));

      if (errorMessage.includes('API key')) {
        handleApiError(error);
      } else {
        alert(`Failed to generate: ${errorMessage}`);
      }
    }
  };

  // ============================================
  // AUTO RETOUCH HANDLERS
  // ============================================

  // Helper: Convert URL to File
  const urlToFile = async (url: string, filename: string): Promise<File> => {
    const isExternal = url.startsWith('http') && !url.includes(window.location.host) && !url.includes('localhost');
    const apiKey = localStorage.getItem('mockup_api_key') || 'rf_mockup_361a27352e8e4e109af5f93c';
    
    if (isExternal) {
        const fetchUrl = `/api/mockup/image-proxy?url=${encodeURIComponent(url)}`;
        const response = await fetch(fetchUrl, {
            headers: { 'X-Mockup-Api-Key': apiKey }
        });
        
        if (response.ok) {
            const blob = await response.blob();
            return new File([blob], filename, { type: blob.type });
        }
        
        // Fallback to direct fetch if proxy fails (e.g. 401 or domain not allowed)
        console.warn('Proxy fetch failed, falling back to direct fetch for:', url);
    }
    
    const directResponse = await fetch(url);
    const blob = await directResponse.blob();
    return new File([blob], filename, { type: blob.type });
  };

  // Helper: Extract product ID (6 consecutive digits) from filename
  // Examples: "553730-B.jpg" → "553730", "product_123456_v2.png" → "123456"
  const extractProductId = (filename: string): string => {
    const match = filename.match(/(\d{6})/);
    return match ? match[1] : `${Date.now()}`.slice(-6); // Fallback to last 6 digits of timestamp
  };

  const extractStrictProductId = (filename: string): number | null => {
    const match = filename.match(/(\d{5,7})/);
    if (!match) return null;
    const id = parseInt(match[1], 10);
    return Number.isFinite(id) && id > 0 ? id : null;
  };

  const setSelectedModelReferenceFile = (file: File, previewUrl?: string, referenceId?: number | null) => {
    if (mockupModelReferencePreview?.startsWith('blob:')) {
      URL.revokeObjectURL(mockupModelReferencePreview);
    }
    setMockupModelReferenceFile(file);
    setMockupModelReferencePreview(previewUrl || URL.createObjectURL(file));
    setSelectedMockupModelReferenceId(referenceId ?? null);
  };

  const clearSelectedModelReference = () => {
    if (mockupModelReferencePreview?.startsWith('blob:')) {
      URL.revokeObjectURL(mockupModelReferencePreview);
    }
    setMockupModelReferenceFile(null);
    setMockupModelReferencePreview(null);
    setSelectedMockupModelReferenceId(null);
  };

  const handleGenerateModelCandidates = async () => {
    if (!selectedMockupModelProfile) {
      alert('Chưa có model profile cho loại hàng này.');
      return;
    }
    setMockupModelGenerating(true);
    try {
      mockupModelCandidates.forEach(candidate => URL.revokeObjectURL(candidate.objectUrl));
      setMockupModelCandidates([]);
      const results: GeneratedModelCandidate[] = [];
      for (let i = 1; i <= 4; i++) {
        const candidate = await generateModelCandidate(selectedMockupModelProfile, i, autoImageModel);
        results.push(candidate);
        setMockupModelCandidates([...results]);
      }
    } catch (error) {
      console.error('Generate model candidates failed:', error);
      alert(`Không tạo được model candidates: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setMockupModelGenerating(false);
    }
  };

  const handleSelectStoredModelReference = async (reference: MockupModelReference) => {
    if (!reference.image_url) {
      alert('Model reference này chưa có image_url.');
      return;
    }
    try {
      const file = await urlToFile(reference.image_url, `model_reference_${reference.id}.png`);
      setSelectedModelReferenceFile(file, reference.image_url, reference.id);
    } catch (error) {
      console.error('Load stored model reference failed:', error);
      alert(`Không tải được model reference: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  useEffect(() => {
    if ((autoProductType !== 'bag' && autoProductType !== 'belt') || mockupModelReferenceFile || !selectedMockupModelProfile) return;
    const defaultReference =
      selectedMockupModelProfile.references.find(reference => reference.is_default && reference.image_url) ||
      selectedMockupModelProfile.references.find(reference => reference.image_url);
    if (!defaultReference) return;
    handleSelectStoredModelReference(defaultReference);
  }, [autoProductType, mockupModelReferenceFile, selectedMockupModelProfile?.id, selectedMockupModelProfile?.references]);

  const handleSaveSelectedModelReference = async () => {
    if (!selectedMockupModelProfile || !mockupModelReferenceFile) return;
    setMockupModelSaving(true);
    try {
      const productId = autoRetouchFiles[0] ? extractStrictProductId(autoRetouchFiles[0].name) : null;
      const upload = await uploadOneOriginalToR2(
        mockupModelReferenceFile,
        productId,
        'model',
        `Reusable model reference for ${selectedMockupModelProfile.profile_key}`,
        'generated'
      );
      if (!upload.ok || !upload.asset_id) {
        throw new Error(upload.error || 'Model reference upload returned no asset_id');
      }
      const saved = await storeMockupModelReference({
        profile_id: selectedMockupModelProfile.id,
        media_asset_id: upload.asset_id,
        product_id: productId,
        name: `${selectedMockupModelProfile.label_vi} ${new Date().toISOString().slice(0, 10)}`,
        image_url: upload.r2_url,
        is_default: selectedMockupModelProfile.references.length === 0,
        quality_score: 8,
      });
      setSelectedMockupModelReferenceId(saved.id);
      setMockupModelProfiles(prev => prev.map(profile => (
        profile.id === selectedMockupModelProfile.id
          ? { ...profile, references: [saved, ...profile.references] }
          : profile
      )));
    } catch (error) {
      console.error('Save model reference failed:', error);
      alert(`Không lưu được model reference: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setMockupModelSaving(false);
    }
  };

  // Helper: Resize and compress image to PNG 1340x1785, <2MB
  const resizeAndCompressImage = async (imageUrl: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        const TARGET_WIDTH = 1340;
        const TARGET_HEIGHT = 1785;
        const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2MB

        const canvas = document.createElement('canvas');
        canvas.width = TARGET_WIDTH;
        canvas.height = TARGET_HEIGHT;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }

        // Fill white background
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, TARGET_WIDTH, TARGET_HEIGHT);

        // Calculate scaling to fit image while maintaining aspect ratio
        const imgAspect = img.width / img.height;
        const targetAspect = TARGET_WIDTH / TARGET_HEIGHT;

        let drawWidth, drawHeight, offsetX, offsetY;

        if (imgAspect > targetAspect) {
          // Image is wider - fit to width
          drawWidth = TARGET_WIDTH;
          drawHeight = TARGET_WIDTH / imgAspect;
          offsetX = 0;
          offsetY = (TARGET_HEIGHT - drawHeight) / 2;
        } else {
          // Image is taller - fit to height
          drawHeight = TARGET_HEIGHT;
          drawWidth = TARGET_HEIGHT * imgAspect;
          offsetX = (TARGET_WIDTH - drawWidth) / 2;
          offsetY = 0;
        }

        // Draw image centered
        ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);

        // Try to get PNG under 2MB by reducing quality if needed
        const tryCompress = (quality: number): string | null => {
          // For PNG, we use toDataURL which doesn't support quality param
          // So we'll convert to JPEG if PNG is too large
          const pngDataUrl = canvas.toDataURL('image/png');

          // Check size (base64 is ~33% larger than binary)
          const base64Length = pngDataUrl.length - 'data:image/png;base64,'.length;
          const estimatedSize = (base64Length * 3) / 4;

          if (estimatedSize <= MAX_SIZE_BYTES) {
            return pngDataUrl;
          }

          // If PNG is too large, try JPEG with quality
          const jpegDataUrl = canvas.toDataURL('image/jpeg', quality);
          const jpegBase64Length = jpegDataUrl.length - 'data:image/jpeg;base64,'.length;
          const jpegEstimatedSize = (jpegBase64Length * 3) / 4;

          if (jpegEstimatedSize <= MAX_SIZE_BYTES) {
            // Convert JPEG back to PNG format for consistency
            return jpegDataUrl;
          }

          return null;
        };

        // Try PNG first, then JPEG with decreasing quality
        let result = tryCompress(0.95);
        if (!result) result = tryCompress(0.85);
        if (!result) result = tryCompress(0.75);
        if (!result) result = tryCompress(0.65);
        if (!result) {
          // Last resort - use lowest quality JPEG
          result = canvas.toDataURL('image/jpeg', 0.5);
        }

        resolve(result);
      };

      img.onerror = () => {
        reject(new Error('Failed to load image'));
      };

      img.src = imageUrl;
    });
  };

  // Helper: Process all results through resize/compress
  const processResultsForDisplay = async (
    results: Array<{ original_url: string; processed_url: string; filename: string }>,
    onProgress?: (current: number, total: number) => void
  ): Promise<Array<{ original_url: string; processed_url: string; filename: string }>> => {
    const processed = [];

    for (let i = 0; i < results.length; i++) {
      const result = results[i];
      if (onProgress) onProgress(i + 1, results.length);

      try {
        const compressedUrl = await resizeAndCompressImage(result.processed_url);
        processed.push({
          ...result,
          processed_url: compressedUrl,
        });
      } catch (error) {
        console.error(`Failed to compress image ${result.filename}:`, error);
        // Keep original if compression fails
        processed.push(result);
      }
    }

    return processed;
  };

  // Main Auto Retouch Process Handler
  // ===== Batch Queue handlers =====
  const handleBatchBegin = () => {
    if (fullAutoBatchRunning) {
      alert('Full Auto đang chạy. Bấm Stop after current và đợi product hiện tại xong trước khi tạo batch mới.');
      return;
    }
    const ids = batchInputIds;
    if (ids.length === 0) {
      alert('Không tìm thấy product ID nào trong text. ID phải là 5-7 chữ số.');
      return;
    }
    if (activeBatchRemainingCount > 0 && !window.confirm(`Đang có ${activeBatchRemainingCount} product chưa xong trong queue hiện tại. Tạo batch mới và bỏ queue cũ?`)) {
      return;
    }
    const fresh = buildBatch(ids, batchInputText);
    const started = beginBatch(fresh);
    setBatchQueue(started);
    setBatchPanelOpen(false); // collapse panel after begin
    setBatchLastDetected(null);
    setFullAutoBatchPhase('idle');
    setFullAutoBatchStatus('');
    setFullAutoBatchError(null);
    const first = getCurrentItem(started);
    if (first) {
      setProductSearchId(String(first.productId));
      setTimeout(() => loadProductForAutoRetouch(first.productId), 100); // auto-search after state propagate
    }
  };

  const handleBatchFinish = (status: BatchFinalStatus = 'done') => {
    const next = advanceBatch(batchQueue, status);
    setBatchQueue(next);
    // Reset previous product state
    autoRetouchPreviews.forEach(url => URL.revokeObjectURL(url));
    setAutoRetouchFiles([]);
    setAutoRetouchPreviews([]);
    setAutoRetouchDimensions([]);
    setAutoRetouchSourceOrigin(null);
    setAutoReferenceSelectionNote(null);
    setAutoRefSelected([]);
    setAutoOriginalR2Status([]);
    setAutoPackshotResults([]);
    setAutoQuickModelResults([]);
    setAutoAllegroResult(null);
    setAutoAllegroSquareResult(null);
    setAutoAllegroSquareResultDimensions(null);
    setAuto3DDetailResult(null);
    setUploadFeedback(null);
    setLoadedProductInfo(null);
    setProductSearchError(null);
    // Load next product if any
    const nextItem = getCurrentItem(next);
    if (nextItem) {
      setProductSearchId(String(nextItem.productId));
      setTimeout(() => loadProductForAutoRetouch(nextItem.productId), 200);
    } else if (isBatchFinished(next)) {
      const total = next.items.length;
      const done = next.items.filter(i => i.status === 'done').length;
      const skipped = next.items.filter(i => i.status === 'skipped').length;
      const failed = next.items.filter(i => i.status === 'failed').length;
      alert(`🎉 Batch hoàn thành!\n\n${done}/${total} done, ${skipped} skipped, ${failed} failed.`);
      new Audio('/audio/success3.mp3').play().catch(() => {});
    }
  };

  const handleBatchClear = () => {
    if (fullAutoBatchRunning) {
      alert('Full Auto đang chạy. Bấm Stop after current trước khi clear queue.');
      return;
    }
    if (remainingCount(batchQueue) > 0 && !window.confirm(`Còn ${remainingCount(batchQueue)} product chưa làm. Hủy queue?`)) return;
    setBatchQueue(EMPTY_BATCH);
    setBatchInputText('');
    setBatchLastDetected(null);
    setFullAutoBatchPhase('idle');
    setFullAutoBatchStatus('');
    setFullAutoBatchError(null);
  };

  // Auto-detect product type. If product search loaded DB context, use DB+image.
  const [autoDetectLoading, setAutoDetectLoading] = useState(false);
  const handleAutoDetectType = async () => {
    if (autoRetouchFiles.length === 0) {
      alert('Hãy upload ít nhất 1 ảnh trước khi auto-detect.');
      return;
    }
    setAutoDetectLoading(true);
    try {
      const sample = autoRetouchFiles[selectedMasterIndex] || autoRetouchFiles[0];
      if (loadedProductInfo?.classificationContext && applyDetectedContextIfClear(loadedProductInfo.classificationContext)) {
        return;
      }
      const r = loadedProductInfo?.classificationContext
        ? await autoDetectBatchProductType(sample, loadedProductInfo.classificationContext)
        : await autoDetectProductType(sample);
      console.log('[auto-detect]', r);
      const targetType = mapDetectedProductTypeToRegistryId(r.productType);
      if (!targetType) {
        alert(`AI nhận diện: ${r.productType} (${(r.confidence * 100).toFixed(0)}%) — chưa hỗ trợ. ${r.reason}`);
        return;
      }
      const audienceLabel = getProductAudienceOption(r.targetAudience).labelVi;
      const ok = window.confirm(
        `AI nhận diện:\n` +
        `• Loại: ${r.productType} (${(r.confidence * 100).toFixed(0)}% confidence)\n` +
        `• Đối tượng: ${audienceLabel} (${(r.audienceConfidence * 100).toFixed(0)}% confidence)\n\n` +
        `Nguồn: ${loadedProductInfo?.classificationContext ? 'DB context + image' : 'image only'}\n\n` +
        `"${r.reason}"\n\n` +
        `Áp dụng cả product type và đối tượng này?`
      );
      if (ok) {
        setAutoProductType(targetType);
        applyImageDefaultsForProductType(targetType, { audience: r.targetAudience });
      }
    } catch (e) {
      alert(`Auto-detect failed: ${String(e)}`);
    } finally {
      setAutoDetectLoading(false);
    }
  };

  const inferAudienceFromProductContext = (
    context?: LoadedProductInfo['classificationContext']
  ): ProductAudience | null => {
    if (!context) return null;
    const haystack = [
      context.name,
      context.short_description,
    ].filter(Boolean).join(' ').toLowerCase();

    if (/(męskie|meskie|męska|meska|męski|meski|dla mężczyzn|mezczyzn|men's|mens|male)/u.test(haystack)) return 'male';
    if (/(dziecięce|dzieciece|dzieci|chłopięce|chlopiece|dziewczęce|dziewczece|kids|children|child)/u.test(haystack)) return 'kids';
    if (/(damskie|damska|damski|kobiece|kobieta|dla kobiet|women's|womens|female)/u.test(haystack)) return 'female';

    return null;
  };

  const applyDetectedContextIfClear = (
    context?: LoadedProductInfo['classificationContext']
  ): string | null => {
    if (!context) return null;
    const haystack = [
      context.name,
      context.short_description,
    ].filter(Boolean).join(' ');

    const detectedType = inferProductTypeFromText(haystack);
    const targetType = detectedType ? mapDetectedProductTypeToRegistryId(detectedType) : '';
    if (!targetType) return null;

    setAutoProductType(targetType);
    const audience = inferAudienceFromProductContext(context);
    applyImageDefaultsForProductType(targetType, { audience: audience ?? undefined });

    return targetType;
  };

  const autoApplyDetectedProductType = async (
    sample: File,
    context?: LoadedProductInfo['classificationContext']
  ): Promise<string | null> => {
    const contextTargetType = applyDetectedContextIfClear(context);
    if (contextTargetType) return contextTargetType;

    const r = context
      ? await autoDetectBatchProductType(sample, context)
      : await autoDetectProductType(sample);
    console.log('[auto-detect/apply]', r);
    const targetType = mapDetectedProductTypeToRegistryId(r.productType);
    if (!targetType) return null;
    setAutoProductType(targetType);
    applyImageDefaultsForProductType(targetType, { audience: r.targetAudience });
    return targetType;
  };

  const applyReferenceSelection = (
    indexes: number[],
    files: File[] = autoRetouchFiles,
    note?: string
  ) => {
    const valid = indexes
      .filter(index => Number.isInteger(index) && index >= 0 && index < files.length)
      .filter((index, position, arr) => arr.indexOf(index) === position)
      .slice(0, 2);
    const selected = valid.length > 0 ? valid : fallbackReferenceIndexes(files, 2);
    setAutoRefSelected(files.map((_, index) => selected.includes(index)));
    setSelectedMasterIndex(selected[0] ?? 0);
    if (note !== undefined) setAutoReferenceSelectionNote(note);
    return selected;
  };

  const handleAiSelectReferences = async (
    files: File[] = autoRetouchFiles,
    options: { productType?: string; productId?: number | string; productName?: string; silent?: boolean } = {}
  ): Promise<number[]> => {
    if (files.length === 0) return [];

    setAutoReferenceSelecting(true);
    if (!options.silent) {
      setAutoReferenceSelectionNote('AI đang chọn 2 ảnh reference tốt nhất...');
    }

    try {
      const selection = await selectReferenceImagesWithAi(files, {
        maxCount: 2,
        productId: options.productId ?? loadedProductInfo?.id,
        productName: options.productName ?? loadedProductInfo?.name,
        productType: options.productType ?? autoProductType,
        dimensions: files === autoRetouchFiles ? autoRetouchDimensions : undefined,
      });
      return applyReferenceSelection(
        selection.selectedIndexes,
        files,
        `${selection.source === 'ai' ? 'AI' : 'Fallback'} chọn ref #${selection.selectedIndexes.map(index => index + 1).join(', ')}. ${selection.reason}`
      );
    } finally {
      setAutoReferenceSelecting(false);
    }
  };

  const handleAutoRetouchProcess = async (options: AutoRetouchProcessOptions = {}): Promise<boolean> => {
    if (autoRetouchFiles.length === 0) return false;

    // Force user to confirm product type before generation (prevent accidental wrong-type runs)
    const productMod = (() => { try { return getProductType(autoProductType); } catch { return null; } })();
    if (!productMod) {
      alert('Product type không hợp lệ. Hãy chọn lại.');
      return false;
    }

    let activeModelReferenceFile = mockupModelReferenceFile;
    let activeModelReferenceId = selectedMockupModelReferenceId;
    if (
      (productMod.id === 'bag' || productMod.id === 'belt') &&
      selectedMockupModelProfile &&
      !activeModelReferenceFile &&
      (autoModelEnabled || autoAllegroEnabled)
    ) {
      const defaultReference =
        selectedMockupModelProfile.references.find(reference => reference.is_default && reference.image_url) ||
        selectedMockupModelProfile.references.find(reference => reference.image_url);
      if (defaultReference?.image_url) {
        try {
          activeModelReferenceFile = await urlToFile(defaultReference.image_url, `model_reference_${defaultReference.id}.png`);
          activeModelReferenceId = defaultReference.id;
          setSelectedModelReferenceFile(activeModelReferenceFile, defaultReference.image_url, defaultReference.id);
        } catch (error) {
          console.error(`Load default ${productMod.id} model reference failed:`, error);
          alert(`Không tải được model default cho ${productMod.label.vi}: ${error instanceof Error ? error.message : String(error)}`);
          return false;
        }
      }
    }

    if (!options.skipConfirm) {
      const confirmType = window.confirm(
        `Sẽ generate cho product type: ${productMod.emoji} ${productMod.label.vi}\n\n` +
        `Đối tượng: ${getProductAudienceOption(autoProductAudience).labelVi}\n\n` +
        `Model profile: ${selectedMockupModelProfile ? selectedMockupModelProfile.label_vi : 'Không dùng'}\n` +
        `Model reference: ${activeModelReferenceFile ? 'Đã chọn - sẽ khóa cùng một người mẫu' : 'Chưa chọn - AI tự chọn model'}\n\n` +
        `Đảm bảo type ĐÚNG với loại hàng anh upload (giày/quần áo/thắt lưng/đồ lót).\n\n` +
        `Nếu sai, ấn Cancel rồi đổi type ở phía trên (hoặc dùng nút "🪄 Auto-detect" để AI tự chọn).`
      );
      if (!confirmType) return false;
    }

    setAutoRetouchProcessing(true);
    setAutoPackshotResults([]);
    setAutoQuickModelResults([]);
    setAutoAllegroResult(null);
    setAutoAllegroSquareResult(null);
    setAutoAllegroSquareResultDimensions(null);
    setAuto3DDetailResult(null);

    try {
      let rawPackshots: ProcessedResult[] = [];
      const rawPackshotsByIndex = new Map<number, ProcessedResult>();

      // STEP 0: Build selected reference indexes before generation so output counts can limit real work.
      const optionReferenceIndexes = options.referenceIndexes
        ?.filter(index => Number.isInteger(index) && index >= 0 && index < autoRetouchFiles.length)
        .filter((index, position, arr) => arr.indexOf(index) === position)
        .slice(0, 2);
      const selectionMask = optionReferenceIndexes && optionReferenceIndexes.length > 0
        ? autoRetouchFiles.map((_, index) => optionReferenceIndexes.includes(index))
        : options.autoSelectAllRefs
        ? autoRetouchFiles.map(() => true)
        : autoRefSelected.length === autoRetouchFiles.length
        ? autoRefSelected
        : autoRetouchFiles.map(() => true);
      const selectedIdxs = autoRetouchFiles.map((_, i) => i).filter(i => selectionMask[i]).slice(0, 2);
      if (selectedIdxs.length === 0) {
        alert('Vui lòng tích chọn ít nhất 1 ảnh làm reference.');
        setAutoRetouchProcessing(false);
        return false;
      }
      const packshotIdxs = autoPackshotEnabled
        ? selectedIdxs.slice(0, Math.max(1, Math.min(autoEffectivePackshotCount, selectedIdxs.length)))
        : selectedIdxs;
      const anchorIdx = packshotIdxs.includes(selectedMasterIndex) ? selectedMasterIndex : packshotIdxs[0];
      const packshotSubject =
        productMod.id === 'bag' ? 'HANDBAG / BAG' :
        productMod.id === 'headwear' ? 'HAT / CAP / HEADWEAR' :
        productMod.id === 'belt' ? 'WAIST BELT' :
        productMod.id === 'beauty-cosmetics' ? 'BEAUTY / COSMETICS PRODUCT' :
        undefined;

      // STEP 1: Run Packshot on selected images, limited by Output Types count.
      if (autoPackshotEnabled) {
        setAutoRetouchProgress({
          step: 'packshot',
          current: 0,
          total: packshotIdxs.length,
          detail: `Creating ${packshotIdxs.length} packshot(s)...`
        });

        const packshotInputFiles = packshotIdxs.map(idx => autoRetouchFiles[idx]);
        const packshotResults = await enhanceImageBatchParallelChunked(
          packshotInputFiles,
          'packshot',
          (current, total, filename) => {
            setAutoRetouchProgress(prev => ({
              ...prev,
              current,
              detail: `Processing ${filename} (${current}/${total})`
            }));
          },
          autoLeatherMode, // Pass leather mode
          autoImageModel, // Pass user-selected image model
          packshotSubject
        );

        // Format packshot results (raw, before compression)
        // ID format: {productId}_packshot_{index} if multiple, else {productId}_packshot
        rawPackshots = packshotResults.map((r, i) => {
          const sourceIdx = packshotIdxs[i];
          const productId = extractProductId(r.filename);
          // Add index suffix if multiple files to avoid duplicate IDs
          const suffix = packshotResults.length > 1 ? `_${i + 1}` : '';
          const packshot = {
            id: `${productId}_packshot${suffix}`,
            original_url: r.original_url,
            processed_url: r.processed_url,
            mode: 'packshot',
            filename: `${productId}_packshot${suffix}.jpg`, // Standardized filename
            timestamp: new Date().toISOString(),
          };
          rawPackshotsByIndex.set(sourceIdx, packshot);
          return packshot;
        });
      } else {
        // Packshot disabled - use original selected images directly as AI references.
        rawPackshots = selectedIdxs.map((idx, i) => {
          const file = autoRetouchFiles[idx];
          const productId = extractProductId(file.name);
          const suffix = selectedIdxs.length > 1 ? `_${i + 1}` : '';
          const originalUrl = URL.createObjectURL(file);
          const packshot = {
            id: `${productId}_packshot${suffix}`,
            original_url: originalUrl,
            processed_url: originalUrl, // Same as original (no processing)
            mode: 'packshot',
            filename: `${productId}_packshot${suffix}.jpg`,
            timestamp: new Date().toISOString(),
          };
          rawPackshotsByIndex.set(idx, packshot);
          return packshot;
        });
      }

      const masterProductId = extractProductId(autoRetouchFiles[anchorIdx].name);
      const masterPackshot = rawPackshotsByIndex.get(anchorIdx) || rawPackshots[0] || {
        id: `${masterProductId}_source`,
        original_url: '',
        processed_url: '',
        mode: 'packshot',
        filename: `${masterProductId}_source.jpg`,
        timestamp: new Date().toISOString(),
      };

      // Build the reference array: if packshot enabled, use processed packshots for selected indices;
      // otherwise use original uploaded files.
      const referenceFiles: File[] = [];
      const referenceIdxs = autoPackshotEnabled ? packshotIdxs : selectedIdxs;
      for (const idx of referenceIdxs) {
        if (autoPackshotEnabled) {
          const pk = rawPackshotsByIndex.get(idx);
          if (!pk) continue;
          referenceFiles.push(await urlToFile(pk.processed_url, pk.filename));
        } else {
          referenceFiles.push(autoRetouchFiles[idx]);
        }
      }
      console.log(`[Auto] Sending ${referenceFiles.length} reference image(s) to AI (anchor idx=${anchorIdx})`);
      const originalProductSourceFiles = selectedIdxs.slice(0, 4).map(idx => autoRetouchFiles[idx]).filter(Boolean);
      console.log(`[Auto] Original source reference image(s): ${originalProductSourceFiles.map(f => f.name).join(', ') || 'none'}`);

      // Backward-compat alias for downstream code that still uses single masterFile concept.
      const masterFile = referenceFiles[0];

      // STEP 3: Registry-driven dispatch — no more per-type branching
      console.log(`[auto] Dispatching to product type "${productMod.id}" (${productMod.label.vi})`);

      let quickModelResults: Array<{ prompt: { pose: string; description: string; prompt: string }; image_url: string }> = [];
      let allegroResult: { prompt: string; image_url: string } = { prompt: '', image_url: '' };
      let allegroSquareResult: { prompt: string; image_url: string } | null = null;

      const modelPoseCount = Math.max(1, Math.min(autoEffectiveModelCount, productMod.capabilities.poseStyles.find(p => p.id === autoModelStyle)?.poseCount ?? 3));
      const isWorkflowModelAllegroFlow = productMod.id === 'bag';
      const allegroStepCount = autoAllegroEnabled ? (isWorkflowModelAllegroFlow ? 2 : 1) : 0;
      const stepsRequested = (autoModelEnabled ? modelPoseCount : 0) + allegroStepCount;
      if (stepsRequested > 0) {
        setAutoRetouchProgress({
          step: 'quick-model',
          current: 0,
          total: stepsRequested,
          detail: `[${productMod.id}] Generating ${autoModelEnabled ? 'model' : ''}${autoModelEnabled && autoAllegroEnabled ? ' + ' : ''}${autoAllegroEnabled ? 'Allegro' : ''}...`
        });
      }

      const runOpts: any = {
        poseStyle: autoModelStyle,
        onProgress: (e: { step: string; current?: number; total?: number; detail?: string }) => {
          setAutoRetouchProgress(prev => ({
            ...prev,
            current: e.current ?? prev.current,
            detail: e.detail ?? prev.detail,
          }));
        },
        imageModel: autoImageModel,
        promptModel: autoPromptModel,
        poseId: autoModelStyle === 'dynamic' && productMod.capabilities.poseStyles.find(p => p.id === 'dynamic')?.poseIds
          ? productMod.capabilities.poseStyles.find(p => p.id === 'dynamic')!.poseIds![selectedAllegroSourceIndex]
          : undefined,
        leatherMode: productMod.capabilities.leatherMode ? autoLeatherMode : false,
        imageProvider: autoImageProvider,
        openaiModel: autoOpenaiModel,
        openaiQuality: autoOpenaiQuality,
        openaiSize: autoOpenaiSize,
        openaiModelSize: autoOpenaiSize,
        openaiAllegroSize: autoOpenaiAllegroSize,
        modelLimit: modelPoseCount,
        targetAudience: autoProductAudience,
        modelReferenceFile: activeModelReferenceFile,
        modelProfile: selectedMockupModelProfile,
      };
      // If user picked OpenAI, use the selected GPT Image model instead of the Gemini image model.
      if (autoImageProvider === 'openai') {
        runOpts.imageModel = autoOpenaiModel;
      }

      if (isWorkflowModelAllegroFlow) {
        // Stage 1: Generate High-Fidelity Studio Packshot (Reference for Material & Light)
        let packshotFile: File | null = null;
        let anchorFile: File | null = null;
        const workflowModelOpts = { ...runOpts, modelLimit: 1, modelOffset: 0, openaiModelSize: '896x1200', openaiSize: '896x1200' };
        const compositePoseId = 'model-packshot-composite';
        const originalReferenceCount = originalProductSourceFiles.length || referenceFiles.length;
        const productSourceRefs = originalProductSourceFiles.length ? originalProductSourceFiles : referenceFiles;
        const originalProductRole =
          '- Original product reference image(s) are the source of truth for product identity: exact SKU, shape, proportions, color, material, handles/straps, closures, pockets, seams, stitching, logo/label placement, hardware, and distinctive construction.\n' +
          '- If a generated anchor conflicts with the original product reference(s), the original product reference(s) always win.\n' +
          '- Do not let any generated staging reference, model reference, outfit, or layout instruction redesign or replace the product.\n' +
          '- If a selected model reference is appended as the final render reference, it controls person identity only and is not a product reference.';
        const runWorkflowPose = (refs: File[], modelPoseId: string, referenceRoleInstruction: string) =>
          productMod.runModelFlow(refs, { ...workflowModelOpts, modelPoseId, referenceRoleInstruction });

        const packshotResult = autoModelEnabled && modelPoseCount >= 1
          ? await runWorkflowPose(
              referenceFiles,
              'studio-packshot',
              `${originalProductRole}\n- All supplied references in this stage are original product references.`
            )
          : [];

        if (packshotResult[0]) {
          quickModelResults.push(packshotResult[0]);
          packshotFile = await urlToFile(packshotResult[0].image_url, 'studio_packshot.png');
        }

        // Stage 2: Generate Model Anchor (Front Carry) - References Stage 1
        if (autoModelEnabled && modelPoseCount >= 2 && packshotFile) {
          const anchorResult = await runWorkflowPose(
            [packshotFile, ...productSourceRefs],
            'front-carry',
            `${originalProductRole}\n- Reference image 1 is a generated studio packshot anchor for lighting/material continuity only.\n- Reference image(s) 2-${productSourceRefs.length + 1} are original product source image(s) and override the generated packshot for product identity.\n- FRONT-CARRY MODEL LOCK: use the same selected/default model identity when a selected model reference is appended as the last reference image: same face, hair length, hairstyle, hair color, skin tone, age range, and expression. Use a clean adult female torso/shoulder/upper-body crop like the Allegro LEFT HERO ZONE.\n- FRONT-CARRY STYLING LOCK: use a simple neutral e-commerce outfit and clean Royal Fashion studio. Do not invent crop top, blue jeans, dark belt, sunglasses, hats, beachwear, outdoor styling, or extra accessories unless the selected model reference already shows them and they do not distract from the bag.`
          );
          if (anchorResult[0]) {
            quickModelResults.push(anchorResult[0]);
            anchorFile = await urlToFile(anchorResult[0].image_url, 'anchor_model.png');
          }

          // Stage 3: Generate Model Composite - References Anchor for Clothing
          if (modelPoseCount >= 3 && anchorFile) {
            const compositeResult = await runWorkflowPose(
              [...productSourceRefs, packshotFile, anchorFile],
              compositePoseId,
              `${originalProductRole}\n- Reference image(s) 1-${originalReferenceCount} are the original product source/packshot references and are the only source of truth for bag identity.\n- Reference image ${originalReferenceCount + 1} is a generated studio packshot anchor for lighting/material continuity and may guide the small product-only callout only when it matches the original product references.\n- Reference image ${originalReferenceCount + 2} is the generated front-carry model anchor for person, outfit, crop, pose family, and studio continuity only. Use it for continuity, but do NOT copy or inherit its bag design if any product detail differs from the original references.\n- Create a more natural alternate pose such as relaxed 3/4 standing, gentle walking step, turned torso, shoulder/forearm carry, or one-hand carry according to the true bag type; do not copy the exact front-carry pose.\n- The main carried bag and the circular callout must be the exact same bag from original reference image(s) 1-${originalReferenceCount}: same form, proportions, color, material, handle/strap, closure, pockets, seams, logo/label, hardware, texture, and construction.\n- FINAL model-packshot-composite layout lock: render one cohesive 3:4 campaign photo, not a pasted collage. The main model view should occupy the image naturally. Put one small circular product-only packshot badge/callout in the top-right corner with a soft white/soft-grey circular background, subtle shadow, and matched lighting. Do not use a rectangular panel, hard border, black divider, flat cutout, sticker-like pasted packshot, detached blob, or split-screen box.`
            );
            if (compositeResult[0]) quickModelResults.push(compositeResult[0]);
          }
        }

        const compositeIndex = quickModelResults.findIndex(result => result.prompt?.pose === compositePoseId);
        if (compositeIndex > 0) {
          const [compositeResult] = quickModelResults.splice(compositeIndex, 1);
          quickModelResults = [compositeResult, ...quickModelResults];
        }

        const originalAllegroRefs = productSourceRefs.slice(0, 4);
        const originalRefCount = originalAllegroRefs.length;
        const modelRefs = originalAllegroRefs;
        console.log(`[Auto][bag Allegro] refs: ${originalRefCount} original product source/packshot ref(s), model reference: ${activeModelReferenceFile ? 'yes' : 'no'}`);

        if (autoAllegroEnabled) {
          const bagAllegroReferenceRoleInstruction = `${originalProductRole}\n- Reference image(s) 1-${originalRefCount} are the selected original product source/packshot references passed to Allegro. Use them as the only product truth for exact details.\n- For square auction thumbnail/miniaturka: use one seamless pure white RGB 255,255,255 background, no visible panels, no split-screen seams, no circular/rectangular callouts, no grey blobs, no borders, no text, no seller logo, no watermark, no price badge.\n- Square auction thumbnail may show at most two presentations of the offered bag: one model-held/use-context view and one product-only packshot. If model-held product fidelity is uncertain, generate one centered product-only thumbnail instead.\n- No generated model anchor or generated studio-packshot anchor is supplied to Allegro; do not infer product identity, staging, plinth, angle, or material from any unseen generated image.\n- If a selected model reference is appended as the final render reference, it controls person identity only: same face, hair length, hairstyle, hair color, skin tone, age range, and expression. It must not change product identity.\n- The Allegro output must show the exact same bag in every visible product presentation, not a redesigned or similar bag. All visible product presentations must share the same form, proportions, color, material, handle/strap, closure, pockets, seams, logo/label, hardware, texture, and construction from original references 1-${originalRefCount}.\n- Do not add detached hands, disembodied arms, third-person hands, hands entering from outside the frame, or product-zone hands.`;
          // Bag needs two distinct outputs: vertical/list Allegro image and square auction icon.
          allegroResult = await productMod.runAllegroFlow(modelRefs, {
            ...runOpts,
            modelReferenceFile: activeModelReferenceFile,
            referenceRoleInstruction: bagAllegroReferenceRoleInstruction,
            openaiAllegroSize: '896x1200',
            openaiSize: '896x1200',
          });
          allegroSquareResult = await productMod.runAllegroFlow(modelRefs, {
            ...runOpts,
            modelReferenceFile: activeModelReferenceFile,
            referenceRoleInstruction: bagAllegroReferenceRoleInstruction,
            openaiAllegroSize: '1024x1024',
            openaiSize: '1024x1024',
          });
        }
      } else {
        const flowReferenceFiles = productMod.id === 'belt' && originalProductSourceFiles.length
          ? originalProductSourceFiles
          : referenceFiles;
        const flowRunOpts = productMod.id === 'belt'
          ? {
              ...runOpts,
              referenceRoleInstruction:
                '- Original belt product reference image(s) are the absolute source of truth for product identity: exact SKU, strap width, strap color, material texture, decorative/embossed/crosshatch/woven surface pattern, buckle shape, buckle corner radius, buckle thickness, buckle metal color, buckle attachment, prong/clasp, hole count/spacing/alignment, eyelets, stitching, keeper loop, edge finish, logo/embossing, studs/chain/decorations, end taper, and proportions.\n' +
                '- If any generated packshot, selected/default model reference, outfit, layout instruction, or inferred product analysis conflicts with the original belt product reference(s), the original belt product reference(s) always win.\n' +
                '- The selected/default model reference, when appended as the last render reference, controls person identity, pose family, crop, and studio continuity only. It must not change belt shape, buckle, hardware, strap color, material, holes, stitching, logo, or proportions.\n' +
                '- Do not simplify a textured/embossed belt into generic smooth leather or generic pebbled leather. If the original reference has a diagonal, chevron, crosshatch, woven, stamped, or patterned surface, keep that exact visual pattern readable.\n' +
                '- Use a simple neutral e-commerce outfit. Do not invent crop top, blue denim, dark belt, visible brand logos, jewelry emphasis, outdoor styling, or extra accessories unless the original product reference(s) require it and it does not distract from the belt.'
            }
          : runOpts;
        const modelPromise = autoModelEnabled
          ? productMod.runModelFlow(flowReferenceFiles, flowRunOpts)
          : Promise.resolve([] as Array<{ prompt: PicturePrompt; image_url: string }>);

        const allegroPromise = autoAllegroEnabled
          ? productMod.runAllegroFlow(flowReferenceFiles, flowRunOpts)
          : Promise.resolve({ prompt: '', image_url: '' });

        const [modResults, alResult] = await Promise.all([modelPromise, allegroPromise]);
        quickModelResults = modResults;
        allegroResult = alResult;
      }

      // STEP 3.5: 3D Detail (per-module capability)
      if (auto3DDetailEnabled && productMod.capabilities.threeDDetail) {
        setAutoRetouchProgress({
          step: 'quick-model',
          current: 0,
          total: 1,
          detail: `[${productMod.id}] Generating 3D detail visualization...`
        });
        try {
          const detail3DPrompt = productMod.capabilities.threeDDetail.prompt;
          const detail3DImageUrl = await generateModelPicture(detail3DPrompt, referenceFiles, autoImageModel);
          setAuto3DDetailResult({
            prompt: detail3DPrompt,
            image_url: detail3DImageUrl,
          });
        } catch (error) {
          console.error(`[${productMod.id}] 3D Detail generation failed:`, error);
        }
      }

      // STEP 4: Finalize outputs. Packshots are compressed; AI model/Allegro outputs keep provider quality.
      const packshotsForOutput = autoPackshotEnabled ? rawPackshots : [];
      const allegroOutputCount = autoAllegroEnabled && allegroResult?.image_url ? 1 : 0;
      const allegroSquareOutputCount = autoAllegroEnabled && allegroSquareResult?.image_url ? 1 : 0;
      setAutoRetouchProgress({
        step: 'allegro', // Reuse allegro step for final processing
        current: 0,
        total: packshotsForOutput.length + quickModelResults.length + allegroOutputCount + allegroSquareOutputCount,
        detail: 'Optimizing generated outputs...'
      });

      let processedCount = 0;
      const totalToProcess = packshotsForOutput.length + quickModelResults.length + allegroOutputCount + allegroSquareOutputCount;

      // Compress packshots
      const compressedPackshots: ProcessedResult[] = [];
      for (const packshot of packshotsForOutput) {
        try {
          const compressedUrl = await resizeAndCompressImage(packshot.processed_url);
          compressedPackshots.push({ ...packshot, processed_url: compressedUrl });
        } catch (e) {
          compressedPackshots.push(packshot); // Keep original if fails
        }
        processedCount++;
        setAutoRetouchProgress(prev => ({
          ...prev,
          current: processedCount,
          detail: `Optimizing images (${processedCount}/${totalToProcess})...`
        }));
      }
      setAutoPackshotResults(autoPackshotEnabled ? compressedPackshots : []);

      // Model results - keep original quality from Gemini (no resize, no compress)
      // ID format: {productId}_model_{pose} (e.g., "553730_model_standing")
      const modelResults: ModelPictureResult[] = quickModelResults.map(r => {
        const poseId = r.prompt.pose.replace(/-/g, '_'); // e.g., "standing-on-block" → "standing_on_block"
        processedCount++;
        return {
          id: `${masterProductId}_model_${poseId}`,
          packshot_id: masterPackshot.id,
          prompt: r.prompt,
          image_url: r.image_url, // Keep original - no compression!
          created_at: new Date().toISOString(),
        };
      });
      setAutoRetouchProgress(prev => ({
        ...prev,
        current: processedCount,
        detail: `Processed ${processedCount}/${totalToProcess} images...`
      }));
      setAutoQuickModelResults(modelResults);

      // Allegro result - keep original quality from Gemini (no resize, no compress)
      const hasAllegro = !!allegroResult?.image_url;
      if (hasAllegro) setAutoAllegroResult(allegroResult);
      const hasAllegroSquare = !!allegroSquareResult?.image_url;
      if (hasAllegroSquare) setAutoAllegroSquareResult(allegroSquareResult);

      // === AUTO EVALUATE ALL GENERATED IMAGES ===
      setAutoRetouchProgress({
        step: 'evaluating',
        current: 0,
        total: compressedPackshots.length + modelResults.length + (hasAllegro ? 1 : 0) + (hasAllegroSquare ? 1 : 0),
        detail: 'Evaluating image quality...'
      });
      setEvaluatingScores(true);

      try {
        let evalDone = 0;
        const evalTotal = compressedPackshots.length + modelResults.length + (hasAllegro ? 1 : 0) + (hasAllegroSquare ? 1 : 0);

        // Evaluate packshots
        for (let i = 0; i < compressedPackshots.length; i++) {
          const ev = await evaluateImage(compressedPackshots[i].processed_url, Number(masterProductId), 'packshot', {
            productCategory: productMod.id,
          });
          compressedPackshots[i] = {
            ...compressedPackshots[i],
            score: ev.score,
            score_reason: ev.reason_vi,
            score_recommendation: ev.recommendation,
            evaluation_log_id: ev.log_id,
            gemma_score: ev.gemma_score ?? ev.score,
            gemma_recommendation: ev.gemma_recommendation ?? ev.recommendation,
          };
          evalDone++;
          setAutoRetouchProgress(prev => ({ ...prev, current: evalDone, detail: `Scoring ${evalDone}/${evalTotal}...` }));
        }
        setAutoPackshotResults([...compressedPackshots]);

        // Evaluate model pictures
        for (let i = 0; i < modelResults.length; i++) {
          const ev = await evaluateImage(modelResults[i].image_url, Number(masterProductId), 'model', {
            productCategory: productMod.id,
            promptUsed: modelResults[i].prompt?.prompt,
            modelProfileId: selectedMockupModelProfile?.id ?? null,
            modelReferenceId: activeModelReferenceId,
            modelCropPolicy: selectedMockupModelProfile?.crop_policy ?? null,
            productTypeHint: autoProductType,
          });
          modelResults[i] = {
            ...modelResults[i],
            score: ev.score,
            score_reason: ev.reason_vi,
            score_recommendation: ev.recommendation,
            evaluation_log_id: ev.log_id,
            gemma_score: ev.gemma_score ?? ev.score,
            gemma_recommendation: ev.gemma_recommendation ?? ev.recommendation,
          };
          evalDone++;
          setAutoRetouchProgress(prev => ({ ...prev, current: evalDone, detail: `Scoring ${evalDone}/${evalTotal}...` }));
        }
        setAutoQuickModelResults([...modelResults]);

        // Evaluate allegro
        if (hasAllegro) {
          const ev = await evaluateImage(allegroResult.image_url, Number(masterProductId), 'allegro', {
            productCategory: productMod.id,
            promptUsed: allegroResult.prompt,
            modelProfileId: selectedMockupModelProfile?.id ?? null,
            modelReferenceId: activeModelReferenceId,
            modelCropPolicy: selectedMockupModelProfile?.crop_policy ?? null,
            productTypeHint: autoProductType,
          });
          setAutoAllegroResult({
            ...allegroResult,
            score: ev.score,
            score_reason: ev.reason_vi,
            score_recommendation: ev.recommendation,
            evaluation_log_id: ev.log_id,
            gemma_score: ev.gemma_score ?? ev.score,
            gemma_recommendation: ev.gemma_recommendation ?? ev.recommendation,
          });
          evalDone++;
          setAutoRetouchProgress(prev => ({ ...prev, current: evalDone, detail: `Scoring ${evalDone}/${evalTotal}...` }));
        }
        if (hasAllegroSquare && allegroSquareResult) {
          const ev = await evaluateImage(allegroSquareResult.image_url, Number(masterProductId), 'allegro', {
            productCategory: productMod.id,
            promptUsed: allegroSquareResult.prompt,
            modelProfileId: selectedMockupModelProfile?.id ?? null,
            modelReferenceId: activeModelReferenceId,
            modelCropPolicy: selectedMockupModelProfile?.crop_policy ?? null,
            productTypeHint: autoProductType,
          });
          setAutoAllegroSquareResult({
            ...allegroSquareResult,
            score: ev.score,
            score_reason: ev.reason_vi,
            score_recommendation: ev.recommendation,
            evaluation_log_id: ev.log_id,
            gemma_score: ev.gemma_score ?? ev.score,
            gemma_recommendation: ev.gemma_recommendation ?? ev.recommendation,
          });
          evalDone++;
          setAutoRetouchProgress(prev => ({ ...prev, current: evalDone, detail: `Scoring ${evalDone}/${evalTotal}...` }));
        }
      } catch (evalError) {
        console.error('Evaluation failed (non-blocking):', evalError);
      } finally {
        setEvaluatingScores(false);
      }

      setAutoRetouchProgress({
        step: 'done',
        current: 0,
        total: 0,
        detail: 'Complete!'
      });

      const summaryParts: string[] = [];
      if (compressedPackshots.length > 0) summaryParts.push(`${compressedPackshots.length} packshots`);
      if (modelResults.length > 0) summaryParts.push(`${modelResults.length} model pictures`);
      if (hasAllegro) summaryParts.push('1 Allegro composite');
      if (hasAllegroSquare) summaryParts.push('1 square Allegro auction icon');
      if (auto3DDetailEnabled && auto3DDetailResult) summaryParts.push('1 3D detail image');
      if (!options.suppressSuccessAlert) {
        alert(`Auto Retouch complete!\n• ${summaryParts.join('\n• ')}`);
      }
      return true;

    } catch (error) {
      console.error('Auto retouch failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      alert('Processing failed: ' + errorMessage);
      return false;
    } finally {
      setAutoRetouchProcessing(false);
    }
  };

  // Hero Banner Generator Handler
  const handleHeroBannerGenerate = async () => {
    if (!heroHeadline.trim() || !heroCTA.trim()) {
      alert('Headline and CTA are required');
      return;
    }

    // Get selected versions from ALL_VERSIONS
    const selectedVersions = ALL_VERSIONS.filter(v => heroSelectedVersions.includes(v.name));

    if (selectedVersions.length === 0) {
      alert('Please select at least 1 version');
      return;
    }

    setHeroProcessing(true);

    // Cleanup old blob URLs to prevent memory leak
    Object.values(heroResults).forEach((url: string | undefined) => {
      if (url) URL.revokeObjectURL(url);
    });

    setHeroResults({});
    setHeroProgress({ current: 0, total: selectedVersions.length, detail: 'Starting...' });

    const content: BannerContent = {
      headline: heroHeadline,
      subheadline: heroSubheadline,
      cta: heroCTA,
      visualKey: heroVisualKey,
      branding: heroBranding,
    };

    const results: Partial<Record<VersionName, string>> = {};

    for (let i = 0; i < selectedVersions.length; i++) {
      const version = selectedVersions[i];
      const typeLabel = version.type === 'post' ? 'post' : 'banner';
      setHeroProgress({
        current: i + 1,
        total: selectedVersions.length,
        detail: `Generating ${version.label} ${typeLabel}...`
      });

      try {
        const prompt = buildBannerPrompt(content, version.name, version.aspectRatio, version.type);
        const imageUrl = await generateBannerImage(prompt, version.aspectRatio);
        results[version.name] = imageUrl;
        setHeroResults({ ...results });
      } catch (error) {
        console.error(`Failed to generate ${version.label}:`, error);
      }
    }

    setHeroProcessing(false);
    setHeroProgress({ current: 0, total: 0, detail: 'Complete!' });

    const successCount = Object.keys(results).length;
    if (successCount > 0) {
      alert(`Generation complete! Created ${successCount} item(s).`);
    } else {
      alert('Generation failed. Please try again.');
    }
  };

  // Helper: Convert File to base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        // Remove the data:image/xxx;base64, prefix
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  };

  // Auto Fill: Handle reference image file selection
  const handleAutoFillRefImageSelect = (file: File) => {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Vui lòng chọn file ảnh');
      return;
    }

    // Cleanup old preview URL
    if (autoFillRefImagePreview && autoFillRefImagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(autoFillRefImagePreview);
    }

    setAutoFillRefImage(file);
    setAutoFillRefImagePreview(URL.createObjectURL(file));
    setAutoFillRefImageUrl('');
  };

  // Auto Fill: Load image from URL
  const handleAutoFillLoadImageUrl = async () => {
    if (!autoFillRefImageUrl.trim()) {
      alert('Vui lòng nhập URL ảnh');
      return;
    }

    setAutoFillLoadingUrl(true);

    try {
      // Fetch image through proxy to avoid CORS
      const response = await fetch('/api/gemini/fetch-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: autoFillRefImageUrl }),
      });

      if (!response.ok) {
        // Fallback: try direct fetch (might work for same-origin or CORS-enabled URLs)
        const directResponse = await fetch(autoFillRefImageUrl);
        if (!directResponse.ok) throw new Error('Không thể tải ảnh từ URL');

        const blob = await directResponse.blob();
        if (!blob.type.startsWith('image/')) {
          throw new Error('URL không phải là ảnh hợp lệ');
        }

        const file = new File([blob], 'reference-image.jpg', { type: blob.type });
        handleAutoFillRefImageSelect(file);
      } else {
        const data = await response.json();
        if (data.success && data.base64) {
          // Create blob from base64
          const byteCharacters = atob(data.base64);
          const byteNumbers = new Array(byteCharacters.length);
          for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
          }
          const byteArray = new Uint8Array(byteNumbers);
          const blob = new Blob([byteArray], { type: data.mimeType || 'image/jpeg' });
          const file = new File([blob], 'reference-image.jpg', { type: blob.type });
          handleAutoFillRefImageSelect(file);
        } else {
          throw new Error(data.error || 'Không thể tải ảnh');
        }
      }

      setAutoFillRefImageUrl('');
    } catch (error) {
      console.error('Failed to load image from URL:', error);
      alert(`Không thể tải ảnh: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setAutoFillLoadingUrl(false);
    }
  };

  // Auto Fill: Remove reference image
  const handleAutoFillRemoveRefImage = () => {
    if (autoFillRefImagePreview && autoFillRefImagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(autoFillRefImagePreview);
    }
    setAutoFillRefImage(null);
    setAutoFillRefImagePreview(null);
  };

  // Auto Fill: Handle paste from clipboard (for screenshots via Print Screen + Ctrl+V)
  const handleAutoFillPaste = React.useCallback((e: ClipboardEvent) => {
    if (!showAutoFillModal || autoFillProcessing || autoFillRefImagePreview) return;

    const items = e.clipboardData?.items;
    if (!items) return;

    for (const item of items) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) {
          // Create a named file for better handling
          const namedFile = new File([file], `screenshot-${Date.now()}.png`, { type: file.type });
          handleAutoFillRefImageSelect(namedFile);
        }
        return;
      }
    }
  }, [showAutoFillModal, autoFillProcessing, autoFillRefImagePreview]);

  // Global paste listener for Auto Fill Modal
  React.useEffect(() => {
    if (showAutoFillModal) {
      document.addEventListener('paste', handleAutoFillPaste);
      return () => {
        document.removeEventListener('paste', handleAutoFillPaste);
      };
    }
  }, [showAutoFillModal, handleAutoFillPaste]);

  // Auto Fill: Close modal and cleanup
  const handleAutoFillClose = () => {
    if (autoFillProcessing) return;
    setShowAutoFillModal(false);
    // Don't clear inputs immediately so user can reopen and continue
  };

  // Auto Fill Handler - Generate content using Gemini 3 Pro
  const handleAutoFillGenerate = async () => {
    const hasIdea = autoFillIdea.trim().length > 0;
    const hasRefImage = autoFillRefImage !== null;

    // Require either an idea OR a reference image
    if (!hasIdea && !hasRefImage) {
      alert('Wprowadź opis pomysłu lub dodaj zdjęcie referencyjne');
      return;
    }

    setAutoFillProcessing(true);

    try {
      // Convert reference image to base64 if present
      let refImageBase64: string | undefined;
      let refImageMimeType: string | undefined;

      if (autoFillRefImage) {
        refImageBase64 = await fileToBase64(autoFillRefImage);
        refImageMimeType = autoFillRefImage.type;
      }

      // Pass language and product type to autoGenerateBannerContent
      const content = await autoGenerateBannerContent(autoFillIdea, heroLanguage, refImageBase64, refImageMimeType, autoFillProductType);

      // Auto-fill the form fields
      setHeroHeadline(content.headline);
      setHeroSubheadline(content.subheadline);
      setHeroCTA(content.cta);
      setHeroVisualKey(content.visualKey);
      setHeroBranding(content.branding);

      // Close modal and clear inputs
      setShowAutoFillModal(false);
      setAutoFillIdea('');
      setAutoFillProductType('');
      handleAutoFillRemoveRefImage();

      const langName = SUPPORTED_LANGUAGES.find(l => l.code === heroLanguage)?.name || heroLanguage;
      const sourceInfo = !hasIdea && hasRefImage
        ? ' (pomysł wyodrębniony z obrazu referencyjnego)'
        : (refImageBase64 ? ' (z analizą obrazu referencyjnego)' : '');
      alert(`Auto-fill zakończony! Treść wygenerowana w ${langName}.${sourceInfo}`);
    } catch (error) {
      console.error('Auto-fill failed:', error);
      alert(`Auto-fill nie powiódł się: ${error instanceof Error ? error.message : 'Nieznany błąd'}`);
    } finally {
      setAutoFillProcessing(false);
    }
  };

  // Remove image from auto retouch list
  const handleRemoveAutoRetouchImage = (indexToRemove: number) => {
    // Revoke object URL to free memory
    URL.revokeObjectURL(autoRetouchPreviews[indexToRemove]);

    // Remove from files, previews, and dimensions
    setAutoRetouchFiles(prev => prev.filter((_, i) => i !== indexToRemove));
    setAutoRetouchPreviews(prev => prev.filter((_, i) => i !== indexToRemove));
    setAutoRetouchDimensions(prev => prev.filter((_, i) => i !== indexToRemove));
    setAutoRefSelected(prev => prev.filter((_, i) => i !== indexToRemove));
    setAutoReferenceSelectionNote(null);
    setAutoOriginalR2Status(prev => prev.filter((_, i) => i !== indexToRemove));
    if (autoRetouchFiles.length <= 1) {
      setAutoRetouchSourceOrigin(null);
    }

    // Adjust master index if needed
    if (selectedMasterIndex >= indexToRemove) {
      if (selectedMasterIndex > 0) {
        setSelectedMasterIndex(prev => prev - 1);
      } else {
        setSelectedMasterIndex(0);
      }
    }
  };

  // Search product by ID and load images
  async function loadProductForAutoRetouch(
    productIdOverride?: string | number,
    options: ProductLoadOptions = {}
  ): Promise<ProductLoadResult> {
    const requestedProductId = String(productIdOverride ?? productSearchId).trim();
    if (!requestedProductId) {
      setProductSearchError('Please enter Product ID');
      return { success: false, targetType: null };
    }

    if (productIdOverride !== undefined) {
      setProductSearchId(requestedProductId);
    }
    setProductSearchLoading(true);
    setProductSearchError(null);

    try {
      const result = await loadProductImages(requestedProductId, (current, total, detail) => {
        console.log(`Loading: ${current}/${total} - ${detail}`);
      });

      // Clear existing files
      autoRetouchPreviews.forEach(url => URL.revokeObjectURL(url));

      // Set new files
      setAutoRetouchFiles(result.files);
      setAutoRetouchPreviews(result.previews);
      setAutoRetouchDimensions(result.dimensions);
      setAutoRetouchSourceOrigin('idosell');
      setAutoRefSelected(result.files.map(() => options.selectRefs === 'all')); // default: NONE — user clicks to add ref
      setAutoReferenceSelectionNote(null);
      setAutoOriginalR2Status(result.files.map(() => 'idle'));
      setSelectedMasterIndex(0);
      setLoadedProductInfo(result.productInfo);

      // Reset results
      setAutoPackshotResults([]);
      setAutoQuickModelResults([]);
      setAutoAllegroResult(null);
      setAutoAllegroSquareResult(null);
      setAutoAllegroSquareResultDimensions(null);
      setAuto3DDetailResult(null);
      setAutoRetouchProgress({ step: 'idle', current: 0, total: 0, detail: '' });

      let detectedTargetType: string | null = null;
      if (result.files[0]) {
        setAutoDetectLoading(true);
        try {
          detectedTargetType = await autoApplyDetectedProductType(result.files[0], result.productInfo.classificationContext);
        } catch (error) {
          console.error('[product-search/auto-detect] failed:', error);
        } finally {
          setAutoDetectLoading(false);
        }
      }

      return { success: true, targetType: detectedTargetType };
    } catch (error) {
      setProductSearchError(error instanceof Error ? error.message : 'Search failed');
      return { success: false, targetType: null };
    } finally {
      setProductSearchLoading(false);
    }
  }

  const handleProductSearch = async (): Promise<boolean> => {
    const result = await loadProductForAutoRetouch();
    return result.success;
  };

  // Helper: get product ID from loadedProductInfo, extract from filenames, or prompt user
  const getProductIdForUpload = (type: string): number | null => {
    if (loadedProductInfo?.id) return loadedProductInfo.id;

    // Try to extract from available image filenames
    const filenames: string[] = [];
    autoRetouchFiles.forEach(f => filenames.push(f.name));
    autoPackshotResults.forEach(r => filenames.push(r.filename || ''));
    autoQuickModelResults.forEach(r => filenames.push(r.original_filename || ''));
    if (quickUploadFile) filenames.push(quickUploadFile.name);

    for (const name of filenames) {
      if (!name) continue;
      const match = name.match(/(\d{5,7})/);
      if (match) {
        const extracted = parseInt(match[1], 10);
        if (extracted > 0) return extracted;
      }
    }

    const input = window.prompt(`Nhập Product ID để upload ${type}:`);
    if (!input || !input.trim()) return null;
    const id = parseInt(input.trim(), 10);
    if (isNaN(id) || id <= 0) {
      setUploadFeedback({ type, success: false, message: 'Product ID không hợp lệ' });
      return null;
    }
    return id;
  };

  // Upload ORIGINAL input images to Cloudflare R2 + record in media_assets table.
  // Per-file sequential to show real-time progress (badge on each thumbnail).
  const handleUploadOriginalsToR2 = async () => {
    if (autoRetouchFiles.length === 0) return;
    setAutoOriginalR2Loading(true);
    setUploadFeedback(null);
    let okCount = 0;
    let errCount = 0;
    const productIds = new Set<number>();
    try {
      // Init all to 'idle' (preserve done items if user re-clicks)
      const initStatus = autoRetouchFiles.map((_, i) => autoOriginalR2Status[i] === 'done' ? 'done' : 'idle' as const);
      setAutoOriginalR2Status(initStatus);

      for (let i = 0; i < autoRetouchFiles.length; i++) {
        if (initStatus[i] === 'done') { okCount++; continue; }
        // Mark uploading
        setAutoOriginalR2Status(prev => { const n = [...prev]; n[i] = 'uploading'; return n; });
        try {
          const fileProductId = extractStrictProductId(autoRetouchFiles[i].name) ?? loadedProductInfo?.id ?? null;
          if (fileProductId) productIds.add(fileProductId);
          const r = await uploadOneOriginalToR2(
            autoRetouchFiles[i],
            fileProductId,
            autoOriginalR2AssetRole,
            `Ảnh gốc ${i + 1}/${autoRetouchFiles.length} — uploaded from /auto${fileProductId ? ` — product_id=${fileProductId}` : ''}`
          );
          if (r.ok) {
            okCount++;
            setAutoOriginalR2Status(prev => { const n = [...prev]; n[i] = 'done'; return n; });
            console.log(`[upload-original] ${i + 1}/${autoRetouchFiles.length} OK → ${r.r2_url} (asset_id=${r.asset_id})`);
          } else {
            errCount++;
            setAutoOriginalR2Status(prev => { const n = [...prev]; n[i] = 'error'; return n; });
            console.error(`[upload-original] ${i + 1}/${autoRetouchFiles.length} FAIL: ${r.error}`);
          }
        } catch (e) {
          errCount++;
          setAutoOriginalR2Status(prev => { const n = [...prev]; n[i] = 'error'; return n; });
          console.error(`[upload-original] ${i + 1}/${autoRetouchFiles.length} EXCEPTION:`, e);
        }
      }
      setUploadFeedback({
        type: 'original-r2',
        success: errCount === 0 && okCount > 0,
        message: errCount === 0
          ? `✅ Saved ${okCount}/${autoRetouchFiles.length} ảnh gốc lên R2 + media_assets${productIds.size > 1 ? ` cho ${productIds.size} product_id khác nhau` : ''}.`
          : `⚠️ Saved ${okCount}/${autoRetouchFiles.length} ok, ${errCount} fail. Check console.`,
      });
      if (okCount > 0) new Audio('/audio/success3.mp3').play().catch(() => {});
    } finally {
      setAutoOriginalR2Loading(false);
    }
  };

  const qualityMetadataForResult = (result: {
    evaluation_log_id?: number;
    score?: number;
    score_recommendation?: 'keep' | 'regenerate';
    gemma_score?: number;
    gemma_recommendation?: 'keep' | 'regenerate';
  }): QualityMetadata => ({
    log_id: result.evaluation_log_id,
    score: result.score,
    recommendation: result.score_recommendation,
    gemma_score: result.gemma_score ?? result.score,
    gemma_recommendation: result.gemma_recommendation ?? result.score_recommendation,
  });

  const blockedQualityOutputs = (
    label: string,
    results: Array<{
      score?: number;
      score_recommendation?: 'keep' | 'regenerate';
      gemma_recommendation?: 'keep' | 'regenerate';
      score_reason?: string;
    }>
  ): string[] => results.flatMap((result, index) => {
    const recommendation = result.gemma_recommendation ?? result.score_recommendation;
    if (recommendation === 'keep') return [];
    return [`${label} #${index + 1}: ${recommendation || 'not evaluated'}${result.score !== undefined ? ` (${result.score}/10)` : ''}${result.score_reason ? ` — ${result.score_reason}` : ''}`];
  });

  const ensureQualityGateBeforeUpload = (parts: string[]): boolean => {
    if (parts.length === 0) return true;
    setUploadFeedback({
      type: 'quality-gate',
      success: false,
      message: `Quality gate chặn upload: ${parts.slice(0, 4).join(' · ')}${parts.length > 4 ? ` · +${parts.length - 4} ảnh nữa` : ''}`,
    });
    return false;
  };

  // REPLACE mode — destructive: delete old IdoSell images first, then upload new.
  const [replaceLoading, setReplaceLoading] = useState(false);
  const handleReplaceAll = async () => {
    const productId = getProductIdForUpload('packshot') || getProductIdForUpload('model') || getProductIdForUpload('allegro');
    if (!productId) {
      setUploadFeedback({ type: 'replace', success: false, message: 'Không tìm thấy product ID. Search by ID hoặc upload ảnh có 6-digit code.' });
      return;
    }
    if (!ensureQualityGateBeforeUpload([
      ...blockedQualityOutputs('packshot', autoPackshotResults),
      ...blockedQualityOutputs('model', autoQuickModelResults),
      ...blockedQualityOutputs('allegro', autoAllegroResult ? [autoAllegroResult] : []),
    ])) return;
    const groups: ReplaceGroup[] = [];
    if (autoPackshotResults.length > 0) groups.push({ typeId: 1, typeLabel: 'packshot', urls: autoPackshotResults.map(x => x.processed_url) });
    if (autoQuickModelResults.length > 0) groups.push({ typeId: 2, typeLabel: 'model', urls: autoQuickModelResults.map(x => x.image_url) });
    if (autoAllegroResult?.image_url) groups.push({ typeId: 4, typeLabel: 'allegro', urls: [autoAllegroResult.image_url] });
    if (groups.length === 0) {
      setUploadFeedback({ type: 'replace', success: false, message: 'Không có output nào để replace.' });
      return;
    }
    const totalNew = groups.reduce((s, g) => s + g.urls.length, 0);
    const types = groups.map(g => g.typeLabel).join('+');
    if (!window.confirm(`⚠️ XÓA TOÀN BỘ ảnh ${types} hiện có của product ${productId} trên IdoSell + upload ${totalNew} ảnh mới?\n\nHành động này KHÔNG hoàn tác được.`)) return;

    setReplaceLoading(true);
    setUploadFeedback({ type: 'replace', success: true, message: `🔄 Replacing — đang xóa ảnh cũ + upload ${totalNew} ảnh mới...` });
    try {
      const r = await replaceImagesOnIai(productId, groups, patchAllegroAfterUpload);
      if (r.success) {
        setUploadFeedback({
          type: 'replace',
          success: true,
          message: `✅ Đã xóa ${r.deleted_count} ảnh cũ + lưu ${r.r2_uploaded ?? r.queued_count} ảnh vào Cloudflare R2/media_assets + queue ${r.queued_count} ảnh mới cho product ${productId}. Job nền đang chạy upload SOAP — kiểm tra panel sau ~30-60s. Marketplace (Allegro/Shein/Temu) sẽ auto-sync.`,
        });
        new Audio('/audio/success3.mp3').play().catch(() => {});
      } else {
        setUploadFeedback({ type: 'replace', success: false, message: `❌ Replace failed: ${r.error || 'Unknown'}` });
      }
    } catch (e) {
      setUploadFeedback({ type: 'replace', success: false, message: `Replace exception: ${String(e)}` });
    } finally {
      setReplaceLoading(false);
    }
  };

  // Upload SELECTED source images (drag-and-dropped originals) directly to IdoSell as packshot.
  // Uses autoRefSelected[] from the source grid as the selection state.
  const [sourceUploadLoading, setSourceUploadLoading] = useState(false);
  const handleUploadSelectedSourcesToIdosell = async () => {
    const selectedFiles = autoRetouchFiles.filter((_, i) => autoRefSelected[i]);
    if (selectedFiles.length === 0) {
      setUploadFeedback({ type: 'source-idosell', success: false, message: autoUploadCopy.uploadSourceEmpty });
      return;
    }
    const productId = getProductIdForUpload('source');
    if (!productId) return;

    setSourceUploadLoading(true);
    setUploadFeedback({ type: 'source-idosell', success: true, message: `📤 Uploading ${selectedFiles.length} ảnh source lên IdoSell product ${productId}...` });
    try {
      const r = await uploadSourceFilesToIai(productId, selectedFiles, 1 /* PACKSHOT */, undefined, patchAllegroAfterUpload);
      if (r.success) {
        setUploadFeedback({
          type: 'source-idosell',
          success: true,
          message: `✅ Đã queue ${r.uploaded} ảnh source (packshot) cho product ${productId}. R2 saved ${r.r2_uploaded ?? 0}. SOAP job sẽ push lên panel sau ~30-60s. Marketplace auto-sync sau đó.`,
        });
        new Audio('/audio/success3.mp3').play().catch(() => {});
      } else {
        setUploadFeedback({ type: 'source-idosell', success: false, message: `❌ Upload thất bại: ${r.error || 'Unknown'}` });
      }
    } catch (e) {
      setUploadFeedback({ type: 'source-idosell', success: false, message: `Source upload exception: ${String(e)}` });
    } finally {
      setSourceUploadLoading(false);
    }
  };

  // Atomic ordered upload with real backend progress polling.
  // Gallery: [models..., packshots..., allegro], icons set in 1 SOAP call.
  // IdoSell-loaded source images already exist in the current gallery; backend preserves them once at the tail.
  const [pipelineState, setPipelineState] = useState<UploadPipelineState | null>(null);
  const [pipelineStartTs, setPipelineStartTs] = useState<number | null>(null);
  const [pipelineProductId, setPipelineProductId] = useState<number | null>(null);
  const [patchAllegroAfterUpload, setPatchAllegroAfterUpload] = useState<boolean>(false); // live Allegro mutation, opt-in per upload

  const handleUploadAllOrdered = async (options: UploadAllOrderedOptions = {}): Promise<boolean> => {
    const productId = getProductIdForUpload('all-ordered');
    if (!productId) return false;

    const modelBlobUrls: string[] = autoQuickModelResults.map(r => r.image_url).filter(Boolean);
    const packshotBlobUrls: string[] = autoPackshotResults.map(r => r.processed_url).filter(Boolean);
    const verticalBlobUrl = autoAllegroResult?.image_url ?? null;
    const squareBlobUrl = autoAllegroSquareResult?.image_url ?? null;
    const qualityBlocks = [
      ...blockedQualityOutputs('model', autoQuickModelResults),
      ...blockedQualityOutputs('packshot', autoPackshotResults),
      ...blockedQualityOutputs('allegro vertical', autoAllegroResult ? [autoAllegroResult] : []),
      ...blockedQualityOutputs('allegro square', autoAllegroSquareResult ? [autoAllegroSquareResult] : []),
    ];
    if (!ensureQualityGateBeforeUpload(qualityBlocks)) return false;
    let sourcePackshotFiles: File[] = [];
    if (packshotBlobUrls.length === 0 && autoRetouchSourceOrigin !== 'idosell') {
      const selected = autoRetouchFiles.filter((_, i) => autoRefSelected[i]);
      sourcePackshotFiles = selected;
    }

    if (modelBlobUrls.length === 0 && packshotBlobUrls.length === 0 && sourcePackshotFiles.length === 0 && !verticalBlobUrl) {
      setUploadFeedback({ type: 'all-ordered', success: false, message: autoUploadCopy.uploadAllOrderedEmpty });
      return false;
    }

    const progressId = (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
      ? crypto.randomUUID()
      : `mockup-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    setAllOrderedLoading(true);
    setPipelineStartTs(Date.now());
    setPipelineProductId(productId);
    setPipelineState({ phase: 'preparing', detail: `Converting ${modelBlobUrls.length + packshotBlobUrls.length} generated blobs → File`, progress: 0 });
    setUploadFeedback({ type: 'all-ordered', success: true, message: `📤 Pipeline khởi động cho product ${productId}...` });

    const abort = new AbortController();
    // Start poller in parallel — server writes progress to cache as it advances
    const pollerPromise = pollUploadProgress(progressId, (state) => {
      setPipelineState(state);
    }, abort.signal, 700);

    try {
      // Phase: preparing (FE)
      setPipelineState({ phase: 'uploading', detail: 'POSTing multipart to /api/mockup/upload-all-ordered', progress: 0.005 });

      const r = await uploadAllOrderedGalleryToIai({
        productId,
        modelBlobUrls,
        packshotBlobUrls,
        modelQualityMetadata: autoQuickModelResults.map(qualityMetadataForResult),
        packshotQualityMetadata: autoPackshotResults.map(qualityMetadataForResult),
        packshotSourceFiles: sourcePackshotFiles,
        allegroVerticalBlobUrl: verticalBlobUrl,
        allegroSquareBlobUrl: squareBlobUrl,
        allegroVerticalQualityMetadata: autoAllegroResult ? qualityMetadataForResult(autoAllegroResult) : null,
        allegroSquareQualityMetadata: autoAllegroSquareResult ? qualityMetadataForResult(autoAllegroSquareResult) : null,
        dropGeneratedOld: true,
        maxDimension: 1600,
        jpegQuality: 88,
        progressId,
        patchAllegro: patchAllegroAfterUpload,
      });

      abort.abort();
      try { await pollerPromise; } catch { /* aborted */ }

      if (r.success) {
        const panelUrl = `https://client4901.idosell.com/panel/product.php?idt=${productId}#images`;
        const ap = r.allegro_patch;
        const allegroSummary = ap
          ? (ap.success ? `Allegro: ${ap.updated}/${ap.total} offers patched` : `Allegro FAIL: ${ap.message ?? 'unknown'}`)
          : 'Allegro: skipped';
        setPipelineState({ phase: 'done', detail: `Done in ${r.elapsed_seconds ?? '?'}s — gallery ${r.final_gallery_count} ảnh, old kept ${r.old_gallery_count_kept}, soap dup ${r.soap_duplicates ?? 0} | ${allegroSummary}`, progress: 1 });
        setUploadFeedback({
          type: 'all-ordered',
          success: true,
          message: `✅ Gallery ${r.final_gallery_count} ảnh (mới ${(r.r2?.model_urls?.length ?? 0) + (r.r2?.packshot_urls?.length ?? 0) + (r.r2?.allegro_vertical_url ? 1 : 0)}, giữ ${r.old_gallery_count_kept} cũ). Icon list+group=${r.icons?.list_icon ? 'model[0]/fallback' : 'không set'}, auction=${r.icons?.auction_icon ? (r.r2?.allegro_square_url ? 'square' : 'allegro') : 'không set'}. SOAP dup: ${r.soap_duplicates ?? 0}. ${allegroSummary}. Elapsed ${r.elapsed_seconds}s. Verify: ${panelUrl} — ${r.marketplace_sync_note ?? ''}`,
        });
        if (!options.suppressSound) {
          new Audio('/audio/success3.mp3').play().catch(() => {});
        }
        return true;
      } else {
        setPipelineState(prev => ({
          phase: 'error',
          detail: r.error || r.message || 'Unknown failure',
          progress: prev?.progress ?? 0,
          soap_errors: (r as any).soap_errors,
          r2_errors: (r as any).r2_errors,
        }));
        setUploadFeedback({ type: 'all-ordered', success: false, message: `❌ Upload all-ordered thất bại: ${r.error || r.message || 'Unknown'}` });
        return false;
      }
    } catch (e) {
      abort.abort();
      setPipelineState({ phase: 'error', detail: `Exception: ${String(e)}`, progress: 0, exception: String(e) });
      setUploadFeedback({ type: 'all-ordered', success: false, message: `Exception: ${String(e)}` });
      return false;
    } finally {
      setAllOrderedLoading(false);
    }
  };

  loadProductForAutoRetouchRef.current = loadProductForAutoRetouch;
  handleAutoRetouchProcessRef.current = handleAutoRetouchProcess;
  handleUploadAllOrderedRef.current = handleUploadAllOrdered;

  const waitForFullAutoState = async (
    predicate: (state: typeof fullAutoSnapshotRef.current) => boolean,
    timeoutMs: number,
    intervalMs = 150
  ): Promise<boolean> => {
    const startedAt = Date.now();
    while (Date.now() - startedAt < timeoutMs) {
      if (predicate(fullAutoSnapshotRef.current)) return true;
      await sleep(intervalMs);
    }
    return predicate(fullAutoSnapshotRef.current);
  };

  const handleStopFullAutoBatch = () => {
    fullAutoBatchStopRequestedRef.current = true;
    setFullAutoBatchStatus('Stop requested. Current product will finish, then batch will pause.');
  };

  const handleRunFullAutoBatch = async (options: FullAutoBatchOptions = {}) => {
    if (fullAutoBatchBusyRef.current || fullAutoBatchRunning) return;

    const inputIds = batchInputIds;
    let workingQueue: BatchQueueState | null = null;
    const hasRunnableActiveQueue = batchQueue.items.length > 0 && batchQueue.currentIndex >= 0 && remainingCount(batchQueue) > 0;
    if (!options.forceInputQueue && hasRunnableActiveQueue) {
      workingQueue = batchQueue;
    } else if (inputIds.length > 0) {
      if (hasRunnableActiveQueue && !window.confirm(`Đang có ${remainingCount(batchQueue)} product chưa xong trong queue hiện tại. Full Auto từ text mới sẽ bỏ queue cũ. Chạy batch mới?`)) {
        return;
      }
      workingQueue = beginBatch(buildBatch(inputIds, batchInputText));
      setBatchLastDetected(null);
    }

    if (!workingQueue || workingQueue.items.length === 0 || workingQueue.currentIndex < 0) {
      alert('Paste product ID vào Batch Queue hoặc bắt đầu một batch trước.');
      return;
    }

    const productCount = remainingCount(workingQueue);
    const ok = window.confirm(
      `Full Auto sẽ chạy ${productCount} product còn lại:\n\n` +
      `1. Load ảnh từ IdoSell\n` +
      `2. Auto-detect + apply default flow\n` +
      `3. Tự chọn tất cả ảnh ref\n` +
      `4. Generate ảnh\n` +
      `5. Upload All Ordered lên IdoSell\n\n` +
      `Chạy tiếp?`
    );
    if (!ok) return;

    fullAutoBatchBusyRef.current = true;
    fullAutoBatchStopRequestedRef.current = false;
    setFullAutoBatchRunning(true);
    setFullAutoBatchPhase('loading');
    setFullAutoBatchError(null);
    setFullAutoBatchStatus('Preparing full-auto batch...');
    setBatchAutoDetect(true);
    setBatchPanelOpen(false);
    setBatchQueue(workingQueue);

    try {
      while (true) {
        const current = getCurrentItem(workingQueue);
        if (!current) break;

        const positionLabel = `${workingQueue.currentIndex + 1}/${workingQueue.items.length}`;
        setFullAutoBatchPhase('loading');
        setFullAutoBatchStatus(`[${positionLabel}] Loading product ${current.productId} and selecting refs...`);
        const loaded = await (loadProductForAutoRetouchRef.current ?? loadProductForAutoRetouch)(current.productId, { selectRefs: 'none' });
        if (!loaded.success) {
          throw new Error(`Không load được product ${current.productId}`);
        }

        const productReady = await waitForFullAutoState(
          state => state.loadedProductInfo?.id === current.productId && state.autoRetouchFiles.length > 0,
          60_000
        );
        if (!productReady) {
          throw new Error(`Product ${current.productId} load xong nhưng UI state chưa sẵn sàng.`);
        }

        if (!loaded.targetType) {
          throw new Error(`Không xác định được product type cho product ${current.productId}; dừng để tránh dùng nhầm flow của product trước.`);
        }
        const typeReady = await waitForFullAutoState(
          state => state.loadedProductInfo?.id === current.productId && state.autoProductType === loaded.targetType,
          5_000,
          100
        );
        if (!typeReady) {
          throw new Error(`Auto-detect ra ${loaded.targetType} nhưng UI chưa apply type cho product ${current.productId}.`);
        }

        setFullAutoBatchStatus(`[${positionLabel}] AI selecting 2 best reference images for product ${current.productId}...`);
        const selectedReferenceIndexes = await handleAiSelectReferences(fullAutoSnapshotRef.current.autoRetouchFiles, {
          productType: loaded.targetType,
          productId: current.productId,
          productName: fullAutoSnapshotRef.current.loadedProductInfo?.name,
          silent: true,
        });
        if (selectedReferenceIndexes.length === 0) {
          throw new Error(`Không chọn được reference image cho product ${current.productId}`);
        }

        if (fullAutoSnapshotRef.current.autoProductType === 'bag' || fullAutoSnapshotRef.current.autoProductType === 'belt') {
          setFullAutoBatchStatus(`[${positionLabel}] Waiting for ${fullAutoSnapshotRef.current.autoProductType} default model profile...`);
          await sleep(500);
        }
        const modelProfileReady = await waitForFullAutoState(
          state => (state.autoProductType !== 'bag' && state.autoProductType !== 'belt') || !state.mockupModelProfilesLoading,
          30_000
        );
        if (!modelProfileReady) {
          throw new Error(`Model profile cho ${fullAutoSnapshotRef.current.autoProductType} chưa load xong sau 30s ở product ${current.productId}.`);
        }

        setFullAutoBatchPhase('generating');
        setFullAutoBatchStatus(`[${positionLabel}] Generating images for product ${current.productId}...`);
        const generated = await (handleAutoRetouchProcessRef.current ?? handleAutoRetouchProcess)({
          skipConfirm: true,
          suppressSuccessAlert: true,
          referenceIndexes: selectedReferenceIndexes,
        });
        if (!generated) {
          throw new Error(`Generate thất bại cho product ${current.productId}`);
        }

        const outputsReady = await waitForFullAutoState(
          state =>
            state.loadedProductInfo?.id === current.productId &&
            (
              state.autoPackshotResults.length > 0 ||
              state.autoQuickModelResults.length > 0 ||
              !!state.autoAllegroResult?.image_url ||
              !!state.autoAllegroSquareResult?.image_url
            ),
          10_000,
          100
        );
        if (!outputsReady) {
          throw new Error(`Generate xong nhưng không thấy output để upload cho product ${current.productId}`);
        }

        setFullAutoBatchPhase('uploading');
        setFullAutoBatchStatus(`[${positionLabel}] Uploading ordered gallery for product ${current.productId}...`);
        const uploaded = await (handleUploadAllOrderedRef.current ?? handleUploadAllOrdered)({ suppressSound: true });
        if (!uploaded) {
          throw new Error(`Upload All Ordered thất bại cho product ${current.productId}`);
        }

        setFullAutoBatchPhase('advancing');
        workingQueue = advanceBatch(workingQueue, 'done');
        setBatchQueue(workingQueue);

        if (fullAutoBatchStopRequestedRef.current) {
          setFullAutoBatchStatus(`Paused after product ${current.productId}.`);
          break;
        }
        if (isBatchFinished(workingQueue) || workingQueue.currentIndex < 0) {
          break;
        }
        await sleep(400);
      }

      const finished = isBatchFinished(workingQueue) || workingQueue.currentIndex < 0;
      const doneCount = workingQueue.items.filter(item => item.status === 'done').length;
      const skippedCount = workingQueue.items.filter(item => item.status === 'skipped').length;
      const failedCount = workingQueue.items.filter(item => item.status === 'failed').length;
      setFullAutoBatchPhase(finished ? 'done' : 'idle');
      setFullAutoBatchStatus(
        finished
          ? `Full auto completed: ${doneCount}/${workingQueue.items.length} product done, ${skippedCount} skipped, ${failedCount} failed.`
          : 'Full auto paused. Press Full Auto again to continue from current queue.'
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('[full-auto-batch] failed:', error);
      setFullAutoBatchPhase('error');
      setFullAutoBatchError(message);
      setFullAutoBatchStatus(`Stopped: ${message}`);
      if (workingQueue?.currentIndex >= 0) {
        workingQueue = advanceBatch(workingQueue, 'failed');
        setBatchQueue(workingQueue);
      }
    } finally {
      fullAutoBatchBusyRef.current = false;
      fullAutoBatchStopRequestedRef.current = false;
      setFullAutoBatchRunning(false);
    }
  };

  // Master upload — push ALL generated outputs to IdoSell in 1 click.
  // IdoSell is source of truth → Allegro/Shein/Temu/etc auto-sync downstream from IAI.
  const handleUploadSingleModel = async (result: any) => {
    const sharedProductId = getProductIdForUpload('any');
    if (!sharedProductId) {
      alert('❌ Không tìm thấy product ID.');
      return;
    }
    if (!ensureQualityGateBeforeUpload(blockedQualityOutputs('model', [result]))) return;

    setIndividualModelUploadLoading(prev => ({ ...prev, [result.id]: true }));
    try {
      // Single image upload: IdoSell Model Slot (2) + R2 + Allegro Patch
      const r = await uploadModelToIai(sharedProductId, [result.image_url], undefined, true, [qualityMetadataForResult(result)]);
      
      if (r.success) {
        setUploadedPreviews(p => [
          ...p,
          { type: 'Model (Single)', imageUrl: r.items?.[0]?.r2_url || result.image_url, productId: sharedProductId },
        ].slice(-20));
        alert('✅ Upload ảnh model thành công up lên IdoSell và R2. Allegro primary image đã được cập nhật.');
      } else {
        alert('❌ Upload thất bại: ' + (r.error || r.message));
      }
    } catch (err) {
      console.error('Upload error:', err);
      alert('❌ Có lỗi xảy ra trong quá trình upload.');
    } finally {
      setIndividualModelUploadLoading(prev => ({ ...prev, [result.id]: false }));
    }
  };

  const handleUploadAll = async () => {
    setAllUploadLoading(true);
    setUploadFeedback(null);
    const results: string[] = [];
    let anySuccess = false;
    let anyError = false;
    try {
      // Run sequentially to keep clear progress feedback + avoid SOAP rate limits.
      // NOTE: r.success means "queued for background SOAP upload", NOT "uploaded to IAI yet".
      // Actual SOAP push happens in UploadMockupImageToIaiJob (~30-60s).
      const sharedProductId = getProductIdForUpload('any');
      if (!sharedProductId) {
        setUploadFeedback({ type: 'all', success: false, message: '❌ Không tìm thấy product ID. Search by ID hoặc upload file có 6-digit code trong tên.' });
        return;
      }
      if (!ensureQualityGateBeforeUpload([
        ...blockedQualityOutputs('packshot', autoPackshotResults),
        ...blockedQualityOutputs('model', autoQuickModelResults),
        ...blockedQualityOutputs('allegro', autoAllegroResult ? [autoAllegroResult] : []),
      ])) return;

      if (autoPackshotResults.length > 0) {
        setUploadFeedback({ type: 'all', success: true, message: `[1/3] Queueing ${autoPackshotResults.length} packshots...` });
        const r = await uploadPackshotToIai(sharedProductId, autoPackshotResults.map(x => x.processed_url), undefined, false, autoPackshotResults.map(qualityMetadataForResult));
        results.push(r.success ? `📦 Packshot: R2 ${r.r2_uploaded ?? r.uploaded}, queued ${r.uploaded}` : `❌ Packshot: ${r.error}`);
        if (r.success) {
          anySuccess = true;
          autoPackshotResults.forEach(x => setUploadedPreviews(p => [...p, { type: 'Packshot', imageUrl: x.processed_url, productId: sharedProductId }].slice(-20)));
        } else anyError = true;
      }
      if (autoQuickModelResults.length > 0) {
        setUploadFeedback({ type: 'all', success: true, message: `[2/3] Queueing ${autoQuickModelResults.length} model pictures...` });
        const r = await uploadModelToIai(sharedProductId, autoQuickModelResults.map(x => x.image_url), undefined, false, autoQuickModelResults.map(qualityMetadataForResult));
        results.push(r.success ? `📦 Model: R2 ${r.r2_uploaded ?? r.uploaded}, queued ${r.uploaded}` : `❌ Model: ${r.error}`);
        if (r.success) {
          anySuccess = true;
          autoQuickModelResults.forEach(x => setUploadedPreviews(p => [...p, { type: 'Model', imageUrl: x.image_url, productId: sharedProductId }].slice(-20)));
        } else anyError = true;
      }
      if (autoAllegroResult?.image_url) {
        setUploadFeedback({ type: 'all', success: true, message: `[3/3] Queueing Allegro composite...` });
        // Patch Allegro offers on this final call (auction type = correct image slot for Allegro)
        const r = await uploadAllegroToIai(sharedProductId, autoAllegroResult.image_url, undefined, allegroRemoveBackground, patchAllegroAfterUpload, qualityMetadataForResult(autoAllegroResult));
        results.push(r.success ? `📦 Allegro: R2 ${r.r2_uploaded ?? r.uploaded}, queued ${r.uploaded}` : `❌ Allegro: ${r.error}`);
        if (r.success) {
          anySuccess = true;
          setUploadedPreviews(p => [...p, { type: 'Allegro', imageUrl: autoAllegroResult.image_url, productId: sharedProductId }].slice(-20));
        } else anyError = true;
      }
      if (results.length === 0) {
        setUploadFeedback({ type: 'all', success: false, message: 'Không có output nào để upload. Hãy generate trước.' });
        return;
      }
      setUploadFeedback({
        type: 'all',
        success: anySuccess && !anyError,
        message: results.join(' · ') + ` — Đã lưu Cloudflare R2/media_assets và queue IAI. SOAP push chạy nền ~30-60s. Verify panel: client4901.idosell.com/panel/product.php?idt=${sharedProductId}`,
      });
      // No success sound here — actual upload completes async in background
    } catch (error) {
      setUploadFeedback({ type: 'all', success: false, message: `Master upload error: ${String(error)}` });
    } finally {
      setAllUploadLoading(false);
    }
  };

  // Upload Model images only to IdoSell
  const handleUploadModel = async () => {
    const productId = getProductIdForUpload('model');
    if (!productId) return;
    if (autoQuickModelResults.length === 0) {
      setUploadFeedback({ type: 'model', success: false, message: 'No model images to upload' });
      return;
    }
    if (!ensureQualityGateBeforeUpload(blockedQualityOutputs('model', autoQuickModelResults))) return;

    setModelUploadLoading(true);
    setUploadFeedback(null);

    try {
      const imageUrls = autoQuickModelResults.map(r => r.image_url);
      const result = await uploadModelToIai(productId, imageUrls, undefined, false, autoQuickModelResults.map(qualityMetadataForResult));
      const msg = result.success ? `Queued ${result.uploaded} model image(s) for product ${productId}; R2 saved ${result.r2_uploaded ?? 0}.` : `Queue failed: ${result.error || 'Unknown error'}`;
      setUploadFeedback({ type: 'model', success: result.success, message: msg });
      if (result.success) {
        imageUrls.forEach(url => setUploadedPreviews(p => [...p, { type: 'Model', imageUrl: url, productId }].slice(-20)));
        new Audio('/audio/success3.mp3').play().catch(() => {});
      }
    } catch (error) {
      setUploadFeedback({ type: 'model', success: false, message: `Model upload error: ${String(error)}` });
    } finally {
      setModelUploadLoading(false);
    }
  };

  // Upload Packshot images only to IdoSell
  const handleUploadPackshot = async () => {
    const productId = getProductIdForUpload('packshot');
    if (!productId) return;
    if (autoPackshotResults.length === 0) {
      setUploadFeedback({ type: 'packshot', success: false, message: 'No packshot images to upload' });
      return;
    }
    if (!ensureQualityGateBeforeUpload(blockedQualityOutputs('packshot', autoPackshotResults))) return;

    setPackshotUploadLoading(true);
    setUploadFeedback(null);

    try {
      const imageUrls = autoPackshotResults.map(r => r.processed_url);
      const result = await uploadPackshotToIai(productId, imageUrls, undefined, false, autoPackshotResults.map(qualityMetadataForResult));
      const msg = result.success ? `Queued ${result.uploaded} packshot image(s) for product ${productId}; R2 saved ${result.r2_uploaded ?? 0}.` : `Queue failed: ${result.error || 'Unknown error'}`;
      setUploadFeedback({ type: 'packshot', success: result.success, message: msg });
      if (result.success) {
        imageUrls.forEach(url => setUploadedPreviews(p => [...p, { type: 'Packshot', imageUrl: url, productId }].slice(-20)));
        new Audio('/audio/success3.mp3').play().catch(() => {});
      }
    } catch (error) {
      setUploadFeedback({ type: 'packshot', success: false, message: `Packshot upload error: ${String(error)}` });
    } finally {
      setPackshotUploadLoading(false);
    }
  };

  // Upload Allegro image only to IdoSell
  const handleUploadAllegro = async () => {
    const productId = getProductIdForUpload('allegro');
    if (!productId) return;
    if (!autoAllegroResult) {
      setUploadFeedback({ type: 'allegro', success: false, message: 'No allegro image to upload' });
      return;
    }
    if (!ensureQualityGateBeforeUpload(blockedQualityOutputs('allegro', [autoAllegroResult]))) return;

    setAllegroUploadLoading(true);
    setUploadFeedback(null);

    try {
      const result = await uploadAllegroToIai(productId, autoAllegroResult.image_url, undefined, allegroRemoveBackground, false, qualityMetadataForResult(autoAllegroResult));
      const msg = result.success ? `Queued Allegro image for product ${productId}; R2 saved ${result.r2_uploaded ?? 0}.` : `Queue failed: ${result.error || 'Unknown error'}`;
      setUploadFeedback({ type: 'allegro', success: result.success, message: msg });
      if (result.success) {
        setUploadedPreviews(p => [...p, { type: 'Allegro', imageUrl: autoAllegroResult.image_url, productId }].slice(-20));
        new Audio('/audio/success3.mp3').play().catch(() => {});
      }
    } catch (error) {
      setUploadFeedback({ type: 'allegro', success: false, message: `Allegro upload error: ${String(error)}` });
    } finally {
      setAllegroUploadLoading(false);
    }
  };

  // Upload Allegro generated image to Cloudflare R2 + media_assets only.
  const handleUploadAllegroToR2 = async () => {
    const productId = getProductIdForUpload('allegro-r2');
    if (!productId) return;
    if (!autoAllegroResult?.image_url) {
      setUploadFeedback({ type: 'allegro-r2', success: false, message: 'No allegro image to upload to R2' });
      return;
    }
    if (!ensureQualityGateBeforeUpload(blockedQualityOutputs('allegro', [autoAllegroResult]))) return;

    setAllegroR2UploadLoading(true);
    setUploadFeedback(null);

    try {
      const response = await fetch(autoAllegroResult.image_url);
      if (!response.ok) {
        throw new Error(`Failed to read generated image: HTTP ${response.status}`);
      }
      const blob = await response.blob();
      const extension = blob.type.includes('png') ? 'png' : blob.type.includes('webp') ? 'webp' : 'jpg';
      const file = new File([blob], `${productId}_allegro.${extension}`, { type: blob.type || 'image/png' });
      const result = await uploadOneOriginalToR2(
        file,
        productId,
        'auction',
        `Allegro composite generated from /google-mockup/auto${autoAllegroResult.prompt ? `\n\nPrompt:\n${autoAllegroResult.prompt}` : ''}`,
        'generated'
      );

      if (result.ok) {
        setUploadFeedback({
          type: 'allegro-r2',
          success: true,
          message: `✅ Allegro uploaded to Cloudflare R2 + media_assets (asset_id=${result.asset_id}). ${result.r2_url}`,
        });
        setUploadedPreviews(p => [...p, { type: 'Allegro R2', imageUrl: result.r2_url || autoAllegroResult.image_url, productId }].slice(-20));
        new Audio('/audio/success3.mp3').play().catch(() => {});
      } else {
        setUploadFeedback({ type: 'allegro-r2', success: false, message: `R2 upload failed: ${result.error || 'Unknown error'}` });
      }
    } catch (error) {
      setUploadFeedback({ type: 'allegro-r2', success: false, message: `Allegro R2 upload error: ${String(error)}` });
    } finally {
      setAllegroR2UploadLoading(false);
    }
  };

  // Open confirm dialog: list current ACTIVE Allegro offers + preview main image
  const handleOpenReplaceAllegroDialog = async () => {
    const productId = getProductIdForUpload('allegro');
    if (!productId) return;
    if (!autoAllegroResult?.image_url) {
      setUploadFeedback({ type: 'allegro', success: false, message: 'No allegro image generated' });
      return;
    }
    if (!ensureQualityGateBeforeUpload(blockedQualityOutputs('allegro', [autoAllegroResult]))) return;
    setAllegroReplaceLoading(true);
    setUploadFeedback(null);
    try {
      const res = await listAllegroOffersForProduct(productId);
      if (!res.success) {
        setUploadFeedback({ type: 'allegro', success: false, message: res.message || 'Failed to list offers' });
        return;
      }
      if (res.count === 0) {
        setUploadFeedback({ type: 'allegro', success: false, message: `Product ${productId} chưa có offer ACTIVE trên Allegro.` });
        return;
      }
      setAllegroReplaceDialog({ productId, offers: res.offers });
    } catch (err) {
      setUploadFeedback({ type: 'allegro', success: false, message: `List offers error: ${String(err)}` });
    } finally {
      setAllegroReplaceLoading(false);
    }
  };

  // Confirm: actually push the generated allegro image to all live offers
  const handleConfirmReplaceAllegro = async () => {
    if (!allegroReplaceDialog || !autoAllegroResult?.image_url) return;
    const { productId } = allegroReplaceDialog;
    setAllegroReplaceLoading(true);
    try {
      const res = await replaceAllegroMainImage(productId, autoAllegroResult.image_url);
      if (res.success) {
        const msg = `✅ Allegro: updated ${res.updated}/${res.total} offer(s). CDN: ${res.allegro_cdn_url ?? '?'}`;
        setUploadFeedback({ type: 'allegro', success: true, message: msg });
        setUploadedPreviews(p => [...p, { type: 'Allegro LIVE', imageUrl: autoAllegroResult.image_url, productId }].slice(-20));
        new Audio('/audio/success3.mp3').play().catch(() => {});
        setAllegroReplaceDialog(null);
      } else {
        setUploadFeedback({ type: 'allegro', success: false, message: `Replace failed: ${res.message || 'Unknown error'}` });
      }
    } catch (err) {
      setUploadFeedback({ type: 'allegro', success: false, message: `Replace error: ${String(err)}` });
    } finally {
      setAllegroReplaceLoading(false);
    }
  };

  // Upload one packshot as Group image (type 5)
  const handleUploadGroup = async (imageUrl: string) => {
    const productId = getProductIdForUpload('group');
    if (!productId) return;

    setGroupUploadLoading(true);
    setUploadFeedback(null);

    try {
      const result = await uploadGroupToIai(productId, imageUrl);
      const msg = result.success ? `Queued group image for product ${productId}; R2 saved ${result.r2_uploaded ?? 0}.` : `Queue failed: ${result.error || 'Unknown error'}`;
      setUploadFeedback({ type: 'group', success: result.success, message: msg });
      if (result.success) {
        setUploadedPreviews(p => [...p, { type: 'Group', imageUrl, productId }].slice(-20));
        new Audio('/audio/success3.mp3').play().catch(() => {});
      }
    } catch (error) {
      setUploadFeedback({ type: 'group', success: false, message: `Group upload error: ${String(error)}` });
    } finally {
      setGroupUploadLoading(false);
    }
  };

  // Upload one packshot as Icon (type 6)
  const handleUploadIcon = async (imageUrl: string, index: number) => {
    const productId = getProductIdForUpload('icon');
    if (!productId) return;

    setIconUploadLoading(index);
    setUploadFeedback(null);

    try {
      const result = await uploadIconToIai(productId, imageUrl);
      const msg = result.success ? `Queued icon image for product ${productId}; R2 saved ${result.r2_uploaded ?? 0}.` : `Queue failed: ${result.error || 'Unknown error'}`;
      setUploadFeedback({ type: 'icon', success: result.success, message: msg });
      if (result.success) {
        setUploadedPreviews(p => [...p, { type: 'Icon', imageUrl, productId }].slice(-20));
        new Audio('/audio/success3.mp3').play().catch(() => {});
      }
    } catch (error) {
      setUploadFeedback({ type: 'icon', success: false, message: `Icon upload error: ${String(error)}` });
    } finally {
      setIconUploadLoading(null);
    }
  };

  // Open Edit Prompt Modal
  const handleOpenAutoPromptEdit = (type: 'quick-model' | 'allegro', index?: number) => {
    if (type === 'quick-model' && index !== undefined) {
      const result = autoQuickModelResults[index];
      setAutoEditingPrompt({
        type: 'quick-model',
        index,
        prompt: result.prompt.prompt,
        imageUrl: result.image_url,
      });
    } else if (type === 'allegro' && autoAllegroResult) {
      setAutoEditingPrompt({
        type: 'allegro',
        prompt: autoAllegroResult.prompt,
        imageUrl: autoAllegroResult.image_url,
      });
    }
  };

  const handleDeleteAutoPackshotResult = (id: string) => {
    setAutoPackshotResults(prev => {
      const deleteIndex = prev.findIndex(result => result.id === id);
      const next = prev.filter(result => result.id !== id);
      if (deleteIndex >= 0 && selectedMasterIndex >= next.length) {
        setSelectedMasterIndex(Math.max(0, next.length - 1));
      }
      return next;
    });
    setUploadFeedback({ type: 'all', success: true, message: 'Đã xóa packshot khỏi danh sách output. Ảnh này sẽ không được upload.' });
  };

  const handleDeleteAutoModelResult = (id: string) => {
    setAutoQuickModelResults(prev => {
      const deleteIndex = prev.findIndex(result => result.id === id);
      const next = prev.filter(result => result.id !== id);
      if (deleteIndex >= 0 && autoEditingPrompt?.type === 'quick-model' && autoEditingPrompt.index === deleteIndex) {
        setAutoEditingPrompt(null);
      }
      return next;
    });
    setUploadFeedback({ type: 'all', success: true, message: 'Đã xóa model picture khỏi danh sách output. Ảnh này sẽ không được upload.' });
  };

  const handleDeleteAutoAllegroResult = () => {
    setAutoAllegroResult(null);
    if (autoEditingPrompt?.type === 'allegro') setAutoEditingPrompt(null);
    setUploadFeedback({ type: 'all', success: true, message: 'Đã xóa Allegro Composite khỏi danh sách output. Ảnh này sẽ không được upload.' });
  };

  const handleDeleteAutoAllegroSquareResult = () => {
    setAutoAllegroSquareResult(null);
    setAutoAllegroSquareResultDimensions(null);
    setUploadFeedback({ type: 'all', success: true, message: 'Đã xóa Allegro Auction Icon khỏi danh sách output. Ảnh này sẽ không được upload.' });
  };

  const handleDeleteAuto3DDetailResult = () => {
    setAuto3DDetailResult(null);
    setUploadFeedback({ type: 'all', success: true, message: 'Đã xóa ảnh 3D Detail khỏi danh sách output. Ảnh này sẽ không được upload.' });
  };

  // Regenerate with Edited Prompt
  const handleAutoRegenerateWithPrompt = async () => {
    if (!autoEditingPrompt) {
      console.warn('[Regenerate] no editing prompt — abort');
      return;
    }

    setAutoRegenerating(true);

    try {
      // Reference file: prefer processed packshot, fall back to original upload when packshot disabled
      let masterFile: File;
      if (autoPackshotResults.length > 0 && autoPackshotResults[selectedMasterIndex]) {
        const masterPackshot = autoPackshotResults[selectedMasterIndex];
        masterFile = await urlToFile(masterPackshot.processed_url, masterPackshot.filename);
      } else if (autoRetouchFiles[selectedMasterIndex]) {
        masterFile = autoRetouchFiles[selectedMasterIndex];
      } else {
        throw new Error('Không tìm thấy ảnh gốc để regenerate (autoPackshotResults và autoRetouchFiles đều rỗng).');
      }

      if (autoEditingPrompt.type === 'quick-model' && autoEditingPrompt.index !== undefined) {
        // Regenerate single model image
        const rawImageUrl = await generateModelPicture(autoEditingPrompt.prompt, masterFile);
        const ev = await evaluateImage(rawImageUrl, Number(masterProductId), 'model', {
          productCategory: autoProductType,
          promptUsed: autoEditingPrompt.prompt,
          modelProfileId: selectedMockupModelProfile?.id ?? null,
          modelReferenceId: activeModelReferenceId,
          modelCropPolicy: selectedMockupModelProfile?.crop_policy ?? null,
          productTypeHint: autoProductType,
        });

        // Keep original quality - no compression!
        // Update result
        setAutoQuickModelResults(prev => prev.map((r, i) =>
          i === autoEditingPrompt.index
            ? {
                ...r,
                image_url: rawImageUrl, // Keep original - no compression!
                prompt: { ...r.prompt, prompt: autoEditingPrompt.prompt },
                score: ev.score,
                score_reason: ev.reason_vi,
                score_recommendation: ev.recommendation,
                evaluation_log_id: ev.log_id,
                gemma_score: ev.gemma_score ?? ev.score,
                gemma_recommendation: ev.gemma_recommendation ?? ev.recommendation,
              }
            : r
        ));

      } else if (autoEditingPrompt.type === 'allegro') {
        // Regenerate allegro with edited prompt
        // Use generateModelPicture directly with the edited prompt
        const rawImageUrl = await generateModelPicture(
          autoEditingPrompt.prompt + '\n\nCRITICAL: Generate a SQUARE image (1:1 aspect ratio). Image dimensions must be equal width and height.',
          masterFile
        );
        const ev = await evaluateImage(rawImageUrl, Number(masterProductId), 'allegro', {
          productCategory: autoProductType,
          promptUsed: autoEditingPrompt.prompt,
          modelProfileId: selectedMockupModelProfile?.id ?? null,
          modelReferenceId: activeModelReferenceId,
          modelCropPolicy: selectedMockupModelProfile?.crop_policy ?? null,
          productTypeHint: autoProductType,
        });

        // Keep original quality - no compression!
        setAutoAllegroResult({
          prompt: autoEditingPrompt.prompt,
          image_url: rawImageUrl, // Keep original - no compression!
          score: ev.score,
          score_reason: ev.reason_vi,
          score_recommendation: ev.recommendation,
          evaluation_log_id: ev.log_id,
          gemma_score: ev.gemma_score ?? ev.score,
          gemma_recommendation: ev.gemma_recommendation ?? ev.recommendation,
        });
      }

      setAutoEditingPrompt(null);
      alert('Regeneration complete!');

    } catch (error) {
      console.error('Regeneration failed:', error);
      alert('Regeneration failed: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setAutoRegenerating(false);
    }
  };

  if (showIntro) {
    return <IntroSequence onComplete={() => setShowIntro(false)} />;
  }

  const isAutoRetouchView = view === 'auto-retouch';

  return (
    <div className="min-h-screen bg-black text-zinc-100 font-sans flex overflow-hidden relative">
      
      {/* API Key Dialog */}
      {showApiKeyDialog && (
        <ApiKeyDialog onContinue={handleApiKeyDialogContinue} />
      )}

      {/* Sidebar Navigation (Desktop) - Hidden in auto mode */}
      {mode !== 'auto' && (
      <aside className="w-64 border-r border-zinc-800 bg-zinc-950/50 hidden md:flex flex-col">
        <div className="h-16 border-b border-zinc-800 flex items-center px-6">
          <Package className="text-indigo-500 mr-2" />
          <span className="font-bold text-lg tracking-tight">ZIRA IMAGE</span>
        </div>

        <div className="p-4 space-y-2 flex-1">
          <NavButton 
            icon={<Layout size={18} />} 
            label="Dashboard" 
            active={view === 'dashboard'} 
            onClick={() => setView('dashboard')} 
          />
          <NavButton 
            icon={<Box size={18} />} 
            label="Assets" 
            active={view === 'assets'} 
            number={1}
            onClick={() => setView('assets')} 
          />
          <NavButton 
            icon={<Wand2 size={18} />} 
            label="Studio" 
            active={view === 'studio'} 
            number={2}
            onClick={() => setView('studio')} 
          />
          <NavButton
            icon={<ImageIcon size={18} />}
            label="Gallery"
            active={view === 'gallery'}
            number={3}
            onClick={() => setView('gallery')}
          />
          <NavButton
            icon={<SprayCan size={18} />}
            label="Retouch"
            active={view === 'retouch'}
            onClick={() => setView('retouch')}
          />
          <NavButton
            icon={<Zap size={18} />}
            label="Auto"
            active={view === 'auto-retouch'}
            onClick={() => setView('auto-retouch')}
          />
        </div>

        <div className="p-4 border-t border-zinc-800">
          <div className="p-4 rounded-lg bg-zinc-900/50 border border-zinc-800 text-center">
             <Button size="sm" variant="outline" className="w-full text-xs">Documentation</Button>
          </div>
        </div>
      </aside>
      )}

      {/* Mobile Header - Hidden in auto mode */}
      {mode !== 'auto' && (
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between px-4 z-50">
        <div className="flex items-center">
          <Package className="text-indigo-500 mr-2" />
          <span className="font-bold text-lg">ZIRA IMAGE</span>
        </div>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2 text-zinc-400 hover:text-white">
          {isMobileMenuOpen ? <X /> : <Menu />}
        </button>
      </div>
      )}

      {/* Mobile Menu Dropdown - Hidden in auto mode */}
      {mode !== 'auto' && isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-16 z-40 bg-black/95 backdrop-blur-xl p-4 animate-fade-in flex flex-col">
          <div className="space-y-2">
            <NavButton 
              icon={<Layout size={18} />} 
              label="Dashboard" 
              active={view === 'dashboard'} 
              onClick={() => { setView('dashboard'); setIsMobileMenuOpen(false); }} 
            />
            <NavButton 
              icon={<Box size={18} />} 
              label="Assets" 
              active={view === 'assets'} 
              number={1}
              onClick={() => { setView('assets'); setIsMobileMenuOpen(false); }} 
            />
            <NavButton 
              icon={<Wand2 size={18} />} 
              label="Studio" 
              active={view === 'studio'} 
              number={2}
              onClick={() => { setView('studio'); setIsMobileMenuOpen(false); }} 
            />
            <NavButton
              icon={<ImageIcon size={18} />}
              label="Gallery"
              active={view === 'gallery'}
              number={3}
              onClick={() => { setView('gallery'); setIsMobileMenuOpen(false); }}
            />
            <NavButton
              icon={<SprayCan size={18} />}
              label="Retouch"
              active={view === 'retouch'}
              onClick={() => { setView('retouch'); setIsMobileMenuOpen(false); }}
            />
            <NavButton
              icon={<Zap size={18} />}
              label="Auto"
              active={view === 'auto-retouch'}
              onClick={() => { setView('auto-retouch'); setIsMobileMenuOpen(false); }}
            />
          </div>
          
          <div className="mt-auto pb-8 border-t border-zinc-800 pt-6">
              <p className="text-xs text-zinc-500 text-center mb-4">ZIRA IMAGE Mobile v1.0</p>
          </div>
        </div>
      )}

      {/* Lightbox Modal */}
      {selectedMockup && (
        <div 
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in" 
          onClick={() => setSelectedMockup(null)}
        >
          <div className="relative max-w-6xl w-full h-full flex flex-col items-center justify-center" onClick={e => e.stopPropagation()}>
            {/* Close Button */}
            <button 
              onClick={() => setSelectedMockup(null)}
              className="absolute top-4 right-4 md:top-0 md:-right-12 p-2 bg-zinc-800 text-white rounded-full hover:bg-zinc-700 transition-colors z-50 border border-zinc-700"
            >
              <X size={24} />
            </button>

            {/* Image Container */}
            <div className="relative w-full flex-1 flex items-center justify-center overflow-hidden rounded-lg">
              <img 
                src={selectedMockup.imageUrl} 
                alt="Full size preview" 
                className="max-w-full max-h-[85vh] object-contain shadow-2xl" 
              />
            </div>

            {/* Caption / Actions */}
            <div className="mt-4 bg-zinc-900/90 backdrop-blur border border-zinc-700 px-6 py-3 rounded-full flex items-center gap-4">
               <p className="text-sm text-zinc-300 max-w-[200px] md:max-w-md truncate">
                 {selectedMockup.prompt || "Generated Mockup"}
               </p>
               <div className="h-4 w-px bg-zinc-700"></div>
               <a 
                 href={selectedMockup.imageUrl} 
                 download={`mockup-${selectedMockup.id}.jpg`}
                 className="text-indigo-400 hover:text-indigo-300 text-sm font-medium flex items-center gap-2"
               >
                 <Download size={16} />
                 Download
               </a>
            </div>
          </div>
        </div>
      )}

      {/* Retouch Image Zoom Modal */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setZoomedImage(null)}
        >
          <div className="relative max-w-6xl w-full h-full flex flex-col items-center justify-center" onClick={e => e.stopPropagation()}>
            {/* Close Button */}
            <button
              onClick={() => setZoomedImage(null)}
              className="absolute top-4 right-4 md:top-0 md:-right-12 p-2 bg-zinc-800 text-white rounded-full hover:bg-zinc-700 transition-colors z-50 border border-zinc-700"
            >
              <X size={24} />
            </button>

            {/* Image Container */}
            <div className="relative w-full flex-1 flex items-center justify-center overflow-hidden rounded-lg">
              <img
                src={zoomedImage.url}
                alt={zoomedImage.type === 'before' ? 'Original Image' : 'Processed Image'}
                className="max-w-full max-h-[85vh] object-contain shadow-2xl"
              />
            </div>

            {/* Caption / Actions */}
            <div className="mt-4 bg-zinc-900/90 backdrop-blur border border-zinc-700 px-6 py-3 rounded-full flex items-center gap-4">
               <div className="flex items-center gap-2">
                  {zoomedImage.type === 'before' ? (
                     <ImageIcon size={16} className="text-zinc-400" />
                  ) : (
                     <Sparkles size={16} className="text-indigo-400" />
                  )}
                  <p className="text-sm text-zinc-300">
                    {zoomedImage.type === 'before' ? 'Original Image' : 'Processed Image'}
                  </p>
               </div>
               <div className="h-4 w-px bg-zinc-700"></div>
               <div className="flex items-center gap-2 text-xs text-zinc-500">
                  {zoomedImage.result.mode === 'general' && <Zap size={14} className="text-indigo-400" />}
                  {zoomedImage.result.mode === 'shoe' && <Shirt size={14} className="text-purple-400" />}
                  {zoomedImage.result.mode === 'clothing' && <Layers size={14} className="text-pink-400" />}
                  {zoomedImage.result.mode === 'packshot' && <Camera size={14} className="text-amber-400" />}
                  <span className="capitalize">{zoomedImage.result.mode} Mode</span>
               </div>
               <div className="h-4 w-px bg-zinc-700"></div>
               <button
                 onClick={() => {
                    const link = document.createElement('a');
                    link.href = zoomedImage.url;
                    link.download = `retouch_${zoomedImage.type}_${zoomedImage.result.id}.jpg`;
                    link.click();
                 }}
                 className="text-indigo-400 hover:text-indigo-300 text-sm font-medium flex items-center gap-2"
               >
                 <Download size={16} />
                 Download
               </button>
            </div>
          </div>
        </div>
      )}

      {/* Model Picture Zoom Modal */}
      {zoomedModelPicture && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setZoomedModelPicture(null)}
        >
          <div className="relative max-w-6xl w-full h-full flex flex-col items-center justify-center" onClick={e => e.stopPropagation()}>
            {/* Close Button */}
            <button
              onClick={() => setZoomedModelPicture(null)}
              className="absolute top-4 right-4 md:top-0 md:-right-12 p-2 bg-zinc-800 text-white rounded-full hover:bg-zinc-700 transition-colors z-50 border border-zinc-700"
            >
              <X size={24} />
            </button>

            {/* Image Container */}
            <div className="relative w-full flex-1 flex items-center justify-center overflow-hidden rounded-lg">
              <img
                src={zoomedModelPicture.result.image_url}
                alt={`${zoomedModelPicture.result.prompt.pose} pose`}
                className="max-w-full max-h-[85vh] object-contain shadow-2xl"
              />
            </div>

            {/* Caption / Actions */}
            <div className="mt-4 bg-zinc-900/90 backdrop-blur border border-zinc-700 px-6 py-3 rounded-full flex items-center gap-4">
               <div className="flex items-center gap-2">
                  <Camera size={16} className="text-amber-400" />
                  <p className="text-sm text-zinc-300 capitalize">
                    {zoomedModelPicture.result.prompt.pose} Pose
                  </p>
               </div>
               <div className="h-4 w-px bg-zinc-700"></div>
               <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <Sparkles size={14} className="text-amber-400" />
                  <span>Model Picture</span>
               </div>
               <div className="h-4 w-px bg-zinc-700"></div>
               <button
                 onClick={() => downloadModelPicture(zoomedModelPicture.result, zoomedModelPicture.index)}
                 className="text-indigo-400 hover:text-indigo-300 text-sm font-medium flex items-center gap-2"
               >
                 <Download size={16} />
                 Download
               </button>
            </div>
          </div>
        </div>
      )}

      {/* Prompt Editor Modal */}
      {showPromptEditor && selectedPromptForEdit && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => {
            setShowPromptEditor(false);
            setSelectedPromptForEdit(null);
          }}
        >
          <div className="relative max-w-4xl w-full bg-zinc-900 border border-zinc-800 rounded-xl p-6" onClick={e => e.stopPropagation()}>
            {/* Close Button */}
            <button
              onClick={() => {
                setShowPromptEditor(false);
                setSelectedPromptForEdit(null);
              }}
              className="absolute top-4 right-4 p-2 bg-zinc-800 text-white rounded-full hover:bg-zinc-700 transition-colors border border-zinc-700"
            >
              <X size={20} />
            </button>

            {/* Header */}
            <div className="mb-6">
              <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
                <Repeat size={24} className="text-amber-400" />
                Edit & Regenerate Picture
              </h2>
              <p className="text-sm text-zinc-400">
                Edit the AI prompt below and click "Regenerate" to create a new image with your changes.
              </p>
            </div>

            {/* Current Image Preview */}
            <div className="mb-6 flex items-start gap-4">
              <div>
                <p className="text-xs text-zinc-500 mb-2">Current Image</p>
                <img
                  src={selectedPromptForEdit.result.image_url}
                  alt={selectedPromptForEdit.result.prompt.pose}
                  className="w-32 h-40 object-cover rounded-lg border border-zinc-700"
                />
                <div className="mt-2 bg-amber-500/10 border border-amber-500/30 px-2 py-1 rounded text-xs text-amber-400 text-center">
                  {selectedPromptForEdit.result.prompt.pose}
                </div>
              </div>

              <div className="flex-1">
                <p className="text-xs text-zinc-500 mb-2">Description</p>
                <p className="text-sm text-zinc-300 mb-4">{selectedPromptForEdit.result.prompt.description}</p>

                <p className="text-xs text-zinc-500 mb-2">AI Prompt</p>
                <textarea
                  id="prompt-editor-textarea"
                  className="w-full h-40 bg-zinc-800 border border-zinc-700 rounded-lg p-3 text-sm text-zinc-100 focus:outline-none focus:border-amber-500 font-mono"
                  defaultValue={selectedPromptForEdit.result.prompt.prompt}
                  placeholder="Edit the AI prompt here..."
                />
              </div>
            </div>

            {/* Cost Warning */}
            <div className="mb-6 bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Zap size={20} className="text-amber-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-amber-400 mb-1">Regeneration Cost</p>
                  <p className="text-xs text-zinc-400">
                    This will cost approximately <strong className="text-amber-400">$0.10</strong> to generate 1 new image using Gemini 3 Pro Image Preview.
                  </p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setShowPromptEditor(false);
                  setSelectedPromptForEdit(null);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className="flex-1 bg-amber-500 hover:bg-amber-600 border-amber-500 disabled:opacity-50 disabled:cursor-not-allowed"
                icon={isRegenerating ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                disabled={isRegenerating}
                onClick={() => {
                  const textarea = document.getElementById('prompt-editor-textarea') as HTMLTextAreaElement;
                  const editedPrompt = textarea.value.trim();

                  if (!editedPrompt) {
                    alert('Please enter a prompt');
                    return;
                  }

                  handleRegenerateImage(
                    selectedPromptForEdit.result,
                    selectedPromptForEdit.packshot,
                    editedPrompt
                  );
                }}
              >
                {isRegenerating ? 'Regenerating...' : 'Regenerate Image ($0.10)'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className={`flex-1 relative ${isAutoRetouchView ? 'overflow-hidden' : `overflow-y-auto ${mode === 'auto' ? '' : 'pt-16 md:pt-0'}`}`}>
        {/* Top Bar - Simplified for auto mode */}
        <div className="sticky top-0 z-40 h-16 bg-black/80 backdrop-blur-md border-b border-zinc-800 flex items-center justify-between px-8">
           {mode === 'banner' ? (
              <div className="flex items-center gap-3">
                 <a href="/google-mockup/" className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors">
                    <Package size={20} className="text-indigo-500" />
                    <span className="font-bold">ZIRA</span>
                 </a>
                 <span className="text-zinc-600">/</span>
                 <div className="w-8 h-8 rounded-lg bg-pink-500/20 flex items-center justify-center">
                    <ImageIcon size={18} className="text-pink-400" />
                 </div>
                 <span className="font-bold text-lg">Banner Generator</span>
              </div>
           ) : mode === 'auto' ? (
              <div className="flex items-center gap-3">
                 <a href="/google-mockup/" className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors">
                    <Package size={20} className="text-indigo-500" />
                    <span className="font-bold">ZIRA</span>
                 </a>
                 <span className="text-zinc-600">/</span>
                 <div className="w-8 h-8 rounded-lg bg-yellow-500/20 flex items-center justify-center">
                    <Zap size={18} className="text-yellow-400" />
                 </div>
                 <span className="font-bold text-lg">Auto Retouch Studio</span>
              </div>
           ) : (
              <div className="text-sm text-zinc-400 breadcrumbs">
                 <span className="opacity-50">App</span>
                 <span className="mx-2">/</span>
                 <span className="text-white capitalize">{view}</span>
              </div>
           )}
           <div className="flex items-center gap-4">
              {mode !== 'auto' && <Button size="sm" variant="ghost" icon={<Sparkles size={16}/>}>Credits: ∞</Button>}
           </div>
        </div>

        <div className={isAutoRetouchView ? 'h-[calc(100vh-4rem)] overflow-y-auto p-3 md:p-4 xl:p-5 2xl:p-6' : 'max-w-6xl mx-auto p-6 md:p-12'}>
           
           {/* --- DASHBOARD VIEW --- */}
           {view === 'dashboard' && (
              <div className="animate-fade-in space-y-8">
                 <div className="text-center py-12">
                    <h1 className="text-4xl md:text-6xl font-black mb-6 text-white">
                       Create Realistic <br/>
                       <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-500">Merchandise Mockups</span>
                    </h1>
                    <p className="text-zinc-400 text-lg max-w-2xl mx-auto mb-10">
                       Upload your logos and products, and let our AI composite them perfectly with realistic lighting, shadows, and warping.
                    </p>
                    <Button size="lg" onClick={() => setView('assets')} icon={<ArrowRight size={20} />}>
                       Start Creating
                    </Button>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                       { icon: <Box className="text-indigo-400" />, title: 'Asset Management', desc: 'Organize logos and product bases.' },
                       { icon: <Wand2 className="text-purple-400" />, title: 'AI Compositing', desc: 'Smart blending and surface mapping.' },
                       { icon: <Download className="text-pink-400" />, title: 'High-Res Export', desc: 'Production-ready visuals.' }
                    ].map((feat, i) => (
                       <div key={i} className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800 hover:border-indigo-500/30 transition-colors">
                          <div className="mb-4 p-3 bg-zinc-900 w-fit rounded-lg">{feat.icon}</div>
                          <h3 className="text-xl font-bold mb-2">{feat.title}</h3>
                          <p className="text-zinc-500">{feat.desc}</p>
                       </div>
                    ))}
                 </div>
                 
                 <footer className="mt-20 pt-8 border-t border-zinc-900 text-center">
                    <p className="text-white text-sm max-w-2xl mx-auto leading-relaxed">
                       "By using this app, you confirm that you have the necessary rights to any content that you upload. Do not generate content that infringes on others’ intellectual property or privacy rights. Your use of this generative AI service is subject to our Prohibited Use Policy.
                       <br className="hidden md:block" />
                       Please note that uploads from Google Workspace may be used to develop and improve Google products and services in accordance with our terms."
                    </p>
                 </footer>
              </div>
           )}

           {/* --- ASSETS VIEW --- */}
           {view === 'assets' && (
              <div className="animate-fade-in">
                <WorkflowStepper currentView="assets" onViewChange={setView} />
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Products Section */}
                  <AssetSection 
                    title="Products" 
                    icon={<Box size={20} />}
                    type="product"
                    assets={assets.filter(a => a.type === 'product')}
                    onAdd={(a) => setAssets(prev => [...prev, a])}
                    onRemove={(id) => setAssets(prev => prev.filter(a => a.id !== id))}
                    validateApiKey={validateApiKey}
                    onApiError={handleApiError}
                  />

                  {/* Logos Section */}
                  <AssetSection 
                    title="Logos & Graphics" 
                    icon={<Layers size={20} />}
                    type="logo"
                    assets={assets.filter(a => a.type === 'logo')}
                    onAdd={(a) => setAssets(prev => [...prev, a])}
                    onRemove={(id) => setAssets(prev => prev.filter(a => a.id !== id))}
                    validateApiKey={validateApiKey}
                    onApiError={handleApiError}
                  />
                </div>

                <div className="mt-8 flex justify-end">
                   <Button onClick={() => setView('studio')} disabled={assets.length < 2} icon={<ArrowRight size={16} />}>
                      Continue to Studio
                   </Button>
                </div>
              </div>
           )}

           {/* --- STUDIO VIEW --- */}
           {view === 'studio' && (
             <div className="animate-fade-in h-[calc(100vh-8rem)] md:h-[calc(100vh-12rem)] flex flex-col-reverse lg:flex-row gap-4 lg:gap-6">
                {/* Left Controls (Bottom on Mobile) */}
                <div className="w-full lg:w-80 flex flex-col gap-6 glass-panel p-6 rounded-2xl overflow-y-auto flex-1 lg:flex-none">
                   <div>
                      <h3 className="text-sm font-bold text-zinc-300 uppercase tracking-wider mb-4">1. Select Product</h3>
                      <div className="grid grid-cols-3 gap-2">
                         {assets.filter(a => a.type === 'product').map(a => (
                            <div 
                               key={a.id} 
                               onClick={() => setSelectedProductId(selectedProductId === a.id ? null : a.id)}
                               className={`aspect-square rounded-lg border-2 cursor-pointer p-1 transition-all ${selectedProductId === a.id ? 'border-indigo-500 bg-indigo-500/20' : 'border-zinc-700 hover:border-zinc-500 bg-zinc-900'}`}
                            >
                               <img src={a.data} className="w-full h-full object-contain" alt={a.name} />
                            </div>
                         ))}
                         {assets.filter(a => a.type === 'product').length === 0 && <p className="text-xs text-zinc-400 col-span-3">No products uploaded</p>}
                      </div>
                   </div>

                   <div>
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">2. Add Logos</h3>
                        {placedLogos.length > 0 && (
                            <span className="text-xs text-indigo-400">{placedLogos.length} on canvas</span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400 mb-2">Click to add. Drag on canvas to move. Scroll to resize.</p>
                      <div className="grid grid-cols-3 gap-2">
                         {assets.filter(a => a.type === 'logo').map(a => (
                            <div 
                               key={a.id} 
                               onClick={() => addLogoToCanvas(a.id)}
                               className={`relative aspect-square rounded-lg border-2 cursor-pointer p-1 transition-all border-zinc-700 hover:border-zinc-500 bg-zinc-900`}
                            >
                               <img src={a.data} className="w-full h-full object-contain" alt={a.name} />
                               {/* Count badge */}
                               {placedLogos.filter(l => l.assetId === a.id).length > 0 && (
                                   <div className="absolute -top-2 -right-2 w-5 h-5 bg-indigo-600 rounded-full flex items-center justify-center text-[10px] font-bold border border-zinc-900">
                                       {placedLogos.filter(l => l.assetId === a.id).length}
                                   </div>
                               )}
                            </div>
                         ))}
                         {assets.filter(a => a.type === 'logo').length === 0 && <p className="text-xs text-zinc-400 col-span-3">No logos uploaded</p>}
                      </div>
                   </div>

                   <div>
                      <h3 className="text-sm font-bold text-zinc-300 uppercase tracking-wider mb-4">3. Instructions</h3>
                      <textarea 
                         className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-3 text-base text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none h-24"
                         placeholder="E.g. Embed the logos into the fabric texture..."
                         value={prompt}
                         onChange={(e) => setPrompt(e.target.value)}
                      />
                   </div>

                   <Button 
                      onClick={handleGenerate} 
                      isLoading={loading.isGenerating} 
                      disabled={!selectedProductId || placedLogos.length === 0} 
                      size="lg" 
                      className="mt-auto"
                      icon={<Wand2 size={18} />}
                   >
                      Generate Mockup
                   </Button>
                </div>

                {/* Right Preview - Canvas (Top on Mobile) */}
                <div className="h-[45vh] lg:h-auto lg:flex-1 glass-panel rounded-2xl flex items-center justify-center bg-zinc-900 relative overflow-hidden select-none flex-shrink-0">
                   {loading.isGenerating && (
                      <div className="absolute inset-0 z-20 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center">
                         <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                         <p className="text-indigo-400 font-mono animate-pulse">{loading.message}</p>
                      </div>
                   )}
                   
                   {selectedProductId ? (
                      <div 
                         ref={canvasRef}
                         className="relative w-full h-full max-h-[600px] p-4"
                      >
                         {/* Product Base */}
                         <img 
                            src={assets.find(a => a.id === selectedProductId)?.data} 
                            className="w-full h-full object-contain drop-shadow-2xl pointer-events-none select-none" 
                            alt="Preview" 
                            draggable={false}
                         />

                         {/* Overlay Layers */}
                         {placedLogos.map((layer) => {
                            const logoAsset = assets.find(a => a.id === layer.assetId);
                            if (!logoAsset) return null;
                            const isDraggingThis = draggedItem?.uid === layer.uid;

                            return (
                               <div
                                  key={layer.uid}
                                  className={`absolute cursor-move group ${isDraggingThis ? 'z-50 opacity-80' : 'z-10'}`}
                                  style={{
                                     left: `${layer.x}%`,
                                     top: `${layer.y}%`,
                                     transform: `translate(-50%, -50%) scale(${layer.scale}) rotate(${layer.rotation}deg)`,
                                     // We use a fixed width for the container relative to viewport/container would be better but simplified here
                                     width: '15%', // Base width relative to container
                                     aspectRatio: '1/1'
                                  }}
                                  onMouseDown={(e) => handleMouseDown(e, layer)}
                                  onTouchStart={(e) => handleTouchStart(e, layer)}
                                  onWheel={(e) => handleWheel(e, layer.uid)}
                               >
                                  {/* Selection Border */}
                                  <div className="absolute -inset-2 border-2 border-indigo-500/0 group-hover:border-indigo-500/50 rounded-lg transition-all pointer-events-none"></div>
                                  
                                  {/* Remove Button */}
                                  <button 
                                    onClick={(e) => removeLogoFromCanvas(layer.uid, e)}
                                    onTouchEnd={(e) => removeLogoFromCanvas(layer.uid, e)}
                                    className="absolute -top-4 -right-4 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110 shadow-lg z-50"
                                    title="Remove"
                                  >
                                    <X size={12} />
                                  </button>

                                  <img 
                                     src={logoAsset.data} 
                                     className="w-full h-full object-contain drop-shadow-lg pointer-events-none"
                                     draggable={false}
                                     alt="layer"
                                  />
                               </div>
                            );
                         })}
                      </div>
                   ) : (
                      <div className="text-center text-zinc-600">
                         <Shirt size={64} className="mx-auto mb-4 opacity-20" />
                         <p>Select a product to start designing</p>
                      </div>
                   )}
                </div>
             </div>
           )}

           {/* --- GALLERY VIEW --- */}
           {view === 'gallery' && (
              <div className="animate-fade-in">
                 <div className="flex items-center justify-between mb-8">
                    <h2 className="text-2xl font-bold">Generated Mockups</h2>
                    <Button variant="outline" onClick={() => setView('studio')} icon={<Plus size={16}/>}>New Mockup</Button>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {generatedMockups.map(mockup => (
                       <div key={mockup.id} className="group glass-panel rounded-xl overflow-hidden">
                          <div className="aspect-square bg-zinc-900 relative overflow-hidden">
                             <img src={mockup.imageUrl} className="w-full h-full object-cover transition-transform group-hover:scale-105" alt="Mockup" />
                             <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                <Button 
                                  size="sm" 
                                  variant="secondary" 
                                  icon={<Maximize size={16}/>}
                                  onClick={() => setSelectedMockup(mockup)}
                                >
                                  View
                                </Button>
                                <a href={mockup.imageUrl} download={`mockup-${mockup.id}.jpg`}>
                                  <Button size="sm" variant="primary" icon={<Download size={16}/>}>Save</Button>
                                </a>
                             </div>
                          </div>
                          <div className="p-4">
                             <p className="text-xs text-zinc-500 mb-1">{new Date(mockup.createdAt).toLocaleDateString()}</p>
                             <p className="text-sm text-zinc-300 line-clamp-2">{mockup.prompt || "Auto-generated mockup"}</p>
                             {mockup.layers && mockup.layers.length > 0 && (
                                 <div className="mt-2 flex gap-1">
                                     <span className="text-xs px-1.5 py-0.5 bg-zinc-800 rounded text-zinc-400">{mockup.layers.length} logos</span>
                                 </div>
                             )}
                          </div>
                       </div>
                    ))}
                    {generatedMockups.length === 0 && (
                       <div className="col-span-full py-20 text-center glass-panel rounded-xl">
                          <ImageIcon size={48} className="mx-auto mb-4 text-zinc-700" />
                          <h3 className="text-lg font-medium text-zinc-300">No mockups yet</h3>
                          <p className="text-zinc-500 mb-6">Create your first design in the Studio</p>
                          <Button onClick={() => setView('studio')}>Go to Studio</Button>
                       </div>
                    )}
                 </div>
              </div>
           )}

           {/* --- RETOUCH VIEW --- */}
           {view === 'retouch' && (
              <div className="animate-fade-in">
                 <div className="mb-8">
                    <h2 className="text-3xl font-bold mb-2 hero-gradient">AI Image Retouch</h2>
                    <p className="text-zinc-400">Professional image processing for fashion products</p>
                 </div>

                 <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Upload Section */}
                    <div className="glass-panel p-6 rounded-2xl">
                       <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                          <ImageIcon size={20} className="text-indigo-500" />
                          Upload Images
                       </h3>

                       {/* Multi-file Upload Area */}
                       <div className="relative">
                          <input
                             type="file"
                             multiple
                             accept="image/png,image/jpeg,image/gif"
                             className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                             onChange={(e) => {
                                if (e.target.files && e.target.files.length > 0) {
                                   const filesArray = Array.from(e.target.files).slice(0, 10);
                                   setUploadedFiles(filesArray);
                                   console.log('Files uploaded:', filesArray.length);
                                }
                             }}
                          />
                          <div className="border-2 border-dashed border-zinc-700 rounded-xl p-8 text-center hover:border-zinc-500 hover:bg-zinc-800/50 transition-all">
                             <Upload size={48} className="mx-auto mb-4 text-zinc-500" />
                             <p className="text-sm font-medium text-zinc-300 mb-1">
                                {uploadedFiles.length > 0
                                   ? `${uploadedFiles.length} file(s) selected`
                                   : 'Click to upload or drag and drop'}
                             </p>
                             <p className="text-xs text-zinc-500">PNG, JPG, GIF up to 50MB</p>
                          </div>
                       </div>

                       {/* Uploaded Files List */}
                       {uploadedFiles.length > 0 && (
                          <div className="mt-4 space-y-2">
                             {uploadedFiles.map((file, index) => (
                                <div key={index} className="flex items-center gap-2 text-xs bg-zinc-900 p-2 rounded">
                                   <ImageIcon size={14} className="text-indigo-400" />
                                   <span className="flex-1 truncate text-zinc-300">{file.name}</span>
                                   <span className="text-zinc-500">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                                </div>
                             ))}
                          </div>
                       )}

                       <div className="mt-4 text-xs text-zinc-500">
                          <p>✓ Formats: PNG, JPG, GIF</p>
                          <p>✓ Max size: 50MB per file</p>
                          <p>✓ Max files: 10 per batch</p>
                       </div>
                    </div>

                    {/* Processing Options */}
                    <div className="glass-panel p-6 rounded-2xl">
                       <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                          <SprayCan size={20} className="text-indigo-500" />
                          Processing Mode
                       </h3>
                       <div className="space-y-3">
                          {/* DYNAMIC MODE BUTTONS FROM REGISTRY */}
                          {modeRegistry.getAll().map(mode => {
                             const isSelected = selectedMode === mode.config.id;
                             const colorClass = `${mode.config.color}-500`;
                             const colorClassActive = `${mode.config.color}-400`;

                             return (
                                <button
                                   key={mode.config.id}
                                   className={`w-full p-4 rounded-lg transition-all text-left group ${
                                      isSelected
                                         ? `bg-${colorClass}/20 border-2 border-${colorClass}`
                                         : `bg-zinc-900 border border-zinc-800 hover:border-${colorClass}`
                                   }`}
                                   onClick={() => setSelectedMode(mode.config.id)}
                                >
                                   <div className="flex items-center gap-3">
                                      <span className={`text-${colorClassActive}`}>{mode.config.icon}</span>
                                      <div className="flex-1">
                                         <div className={`font-medium group-hover:text-${colorClassActive} transition-colors`}>
                                            {mode.config.name}
                                         </div>
                                         <div className="text-xs text-zinc-500">{mode.config.description}</div>
                                      </div>
                                      {isSelected && (
                                         <Check size={20} className={`text-${colorClassActive}`} />
                                      )}
                                   </div>
                                </button>
                             );
                          })}

                          {/* LEGACY: BANNER MODE (Not yet modularized) */}
                          <button
                             className={`w-full p-4 rounded-lg transition-all text-left group ${
                                selectedMode === 'banner'
                                   ? 'bg-gradient-to-r from-orange-500/30 to-red-500/30 border-2 border-orange-400'
                                   : 'bg-gradient-to-r from-orange-900/20 to-red-900/20 border-2 border-orange-500/50 hover:border-orange-400'
                             }`}
                             onClick={() => setSelectedMode('banner')}
                          >
                             <div className="flex items-center gap-3">
                                <Layout size={20} className="text-orange-400" />
                                <div className="flex-1">
                                   <div className="font-medium text-orange-400 group-hover:text-orange-300 transition-colors flex items-center gap-2">
                                      Banner Generator
                                      <span className="text-[10px] bg-orange-500/30 px-1.5 py-0.5 rounded">MARKETING</span>
                                   </div>
                                   <div className="text-xs text-zinc-400">Create promotional banners with Polish text for Poland market</div>
                                </div>
                                {selectedMode === 'banner' && (
                                   <Check size={20} className="text-orange-400" />
                                )}
                             </div>
                          </button>

                          {/* Banner Options - Shown only when banner mode is selected */}
                          {selectedMode === 'banner' && (
                             <div className="ml-8 p-4 bg-orange-900/20 border border-orange-500/30 rounded-lg space-y-3">
                                <div>
                                   <label className="block text-xs font-medium text-orange-400 mb-2">
                                      Theme / Subject (Optional)
                                   </label>
                                   <input
                                      type="text"
                                      value={bannerTheme}
                                      onChange={(e) => setBannerTheme(e.target.value)}
                                      placeholder="e.g. Black Friday, New Collection, Sale 50%, Discount..."
                                      className="w-full px-3 py-2 bg-zinc-800 border border-zinc-700 rounded text-sm text-zinc-300 placeholder-zinc-500 focus:border-orange-500 focus:outline-none"
                                   />
                                   <p className="text-xs text-zinc-500 mt-1">Leave empty for auto-suggestion based on upcoming events</p>
                                </div>
                                <div>
                                   <label className="block text-xs font-medium text-orange-400 mb-2">
                                      Banner Sizes (Select at least one)
                                   </label>
                                   <div className="space-y-2">
                                      <label className="flex items-center gap-2 cursor-pointer group">
                                         <input
                                            type="checkbox"
                                            checked={bannerSizes.size2000x1000}
                                            onChange={(e) => setBannerSizes(prev => ({...prev, size2000x1000: e.target.checked}))}
                                            className="w-4 h-4 rounded border-zinc-700 text-orange-500 focus:ring-orange-500"
                                         />
                                         <span className="text-sm text-zinc-300 group-hover:text-orange-400 transition-colors">2000×1000 (Landscape Banner)</span>
                                      </label>
                                      <label className="flex items-center gap-2 cursor-pointer group">
                                         <input
                                            type="checkbox"
                                            checked={bannerSizes.size768x960}
                                            onChange={(e) => setBannerSizes(prev => ({...prev, size768x960: e.target.checked}))}
                                            className="w-4 h-4 rounded border-zinc-700 text-orange-500 focus:ring-orange-500"
                                         />
                                         <span className="text-sm text-zinc-300 group-hover:text-orange-400 transition-colors">768×960 (Portrait Banner)</span>
                                      </label>
                                   </div>
                                </div>
                                <div className="p-2 bg-orange-500/10 border border-orange-500/20 rounded text-xs text-zinc-400">
                                   <strong className="text-orange-400">Note:</strong> You can upload product images or generate banners without images. AI will create 3 ideas and generate banners for your Polish clothing/shoes company.
                                </div>
                             </div>
                          )}

                          {/* DYNAMIC MODE-SPECIFIC OPTIONS from each module */}
                          {selectedMode && modeRegistry.get(selectedMode) && selectedMode === 'allegro' && (
                             <div className="ml-8 p-3 bg-emerald-900/20 border border-emerald-500/30 rounded-lg">
                                <label className="block text-xs font-medium text-emerald-400 mb-2">
                                   Number of Output Images
                                </label>
                                <div className="flex items-center gap-3">
                                   <input
                                      type="number"
                                      min="1"
                                      max="3"
                                      value={modeOptions['allegro']?.outputCount || 3}
                                      onChange={(e) => {
                                         const value = parseInt(e.target.value);
                                         if (value >= 1 && value <= 3) {
                                            setModeOptions(prev => ({
                                               ...prev,
                                               allegro: { outputCount: value }
                                            }));
                                         }
                                      }}
                                      className="w-20 px-3 py-2 bg-zinc-900 border border-emerald-500/50 rounded text-sm text-zinc-300 focus:outline-none focus:border-emerald-400"
                                   />
                                   <div className="flex-1">
                                      <div className="text-xs text-zinc-400">
                                         {(modeOptions['allegro']?.outputCount || 3) === 1 && '1 image: Composite layout (all 3 views in one)'}
                                         {(modeOptions['allegro']?.outputCount || 3) === 2 && '2 images: Model shot + Side view'}
                                         {(modeOptions['allegro']?.outputCount || 3) === 3 && '3 images: Model + Side + Top view (default)'}
                                      </div>
                                   </div>
                                </div>
                             </div>
                          )}
                       </div>

                       <Button
                          className="w-full mt-6"
                          icon={<SprayCan size={16} />}
                          onClick={handleStartProcessing}
                          disabled={isProcessing || !selectedMode || (selectedMode !== 'banner' && uploadedFiles.length === 0) || (selectedMode === 'banner' && !bannerSizes.size2000x1000 && !bannerSizes.size768x960)}
                       >
                          {isProcessing ? 'Processing...' : 'Start Processing'}
                       </Button>

                       {/* Cost Estimate */}
                       {!isProcessing && selectedMode && (uploadedFiles.length > 0 || selectedMode === 'banner') && (
                          <div className="mt-3 p-3 bg-zinc-900/50 border border-zinc-800 rounded-lg">
                             <div className="flex items-center justify-between text-xs">
                                <span className="text-zinc-400">Estimated API Cost</span>
                                <span className="text-indigo-400 font-semibold">
                                   ${estimateProcessingCost(uploadedFiles.length, selectedMode)}
                                </span>
                             </div>
                             <div className="flex items-center justify-between text-xs mt-1">
                                <span className="text-zinc-500">
                                   {selectedMode === 'banner'
                                      ? `Banner mode: ${(bannerSizes.size2000x1000 ? 1 : 0) + (bannerSizes.size768x960 ? 1 : 0)} banner(s)`
                                      : `${uploadedFiles.length} image(s) × ${selectedMode} mode`
                                   }
                                </span>
                                <span className="text-zinc-600">
                                   ~{selectedMode === 'banner'
                                      ? Math.round(((bannerSizes.size2000x1000 ? 1 : 0) + (bannerSizes.size768x960 ? 1 : 0)) * 30)
                                      : Math.round(uploadedFiles.length * (
                                         selectedMode === 'general' ? 15 :
                                         selectedMode === 'shoe' ? 20 :
                                         selectedMode === 'clothing' ? 25 :
                                         selectedMode === 'packshot' ? 30 :
                                         selectedMode === 'quick-model' ? 70 :
                                         selectedMode === 'dynamic-model-studio' ? 70 :
                                         selectedMode === 'allegro' ? 45 : 15
                                      ))
                                   }s
                                </span>
                             </div>
                          </div>
                       )}

                       {/* Progress Indicator */}
                       {processingProgress && (
                          <div className="mt-4 space-y-2">
                             <div className="flex items-center justify-between text-xs text-zinc-400">
                                <span>Processing {processingProgress.current} of {processingProgress.total}</span>
                                <span>{Math.round((processingProgress.current / processingProgress.total) * 100)}%</span>
                             </div>
                             <div className="w-full bg-zinc-800 rounded-full h-2 overflow-hidden">
                                <div
                                   className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500 ease-out"
                                   style={{ width: `${(processingProgress.current / processingProgress.total) * 100}%` }}
                                />
                             </div>
                             {processingProgress.filename && (
                                <p className="text-xs text-zinc-500 truncate">
                                   <Sparkles size={12} className="inline mr-1 text-indigo-400" />
                                   {processingProgress.filename}
                                </p>
                             )}
                          </div>
                       )}

                       {/* File Count */}
                       {!isProcessing && uploadedFiles.length > 0 && (
                          <p className="text-xs text-zinc-500 mt-2 text-center">
                             {uploadedFiles.length} file(s) ready to process
                          </p>
                       )}
                    </div>
                 </div>

                 {/* Quick Upload Zone for Picture Model */}
                 <div ref={quickUploadRef} className="mt-8 glass-panel p-6 rounded-2xl border-2 border-amber-500/30">
                    <div className="flex items-center gap-2 mb-4">
                       <Zap size={20} className="text-amber-400" />
                       <h3 className="text-lg font-semibold">Quick Picture Model Generator</h3>
                       <span className="text-xs bg-amber-500/20 px-2 py-1 rounded text-amber-400">FAST MODE</span>
                    </div>
                    <p className="text-sm text-zinc-400 mb-4">
                       Upload a shoe packshot directly to generate 3 model pictures in ~40 seconds (parallel mode)
                    </p>

                    {!quickUploadFile ? (
                       // Upload Zone
                       <FileUploader
                          onFilesSelected={handleQuickUpload}
                          maxFiles={1}
                          acceptedFileTypes={['image/png', 'image/jpeg', 'image/jpg', 'image/webp']}
                       />
                    ) : (
                       // Preview & Generate
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Preview */}
                          <div className="relative group">
                             <img
                                src={quickUploadPreview!}
                                alt="Quick Upload Preview"
                                className="w-full h-64 object-contain rounded-lg border border-amber-500/50 bg-zinc-900"
                             />
                             <button
                                onClick={handleClearQuickUpload}
                                className="absolute top-2 right-2 p-2 bg-red-500/80 hover:bg-red-500 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                                title="Remove"
                             >
                                <Trash2 size={16} />
                             </button>
                          </div>

                          {/* Info & Generate */}
                          <div className="flex flex-col justify-center space-y-4">
                             <div className="space-y-2">
                                <div className="flex items-center gap-2 text-sm">
                                   <Check size={16} className="text-green-400" />
                                   <span className="text-zinc-300">File: {quickUploadFile.name}</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm">
                                   <Check size={16} className="text-green-400" />
                                   <span className="text-zinc-300">Size: {(quickUploadFile.size / 1024 / 1024).toFixed(2)}MB</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm">
                                   <Zap size={16} className="text-amber-400" />
                                   <span className="text-zinc-300">Ready to generate 3 model pictures</span>
                                </div>
                             </div>

                             <div className="p-4 bg-amber-500/10 rounded-lg border border-amber-500/30">
                                <p className="text-xs text-amber-400 font-medium mb-1">Parallel Generation Mode</p>
                                <p className="text-xs text-zinc-400">• 3 images generated simultaneously</p>
                                <p className="text-xs text-zinc-400">• ~40 seconds total processing time</p>
                                <p className="text-xs text-zinc-400">• $0.41 estimated cost</p>
                             </div>

                             <Button
                                className="w-full bg-amber-500 hover:bg-amber-600 border-amber-500"
                                icon={<Sparkles size={16} />}
                                onClick={handleQuickGenerate}
                                disabled={modelPictureJobs.some(job => job.status !== 'completed' && job.status !== 'error')}
                             >
                                {modelPictureJobs.some(job => job.status !== 'completed' && job.status !== 'error')
                                   ? 'Processing...'
                                   : 'Generate 3 Model Pictures'}
                             </Button>
                          </div>
                       </div>
                    )}
                 </div>

                 {/* Results Section */}
                 <div className="mt-8 glass-panel p-6 rounded-2xl">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                       <Download size={20} className="text-indigo-500" />
                       Processed Results
                       {processedResults.length > 0 && (
                          <span className="text-xs bg-indigo-500/20 px-2 py-1 rounded text-indigo-400">
                             {processedResults.length} result(s)
                          </span>
                       )}
                    </h3>

                    {processedResults.length === 0 ? (
                       <div className="py-20 text-center">
                          <ImageIcon size={48} className="mx-auto mb-4 text-zinc-700" />
                          <h3 className="text-lg font-medium text-zinc-300">No processed images yet</h3>
                          <p className="text-zinc-500">Upload images and start processing to see results here</p>
                       </div>
                    ) : (
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {processedResults.map((result) => (
                             <div key={result.id} className="glass-panel p-4 rounded-xl">
                                <div className="grid grid-cols-2 gap-2 mb-3">
                                   {/* Before */}
                                   <div>
                                      <p className="text-xs text-zinc-500 mb-1 flex items-center gap-1">
                                         <ImageIcon size={12} /> Before
                                      </p>
                                      <img
                                         src={result.original_url}
                                         alt="Original"
                                         className="w-full h-40 object-cover rounded-lg border border-zinc-800 cursor-pointer hover:border-zinc-600 transition-all"
                                         onClick={() => setZoomedImage({ url: result.original_url, type: 'before', result })}
                                         title="Click to zoom"
                                      />
                                   </div>
                                   {/* After */}
                                   <div>
                                      <p className="text-xs text-zinc-500 mb-1 flex items-center gap-1">
                                         <Sparkles size={12} /> After
                                      </p>
                                      <img
                                         src={result.processed_url}
                                         alt="Processed"
                                         className="w-full h-40 object-cover rounded-lg border border-indigo-500 cursor-pointer hover:border-indigo-400 transition-all"
                                         onClick={() => setZoomedImage({ url: result.processed_url, type: 'after', result })}
                                         title="Click to zoom"
                                      />
                                   </div>
                                </div>
                                <div className="flex items-center justify-between text-xs text-zinc-500 mb-2">
                                   <span className="flex items-center gap-1">
                                      {result.mode === 'general' && <Zap size={12} className="text-indigo-400" />}
                                      {result.mode === 'shoe' && <Shirt size={12} className="text-purple-400" />}
                                      {result.mode === 'clothing' && <Layers size={12} className="text-pink-400" />}
                                      {result.mode === 'packshot' && <Camera size={12} className="text-amber-400" />}
                                      {result.mode} mode
                                   </span>
                                </div>
                                <div className="flex gap-1.5">
                                  <Button
                                     variant="outline"
                                     size="sm"
                                     className="text-xs px-2"
                                     icon={<Download size={12} />}
                                     onClick={() => {
                                        const link = document.createElement('a');
                                        link.href = result.processed_url;
                                        link.download = `retouch_${result.mode}_${result.id}.jpg`;
                                        link.click();
                                     }}
                                  >
                                     Download
                                  </Button>
                                  {result.mode === 'packshot' && (
                                     <>
                                        <Button
                                           variant="primary"
                                           size="sm"
                                           className="flex-1 text-xs bg-amber-500 hover:bg-amber-600 border-amber-500"
                                           icon={<Sparkles size={12} />}
                                           onClick={() => handleCreatePictureModel(result)}
                                           disabled={modelPictureJobs.some(job => job.packshot_id === result.id && job.status !== 'completed' && job.status !== 'error')}
                                        >
                                           {modelPictureJobs.some(job => job.packshot_id === result.id && job.status !== 'completed' && job.status !== 'error')
                                              ? 'Processing...'
                                              : 'Picture'}
                                        </Button>
                                        <Button
                                           variant="primary"
                                           size="sm"
                                           className="flex-1 text-xs bg-emerald-500 hover:bg-emerald-600 border-emerald-500"
                                           icon={<Package size={12} />}
                                           onClick={() => handleCreateAllegroModel(result)}
                                           disabled={modelPictureJobs.some(job => job.packshot_id === result.id && job.status !== 'completed' && job.status !== 'error')}
                                        >
                                           {modelPictureJobs.some(job => job.packshot_id === result.id && job.status !== 'completed' && job.status !== 'error')
                                              ? 'Processing...'
                                              : 'Allegro'}
                                        </Button>
                                     </>
                                  )}
                               </div>
                             </div>
                          ))}
                       </div>
                    )}
                 </div>

                 {/* Picture Model Jobs Progress */}
                 {modelPictureJobs.filter(job => job.status !== 'completed').length > 0 && (
                    <div className="mt-8">
                       <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                          <Cpu size={20} className="text-amber-400" />
                          Picture Model Jobs
                       </h3>
                       <div className="space-y-4">
                          {modelPictureJobs
                             .filter(job => job.status !== 'completed')
                             .map(job => {
                                const packshot = processedResults.find(r => r.id === job.packshot_id);
                                return (
                                   <div key={job.id} className="glass-panel p-4 rounded-xl">
                                      <div className="flex items-start gap-4">
                                         {/* Packshot thumbnail */}
                                         {packshot && (
                                            <img
                                               src={packshot.processed_url}
                                               alt="Packshot"
                                               className="w-16 h-16 object-cover rounded-lg border border-zinc-800"
                                            />
                                         )}

                                         {/* Progress info */}
                                         <div className="flex-1">
                                            <div className="flex items-center justify-between mb-2">
                                               <span className="font-medium text-sm">
                                                  {packshot?.filename || 'Unknown file'}
                                               </span>
                                               <span className="text-xs text-zinc-500">
                                                  {job.progress.current}/{job.progress.total}
                                               </span>
                                            </div>

                                            {/* Progress bar */}
                                            <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden mb-2">
                                               <div
                                                  className="h-full bg-amber-500 transition-all duration-300"
                                                  style={{ width: `${(job.progress.current / job.progress.total) * 100}%` }}
                                               />
                                            </div>

                                            {/* Status text */}
                                            <p className="text-xs text-zinc-400">
                                               {job.status === 'error' ? (
                                                  <span className="text-red-400">Error: {job.error}</span>
                                               ) : (
                                                  job.progress.step
                                               )}
                                            </p>
                                         </div>
                                      </div>
                                   </div>
                                );
                             })}
                       </div>
                    </div>
                 )}

                 {/* Model Picture Gallery */}
                 {modelPictureResults.length > 0 && (
                    <div className="mt-8">
                       <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                          <Camera size={20} className="text-amber-400" />
                          Model Picture Gallery
                       </h3>

                       {/* Group by packshot */}
                       {Array.from(new Set(modelPictureResults.map(r => r.packshot_id))).map(packshotId => {
                          const packshot = processedResults.find(r => r.id === packshotId);
                          const modelPictures = modelPictureResults.filter(r => r.packshot_id === packshotId);

                          return (
                             <div key={packshotId} className="mb-8 glass-panel p-6 rounded-xl">
                                {/* Packshot reference */}
                                <div className="flex items-center gap-4 mb-4 pb-4 border-b border-zinc-800">
                                   {packshot && (
                                      <>
                                         <img
                                            src={packshot.processed_url}
                                            alt="Original Packshot"
                                            className="w-20 h-20 object-cover rounded-lg border border-amber-500"
                                         />
                                         <div>
                                            <p className="text-sm font-medium text-amber-400">Original Packshot</p>
                                            <p className="text-xs text-zinc-500">{packshot.filename}</p>
                                         </div>
                                      </>
                                   )}
                                </div>

                                {/* Model pictures grid */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                   {modelPictures.map((modelResult, index) => (
                                      <div key={modelResult.id} className="group relative">
                                         {/* Image or Error State */}
                                         <div className="relative">
                                            {modelResult.error ? (
                                               // Error State
                                               <div className="w-full h-64 flex flex-col items-center justify-center rounded-lg border-2 border-red-500/50 bg-red-500/5 p-4">
                                                  <X size={48} className="text-red-400 mb-3" />
                                                  <p className="text-sm font-medium text-red-400 mb-2">Generation Failed</p>
                                                  <p className="text-xs text-zinc-400 text-center mb-4">{modelResult.error}</p>
                                                  <Button
                                                     variant="outline"
                                                     size="sm"
                                                     className="border-red-500/50 hover:border-red-500 hover:bg-red-500/10 text-red-400"
                                                     icon={<Repeat size={14} />}
                                                     onClick={() => {
                                                        setSelectedPromptForEdit({ result: modelResult, packshot: packshot! });
                                                        setShowPromptEditor(true);
                                                     }}
                                                  >
                                                     Retry Generation
                                                  </Button>
                                               </div>
                                            ) : (
                                               // Success State
                                               <>
                                                  <img
                                                     src={modelResult.image_url}
                                                     alt={`${modelResult.prompt.pose} pose`}
                                                     className="w-full h-64 object-cover rounded-lg border border-zinc-800 group-hover:border-amber-500 transition-all cursor-pointer"
                                                     onClick={() => setZoomedModelPicture({ result: modelResult, index })}
                                                     title="Click to view full size"
                                                  />
                                                  {/* Pose badge */}
                                                  <div className="absolute top-2 left-2 bg-black/80 px-2 py-1 rounded text-xs font-medium text-amber-400">
                                                     {modelResult.prompt.pose}
                                                  </div>
                                               </>
                                            )}
                                         </div>

                                         {/* Description */}
                                         <p className="text-xs text-zinc-400 mt-2 mb-2">
                                            {modelResult.prompt.description}
                                         </p>

                                         {/* Actions - Only show if no error */}
                                         {!modelResult.error && (
                                            <div className="flex gap-2">
                                               <Button
                                                  variant="outline"
                                                  size="sm"
                                                  className="flex-1 text-xs"
                                                  icon={<Download size={12} />}
                                                  onClick={() => downloadModelPicture(modelResult, index)}
                                               >
                                                  Download
                                               </Button>
                                               <Button
                                                  variant="outline"
                                                  size="sm"
                                                  className="flex-1 text-xs border-amber-500/50 hover:border-amber-500 hover:bg-amber-500/10"
                                                  icon={<Repeat size={12} />}
                                                  onClick={() => {
                                                     setSelectedPromptForEdit({ result: modelResult, packshot: packshot! });
                                                     setShowPromptEditor(true);
                                                  }}
                                               >
                                                  Edit Prompt
                                               </Button>
                                            </div>
                                         )}
                                      </div>
                                   ))}
                                </div>
                             </div>
                          );
                       })}
                    </div>
                 )}

                 {/* Banner Results Gallery */}
                 {bannerResults.length > 0 && (
                    <div className="mt-8">
                       <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                          <Layout size={20} className="text-orange-400" />
                          Generated Banners
                       </h3>

                       {/* Banner Ideas Summary */}
                       {bannerIdeas.length > 0 && (
                          <div className="mb-6 glass-panel p-6 rounded-xl">
                             <h4 className="text-sm font-semibold mb-3 text-orange-400 flex items-center gap-2">
                                <Sparkles size={16} />
                                3 Creative Ideas Generated
                             </h4>
                             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {bannerIdeas.map((idea, index) => (
                                   <div key={index} className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4">
                                      <div className="flex items-start gap-2 mb-2">
                                         <div className="w-6 h-6 rounded-full bg-orange-500/20 flex items-center justify-center text-orange-400 text-xs font-bold">
                                            {index + 1}
                                         </div>
                                         <div className="flex-1">
                                            <h5 className="text-sm font-medium text-zinc-200 mb-1">{idea.title}</h5>
                                            <p className="text-xs text-zinc-400 mb-2">{idea.theme}</p>
                                         </div>
                                      </div>
                                      <p className="text-xs text-zinc-500 mb-3">{idea.description}</p>
                                      <div className="flex items-center gap-2">
                                         <div className="text-xs bg-orange-500/20 text-orange-400 px-2 py-1 rounded">
                                            {idea.text_on_banner}
                                         </div>
                                         <div className="text-xs text-zinc-600">
                                            {idea.text_position}
                                         </div>
                                      </div>
                                   </div>
                                ))}
                             </div>
                          </div>
                       )}

                       {/* Generated Banners Grid */}
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {bannerResults.map((banner, index) => (
                             <div key={index} className="glass-panel p-6 rounded-xl">
                                <div className="flex items-center justify-between mb-4">
                                   <div>
                                      <h4 className="text-sm font-semibold text-orange-400">{banner.idea.title}</h4>
                                      <p className="text-xs text-zinc-500">{banner.size} pixels</p>
                                   </div>
                                   <div className="text-xs bg-zinc-800 px-2 py-1 rounded">
                                      {banner.size === '2000x1000' ? 'Landscape' : 'Portrait'}
                                   </div>
                                </div>

                                {/* Banner Image */}
                                <div className="relative group mb-4">
                                   <img
                                      src={banner.image_url}
                                      alt={banner.idea.title}
                                      className="w-full h-auto rounded-lg border border-zinc-800 group-hover:border-orange-500 transition-all cursor-pointer"
                                      onClick={() => window.open(banner.image_url, '_blank')}
                                      title="Click to view full size"
                                   />
                                   {/* Polish Text Badge */}
                                   <div className="absolute top-2 left-2 bg-black/80 px-3 py-1.5 rounded text-xs font-medium text-orange-400 flex items-center gap-2">
                                      <Globe size={12} />
                                      {banner.idea.text_on_banner}
                                   </div>
                                </div>

                                {/* Banner Details */}
                                <div className="mb-4 p-3 bg-zinc-900/50 border border-zinc-800 rounded-lg">
                                   <p className="text-xs text-zinc-400 mb-2"><strong className="text-zinc-300">Theme:</strong> {banner.idea.theme}</p>
                                   <p className="text-xs text-zinc-400"><strong className="text-zinc-300">Description:</strong> {banner.idea.description}</p>
                                </div>

                                {/* Actions */}
                                <div className="flex gap-2">
                                   <Button
                                      variant="outline"
                                      size="sm"
                                      className="flex-1 text-xs"
                                      icon={<Download size={12} />}
                                      onClick={() => {
                                         const link = document.createElement('a');
                                         link.href = banner.image_url;
                                         link.download = `banner_${banner.size}_${banner.idea.theme.toLowerCase().replace(/\s+/g, '_')}.jpg`;
                                         link.click();
                                      }}
                                   >
                                      Download {banner.size}
                                   </Button>
                                   <Button
                                      variant="outline"
                                      size="sm"
                                      className="text-xs border-orange-500/50 hover:border-orange-500 hover:bg-orange-500/10"
                                      icon={<Maximize size={12} />}
                                      onClick={() => window.open(banner.image_url, '_blank')}
                                   >
                                      View Full Size
                                   </Button>
                                </div>
                             </div>
                          ))}
                       </div>
                    </div>
                 )}

                 {/* Features Info */}
                 <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="glass-panel p-4 rounded-xl">
                       <div className="flex items-center gap-3 mb-2">
                          <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center">
                             <Zap size={20} className="text-indigo-400" />
                          </div>
                          <h4 className="font-semibold">Auto Enhancement</h4>
                       </div>
                       <p className="text-sm text-zinc-500">AI-powered brightness, contrast and color correction</p>
                    </div>

                    <div className="glass-panel p-4 rounded-xl">
                       <div className="flex items-center gap-3 mb-2">
                          <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                             <Sparkles size={20} className="text-purple-400" />
                          </div>
                          <h4 className="font-semibold">Texture Enhancement</h4>
                       </div>
                       <p className="text-sm text-zinc-500">Highlight material details and surface textures</p>
                    </div>

                    <div className="glass-panel p-4 rounded-xl">
                       <div className="flex items-center gap-3 mb-2">
                          <div className="w-10 h-10 rounded-lg bg-pink-500/10 flex items-center justify-center">
                             <Scan size={20} className="text-pink-400" />
                          </div>
                          <h4 className="font-semibold">Product Cleanup</h4>
                       </div>
                       <p className="text-sm text-zinc-500">Remove blemishes, wrinkles and imperfections</p>
                    </div>
                 </div>
              </div>
           )}

           {/* ============================================ */}
           {/* AUTO RETOUCH VIEW */}
           {/* ============================================ */}
           {view === 'auto-retouch' && (
              <div className="w-full max-w-none mx-auto">
                 {/* Header */}
                 <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                       <h2 className="text-xl xl:text-2xl font-bold flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-yellow-500/20 flex items-center justify-center">
                             <Zap size={24} className="text-yellow-400" />
                          </div>
                          Auto Retouch Studio
                       </h2>
                       <p className="text-zinc-500 mt-1 text-sm">Upload images → Auto packshot → Generate model pictures + Allegro composite</p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 lg:min-w-[560px]">
                       <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2">
                          <p className="text-[10px] uppercase tracking-wide text-zinc-500">Product</p>
                          <p className="text-sm font-semibold text-zinc-200 truncate">{autoProductType || 'none'}</p>
                       </div>
                       <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2">
                          <p className="text-[10px] uppercase tracking-wide text-zinc-500">Provider</p>
                          <p className="text-sm font-semibold text-zinc-200 truncate">{autoImageProvider === 'openai' ? autoOpenaiModelOption.label : 'Gemini Image'}</p>
                       </div>
                       <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2">
                          <p className="text-[10px] uppercase tracking-wide text-zinc-500">Refs</p>
                          <p className="text-sm font-semibold text-emerald-300">{autoRefSelected.filter(Boolean).length}/{autoRetouchFiles.length}</p>
                       </div>
                       <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2">
                          <p className="text-[10px] uppercase tracking-wide text-zinc-500">Run cost</p>
                          <p className="text-sm font-semibold text-yellow-300">{autoImageProvider === 'openai' ? formatOpenAIImageCost(autoOpenaiEstimatedRunCost) : 'Gemini est.'}</p>
                       </div>
                    </div>
                 </div>

                 <div className="grid grid-cols-1 xl:grid-cols-[minmax(380px,0.9fr)_minmax(0,1.45fr)] gap-4 xl:gap-5 items-start mb-5">
                 {/* Options Section */}
                 <div className="glass-panel p-4 xl:p-5 rounded-xl xl:sticky xl:top-4 xl:max-h-[calc(100vh-7.5rem)] xl:overflow-y-auto">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                       <Layers size={20} className="text-yellow-500" />
                       Processing Options
                    </h3>

                    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2 gap-4">
                       {/* Product Type Selection — registry-driven */}
                       <div>
                          <div className="flex items-center justify-between mb-3">
                             <label className="text-sm font-medium text-zinc-400">Product Type</label>
                             <button
                                className="text-xs px-2 py-1 rounded border border-purple-500/50 bg-purple-900/20 text-purple-300 hover:bg-purple-900/40 disabled:opacity-50 flex items-center gap-1"
                                onClick={handleAutoDetectType}
                                disabled={autoDetectLoading || autoRetouchFiles.length === 0}
                                title="Tự nhận diện loại hàng + đối tượng. Nếu đã Search product thì dùng DB context + ảnh."
                             >
                                {autoDetectLoading ? <Loader2 size={12} className="animate-spin" /> : <span>🪄</span>}
                                Auto-detect
                             </button>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                             {listProductTypes().map((mod) => {
                                // 'shoe' module accepts both 'shoe' and 'shoes' (legacy alias)
                                const isSelected = autoProductType === mod.id || (mod.id === 'shoe' && autoProductType === 'shoes');
                                return (
                                   <button
                                      key={mod.id}
                                      className={`p-3 rounded-xl border-2 transition-all text-center ${
                                         isSelected
                                            ? 'border-yellow-500 bg-yellow-500/10 text-yellow-400'
                                            : 'border-zinc-700 hover:border-zinc-500 text-zinc-300'
                                      }`}
                                      onClick={() => {
                                         setAutoProductType(mod.id);
                                         applyImageDefaultsForProductType(mod.id);
                                         if (mod.id === 'toy' || mod.id === 'kids-bag' || mod.id === 'plush-toy') setAutoProductAudience('kids');
                                      }}
                                   >
                                      <span className="text-xl block mb-1">{mod.emoji}</span>
                                      <span className="text-xs font-medium">{mod.label.vi}</span>
                                   </button>
                                );
                             })}
                          </div>
                          <div className="mt-2 rounded-lg border border-cyan-700/40 bg-cyan-900/15 px-3 py-2 text-xs text-cyan-200">
                             <span className="font-semibold">Expected output:</span> {autoExpectedModelOrientation}; Allegro/List/Group: square 1:1.
                          </div>
                       </div>

                       {/* Category Model Reference */}
                       <div className="rounded-xl border border-zinc-700 bg-zinc-950/50 p-3">
                          <div className="flex items-center justify-between gap-3 mb-3">
                             <div>
                                <label className="text-sm font-medium text-zinc-300 flex items-center gap-2">
                                   <User size={15} className="text-pink-400" />
                                   Model theo loại hàng
                                </label>
                                <p className="text-[10px] text-zinc-500 mt-1">
                                   Chọn một model trước, rồi dùng cùng người đó cho tất cả ảnh model.
                                </p>
                             </div>
                             {mockupModelProfilesLoading && <Loader2 size={16} className="animate-spin text-zinc-500" />}
                          </div>

                          {mockupModelProfiles.length > 0 ? (
                             <>
                                <select
                                   value={selectedMockupModelProfileId ?? ''}
                                   onChange={(e) => {
                                      setSelectedMockupModelProfileId(Number(e.target.value));
                                      clearSelectedModelReference();
                                      mockupModelCandidates.forEach(candidate => URL.revokeObjectURL(candidate.objectUrl));
                                      setMockupModelCandidates([]);
                                   }}
                                   className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-sm text-zinc-200 focus:outline-none focus:border-pink-500"
                                >
                                   {mockupModelProfiles.map(profile => (
                                      <option key={profile.id} value={profile.id}>
                                         {profile.label_vi} · {profile.crop_policy}
                                      </option>
                                   ))}
                                </select>

                                {selectedMockupModelProfile && (
                                   <div className="mt-3 rounded-lg border border-pink-700/30 bg-pink-950/20 px-3 py-2">
                                      <div className="flex flex-wrap gap-2 mb-2">
                                         <span className="text-[10px] px-2 py-1 rounded bg-pink-500/15 text-pink-200 border border-pink-600/30">
                                            {selectedMockupModelProfile.crop_policy}
                                         </span>
                                         <span className="text-[10px] px-2 py-1 rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
                                            {selectedMockupModelProfile.human_policy}
                                         </span>
                                      </div>
                                      <p className="text-[10px] leading-relaxed text-zinc-400 line-clamp-3">
                                         {selectedMockupModelProfile.prompt_instruction}
                                      </p>
                                   </div>
                                )}

                                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                                   <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-zinc-700 bg-zinc-900 hover:border-zinc-500 text-xs text-zinc-300 cursor-pointer">
                                      <Upload size={14} />
                                      Upload model
                                      <input
                                         type="file"
                                         accept="image/*"
                                         className="hidden"
                                         onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) setSelectedModelReferenceFile(file);
                                            e.currentTarget.value = '';
                                         }}
                                      />
                                   </label>
                                   <button
                                      type="button"
                                      className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-pink-700/50 bg-pink-900/20 hover:bg-pink-900/35 text-xs text-pink-200 disabled:opacity-50"
                                      onClick={handleGenerateModelCandidates}
                                      disabled={!selectedMockupModelProfile || mockupModelGenerating}
                                   >
                                      {mockupModelGenerating ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                                      Tạo 4 model
                                   </button>
                                </div>

                                {mockupModelReferencePreview && (
                                   <div className="mt-3 flex items-center gap-3 rounded-lg border border-emerald-700/40 bg-emerald-950/20 p-2">
                                      <img src={mockupModelReferencePreview} alt="Selected model reference" className="h-20 w-16 rounded-md object-cover bg-zinc-900 border border-zinc-700" />
                                      <div className="min-w-0 flex-1">
                                         <p className="text-xs font-semibold text-emerald-200">Model đã chọn</p>
                                         <p className="text-[10px] text-zinc-500 truncate">{mockupModelReferenceFile?.name || `Reference #${selectedMockupModelReferenceId}`}</p>
                                         <div className="flex flex-wrap gap-2 mt-2">
                                            <button type="button" className="text-[10px] text-cyan-300 hover:text-cyan-200 disabled:opacity-50" onClick={handleSaveSelectedModelReference} disabled={mockupModelSaving}>
                                               {mockupModelSaving ? 'Đang lưu...' : 'Lưu vào thư viện'}
                                            </button>
                                            <button type="button" className="text-[10px] text-red-300 hover:text-red-200" onClick={clearSelectedModelReference}>
                                               Bỏ chọn
                                            </button>
                                         </div>
                                      </div>
                                   </div>
                                )}

                                {mockupModelCandidates.length > 0 && (
                                   <div className="mt-3">
                                      <p className="text-[10px] text-zinc-500 mb-2">Model candidates - click để chọn</p>
                                      <div className="grid grid-cols-4 gap-2">
                                         {mockupModelCandidates.map(candidate => (
                                            <button
                                               key={candidate.id}
                                               type="button"
                                               className="rounded-lg border border-zinc-700 bg-zinc-900 overflow-hidden hover:border-pink-500 focus:outline-none focus:border-pink-500"
                                               onClick={() => setSelectedModelReferenceFile(candidate.file, candidate.objectUrl)}
                                            >
                                               <img src={candidate.objectUrl} alt="Model candidate" className="h-24 w-full object-cover" />
                                            </button>
                                         ))}
                                      </div>
                                   </div>
                                )}

                                {selectedMockupModelProfile && selectedMockupModelProfile.references.length > 0 && (
                                   <div className="mt-3">
                                      <p className="text-[10px] text-zinc-500 mb-2">Thư viện model đã lưu</p>
                                      <div className="grid grid-cols-4 gap-2 max-h-32 overflow-y-auto pr-1">
                                         {selectedMockupModelProfile.references.map(reference => (
                                            <button
                                               key={reference.id}
                                               type="button"
                                               className={`relative rounded-lg border bg-zinc-900 overflow-hidden hover:border-emerald-500 ${
                                                  selectedMockupModelReferenceId === reference.id ? 'border-emerald-500 ring-1 ring-emerald-500/50' : 'border-zinc-700'
                                               }`}
                                               onClick={() => handleSelectStoredModelReference(reference)}
                                            >
                                               {reference.image_url ? (
                                                  <img src={reference.image_url} alt={reference.name || 'Saved model'} className="h-20 w-full object-cover" />
                                               ) : (
                                                  <div className="h-20 flex items-center justify-center text-zinc-600"><User size={18} /></div>
                                               )}
                                               {reference.is_default && (
                                                  <span className="absolute top-1 left-1 text-[8px] px-1 rounded bg-emerald-500 text-black font-bold">D</span>
                                               )}
                                            </button>
                                         ))}
                                      </div>
                                   </div>
                                )}
                             </>
                          ) : (
                             <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-xs text-zinc-500">
                                Chưa có model profile cho product type này.
                             </div>
                          )}
                       </div>

                       {/* Model Style Selection — show if module has multiple pose styles */}
                       {(() => { try { return getProductType(autoProductType).capabilities.poseStyles.length > 1; } catch { return false; } })() && (
                       <div>
                          <label className="block text-sm font-medium text-zinc-400 mb-3">Model Style</label>
                          <div className="grid grid-cols-2 gap-2">
                             {[
                                { value: 'classic', label: 'Studio Classic', desc: '3 poses: standing, seated, walking', icon: '📸' },
                                { value: 'dynamic', label: 'Dynamic', desc: '4 poses: cross-legs, step, lift, sit', icon: '🎬' },
                             ].map((option) => (
                                <button
                                   key={option.value}
                                   className={`p-3 rounded-xl border-2 transition-all text-left ${
                                      autoModelStyle === option.value
                                         ? 'border-purple-500 bg-purple-500/10'
                                         : 'border-zinc-700 hover:border-zinc-500'
                                   }`}
                                   onClick={() => {
                                      const nextStyle = option.value as 'classic' | 'dynamic';
                                      setAutoModelStyle(nextStyle);
                                      try {
                                         const nextMax = getProductType(autoProductType).capabilities.poseStyles.find(p => p.id === nextStyle)?.poseCount ?? 3;
                                         setAutoModelCount(nextMax);
                                      } catch {
                                         setAutoModelCount(nextStyle === 'dynamic' ? 4 : 3);
                                      }
                                   }}
                                >
                                   <div className="flex items-center gap-2 mb-1">
                                      <span className="text-lg">{option.icon}</span>
                                      <span className={`text-sm font-medium ${autoModelStyle === option.value ? 'text-purple-400' : 'text-zinc-300'}`}>
                                         {option.label}
                                      </span>
                                   </div>
                                   <p className="text-[10px] text-zinc-500">{option.desc}</p>
                                </button>
                             ))}
                          </div>
                       </div>
                       )}

                       {/* Clothing Info Panel */}
                       {autoProductType === 'clothing' && (
                       <div>
                          <label className="block text-sm font-medium text-zinc-400 mb-3">Clothing Output</label>
                          <div className="p-3 rounded-xl border-2 border-pink-500/30 bg-pink-500/5 text-left">
                             <div className="flex items-center gap-2 mb-2">
                                <span className="text-lg">👕</span>
                                <span className="text-sm font-medium text-pink-400">Ghost Mannequin + Model</span>
                             </div>
                             <ul className="text-[10px] text-zinc-400 space-y-1">
                                <li>• 3 Ghost Mannequin shots (front, back, detail)</li>
                                <li>• 3 Model poses (front, side, back)</li>
                                <li>• 1 Allegro composite</li>
                             </ul>
                          </div>
                       </div>
                       )}

                       {/* Allegro Main Pose Selection — show if module supports dynamic with poseIds */}
                       {(() => { try { return autoModelStyle === 'dynamic' && !!getProductType(autoProductType).capabilities.poseStyles.find(p => p.id === 'dynamic')?.poseIds; } catch { return false; } })() && (
                          <div className="mt-4">
                             <label className="block text-sm font-medium text-zinc-400 mb-2">
                                Allegro Main Pose <span className="text-zinc-500">(ảnh chính trong composite)</span>
                             </label>
                             <div className="grid grid-cols-4 gap-2">
                                {[
                                   { id: 'cross-legs', label: 'Cross Legs', short: '🦵' },
                                   { id: 'step-forward', label: 'Step', short: '👟' },
                                   { id: 'one-leg-up', label: 'Lift', short: '💃' },
                                   { id: 'sitting-extended', label: 'Sit', short: '🪑' },
                                ].map((pose, index) => (
                                   <button
                                      key={pose.id}
                                      className={`p-2 rounded-lg border-2 transition-all text-center ${
                                         selectedAllegroSourceIndex === index
                                            ? 'border-amber-500 bg-amber-500/10'
                                            : 'border-zinc-700 hover:border-zinc-500'
                                      }`}
                                      onClick={() => setSelectedAllegroSourceIndex(index)}
                                   >
                                      <span className="text-lg block">{pose.short}</span>
                                      <span className={`text-[10px] ${selectedAllegroSourceIndex === index ? 'text-amber-400' : 'text-zinc-400'}`}>
                                         {pose.label}
                                      </span>
                                   </button>
                                ))}
                             </div>
                          </div>
                       )}

                       {/* ===== OUTPUT TYPES — tích chọn loại ảnh muốn gen ===== */}
                       <div className="mt-4 p-2 bg-zinc-900/40 border border-zinc-700 rounded-xl">
                          <div className="flex items-center justify-between px-1 mb-2">
                             <h4 className="text-xs font-semibold text-zinc-300 uppercase tracking-wide">Output Types</h4>
                             <div className="flex gap-1">
                                <button
                                   type="button"
                                   className="text-[10px] text-zinc-500 hover:text-zinc-300"
                                   onClick={() => {
                                     setAutoPackshotEnabled(true);
                                      setAutoPackshotCount(autoPackshotMaxCount);
                                     setAutoModelEnabled(true);
                                      setAutoModelCount(autoModelMaxCount);
                                     setAutoAllegroEnabled(true);
                                      setAuto3DDetailEnabled(true);
                                   }}
                                >All</button>
                                <span className="text-[10px] text-zinc-600">|</span>
                                <button
                                   type="button"
                                   className="text-[10px] text-zinc-500 hover:text-zinc-300"
                                   onClick={() => {
                                      setAutoPackshotEnabled(false);
                                      setAutoModelEnabled(false);
                                      setAutoAllegroEnabled(false);
                                      setAuto3DDetailEnabled(false);
                                   }}
                                >None</button>
                             </div>
                          </div>

                          {/* Packshot */}
                          <div className="p-3 bg-blue-900/20 border border-blue-700/30 rounded-lg mb-2">
                             <label className="flex items-center gap-3 cursor-pointer group">
                                <input
                                   type="checkbox"
                                   checked={autoPackshotEnabled}
                                   onChange={(e) => {
                                      setAutoPackshotEnabled(e.target.checked);
                                      if (e.target.checked) setAutoPackshotCount(autoPackshotMaxCount);
                                   }}
                                   className="w-5 h-5 rounded border-blue-700 text-blue-500 focus:ring-blue-500 bg-zinc-800"
                                />
                                <div className="flex-1">
                                   <div className="flex items-center gap-2">
                                      <span className="text-lg">📸</span>
                                      <span className="text-sm font-medium text-blue-400 group-hover:text-blue-300 transition-colors">
                                         Packshot
                                      </span>
                                   </div>
                                   <p className="text-[10px] text-zinc-500 mt-0.5">
                                      Luxury e-commerce packshot, clean white background ({autoEffectivePackshotCount}/{autoPackshotMaxCount} ảnh)
                                   </p>
                                   {autoPackshotEnabled && (
                                      <div className="mt-2 flex items-center gap-2">
                                         <button
                                            type="button"
                                            className="w-7 h-7 rounded border border-blue-700/60 text-blue-300 hover:bg-blue-500/10 disabled:opacity-40"
                                            onClick={(e) => { e.preventDefault(); setAutoPackshotCount(prev => Math.max(1, prev - 1)); }}
                                            disabled={autoEffectivePackshotCount <= 1}
                                         >-</button>
                                         <span className="w-16 text-center text-xs text-blue-200">{autoEffectivePackshotCount} ảnh</span>
                                         <button
                                            type="button"
                                            className="w-7 h-7 rounded border border-zinc-700 text-zinc-500 cursor-not-allowed opacity-40"
                                            disabled
                                            title="Không cho tăng vượt số ảnh/prompt hiện có"
                                         >+</button>
                                         <span className="text-[9px] text-zinc-500">Chỉ giảm, tối đa {autoPackshotMaxCount}</span>
                                      </div>
                                   )}
                                </div>
                             </label>
                          </div>

                          {/* Model Pictures */}
                          <div className="p-3 bg-pink-900/20 border border-pink-700/30 rounded-lg mb-2">
                             <label className="flex items-center gap-3 cursor-pointer group">
                                <input
                                   type="checkbox"
                                   checked={autoModelEnabled}
                                   onChange={(e) => {
                                      setAutoModelEnabled(e.target.checked);
                                      if (e.target.checked) setAutoModelCount(autoModelMaxCount);
                                   }}
                                   className="w-5 h-5 rounded border-pink-700 text-pink-500 focus:ring-pink-500 bg-zinc-800"
                                />
                                <div className="flex-1">
                                   <div className="flex items-center gap-2">
                                      <span className="text-lg">👗</span>
                                      <span className="text-sm font-medium text-pink-400 group-hover:text-pink-300 transition-colors">
                                         Model Pictures
                                      </span>
                                   </div>
                                   <p className="text-[10px] text-zinc-500 mt-0.5">
                                      {autoEffectiveModelCount}/{autoModelMaxCount} poses với người mẫu mặc/đi sản phẩm
                                   </p>
                                   {autoModelEnabled && (
                                      <div className="mt-2 flex items-center gap-2">
                                         <button
                                            type="button"
                                            className="w-7 h-7 rounded border border-pink-700/60 text-pink-300 hover:bg-pink-500/10 disabled:opacity-40"
                                            onClick={(e) => { e.preventDefault(); setAutoModelCount(prev => Math.max(1, prev - 1)); }}
                                            disabled={autoEffectiveModelCount <= 1}
                                         >-</button>
                                         <span className="w-16 text-center text-xs text-pink-200">{autoEffectiveModelCount} ảnh</span>
                                         <button
                                            type="button"
                                            className="w-7 h-7 rounded border border-zinc-700 text-zinc-500 cursor-not-allowed opacity-40"
                                            disabled
                                            title="Không có prompt cho ảnh vượt quá số pose hiện có"
                                         >+</button>
                                         <span className="text-[9px] text-zinc-500">Chỉ giảm, không tạo prompt ảnh thứ {autoModelMaxCount + 1}</span>
                                      </div>
                                   )}
                                </div>
                             </label>
                          </div>

                          {/* Allegro Composite */}
                          <div className="p-3 bg-orange-900/20 border border-orange-700/30 rounded-lg mb-2">
                             <label className="flex items-center gap-3 cursor-pointer group">
                                <input
                                   type="checkbox"
                                   checked={autoAllegroEnabled}
                                   onChange={(e) => setAutoAllegroEnabled(e.target.checked)}
                                   className="w-5 h-5 rounded border-orange-700 text-orange-500 focus:ring-orange-500 bg-zinc-800"
                                />
                                <div className="flex-1">
                                   <div className="flex items-center gap-2">
                                      <span className="text-lg">🛒</span>
                                      <span className="text-sm font-medium text-orange-400 group-hover:text-orange-300 transition-colors">
                                         Allegro Composite
                                      </span>
                                   </div>
                                   <p className="text-[10px] text-zinc-500 mt-0.5">
                                      Composite ảnh chính cho listing Allegro (1 ảnh)
                                   </p>
                                </div>
                             </label>
                          </div>

                          {/* 3D Detail — show if module supports it */}
                          {(() => { try { return !!getProductType(autoProductType).capabilities.threeDDetail; } catch { return false; } })() && (
                          <div className="p-3 bg-purple-900/20 border border-purple-700/30 rounded-lg mb-0">
                             <label className="flex items-center gap-3 cursor-pointer group">
                                <input
                                   type="checkbox"
                                   checked={auto3DDetailEnabled}
                                   onChange={(e) => setAuto3DDetailEnabled(e.target.checked)}
                                   className="w-5 h-5 rounded border-purple-700 text-purple-500 focus:ring-purple-500 bg-zinc-800"
                                />
                                <div className="flex-1">
                                   <div className="flex items-center gap-2">
                                      <span className="text-lg">🔮</span>
                                      <span className="text-sm font-medium text-purple-400 group-hover:text-purple-300 transition-colors">
                                         3D Detail Image
                                      </span>
                                   </div>
                                   <p className="text-[10px] text-zinc-500 mt-0.5">
                                      3D visualization construction details (module-specific, 1 ảnh)
                                   </p>
                                </div>
                             </label>
                          </div>
                          )}
                       </div>

                       {/* Leather Material Enhancement */}
                       <div className="mt-3 p-3 bg-amber-900/20 border border-amber-700/30 rounded-xl">
                          <label className="flex items-center gap-3 cursor-pointer group">
                             <input
                                type="checkbox"
                                checked={autoLeatherMode}
                                onChange={(e) => setAutoLeatherMode(e.target.checked)}
                                className="w-5 h-5 rounded border-amber-700 text-amber-500 focus:ring-amber-500 bg-zinc-800"
                             />
                             <div className="flex-1">
                                <div className="flex items-center gap-2">
                                   <span className="text-lg">🐄</span>
                                   <span className="text-sm font-medium text-amber-400 group-hover:text-amber-300 transition-colors">
                                      Genuine Leather
                                   </span>
                                </div>
                                <p className="text-[10px] text-zinc-500 mt-0.5">
                                   Add leather badge + enhance material details (grain, texture, soft shine)
                                </p>
                             </div>
                          </label>
                       </div>


                       {/* ========== AI MODEL SETTINGS ========== */}
                       <div className="mt-4 p-3 bg-zinc-800/50 border border-zinc-700 rounded-xl 2xl:col-span-2">
                          <h4 className="text-sm font-semibold text-zinc-200 mb-1 flex items-center gap-2">
                             <span className="text-base">🤖</span>
                             Cài đặt AI Model
                          </h4>
                          <p className="text-[11px] text-zinc-500 mb-3 leading-snug">
                             Flow chạy 2 bước: <b className="text-zinc-400">(1) Prompt Model</b> phân tích ảnh + viết mô tả, rồi <b className="text-zinc-400">(2) Image Model</b> render ảnh thật. Bước 1 rẻ, bước 2 đắt.
                          </p>

                          {/* Image Provider Selector — gemini vs openai */}
                          <div className="mb-3 p-2 bg-zinc-900/60 rounded-lg border border-zinc-700">
                             <label className="block text-xs font-medium text-emerald-400 mb-2 flex items-center gap-2">
                                <span className="text-base">🎨</span>
                                Image Provider <span className="text-[9px] text-zinc-500 font-normal">(module-supported)</span>
                             </label>
                             <div className="grid grid-cols-2 gap-2 mb-2">
                                <button
                                   className={`p-2 rounded border-2 text-xs transition-all ${autoImageProvider === 'gemini' ? 'border-blue-500 bg-blue-500/10 text-blue-300' : 'border-zinc-700 hover:border-zinc-500 text-zinc-400'}`}
                                   onClick={() => setAutoImageProvider('gemini')}
                                >
                                   🟦 Gemini Image <span className="block text-[9px] text-zinc-500">3.1 Flash / Pro only · 1K/2K</span>
                                </button>
                                <button
                                   className={`p-2 rounded border-2 text-xs transition-all ${autoImageProvider === 'openai' ? 'border-emerald-500 bg-emerald-500/10 text-emerald-300' : 'border-zinc-700 hover:border-zinc-500 text-zinc-400'}`}
                                   onClick={() => setAutoImageProvider('openai')}
                                >
                                   🟢 GPT Image <span className="block text-[9px] text-zinc-500">Prompt + input + output · total</span>
                                </button>
                             </div>
                             <div className="mb-2 rounded-lg border border-zinc-700 bg-zinc-950/50 p-2">
                                <div className="flex items-start justify-between gap-2">
                                   <p className="text-[10px] text-zinc-300 leading-snug">
                                      <b className="text-yellow-300">Default cho {autoProductType}:</b> {autoImageDefaults.geminiModel}
                                      {autoImageProvider === 'openai' && ` · GPT ${autoImageDefaults.openaiModelSize} model / ${autoImageDefaults.openaiAllegroSize} Allegro`}
                                   </p>
                                   <button
                                      type="button"
                                      className="shrink-0 px-2 py-1 rounded border border-yellow-600/40 text-[9px] text-yellow-300 hover:bg-yellow-500/10"
                                      onClick={() => applyImageDefaultsForProductType(autoProductType)}
                                   >
                                      Apply
                                   </button>
                                </div>
                                <p className="mt-1 text-[9px] text-zinc-500 leading-tight">{autoImageDefaults.reasonVi}</p>
                             </div>
                             {autoImageProvider === 'openai' && (
                                <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_240px] gap-3 items-start">
                                   <div className="space-y-3">
                                      <div>
                                      <label className="block text-[10px] text-emerald-400 mb-1">OpenAI model</label>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                         {OPENAI_IMAGE_MODEL_OPTIONS.map(option => (
                                            <button
                                               key={option.value}
                                               type="button"
                                               className={`p-2 rounded border text-left transition-all ${
                                                  autoOpenaiModel === option.value
                                                     ? 'border-emerald-500 bg-emerald-500/15 text-emerald-200'
                                                     : 'border-zinc-700 text-zinc-400 hover:border-zinc-500'
                                               }`}
                                               onClick={() => setAutoOpenaiModel(option.value)}
                                            >
                                               <div className="flex items-center gap-2">
                                                  <span className="text-[11px] font-semibold">{option.label}</span>
                                                  <span className="ml-auto text-[8px] uppercase tracking-wide text-zinc-500">{option.badge}</span>
                                               </div>
                                               <p className="mt-0.5 text-[9px] leading-snug text-zinc-500">{option.desc}</p>
                                            </button>
                                         ))}
                                      </div>
                                   </div>

                                   <div>
                                      <label className="block text-[10px] text-emerald-400 mb-1">Model/catalog ratio</label>
                                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                                         {autoOpenaiSizeOptions.map(option => {
                                            const cost = estimateOpenAIImageRequestCostBreakdown(autoOpenaiModel, autoOpenaiQuality, option.value, {
                                               promptTokens: DEFAULT_OPENAI_IMAGE_PROMPT_TOKENS,
                                               inputImageCount: autoOpenaiInputImageCount,
                                               inputImageTokens: autoOpenaiInputImageTokens,
                                            }).totalCost;
                                            return (
                                               <button
                                                  key={option.value}
                                                  type="button"
                                                  className={`py-1.5 px-1 rounded text-[10px] border transition-all ${
                                                     autoOpenaiSize === option.value
                                                        ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                                                        : 'border-zinc-700 text-zinc-400 hover:border-zinc-500'
                                                  }`}
                                                  onClick={() => setAutoOpenaiSize(option.value as Exclude<OpenAIImageSize, 'auto'>)}
                                               >
                                                  <span className="block font-medium">{option.label}</span>
                                                  <span className="block text-[8px] text-zinc-500">{option.desc}</span>
                                                  <span className="block text-[8px] text-zinc-500">{formatOpenAIImageCost(cost)}/output total</span>
                                               </button>
                                            );
                                          })}
                                      </div>
                                   </div>

                                   <div>
                                      <label className="block text-[10px] text-emerald-400 mb-1">Allegro ratio</label>
                                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                                         {autoOpenaiSizeOptions.map(option => {
                                            const cost = estimateOpenAIImageRequestCostBreakdown(autoOpenaiModel, autoOpenaiQuality, option.value, {
                                               promptTokens: DEFAULT_OPENAI_IMAGE_PROMPT_TOKENS,
                                               inputImageCount: autoOpenaiInputImageCount,
                                               inputImageTokens: autoOpenaiInputImageTokens,
                                            }).totalCost;
                                            return (
                                               <button
                                                  key={option.value}
                                                  type="button"
                                                  className={`py-1.5 px-1 rounded text-[10px] border transition-all ${
                                                     autoOpenaiAllegroSize === option.value
                                                        ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                                                        : 'border-zinc-700 text-zinc-400 hover:border-zinc-500'
                                                  }`}
                                                  onClick={() => setAutoOpenaiAllegroSize(option.value as Exclude<OpenAIImageSize, 'auto'>)}
                                               >
                                                  <span className="block font-medium">{option.label}</span>
                                                  <span className="block text-[8px] text-zinc-500">{option.desc}</span>
                                                  <span className="block text-[8px] text-zinc-500">{formatOpenAIImageCost(cost)}/output total</span>
                                               </button>
                                            );
                                         })}
                                      </div>
                                      <p className="mt-1 text-[9px] text-zinc-500 leading-tight">
                                         Khuyến nghị Allegro: 1:1 square. Model/catalog có thể portrait cho hàng mặc/đeo.
                                      </p>
                                   </div>

                                   <div>
                                      <label className="block text-[10px] text-emerald-400 mb-1">Quality</label>
                                      <div className="grid grid-cols-3 gap-1">
                                         {(['low', 'medium', 'high'] as const).map(q => {
                                            const cost = estimateOpenAIImageRequestCostBreakdown(autoOpenaiModel, q, autoOpenaiSize, {
                                               promptTokens: DEFAULT_OPENAI_IMAGE_PROMPT_TOKENS,
                                               inputImageCount: autoOpenaiInputImageCount,
                                               inputImageTokens: autoOpenaiInputImageTokens,
                                            }).totalCost;
                                            return (
                                               <button
                                                  key={q}
                                                  type="button"
                                                  className={`py-1 rounded text-[11px] border transition-all ${autoOpenaiQuality === q ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300' : 'border-zinc-700 text-zinc-400 hover:border-zinc-500'}`}
                                                  onClick={() => setAutoOpenaiQuality(q)}
                                               >
                                                  {q === 'low' ? '⚡ Low' : q === 'medium' ? '⚖️ Medium' : '💎 High'}
                                                  <span className="block text-[8px] text-zinc-500">{formatOpenAIImageCost(cost)}/output total</span>
                                               </button>
                                            );
                                         })}
                                      </div>
                                   </div>
                                   </div>

                                   <div className="xl:sticky xl:top-4 rounded-lg border border-emerald-700/40 bg-emerald-950/25 p-3 shadow-lg shadow-emerald-950/20">
                                      <div className="flex items-start justify-between gap-2 mb-2">
                                         <div>
                                            <p className="text-[11px] font-semibold text-emerald-200">OpenAI cost / output</p>
                                            <p className="text-[9px] text-zinc-500 leading-snug">
                                               {autoOpenaiModelOption.label} · model {autoOpenaiSize} · Allegro {autoOpenaiAllegroSize} · {autoOpenaiQuality}
                                            </p>
                                         </div>
                                         <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                            {autoOpenaiEstimatedImageCount} out
                                         </span>
                                      </div>
                                      <div className="space-y-1">
                                         {autoOpenaiPriceRows.map(row => (
                                            <div key={row.label} className="flex items-start justify-between gap-2 border-b border-emerald-900/40 pb-1 last:border-b-0">
                                               <div className="min-w-0">
                                                  <p className="text-[10px] text-zinc-300">{row.label}</p>
                                                  <p className="text-[8px] text-zinc-500 leading-tight break-words">{row.meta}</p>
                                               </div>
                                               <span className="text-[10px] font-mono text-emerald-200 whitespace-nowrap">{row.amount}</span>
                                            </div>
                                         ))}
                                      </div>
                                      <div className="mt-2 pt-2 border-t border-emerald-700/40">
                                         <div className="flex items-center justify-between gap-2">
                                            <span className="text-[11px] font-semibold text-emerald-100">Model / output</span>
                                            <span className="text-sm font-bold text-emerald-300">{formatOpenAIImageCost(autoOpenaiCostBreakdown.totalCost)}</span>
                                         </div>
                                         <div className="flex items-center justify-between gap-2 mt-1">
                                            <span className="text-[10px] text-zinc-500">Allegro / output</span>
                                            <span className="text-[11px] font-mono text-emerald-200">{formatOpenAIImageCost(autoOpenaiAllegroCostBreakdown.totalCost)}</span>
                                         </div>
                                         <div className="flex items-center justify-between gap-2 mt-1">
                                            <span className="text-[10px] text-zinc-500">Run total</span>
                                            <span className="text-[11px] font-mono text-yellow-300">{formatOpenAIImageCost(autoOpenaiEstimatedRunCost)}</span>
                                         </div>
                                      </div>
                                      <p className="mt-2 text-[8px] text-zinc-500 leading-tight">
                                         Estimate gồm prompt input + image input + image output. Actual usage/cost vẫn lấy từ backend sau khi OpenAI trả usage.
                                      </p>
                                   </div>
                                </div>
                             )}
                          </div>

                          {/* Prompt Model Selector (Step 1: Text analysis) */}
                          <div className="mb-4">
                             <label className="block text-xs font-medium text-sky-400 mb-1 flex items-center gap-2">
                                <span className="text-base">📝</span>
                                Prompt Model <span className="text-[9px] text-zinc-500 font-normal">(bước 1 · phân tích ảnh → viết prompt)</span>
                             </label>
                             <p className="text-[10px] text-zinc-500 mb-2 leading-snug">
                                AI đọc ảnh sản phẩm của bạn rồi viết 1 đoạn prompt chi tiết (chất liệu, màu, chi tiết thiết kế) để truyền cho Image Model ở bước sau.
                             </p>
                             <div className="grid grid-cols-1 gap-1.5">
                                {[
                                   {
                                      value: 'gemini-3.1-pro-preview',
                                      label: 'Pro 3.1',
                                      desc: 'Phân tích sâu nhất · khuyên dùng mặc định · reasoning chất lượng cao cho mọi sản phẩm',
                                      icon: '🚀',
                                   },
                                   {
                                      value: 'gemini-3-flash-preview',
                                      label: 'Flash 3',
                                      desc: 'Nhanh + rẻ · viết prompt đủ tốt cho đa số giày/quần áo · dùng khi cần tiết kiệm',
                                      icon: '⚡',
                                   },
                                   {
                                      value: 'gemini-3.1-flash-lite-preview',
                                      label: 'Flash Lite 3.1',
                                      desc: 'Rẻ nhất · cực nhanh · dùng khi cần batch khối lượng lớn, prompt đơn giản',
                                      icon: '💨',
                                   },
                                   {
                                      value: 'gemini-3-pro-preview',
                                      label: 'Pro 3',
                                      desc: 'Phân tích sâu · chậm + đắt · dùng khi Pro 3.1 không khả dụng',
                                      icon: '🧠',
                                   },
                                ].map((option) => (
                                   <button
                                      key={option.value}
                                      type="button"
                                      className={`p-2 rounded-lg border-2 transition-all text-left ${
                                         autoPromptModel === option.value
                                            ? 'border-sky-500 bg-sky-500/10'
                                            : 'border-zinc-700 hover:border-zinc-500'
                                      }`}
                                      onClick={() => setAutoPromptModel(option.value)}
                                   >
                                      <div className="flex items-center gap-2 mb-0.5">
                                         <span className="text-sm">{option.icon}</span>
                                         <span className={`text-xs font-medium ${autoPromptModel === option.value ? 'text-sky-400' : 'text-zinc-300'}`}>
                                            {option.label}
                                         </span>
                                         <span className="text-[8px] text-zinc-500 font-mono ml-auto truncate">{option.value}</span>
                                      </div>
                                      <p className="text-[10px] text-zinc-500 ml-5 leading-snug">{option.desc}</p>
                                   </button>
                                ))}
                             </div>
                          </div>

                          {/* Image Model Selector (Step 2: Render image) */}
                          <div>
                             <label className="block text-xs font-medium text-emerald-400 mb-1 flex items-center gap-2">
                                <span className="text-base">🖼️</span>
                                Image Model <span className="text-[9px] text-zinc-500 font-normal">(bước 2 · render ảnh packshot / model / Allegro / 3D)</span>
                             </label>
                             <p className="text-[10px] text-zinc-500 mb-2 leading-snug">
                                AI dùng prompt từ bước 1 + ảnh gốc để sinh ra ảnh cuối cùng. Chất lượng ảnh phụ thuộc chủ yếu vào model này → ưu tiên chọn kỹ.
                             </p>
                             {autoImageProvider === 'gemini' ? (
                                <div className="grid grid-cols-1 gap-1.5">
                                   {[
                                      {
                                         value: 'gemini-3.1-flash-image-preview',
                                         label: 'Flash Image 3.1',
                                         desc: 'Model production tối thiểu · cân bằng chất lượng/chi phí · dùng cho batch và sản phẩm đơn giản',
                                         icon: '⚡',
                                      },
                                      {
                                         value: 'gemini-3-pro-image-preview',
                                         label: 'Pro Image 3',
                                         desc: 'Chất lượng cao · $0.134 1K/2K, $0.24 4K · dùng cho ảnh final show-off sản phẩm',
                                         icon: '💎',
                                      },
                                   ].map((option) => (
                                      <button
                                         key={option.value}
                                         type="button"
                                         className={`p-2 rounded-lg border-2 transition-all text-left ${
                                            autoImageModel === option.value
                                               ? 'border-emerald-500 bg-emerald-500/10'
                                               : 'border-zinc-700 hover:border-zinc-500'
                                         }`}
                                         onClick={() => setAutoImageModel(option.value)}
                                      >
                                         <div className="flex items-center gap-2 mb-0.5">
                                            <span className="text-sm">{option.icon}</span>
                                            <span className={`text-xs font-medium ${autoImageModel === option.value ? 'text-emerald-400' : 'text-zinc-300'}`}>
                                               {option.label}
                                            </span>
                                            <span className="text-[8px] text-zinc-500 font-mono ml-auto truncate">{option.value}</span>
                                         </div>
                                         <p className="text-[10px] text-zinc-500 ml-5 leading-snug">{option.desc}</p>
                                      </button>
                                   ))}
                                </div>
                             ) : (
                                <div className="p-2 rounded-lg border border-emerald-700/40 bg-emerald-950/20">
                                   <p className="text-[10px] text-emerald-200 leading-snug">
                                      OpenAI render đang dùng <b>{autoOpenaiModelOption.label}</b>. Model, quality và output ratio được chọn ở phần Image Provider phía trên.
                                   </p>
                                </div>
                             )}
                          </div>

                          <div className="mt-3 p-2 bg-amber-900/20 border border-amber-700/30 rounded-lg">
                             <p className="text-[10px] text-amber-300/90 leading-snug">
                                💡 <b>Mẹo tiết kiệm:</b> với Gemini chỉ dùng Flash Image 3.1 trở lên; các model ảnh 1K cũ bị loại khỏi production. Với OpenAI, dùng GPT Image 1 Mini hoặc GPT Image 2 Low/landscape cho nháp.
                             </p>
                          </div>
                       </div>
                    </div>
                 </div>

                 {/* Source Images Section */}
                 <div className="glass-panel p-4 xl:p-5 rounded-xl min-w-0">
                    <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
                       <h3 className="text-lg font-semibold flex items-center gap-2">
                          <Upload size={20} className="text-yellow-500" />
                          {autoUploadCopy.sourceImagesTitle}
                       </h3>
                       <div className="flex items-center gap-1 text-[10px] text-zinc-500">
                          <span>{autoUploadCopy.languageLabel}</span>
                          {(['vi', 'en'] as AutoUploadLanguage[]).map(lang => (
                             <button
                                key={lang}
                                type="button"
                                onClick={() => setAutoUploadLanguage(lang)}
                                className={`px-2 py-0.5 rounded border transition-colors ${
                                   autoUploadLanguage === lang
                                      ? 'border-yellow-500 bg-yellow-500/15 text-yellow-300'
                                      : 'border-zinc-700 text-zinc-400 hover:border-zinc-500'
                                }`}
                             >
                                {lang.toUpperCase()}
                             </button>
                          ))}
                       </div>
                    </div>

                    {/* ========== BATCH QUEUE PANEL ========== */}
                    <div className="mb-4 p-4 bg-indigo-900/15 rounded-xl border border-indigo-700/40">
                       <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                          <div className="flex items-center gap-2 flex-wrap">
                             <span className="text-base">📋</span>
                             <span className="text-sm font-semibold text-indigo-300">Batch Queue</span>
                             {batchQueue.items.length > 0 && (
                                <span className="text-xs px-2 py-0.5 rounded bg-indigo-900/40 text-indigo-300 border border-indigo-700/50">
                                   {formatBatchProgress(batchQueue)}
                                </span>
                             )}
                             <label className="flex items-center gap-1 text-[11px] text-purple-300 cursor-pointer">
                                <input
                                   type="checkbox"
                                   checked={batchAutoDetect}
                                   onChange={e => setBatchAutoDetect(e.target.checked)}
                                   className="w-3 h-3 rounded border-purple-700 text-purple-500 focus:ring-purple-500 bg-zinc-800"
                                />
                                🪄 Auto-detect DB+image
                             </label>
	                          </div>
	                          <div className="flex items-center gap-2">
	                             {fullAutoBatchRunning ? (
	                                <button
	                                   onClick={handleStopFullAutoBatch}
	                                   className="text-xs text-yellow-200 hover:text-white px-2 py-1 rounded border border-yellow-600/60 bg-yellow-900/30"
	                                >Stop after current</button>
	                             ) : (
	                                <button
	                                   onClick={() => handleRunFullAutoBatch()}
	                                   disabled={!canRunFullAutoBatch}
	                                   className="text-xs text-white px-2 py-1 rounded border border-purple-500/60 bg-purple-600 hover:bg-purple-500 disabled:bg-zinc-700 disabled:border-zinc-600 disabled:text-zinc-400 disabled:cursor-not-allowed"
	                                >Full Auto</button>
	                             )}
	                             {batchQueue.items.length > 0 && (
	                                <button
	                                   onClick={handleBatchClear}
	                                   disabled={fullAutoBatchRunning}
	                                   className="text-xs text-red-400 hover:text-red-300 disabled:text-zinc-500 disabled:border-zinc-700 disabled:cursor-not-allowed px-2 py-1 rounded border border-red-700/50"
	                                >Clear queue</button>
	                             )}
                             <button
                                onClick={() => setBatchPanelOpen(v => !v)}
                                disabled={fullAutoBatchRunning}
                                className="text-xs text-indigo-400 hover:text-indigo-300 disabled:text-zinc-500 disabled:border-zinc-700 disabled:cursor-not-allowed px-2 py-1 rounded border border-indigo-700/50"
                             >{batchPanelOpen ? 'Đóng' : (batchQueue.items.length === 0 ? 'Tạo batch' : 'Edit')}</button>
                          </div>
                       </div>

                       {batchPanelOpen && (
                          <div>
                             <p className="text-[11px] text-zinc-400 mb-2">
                                Paste danh sách product ID (hoặc text bất kỳ chứa ID 5-7 chữ số). Code tự extract + dedupe + làm tuần tự.
                             </p>
                             <textarea
                                value={batchInputText}
                                onChange={(e) => setBatchInputText(e.target.value)}
                                placeholder={"VD:\n472556\n534052\n475799\n\nHoặc paste link/text:\nhttps://royalfashion.pl/product/472556\nProduct 534052 — kiểm tra ảnh"}
                                className="w-full h-32 px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-zinc-200 text-sm font-mono placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
                             />
                             <div className="flex items-center justify-between mt-2">
                                <span className="text-xs text-zinc-500">
                                   {(() => {
                                      const ids = batchInputIds;
                                      return ids.length === 0 ? 'Chưa detect được ID nào' : `Detected: ${ids.length} ID${ids.length > 1 ? 's' : ''} → ${ids.slice(0, 5).join(', ')}${ids.length > 5 ? '...' : ''}`;
                                   })()}
                                </span>
	                                <button
	                                   onClick={handleBatchBegin}
	                                   disabled={fullAutoBatchRunning || batchInputIds.length === 0}
	                                   className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-700 disabled:cursor-not-allowed text-white text-sm font-bold rounded-lg flex items-center gap-2"
	                                >
	                                   <Zap size={14} />
	                                   Begin batch ({batchInputIds.length})
	                                </button>
	                                <button
	                                   onClick={() => handleRunFullAutoBatch({ forceInputQueue: true })}
	                                   disabled={fullAutoBatchRunning || batchInputIds.length === 0}
	                                   className="px-4 py-2 bg-purple-600 hover:bg-purple-500 disabled:bg-zinc-700 disabled:cursor-not-allowed text-white text-sm font-bold rounded-lg flex items-center gap-2"
	                                   title="Load từng product, auto-select refs, generate, upload ordered, rồi next."
	                                >
	                                   {fullAutoBatchRunning ? <Loader2 size={14} className="animate-spin" /> : <Cpu size={14} />}
	                                   Full Auto ({batchInputIds.length})
	                                </button>
	                             </div>
	                          </div>
                       )}

	                       {batchQueue.items.length > 0 && !batchPanelOpen && (
	                          <div className="grid grid-cols-5 md:grid-cols-10 gap-1 mt-2">
	                             {batchQueue.items.map((it, i) => (
                                <div
                                   key={i}
                                   className={`px-2 py-1 rounded text-[10px] text-center border ${
                                      it.status === 'done' ? 'bg-emerald-900/30 border-emerald-700/50 text-emerald-300' :
                                      it.status === 'skipped' ? 'bg-zinc-800 border-zinc-700 text-zinc-500 line-through' :
                                      it.status === 'failed' ? 'bg-red-950/40 border-red-700/60 text-red-300' :
                                      it.status === 'in_progress' ? 'bg-yellow-900/30 border-yellow-500 text-yellow-300 ring-1 ring-yellow-500/40 font-bold' :
                                      'bg-zinc-900 border-zinc-700 text-zinc-400'
                                   }`}
                                   title={`${it.productId} — ${it.status}`}
                                >
                                   {it.productId}
                                </div>
	                             ))}
	                          </div>
	                       )}

	                       {(fullAutoBatchRunning || fullAutoBatchStatus || fullAutoBatchError) && (
	                          <div className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
	                             fullAutoBatchError
	                                ? 'border-red-700/60 bg-red-950/30 text-red-200'
	                                : fullAutoBatchRunning
	                                  ? 'border-purple-600/60 bg-purple-950/30 text-purple-100'
	                                  : 'border-zinc-700 bg-zinc-900/60 text-zinc-300'
	                          }`}>
	                             <div className="flex items-center justify-between gap-2">
	                                <span className="font-semibold">Full auto batch</span>
	                                <span className="uppercase text-[10px] tracking-wide text-zinc-400">{fullAutoBatchPhase}</span>
	                             </div>
	                             <p className="mt-1 text-[11px] leading-relaxed">
	                                {fullAutoBatchError || fullAutoBatchStatus}
	                             </p>
	                          </div>
	                       )}
	                    </div>

                    {/* Product Search by ID */}
                    <div className="mb-4 p-4 bg-zinc-800/50 rounded-xl border border-zinc-700">
                       <label className="block text-sm font-medium text-zinc-400 mb-2">
                          Search by Product ID
                       </label>
                       <div className="flex gap-2">
                          <input
                             type="text"
                             placeholder="Enter Product ID (e.g., 553730)"
                             value={productSearchId}
                             onChange={(e) => setProductSearchId(e.target.value)}
                             onKeyDown={(e) => e.key === 'Enter' && handleProductSearch()}
                             className="flex-1 px-4 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500"
                             disabled={productSearchLoading}
                          />
                          <button
	                             onClick={() => handleProductSearch()}
                             disabled={productSearchLoading || !productSearchId.trim()}
                             className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-700 disabled:cursor-not-allowed text-white rounded-lg flex items-center gap-2 transition-colors"
                          >
                             {productSearchLoading ? (
                                <>
                                   <Loader2 size={16} className="animate-spin" />
                                   Loading...
                                </>
                             ) : (
                                <>
                                   <Search size={16} />
                                   Search
                                </>
                             )}
                          </button>
                       </div>

                       <div className="mt-4">
                          <label className="block text-sm font-medium text-zinc-400 mb-2">
                             Đối tượng / giới tính
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                             {PRODUCT_AUDIENCE_OPTIONS.map((option) => (
                                <button
                                   key={option.value}
                                   type="button"
                                   onClick={() => setAutoProductAudience(option.value)}
                                   className={`p-3 rounded-lg border-2 transition-all text-left ${
                                      autoProductAudience === option.value
                                         ? 'border-emerald-500 bg-emerald-500/10'
                                         : 'border-zinc-700 hover:border-zinc-500'
                                   }`}
                                   title={option.descriptionVi}
                                >
                                   <span className={`block text-sm font-semibold ${autoProductAudience === option.value ? 'text-emerald-300' : 'text-zinc-200'}`}>
                                      {option.labelVi}
                                   </span>
                                   <span className="block text-[10px] text-zinc-500 mt-0.5">
                                      {option.labelEn}
                                   </span>
                                </button>
                             ))}
                          </div>
                       </div>

                       {/* Error Message */}
                       {productSearchError && (
                          <p className="mt-2 text-sm text-red-400">{productSearchError}</p>
                       )}

                       {/* Loaded Product Info */}
                       {loadedProductInfo && !productSearchError && (
                          <div className="mt-2">
                             <p className="text-sm text-green-400">
                                Loaded: {loadedProductInfo.code} - {loadedProductInfo.name} ({autoRetouchFiles.length} images)
                             </p>
                          </div>
                       )}
                    </div>

                    {/* Drag & Drop Area */}
                    <div className="relative border-2 border-dashed border-zinc-700 hover:border-yellow-500/50 rounded-xl p-8 transition-colors mb-4">
                       <input
                          type="file"
                          multiple
                          accept="image/png,image/jpeg,image/webp"
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                          onChange={async (e) => {
                             const files = Array.from(e.target.files || []);
                             if (files.length > 0) {
                                setAutoRetouchFiles(files);
                                setAutoRetouchSourceOrigin('manual');
                                setLoadedProductInfo(null);
                                setSelectedMasterIndex(0);
                                // Create previews and get dimensions
                                const previews: string[] = [];
                                const dimensions: {width: number; height: number}[] = [];

                                for (const file of files) {
                                   const url = URL.createObjectURL(file);
                                   previews.push(url);

                                   // Get image dimensions
                                   const dim = await new Promise<{width: number; height: number}>((resolve) => {
                                      const img = new Image();
                                      img.onload = () => resolve({ width: img.width, height: img.height });
                                      img.onerror = () => resolve({ width: 0, height: 0 });
                                      img.src = url;
                                   });
                                   dimensions.push(dim);
                                }

                                setAutoRetouchPreviews(previews);
                                setAutoRetouchDimensions(dimensions);
                                setAutoRefSelected(files.map(() => false)); // default: NONE — user clicks to add ref
                                setAutoReferenceSelectionNote(null);
                                setAutoOriginalR2Status(files.map(() => 'idle'));
                                // Reset results
                                setAutoPackshotResults([]);
                                setAutoQuickModelResults([]);
                                setAutoAllegroResult(null);
                                setAutoAllegroSquareResult(null);
                                setAutoAllegroSquareResultDimensions(null);
                                setAuto3DDetailResult(null);
                                setAutoRetouchProgress({ step: 'idle', current: 0, total: 0, detail: '' });
                             }
                          }}
                       />
                       <div className="text-center">
                          <ImageIcon size={48} className="mx-auto mb-4 text-zinc-600" />
                          <p className="text-zinc-400 mb-2">{autoUploadCopy.sourceDropText}</p>
                          <p className="text-xs text-zinc-600">{autoUploadCopy.sourceHelpText}</p>
                       </div>
                    </div>

                    {/* ===== Save original images to R2 + media_assets ===== */}
                    {autoRetouchFiles.length > 0 && (
                       <div className="mb-4 p-3 bg-cyan-900/15 border border-cyan-700/40 rounded-lg flex flex-col md:flex-row md:items-center gap-3">
                          <div className="flex-1">
                             <div className="flex items-center gap-2 mb-1">
                                <Upload size={16} className="text-cyan-400" />
                                <span className="text-sm font-semibold text-cyan-300">
                                   {autoUploadCopy.originalsTitle}
                                </span>
                                <span className="text-xs px-2 py-0.5 rounded bg-cyan-900/40 text-cyan-300 border border-cyan-700/50">
                                   {autoOriginalR2Status.filter(s => s === 'done').length}/{autoRetouchFiles.length}
                                </span>
                             </div>
                             <p className="text-[11px] text-zinc-400">
                                {autoUploadCopy.originalsDescription}
                             </p>
                          </div>
                          <select
                             value={autoOriginalR2AssetRole}
                             onChange={(e) => setAutoOriginalR2AssetRole(e.target.value)}
                             disabled={autoOriginalR2Loading}
                             className="px-3 py-2 bg-zinc-900 border border-cyan-700/50 rounded-lg text-cyan-200 text-xs focus:outline-none focus:border-cyan-500"
                             title="Asset role — gắn nhãn loại ảnh trong media_assets"
                          >
                             <option value="other">other (chung)</option>
                             <option value="packshot">packshot</option>
                             <option value="model">model</option>
                             <option value="lifestyle">lifestyle</option>
                             <option value="group">group</option>
                             <option value="icon">icon</option>
                             <option value="3d_detail">3d_detail</option>
                             <option value="auction">auction (Allegro)</option>
                             <option value="no_background">no_background</option>
                          </select>
                          <Button
                             className="bg-cyan-600 hover:bg-cyan-500 text-white whitespace-nowrap"
                             icon={autoOriginalR2Loading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                             onClick={handleUploadOriginalsToR2}
                             disabled={autoOriginalR2Loading}
                          >
                             {autoOriginalR2Loading
                                ? `${autoUploadCopy.originalsLoadingPrefix} (${autoOriginalR2Status.filter(s => s === 'done').length}/${autoRetouchFiles.length})`
                                : autoUploadCopy.originalsButton}
                          </Button>
                       </div>
                    )}

                    {/* File Preview Grid */}
                    {autoRetouchFiles.length > 0 && (
                       <div className="mb-4">
                          <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                             <p className="text-sm text-zinc-400">
                                Click ảnh để chọn làm reference (click lần 2 = bỏ chọn). Double-click = zoom.
                             </p>
                             <div className="flex items-center gap-2">
                                <span className="text-xs px-2 py-1 rounded bg-emerald-900/30 border border-emerald-700/50 text-emerald-300 font-semibold">
                                   {autoRefSelected.filter(Boolean).length}/{autoRetouchFiles.length} refs đã chọn
                                </span>
                                <button
                                   className="text-xs text-purple-300 hover:text-purple-200 disabled:text-zinc-500 flex items-center gap-1 px-2 py-1 rounded border border-purple-700/50 disabled:border-zinc-700"
                                   onClick={() => handleAiSelectReferences()}
                                   disabled={autoReferenceSelecting || autoRetouchFiles.length === 0}
                                   title="Dùng Gemini Flash 3 chọn tối đa 2 ảnh reference sạch nhất."
                                >
                                   {autoReferenceSelecting ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                                   AI chọn 2 refs
                                </button>
                                <button
                                   className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
                                   onClick={() => {
                                      autoRetouchPreviews.forEach(url => URL.revokeObjectURL(url));
                                      setAutoRetouchFiles([]);
                                      setAutoRetouchPreviews([]);
                                      setAutoRetouchDimensions([]);
                                      setAutoRefSelected([]);
                                      setAutoReferenceSelectionNote(null);
                                      setAutoRetouchSourceOrigin(null);
                                      setLoadedProductInfo(null);
                                      setSelectedMasterIndex(0);
                                   }}
                                >
                                   <Trash2 size={12} />
                                   Clear
                                </button>
                             </div>
                          </div>
                          {autoReferenceSelectionNote && (
                             <div className="mb-3 text-[11px] text-purple-200 bg-purple-950/30 border border-purple-700/40 rounded-lg px-3 py-2">
                                {autoReferenceSelectionNote}
                             </div>
                          )}
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-3 max-h-[500px] xl:max-h-[60vh] overflow-y-auto pr-1">
                             {autoRetouchPreviews.map((preview, index) => (
                                <div
                                   key={index}
                                   className="flex flex-col"
                                >
                                   <div
                                      className={`relative cursor-pointer rounded-t-lg overflow-hidden border-2 border-b-0 transition-all bg-zinc-800 group ${
                                         autoRefSelected[index]
                                            ? 'border-emerald-500 ring-2 ring-emerald-500/40'
                                            : 'border-zinc-700 opacity-50 hover:opacity-80 hover:border-zinc-500'
                                      }`}
                                      onClick={() => {
                                         const next = [...autoRefSelected];
                                         next[index] = !next[index];
                                         setAutoRefSelected(next);
                                         setAutoReferenceSelectionNote(null);
                                         // Set anchor (for ID/filename) to first selected ref
                                         const firstSel = next.findIndex(Boolean);
                                         if (firstSel >= 0) setSelectedMasterIndex(firstSel);
                                      }}
                                      onDoubleClick={(e) => {
                                         e.stopPropagation();
                                         setZoomImageUrl(preview);
                                      }}
                                      title="Click = chọn/bỏ chọn làm reference. Double-click = zoom."
                                   >
                                      <div className="aspect-[3/4] relative">
                                         <img
                                            src={preview}
                                            alt={`Preview ${index + 1}`}
                                            className="absolute inset-0 w-full h-full object-contain"
                                         />
                                      </div>

                                      {autoImageProvider === 'openai' && index === autoOpenaiOverlayPreviewIndex && (
                                         <div className="absolute left-1 right-1 bottom-1 rounded-md bg-black/80 border border-emerald-500/35 p-1 shadow-lg backdrop-blur-sm">
                                            <div className="flex items-center justify-between gap-1 mb-0.5">
                                               <span className="text-[8px] font-semibold text-emerald-200">OpenAI cost</span>
                                               <span className="text-[8px] font-bold text-yellow-300">{formatOpenAIImageCost(autoOpenaiCostBreakdown.totalCost)}</span>
                                            </div>
                                            {autoOpenaiPriceRows.map(row => (
                                               <div key={row.label} className="flex items-center justify-between gap-1 leading-none">
                                                  <span className="text-[8px] text-zinc-300 truncate">{row.label}</span>
                                                  <span className="text-[8px] font-mono text-emerald-200 whitespace-nowrap">{row.amount}</span>
                                               </div>
                                            ))}
                                         </div>
                                      )}

                                      {/* Selection badge — số thứ tự ref (1, 2, 3...) khi đã chọn */}
                                      {autoRefSelected[index] && (
                                         <div className="absolute top-1 left-1 bg-emerald-500 text-black text-xs w-6 h-6 rounded-full flex items-center justify-center font-bold shadow-lg">
                                            {autoRefSelected.slice(0, index + 1).filter(Boolean).length}
                                         </div>
                                      )}

                                      {/* R2 upload status badge — top right */}
                                      {autoOriginalR2Status[index] === 'uploading' && (
                                         <div className="absolute bottom-8 right-1 bg-cyan-500 text-white text-[10px] px-2 py-1 rounded flex items-center gap-1 shadow-lg" title="Đang upload lên R2">
                                            <Loader2 size={10} className="animate-spin" />
                                            R2…
                                         </div>
                                      )}
                                      {autoOriginalR2Status[index] === 'done' && (
                                         <div className="absolute bottom-8 right-1 bg-cyan-700 text-white text-[10px] px-2 py-1 rounded flex items-center gap-1 shadow-lg" title="Đã upload R2 + media_assets">
                                            <Check size={10} />
                                            R2
                                         </div>
                                      )}
                                      {autoOriginalR2Status[index] === 'error' && (
                                         <div className="absolute bottom-8 right-1 bg-red-600 text-white text-[10px] px-2 py-1 rounded shadow-lg" title="Upload R2 thất bại — check console">
                                            R2 ❌
                                         </div>
                                      )}
                                      {/* File info: name + dimensions */}
                                      <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-[10px] text-center py-1 px-1">
                                         <div className="truncate text-zinc-300">{autoRetouchFiles[index].name}</div>
                                         {autoRetouchDimensions[index] && (
                                            <div className="text-cyan-400 font-mono">
                                               {autoRetouchDimensions[index].width}×{autoRetouchDimensions[index].height}
                                            </div>
                                         )}
                                      </div>
                                   </div>
                                   {/* Delete button - always visible below image */}
                                   <button
                                      className="w-full py-1 bg-red-600 hover:bg-red-500 text-white text-xs rounded-b-lg flex items-center justify-center gap-1 transition-colors"
                                      onClick={(e) => {
                                         e.stopPropagation();
                                         handleRemoveAutoRetouchImage(index);
                                      }}
                                      title="Remove image"
                                   >
                                      <Trash2 size={12} />
                                      Delete
                                   </button>
                                </div>
                             ))}
                          </div>
                       </div>
                    )}

                    {/* Cost Estimation */}
                    {autoRetouchFiles.length > 0 && (
                       <div className={`p-4 rounded-lg mb-4 ${
                          autoImageProvider === 'openai'
                             ? 'bg-emerald-500/10 border border-emerald-500/30'
                             : 'bg-yellow-500/10 border border-yellow-500/30'
                       }`}>
                          {autoImageProvider === 'openai' ? (
                             <div>
                                <div className="flex items-start justify-between gap-4">
                                   <div>
                                      <p className="text-sm font-medium text-emerald-300">Estimated OpenAI Cost</p>
                                      <p className="text-xs text-zinc-400 mt-1">
                                         {autoOpenaiModelOption.label} · model/catalog {autoOpenaiSize} · Allegro {autoOpenaiAllegroSize} · {autoOpenaiQuality} · {autoOpenaiCostBreakdown.inputImageCount} input image{autoOpenaiCostBreakdown.inputImageCount > 1 ? 's' : ''}
                                      </p>
                                   </div>
                                   <div className="text-right">
                                      <p className="text-[10px] text-zinc-500">Run total</p>
                                      <div className="text-2xl font-bold text-emerald-300">{formatOpenAIImageCost(autoOpenaiEstimatedRunCost)}</div>
                                      <p className="text-[10px] text-zinc-500">{autoOpenaiEstimatedImageCount} OpenAI output{autoOpenaiEstimatedImageCount !== 1 ? 's' : ''}</p>
                                   </div>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3">
                                   {autoOpenaiPriceRows.map(row => (
                                      <div key={row.label} className="rounded border border-emerald-800/50 bg-zinc-950/35 p-2">
                                         <p className="text-[10px] text-zinc-400">{row.label}</p>
                                         <p className="text-sm font-semibold text-emerald-200">{row.amount}</p>
                                         <p className="text-[8px] text-zinc-500 leading-tight mt-0.5">{row.meta}</p>
                                      </div>
                                   ))}
                                   <div className="rounded border border-yellow-700/50 bg-yellow-950/20 p-2">
                                      <p className="text-[10px] text-yellow-200">Model / output</p>
                                      <p className="text-sm font-bold text-yellow-300">{formatOpenAIImageCost(autoOpenaiCostBreakdown.totalCost)}</p>
                                      <p className="text-[8px] text-zinc-500 leading-tight mt-0.5">Prompt + input image + output image</p>
                                   </div>
                                   <div className="rounded border border-yellow-700/50 bg-yellow-950/20 p-2">
                                      <p className="text-[10px] text-yellow-200">Allegro / output</p>
                                      <p className="text-sm font-bold text-yellow-300">{formatOpenAIImageCost(autoOpenaiAllegroCostBreakdown.totalCost)}</p>
                                      <p className="text-[8px] text-zinc-500 leading-tight mt-0.5">Square/collage ratio riêng</p>
                                   </div>
                                </div>
                             </div>
                          ) : (
                             <div className="flex items-center justify-between">
                                <div>
                                   <p className="text-sm font-medium text-yellow-400">Estimated Cost</p>
                                   <p className="text-xs text-zinc-400 mt-1">
                                      {(() => {
                                         const refs = autoRefSelected.filter(Boolean).length || 1;
                                         const parts: string[] = [];
                                         let total = 0;
                                         if (autoPackshotEnabled) { parts.push(`Packshot: $${(0.04 * autoEffectivePackshotCount).toFixed(2)} (${autoEffectivePackshotCount} ảnh)`); total += 0.04 * autoEffectivePackshotCount; }
                                         if (autoModelEnabled) {
                                            const modelCost = 0.04 * autoEffectiveModelCount;
                                            parts.push(`Model: $${modelCost.toFixed(2)} (${autoEffectiveModelCount} poses)`); total += modelCost;
                                         }
                                         if (autoAllegroEnabled) {
                                            const allegroCount = autoProductType === 'bag' ? 2 : 1;
                                            const allegroCost = 0.04 * allegroCount;
                                            parts.push(`Allegro: $${allegroCost.toFixed(2)} (${allegroCount} composite${allegroCount > 1 ? 's' : ''})`);
                                            total += allegroCost;
                                         }
                                         const productMod = (() => { try { return getProductType(autoProductType); } catch { return null; } })();
                                         if (auto3DDetailEnabled && productMod?.capabilities.threeDDetail) { parts.push(`3D: $${(0.04).toFixed(2)}`); total += 0.04; }
                                         return parts.length > 0 ? parts.join(' + ') : 'Không có output nào — tích chọn ít nhất 1 type';
                                      })()}
                                   </p>
                                </div>
                                <div className="text-2xl font-bold text-yellow-400">
                                   {(() => {
                                      let total = 0;
                                      if (autoPackshotEnabled) total += 0.04 * autoEffectivePackshotCount;
                                      if (autoModelEnabled) total += 0.04 * autoEffectiveModelCount;
                                      if (autoAllegroEnabled) total += 0.04 * (autoProductType === 'bag' ? 2 : 1);
                                      const productMod = (() => { try { return getProductType(autoProductType); } catch { return null; } })();
                                      if (auto3DDetailEnabled && productMod?.capabilities.threeDDetail) total += 0.04;
                                      return `$${total.toFixed(2)}`;
                                   })()}
                                </div>
                             </div>
                          )}
                       </div>
                    )}

                    {/* Auto Process Button */}
                    <Button
	                       className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-bold"
	                       icon={autoRetouchProcessing ? <Cpu size={20} className="animate-spin" /> : <Zap size={20} />}
	                       onClick={() => handleAutoRetouchProcess()}
	                       disabled={autoRetouchFiles.length === 0 || autoRetouchProcessing}
	                    >
                       {autoRetouchProcessing ? 'Processing...' : `Auto Process ${autoSelectedOutputCount} Output(s)`}
                    </Button>
                 </div>
                 </div>

                 {/* Progress Section */}
                 {autoRetouchProcessing && (
                    <div className="glass-panel p-4 xl:p-5 rounded-xl mb-5">
                       <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                          <Cpu size={20} className="text-yellow-500 animate-pulse" />
                          Processing...
                       </h3>

                       {/* Progress Steps */}
                       <div className="flex items-center justify-between mb-4">
                          {['packshot', 'quick-model', 'allegro'].map((step, i) => (
                             <div key={step} className="flex items-center">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                                   autoRetouchProgress.step === step ? 'bg-yellow-500 text-black' :
                                   ['packshot', 'quick-model', 'allegro'].indexOf(autoRetouchProgress.step) > i ? 'bg-green-500 text-white' :
                                   'bg-zinc-700 text-zinc-400'
                                }`}>
                                   {['packshot', 'quick-model', 'allegro'].indexOf(autoRetouchProgress.step) > i ? '✓' : i + 1}
                                </div>
                                <span className={`ml-2 text-sm ${autoRetouchProgress.step === step ? 'text-yellow-400' : 'text-zinc-500'}`}>
                                   {step === 'packshot' ? 'Packshot' : step === 'quick-model' ? 'Model' : 'Allegro'}
                                </span>
                                {i < 2 && <div className="w-12 h-0.5 bg-zinc-700 mx-2" />}
                             </div>
                          ))}
                       </div>

                       {/* Progress Bar */}
                       {autoRetouchProgress.total > 0 && (
                          <div className="mb-2">
                             <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
                                <div
                                   className="h-full bg-yellow-500 transition-all duration-300"
                                   style={{ width: `${(autoRetouchProgress.current / autoRetouchProgress.total) * 100}%` }}
                                />
                             </div>
                             <p className="text-xs text-zinc-500 mt-1">
                                {autoRetouchProgress.current}/{autoRetouchProgress.total}
                             </p>
                          </div>
                       )}

                       {/* Status Text */}
                       <p className="text-sm text-zinc-400">{autoRetouchProgress.detail}</p>
                    </div>
                 )}

                 {/* Results Section */}
                 {(autoPackshotResults.length > 0 || autoQuickModelResults.length > 0 || autoAllegroResult || autoAllegroSquareResult) && (
                    <div className="space-y-5">
                       {/* ===== MASTER IDOSELL ACTIONS — append or replace, then marketplaces auto-sync ===== */}
                       <div className="glass-panel p-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/5">
                          <div className="flex flex-col md:flex-row md:items-center gap-3">
                             <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1 flex-wrap">
                                   <Upload size={18} className="text-emerald-400" />
                                   <h3 className="text-base font-semibold text-emerald-300">
                                      {autoUploadCopy.idosellTitle}
                                   </h3>
                                   <div className="ml-auto flex items-center gap-1 text-[10px] text-zinc-500">
                                      <span>{autoUploadCopy.languageLabel}</span>
                                      {(['vi', 'en'] as AutoUploadLanguage[]).map(lang => (
                                         <button
                                            key={lang}
                                            type="button"
                                            onClick={() => setAutoUploadLanguage(lang)}
                                            className={`px-2 py-0.5 rounded border transition-colors ${
                                               autoUploadLanguage === lang
                                                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                                                  : 'border-zinc-700 text-zinc-400 hover:border-zinc-500'
                                            }`}
                                         >
                                            {lang.toUpperCase()}
                                         </button>
                                      ))}
                                   </div>
                                </div>
                                <p className="text-xs text-zinc-400">
                                   {autoUploadCopy.idosellDescription}
                                </p>
                                {uploadFeedback?.type === 'all' && (
                                   <p className={`text-xs mt-2 font-medium ${uploadFeedback.success ? 'text-emerald-400' : 'text-red-400'}`}>
                                      {uploadFeedback.message}
                                   </p>
                                )}
                             </div>
                             <div className="flex flex-col gap-2">
                                <label className="flex items-center gap-2 text-[11px] text-zinc-300 bg-orange-950/30 border border-orange-700/40 rounded px-2 py-1 cursor-pointer hover:bg-orange-950/50" title="Live action: replace offer.images[0..K-1] trên ACTIVE Allegro offers với ảnh mới, giữ ảnh đuôi user manual đã upload.">
                                   <input
                                      type="checkbox"
                                      checked={patchAllegroAfterUpload}
                                      onChange={e => setPatchAllegroAfterUpload(e.target.checked)}
                                      className="accent-orange-500"
                                      disabled={allOrderedLoading || allUploadLoading || replaceLoading || sourceUploadLoading}
                                   />
                                   <span>🟠 Patch Allegro offers — live opt-in</span>
                                   <span className="text-zinc-500 text-[10px]">(replace leading images[0..K-1], giữ tail)</span>
                                </label>
                                <Button
	                                   className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold whitespace-nowrap shadow-lg shadow-purple-500/30"
	                                   icon={allOrderedLoading ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
	                                   onClick={() => handleUploadAllOrdered()}
	                                   disabled={allOrderedLoading || allUploadLoading || replaceLoading || sourceUploadLoading}
                                   title={autoUploadCopy.uploadAllOrderedHint}
                                >
                                   {allOrderedLoading ? autoUploadCopy.uploadAllOrderedLoading : autoUploadCopy.uploadAllOrderedButton}
                                </Button>
                                <UploadPipelineDisplay state={pipelineState} startTs={pipelineStartTs} active={allOrderedLoading} productId={pipelineProductId} />
                                <Button
                                   className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold whitespace-nowrap"
                                   icon={allUploadLoading ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
                                   onClick={handleUploadAll}
                                   disabled={allUploadLoading || replaceLoading || allOrderedLoading}
                                   title={autoUploadCopy.appendHint}
                                >
                                   {allUploadLoading ? autoUploadCopy.appendLoading : autoUploadCopy.appendButton}
                                </Button>
                                <Button
                                   className="bg-red-600 hover:bg-red-500 text-white font-bold whitespace-nowrap"
                                   icon={replaceLoading ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}
                                   onClick={handleReplaceAll}
                                   disabled={allUploadLoading || replaceLoading}
                                   title={autoUploadCopy.replaceHint}
                                >
                                   {replaceLoading ? autoUploadCopy.replaceLoading : autoUploadCopy.replaceButton}
                                </Button>
                                <Button
                                   className="bg-sky-600 hover:bg-sky-500 disabled:bg-zinc-700 text-white font-bold whitespace-nowrap"
                                   icon={sourceUploadLoading ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
                                   onClick={handleUploadSelectedSourcesToIdosell}
                                   disabled={sourceUploadLoading || allUploadLoading || replaceLoading || autoRefSelected.filter(Boolean).length === 0}
                                   title={autoUploadCopy.uploadSourceHint}
                                >
                                   {sourceUploadLoading
                                      ? autoUploadCopy.uploadSourceLoading
                                      : `${autoUploadCopy.uploadSourceButton} (${autoRefSelected.filter(Boolean).length})`}
                                </Button>
                                <button
                                   type="button"
                                   onClick={() => setShowAdvancedUploadActions(v => !v)}
                                   className="text-xs text-zinc-400 hover:text-emerald-300 px-2 py-1 rounded border border-zinc-700 hover:border-emerald-600 transition-colors"
                                >
                                   {showAdvancedUploadActions ? autoUploadCopy.advancedHide : autoUploadCopy.advancedShow}
                                </button>
                             </div>
                          </div>
                       </div>

                       {/* Download All Button */}
                       <div className="flex justify-end">
                          <Button
                             variant="primary"
                             icon={<Download size={16} />}
                             onClick={async () => {
                                // Collect all images with standardized naming: {id}_packshot, {id}_model_{pose}, {id}_allegro
                                const allImages: { url: string; filename: string }[] = [];

                                // Packshots: {productId}_packshot.jpg
                                autoPackshotResults.forEach((r) => {
                                   allImages.push({ url: r.processed_url, filename: r.filename }); // Already formatted as {id}_packshot.jpg
                                });

                                // Model pictures: {productId}_model_{pose}.jpg
                                autoQuickModelResults.forEach((r) => {
                                   allImages.push({ url: r.image_url, filename: `${r.id}.jpg` }); // ID is already {id}_model_{pose}
                                });

                                // Allegro: {productId}_allegro.jpg
                                if (autoAllegroResult) {
                                   const masterProductId = extractProductId(autoRetouchFiles[selectedMasterIndex]?.name || '');
                                   allImages.push({ url: autoAllegroResult.image_url, filename: `${masterProductId}_allegro_896x1200.jpg` });
                                }
                                if (autoAllegroSquareResult) {
                                   const masterProductId = extractProductId(autoRetouchFiles[selectedMasterIndex]?.name || '');
                                   allImages.push({ url: autoAllegroSquareResult.image_url, filename: `${masterProductId}_allegro_1024x1024.jpg` });
                                }

                                // 3D Detail: {productId}_3d_detail.jpg
                                if (auto3DDetailResult) {
                                   const masterProductId = extractProductId(autoRetouchFiles[selectedMasterIndex]?.name || '');
                                   allImages.push({ url: auto3DDetailResult.image_url, filename: `${masterProductId}_3d_detail.jpg` });
                                }

                                // Download each with small delay
                                for (let i = 0; i < allImages.length; i++) {
                                   const img = allImages[i];
                                   const link = document.createElement('a');
                                   link.href = img.url;
                                   link.download = img.filename;
                                   link.click();
                                   await new Promise(r => setTimeout(r, 300)); // Small delay between downloads
                                }
                             }}
                          >
                             {autoUploadCopy.downloadAll} ({autoPackshotResults.length + autoQuickModelResults.length + (autoAllegroResult ? 1 : 0) + (autoAllegroSquareResult ? 1 : 0) + (auto3DDetailResult ? 1 : 0)} images)
                          </Button>
                       </div>

                       {uploadFeedback && (
                          <div className={`p-3 ${uploadFeedback.success ? 'bg-green-500/20 border-green-500/50 text-green-400' : 'bg-red-500/20 border-red-500/50 text-red-400'} border rounded-lg text-sm`}>
                             <strong>{autoUploadCopy.feedbackTitle}:</strong> {uploadFeedback.message}
                          </div>
                       )}

                       {/* Packshot Results */}
                       {autoPackshotResults.length > 0 && (
                          <div className="glass-panel p-4 xl:p-5 rounded-xl">
                             <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-semibold flex items-center gap-2">
                                   <Camera size={20} className="text-amber-500" />
                                   Packshot Results
                                   <span className="text-xs bg-amber-500/20 px-2 py-1 rounded text-amber-400">
                                      {autoPackshotResults.length} images
                                   </span>
                                </h3>
                                {showAdvancedUploadActions && (
                                   <button
                                      onClick={handleUploadPackshot}
                                      disabled={packshotUploadLoading}
                                      className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 disabled:bg-zinc-700 disabled:cursor-not-allowed text-white text-sm rounded-lg flex items-center gap-2 transition-colors"
                                   >
                                      {packshotUploadLoading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                                      {autoUploadCopy.uploadPackshot}
                                   </button>
                                )}
                             </div>
                             <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8 gap-4">
                                {autoPackshotResults.map((result, index) => (
                                   <div key={result.id} className="relative group">
                                      <img
                                         src={result.processed_url}
                                         alt={result.filename}
                                         className="w-full h-32 object-cover rounded-lg border border-zinc-700 cursor-pointer hover:border-amber-500 transition-all"
                                         onClick={() => setZoomedImage({ url: result.processed_url, type: 'after', result })}
                                      />
                                      <button
                                         type="button"
                                         className="absolute top-1 right-1 z-10 p-1 rounded bg-red-600/90 hover:bg-red-500 text-white shadow border border-red-400/40"
                                         title="Xóa ảnh này khỏi output, không upload"
                                         onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeleteAutoPackshotResult(result.id);
                                         }}
                                      >
                                         <Trash2 size={12} />
                                      </button>
                                      {result.score !== undefined && (
                                         <div className={`absolute top-1 left-1 ${result.score >= 8 ? 'bg-green-500' : result.score >= 5 ? 'bg-yellow-500' : 'bg-red-500'} text-white text-xs px-1.5 py-0.5 rounded font-bold cursor-help`} title={result.score_reason || ''}>
                                            {result.score}/10
                                         </div>
                                      )}
                                      {index === selectedMasterIndex && (
                                         <div className="absolute top-8 right-1 bg-yellow-500 text-black text-xs px-1.5 py-0.5 rounded font-bold">
                                            Master
                                         </div>
                                      )}
                                      <div className="absolute bottom-8 left-1 right-1 bg-black/75 px-1.5 py-0.5 rounded text-[10px] font-mono text-cyan-300 text-center truncate">
                                         {formatOriginalSizeLabel(autoPackshotResultDimensions[result.id])}
                                      </div>
                                      <div className="absolute bottom-0 left-0 right-0 bg-black/60 p-1 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                                         <button
                                            className="flex-1 text-xs bg-zinc-700 hover:bg-zinc-600 px-2 py-1 rounded"
                                            onClick={() => {
                                               const link = document.createElement('a');
                                               link.href = result.processed_url;
                                               link.download = result.filename;
                                               link.click();
                                            }}
                                         >
                                            <Download size={12} className="inline mr-1" />DL
                                         </button>
                                         {showAdvancedUploadActions && (
                                            <>
                                               <button
                                                  className="text-xs bg-blue-700 hover:bg-blue-600 disabled:bg-zinc-700 disabled:cursor-not-allowed px-2 py-1 rounded"
                                                  disabled={groupUploadLoading}
                                                  title="Upload as Group image (type 5)"
                                                  onClick={() => handleUploadGroup(result.processed_url)}
                                               >
                                                  {groupUploadLoading ? <Loader2 size={10} className="inline animate-spin" /> : 'GRP'}
                                               </button>
                                               <button
                                                  className="text-xs bg-violet-700 hover:bg-violet-600 disabled:bg-zinc-700 disabled:cursor-not-allowed px-2 py-1 rounded"
                                                  disabled={iconUploadLoading === index}
                                                  title="Upload as Icon image (type 6)"
                                                  onClick={() => handleUploadIcon(result.processed_url, index)}
                                               >
                                                  {iconUploadLoading === index ? <Loader2 size={10} className="inline animate-spin" /> : 'ICN'}
                                               </button>
                                            </>
                                         )}
                                      </div>
                                   </div>
                                ))}
                             </div>
                          </div>
                       )}

                       {/* Quick Model Results */}
                       {autoQuickModelResults.length > 0 && (
                          <div className="glass-panel p-4 xl:p-5 rounded-xl">
                             <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-semibold flex items-center gap-2">
                                   <User size={20} className="text-purple-500" />
                                   Model Pictures
                                   <span className="text-xs bg-purple-500/20 px-2 py-1 rounded text-purple-400">
                                      {autoQuickModelResults.length} poses
                                   </span>
                                </h3>
                                {showAdvancedUploadActions && (
                                   <button
                                      onClick={handleUploadModel}
                                      disabled={modelUploadLoading}
                                      className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 disabled:bg-zinc-700 disabled:cursor-not-allowed text-white text-sm rounded-lg flex items-center gap-2 transition-colors"
                                   >
                                      {modelUploadLoading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                                      {autoUploadCopy.uploadModel}
                                   </button>
                                )}
                             </div>
                             <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
                                {autoQuickModelResults.map((result, index) => (
                                   <div key={result.id} className="glass-panel p-4 rounded-xl">
                                      <div className="relative mb-3">
                                         <div className="relative aspect-[3/4] bg-zinc-950 rounded-lg border border-zinc-700 cursor-pointer hover:border-purple-500 transition-all overflow-hidden">
                                            <img
                                               src={result.image_url}
                                               alt={result.prompt.pose}
                                               className="absolute inset-0 w-full h-full object-contain"
                                               onClick={() => setZoomedImage({ url: result.image_url, type: 'after', result: { id: result.id, original_url: result.image_url, processed_url: result.image_url, mode: 'quick-model', filename: result.prompt.pose, timestamp: result.created_at } })}
                                            />
                                         </div>
                                         <button
                                            type="button"
                                            className="absolute top-2 right-2 z-10 p-1.5 rounded bg-red-600/90 hover:bg-red-500 text-white shadow border border-red-400/40"
                                            title="Xóa ảnh này khỏi output, không upload"
                                            onClick={(e) => {
                                               e.stopPropagation();
                                               handleDeleteAutoModelResult(result.id);
                                            }}
                                         >
                                            <Trash2 size={14} />
                                         </button>
                                         <div className="absolute top-2 left-2 bg-black/80 px-2 py-1 rounded text-xs font-medium text-purple-400 capitalize">
                                            {result.prompt.pose}
                                         </div>
                                         {result.score !== undefined && (
                                            <div className={`absolute top-12 right-2 ${result.score >= 8 ? 'bg-green-500' : result.score >= 5 ? 'bg-yellow-500' : 'bg-red-500'} text-white text-xs px-2 py-1 rounded font-bold cursor-help`} title={result.score_reason || ''}>
                                               {result.score}/10
                                            </div>
                                         )}
                                         <div className="absolute bottom-2 left-2 right-2 bg-black/80 px-2 py-1 rounded text-[10px] font-mono text-cyan-300 text-center truncate">
                                            {formatOriginalSizeLabel(autoModelResultDimensions[result.id])}
                                         </div>
                                      </div>
                                      <p className="text-xs text-zinc-500 mb-3 line-clamp-2">{result.score_reason || result.prompt.description}</p>
                                      <div className="flex gap-2">
                                         <Button
                                            variant="outline"
                                            size="sm"
                                            className="flex-1 text-xs"
                                            icon={<Download size={12} />}
                                            onClick={() => {
                                               const link = document.createElement('a');
                                               link.href = result.image_url;
                                               link.download = `${result.id}.jpg`; // Already formatted as {id}_model_{pose}
                                               link.click();
                                            }}
                                         >
                                            Download
                                         </Button>
                                         <Button
                                            variant="outline"
                                            size="sm"
                                            className="text-xs border-purple-500/50 hover:border-purple-500"
                                            icon={<Edit3 size={12} />}
                                            onClick={() => handleOpenAutoPromptEdit('quick-model', index)}
                                         >
                                            Regen
                                         </Button>
                                         <Button
                                            variant="outline"
                                            size="sm"
                                            className="flex-1 text-xs border-emerald-500/50 hover:border-emerald-500"
                                            icon={individualModelUploadLoading[result.id] ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                                            onClick={() => handleUploadSingleModel(result)}
                                            disabled={individualModelUploadLoading[result.id]}
                                         >
                                            {individualModelUploadLoading[result.id] ? 'Uploading...' : 'Upload'}
                                         </Button>
                                      </div>
                                   </div>
                                ))}
                             </div>
                          </div>
                       )}

                       {/* Allegro Result */}
                       {autoAllegroResult && (
                          <div className="glass-panel p-4 xl:p-5 rounded-xl">
                             <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-semibold flex items-center gap-2">
                                   <Package size={20} className="text-emerald-500" />
                                   Allegro Composite
                                </h3>
                                <div className="flex items-center gap-3">
                                   <button
                                      type="button"
                                      onClick={handleDeleteAutoAllegroResult}
                                      className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white text-sm rounded-lg flex items-center gap-2 transition-colors"
                                      title="Xóa Allegro Composite khỏi output, không upload"
                                   >
                                      <Trash2 size={14} />
                                      Xóa
                                   </button>
                                   <label className="flex items-center gap-2 cursor-pointer select-none text-sm text-zinc-300">
                                      <div
                                         className={`relative w-10 h-5 rounded-full transition-colors ${allegroRemoveBackground ? 'bg-emerald-600' : 'bg-zinc-600'}`}
                                         onClick={() => setAllegroRemoveBackground(v => !v)}
                                      >
                                         <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${allegroRemoveBackground ? 'translate-x-5' : ''}`} />
                                      </div>
                                      Remove BG
                                   </label>
                                   {showAdvancedUploadActions && (
                                      <button
                                         onClick={handleUploadAllegro}
                                         disabled={allegroUploadLoading}
                                         className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-700 disabled:cursor-not-allowed text-white text-sm rounded-lg flex items-center gap-2 transition-colors"
                                      >
                                         {allegroUploadLoading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                                         {autoUploadCopy.uploadAllegro}
                                      </button>
                                   )}
                                </div>
                             </div>
                             <div className="max-w-2xl mx-auto">
                                <div className="relative mb-4">
                                   <img
                                      src={autoAllegroResult.image_url}
                                      alt="Allegro Composite"
                                      className="w-full h-auto rounded-lg border border-zinc-700 cursor-pointer hover:border-emerald-500 transition-all"
                                      onClick={() => setZoomedImage({ url: autoAllegroResult.image_url, type: 'after', result: { id: 'allegro', original_url: autoAllegroResult.image_url, processed_url: autoAllegroResult.image_url, mode: 'allegro', filename: 'allegro_composite.jpg', timestamp: new Date().toISOString() } })}
                                   />
                                   <button
                                      type="button"
                                      className="absolute top-2 right-2 z-10 p-1.5 rounded bg-red-600/90 hover:bg-red-500 text-white shadow border border-red-400/40"
                                      title="Xóa ảnh này khỏi output, không upload"
                                      onClick={(e) => {
                                         e.stopPropagation();
                                         handleDeleteAutoAllegroResult();
                                      }}
                                   >
                                      <Trash2 size={16} />
                                   </button>
                                   {autoAllegroResult.score !== undefined && (
                                      <div className={`absolute top-12 right-2 ${autoAllegroResult.score >= 8 ? 'bg-green-500' : autoAllegroResult.score >= 5 ? 'bg-yellow-500' : 'bg-red-500'} text-white text-sm px-2 py-1 rounded font-bold cursor-help`} title={autoAllegroResult.score_reason || ''}>
                                         {autoAllegroResult.score}/10
                                      </div>
                                   )}
                                   <div className="absolute bottom-2 left-2 bg-black/80 px-2 py-1 rounded text-[11px] font-mono text-cyan-300">
                                      {formatOriginalSizeLabel(autoAllegroResultDimensions)}
                                   </div>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                   <Button
                                      variant="outline"
                                      size="sm"
                                      className="border-emerald-500/50 hover:border-emerald-500"
                                      icon={allegroUploadLoading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                                      onClick={handleUploadAllegro}
                                      disabled={allegroUploadLoading}
                                   >
                                      Allegro
                                   </Button>
                                   <Button
                                      variant="outline"
                                      size="sm"
                                      className="border-violet-500/50 hover:border-violet-500"
                                      icon={iconUploadLoading === -1 ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                                      onClick={() => handleUploadIcon(autoAllegroResult.image_url, -1)}
                                      disabled={iconUploadLoading === -1}
                                   >
                                      Lista
                                   </Button>
                                   <Button
                                      variant="outline"
                                      size="sm"
                                      className="border-blue-500/50 hover:border-blue-500"
                                      icon={groupUploadLoading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                                      onClick={() => handleUploadGroup(autoAllegroResult.image_url)}
                                      disabled={groupUploadLoading}
                                   >
                                      Grupa
                                   </Button>
                                   <Button
                                      variant="outline"
                                      size="sm"
                                      className="border-sky-500/50 hover:border-sky-500"
                                      icon={allegroR2UploadLoading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                                      onClick={handleUploadAllegroToR2}
                                      disabled={allegroR2UploadLoading}
                                   >
                                      Upload R2
                                   </Button>
                                   <Button
                                      variant="outline"
                                      size="sm"
                                      icon={<Download size={14} />}
                                      onClick={() => {
                                         const masterProductId = extractProductId(autoRetouchFiles[selectedMasterIndex]?.name || '');
                                         const link = document.createElement('a');
                                         link.href = autoAllegroResult.image_url;
                                         link.download = `${masterProductId}_allegro.jpg`; // Format: {id}_allegro.jpg
                                         link.click();
                                      }}
                                   >
                                      Download
                                   </Button>
                                   <Button
                                      variant="outline"
                                      size="sm"
                                      className="col-span-2 sm:col-span-5 border-emerald-500/50 hover:border-emerald-500"
                                      icon={<Edit3 size={14} />}
                                      onClick={() => handleOpenAutoPromptEdit('allegro')}
                                   >
                                      Regenerate
                                   </Button>
                                   <Button
                                      variant="outline"
                                      size="sm"
                                      className="col-span-2 sm:col-span-5 border-orange-500/60 hover:border-orange-500 text-orange-300"
                                      icon={allegroReplaceLoading ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
                                      onClick={handleOpenReplaceAllegroDialog}
                                      disabled={allegroReplaceLoading}
                                   >
                                      Đẩy lên Allegro LIVE
                                   </Button>
                                </div>
                             </div>
	                          </div>
	                       )}

                       {/* Square Allegro / auction icon for hat workflow */}
                       {autoAllegroSquareResult && autoAllegroSquareResult !== autoAllegroResult && (
                          <div className="glass-panel p-4 xl:p-5 rounded-xl">
                             <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-semibold flex items-center gap-2">
                                   <Package size={20} className="text-yellow-500" />
                                   Allegro Auction Icon
                                   <span className="text-xs bg-yellow-500/20 px-2 py-1 rounded text-yellow-300">1024×1024</span>
                                </h3>
                                <button
                                   type="button"
                                   onClick={handleDeleteAutoAllegroSquareResult}
                                   className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white text-sm rounded-lg flex items-center gap-2 transition-colors"
                                   title="Xóa Allegro Auction Icon khỏi output, không upload"
                                >
                                   <Trash2 size={14} />
                                   Xóa
                                </button>
                             </div>
                             <div className="max-w-lg mx-auto">
                                <div className="relative mb-4">
                                   <img
                                      src={autoAllegroSquareResult.image_url}
                                      alt="Square Allegro auction icon"
                                      className="w-full h-auto rounded-lg border border-zinc-700 cursor-pointer hover:border-yellow-500 transition-all"
                                      onClick={() => setZoomedImage({ url: autoAllegroSquareResult.image_url, type: 'after', result: { id: 'allegro_square', original_url: autoAllegroSquareResult.image_url, processed_url: autoAllegroSquareResult.image_url, mode: 'allegro', filename: 'allegro_square_auction_icon.jpg', timestamp: new Date().toISOString() } })}
                                   />
                                   <button
                                      type="button"
                                      className="absolute top-2 right-2 z-10 p-1.5 rounded bg-red-600/90 hover:bg-red-500 text-white shadow border border-red-400/40"
                                      title="Xóa ảnh này khỏi output, không upload"
                                      onClick={(e) => {
                                         e.stopPropagation();
                                         handleDeleteAutoAllegroSquareResult();
                                      }}
                                   >
                                      <Trash2 size={16} />
                                   </button>
                                   {autoAllegroSquareResult.score !== undefined && (
                                      <div className={`absolute top-12 right-2 ${autoAllegroSquareResult.score >= 8 ? 'bg-green-500' : autoAllegroSquareResult.score >= 5 ? 'bg-yellow-500' : 'bg-red-500'} text-white text-sm px-2 py-1 rounded font-bold cursor-help`} title={autoAllegroSquareResult.score_reason || ''}>
                                         {autoAllegroSquareResult.score}/10
                                      </div>
                                   )}
                                   <div className="absolute bottom-2 left-2 bg-black/80 px-2 py-1 rounded text-[11px] font-mono text-cyan-300">
                                      {formatOriginalSizeLabel(autoAllegroSquareResultDimensions)}
                                   </div>
                                </div>
                                <Button
                                   variant="outline"
                                   size="sm"
                                   className="w-full border-yellow-500/50 hover:border-yellow-500"
                                   icon={<Download size={14} />}
                                   onClick={() => {
                                      const masterProductId = extractProductId(autoRetouchFiles[selectedMasterIndex]?.name || '');
                                      const link = document.createElement('a');
                                      link.href = autoAllegroSquareResult.image_url;
                                      link.download = `${masterProductId}_allegro_1024x1024.jpg`;
                                      link.click();
                                   }}
                                >
                                   Download square
                                </Button>
                             </div>
                          </div>
                       )}

	                       {/* 3D Detail Result */}
                       {auto3DDetailResult && (
                          <div className="glass-panel p-4 xl:p-5 rounded-xl">
                             <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-semibold flex items-center gap-2">
                                   <span className="text-xl">🔮</span>
                                   3D Chi Tiết
                                </h3>
                                <button
                                   type="button"
                                   onClick={handleDeleteAuto3DDetailResult}
                                   className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white text-sm rounded-lg flex items-center gap-2 transition-colors"
                                   title="Xóa ảnh 3D khỏi output, không upload"
                                >
                                   <Trash2 size={14} />
                                   Xóa
                                </button>
                             </div>
                             <div className="max-w-2xl mx-auto">
                                <div className="relative mb-4">
                                   <img
                                      src={auto3DDetailResult.image_url}
                                      alt="3D Detail"
                                      className="w-full h-auto rounded-lg border border-zinc-700 cursor-pointer hover:border-purple-500 transition-all"
                                      onClick={() => setZoomedImage({ url: auto3DDetailResult.image_url, type: 'after', result: { id: '3d_detail', original_url: auto3DDetailResult.image_url, processed_url: auto3DDetailResult.image_url, mode: '3d_detail', filename: '3d_detail.jpg', timestamp: new Date().toISOString() } })}
                                   />
                                   <button
                                      type="button"
                                      className="absolute top-2 right-2 z-10 p-1.5 rounded bg-red-600/90 hover:bg-red-500 text-white shadow border border-red-400/40"
                                      title="Xóa ảnh này khỏi output, không upload"
                                      onClick={(e) => {
                                         e.stopPropagation();
                                         handleDeleteAuto3DDetailResult();
                                      }}
                                   >
                                      <Trash2 size={16} />
                                   </button>
                                   <div className="absolute bottom-2 left-2 bg-black/80 px-2 py-1 rounded text-[11px] font-mono text-cyan-300">
                                      {formatOriginalSizeLabel(auto3DDetailResultDimensions)}
                                   </div>
                                </div>
                                <Button
                                   variant="outline"
                                   size="sm"
                                   className="w-full"
                                   icon={<Download size={14} />}
                                   onClick={() => {
                                      const masterProductId = extractProductId(autoRetouchFiles[selectedMasterIndex]?.name || '');
                                      const link = document.createElement('a');
                                      link.href = auto3DDetailResult.image_url;
                                      link.download = `${masterProductId}_3d_detail.jpg`;
                                      link.click();
                                   }}
                                >
                                   Download 3D Detail
                                </Button>
                             </div>
                          </div>
                       )}

                       {/* Upload Preview */}
                       {uploadedPreviews.length > 0 && (
                          <div className="glass-panel p-4 xl:p-5 rounded-xl">
                             <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-semibold flex items-center gap-2">
                                  <CheckCircle size={20} className="text-green-500" />
                                  {autoUploadCopy.uploadedTitle}
                                   <span className="text-xs bg-green-500/20 px-2 py-1 rounded text-green-400">
                                      {uploadedPreviews.length} images
                                   </span>
                                </h3>
                                <button
                                   onClick={() => setUploadedPreviews([])}
                                   className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
                                >
                                   Clear
                                </button>
                             </div>
                             <div className="flex gap-4 overflow-x-auto pb-2">
                                {uploadedPreviews.map((item, index) => (
                                   <div key={index} className="flex-shrink-0 text-center">
                                      <div className="relative">
                                         <img
                                            src={item.imageUrl}
                                            alt={item.type}
                                            className="w-40 h-40 object-cover rounded-lg border border-green-500/50"
                                         />
                                         <span className="absolute top-1 left-1 text-xs bg-green-600 text-white px-1.5 py-0.5 rounded font-medium">
                                            {item.type}
                                         </span>
                                      </div>
                                      <button
                                         className="mt-2 text-xs text-blue-400 hover:text-blue-300 underline transition-colors"
                                         onClick={() => window.open(`https://client4901.idosell.com/panel/product.php?idt=${item.productId}#images`, '_blank')}
                                      >
                                         #{item.productId} → IdoSell
                                      </button>
                                   </div>
                                ))}
                             </div>
                          </div>
                       )}
                    </div>
                 )}

                 {/* Replace Allegro LIVE confirm modal */}
                 {allegroReplaceDialog && (
                    <div
                       className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
                       onClick={() => !allegroReplaceLoading && setAllegroReplaceDialog(null)}
                    >
                       <div
                          className="bg-zinc-900 border border-orange-500/50 rounded-2xl p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto"
                          onClick={e => e.stopPropagation()}
                       >
                          <h3 className="text-lg font-semibold mb-2 flex items-center gap-2 text-orange-300">
                             <Zap size={20} />
                             Đẩy ảnh mới lên {allegroReplaceDialog.offers.length} offer Allegro LIVE
                          </h3>
                          <p className="text-xs text-zinc-400 mb-4">
                             Product <span className="font-mono text-zinc-200">{allegroReplaceDialog.productId}</span> đang có {allegroReplaceDialog.offers.length} offer ACTIVE. Ảnh chính (images[0]) sẽ được thay; gallery giữ nguyên.
                          </p>
                          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg mb-4">
                             <p className="text-xs text-red-300">
                                <strong>⚠ Live change:</strong> Ảnh sẽ đổi NGAY trên marketplace. Buyers sẽ thấy ngay. Allegro PATCH có thể trigger re-validation offer (tốn slot rate-limit).
                             </p>
                          </div>
                          <div className="mb-4 max-h-[40vh] overflow-y-auto border border-zinc-800 rounded-lg">
                             <table className="w-full text-xs">
                                <thead className="bg-zinc-800/60 sticky top-0">
                                   <tr className="text-zinc-400">
                                      <th className="text-left p-2">Offer ID</th>
                                      <th className="text-left p-2">Name</th>
                                      <th className="text-center p-2">Hiện tại</th>
                                      <th className="text-center p-2">→</th>
                                      <th className="text-center p-2">Mới</th>
                                      <th className="text-center p-2">#ảnh</th>
                                   </tr>
                                </thead>
                                <tbody>
                                   {allegroReplaceDialog.offers.map(o => (
                                      <tr key={o.offer_id} className="border-t border-zinc-800">
                                         <td className="p-2 font-mono text-zinc-300">
                                            <a
                                               href={`https://allegro.pl/oferta/${o.offer_id}`}
                                               target="_blank"
                                               rel="noopener noreferrer"
                                               className="hover:text-orange-300 underline"
                                            >
                                               {o.offer_id}
                                            </a>
                                         </td>
                                         <td className="p-2 text-zinc-400 truncate max-w-[200px]">{o.name}</td>
                                         <td className="p-2">
                                            {o.main_image_url
                                               ? <img src={o.main_image_url} alt="" className="w-12 h-12 object-cover rounded mx-auto" />
                                               : <span className="text-zinc-600">—</span>}
                                         </td>
                                         <td className="p-2 text-orange-400 text-center">→</td>
                                         <td className="p-2">
                                            <img src={autoAllegroResult?.image_url} alt="new" className="w-12 h-12 object-cover rounded mx-auto border border-orange-500/50" />
                                         </td>
                                         <td className="p-2 text-center text-zinc-500">{o.image_count}</td>
                                      </tr>
                                   ))}
                                </tbody>
                             </table>
                          </div>
                          <div className="flex gap-3">
                             <Button
                                variant="outline"
                                className="flex-1"
                                onClick={() => setAllegroReplaceDialog(null)}
                                disabled={allegroReplaceLoading}
                             >
                                Cancel
                             </Button>
                             <Button
                                className="flex-1 bg-orange-500 hover:bg-orange-600 text-black"
                                icon={allegroReplaceLoading ? <Cpu size={16} className="animate-spin" /> : <Zap size={16} />}
                                onClick={handleConfirmReplaceAllegro}
                                disabled={allegroReplaceLoading}
                             >
                                {allegroReplaceLoading ? 'Đang push...' : `Confirm — push ${allegroReplaceDialog.offers.length} offer`}
                             </Button>
                          </div>
                       </div>
                    </div>
                 )}

                 {/* Edit Prompt Modal */}
                 {autoEditingPrompt && (
                    <div
                       className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
                       onClick={() => !autoRegenerating && setAutoEditingPrompt(null)}
                    >
                       <div
                          className="bg-zinc-900 border border-zinc-700 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
                          onClick={e => e.stopPropagation()}
                       >
                          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                             <Edit3 size={20} className="text-yellow-500" />
                             Edit Prompt & Regenerate
                          </h3>

                          {/* Current Image Preview */}
                          <div className="mb-4">
                             <img
                                src={autoEditingPrompt.imageUrl}
                                alt="Current"
                                className="w-full h-48 object-contain rounded-lg bg-zinc-800"
                             />
                          </div>

                          {/* Prompt Textarea */}
                          <div className="mb-4">
                             <label className="block text-sm font-medium text-zinc-400 mb-2">Prompt</label>
                             <textarea
                                className="w-full h-40 p-3 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-zinc-200 resize-none focus:outline-none focus:border-yellow-500"
                                value={autoEditingPrompt.prompt}
                                onChange={(e) => setAutoEditingPrompt(prev => prev ? { ...prev, prompt: e.target.value } : null)}
                                disabled={autoRegenerating}
                             />
                          </div>

                          {/* Cost Warning */}
                          <div className="p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg mb-4">
                             <p className="text-xs text-yellow-400">
                                <strong>Cost:</strong> ~$0.10 per regeneration
                             </p>
                          </div>

                          {/* Actions */}
                          <div className="flex gap-3">
                             <Button
                                variant="outline"
                                className="flex-1"
                                onClick={() => setAutoEditingPrompt(null)}
                                disabled={autoRegenerating}
                             >
                                Cancel
                             </Button>
                             <Button
                                className="flex-1 bg-yellow-500 hover:bg-yellow-600 text-black"
                                icon={autoRegenerating ? <Cpu size={16} className="animate-spin" /> : <Sparkles size={16} />}
                                onClick={handleAutoRegenerateWithPrompt}
                                disabled={autoRegenerating}
                             >
                                {autoRegenerating ? 'Regenerating...' : 'Regenerate'}
                             </Button>
                          </div>
                       </div>
                    </div>
                 )}
              </div>
           )}

           {/* BANNER GENERATOR VIEW */}
           {view === 'banner' && (
              <div className="animate-fade-in space-y-6">
                 {/* Header */}
                 <div className="mb-8">
                    <h2 className="text-2xl font-bold flex items-center gap-3">
                       <div className="w-10 h-10 rounded-xl bg-pink-500/20 flex items-center justify-center">
                          <ImageIcon size={24} className="text-pink-400" />
                       </div>
                       Hero Banner Generator
                    </h2>
                    <p className="text-zinc-500 mt-2">
                       Tạo Hero Banner chuyên nghiệp với 5 yếu tố cốt lõi
                    </p>
                 </div>

                 {/* Input Form */}
                 <div className="glass-panel p-6 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between mb-4">
                       <h3 className="text-lg font-semibold">Banner Content</h3>
                       <div className="flex items-center gap-3">
                          {/* Language Selector */}
                          <select
                             value={heroLanguage}
                             onChange={(e) => setHeroLanguage(e.target.value)}
                             className="px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white text-sm focus:outline-none focus:border-pink-500"
                          >
                             {SUPPORTED_LANGUAGES.map(lang => (
                                <option key={lang.code} value={lang.code}>
                                   {lang.nativeName}
                                </option>
                             ))}
                          </select>
                          <Button
                             size="sm"
                             className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
                             onClick={() => setShowAutoFillModal(true)}
                             icon={<Wand2 size={16} />}
                          >
                             Auto Fill
                          </Button>
                       </div>
                    </div>

                    {/* Headline */}
                    <div>
                       <label className="block text-sm font-medium text-zinc-400 mb-2">
                          Headline (H1) <span className="text-red-400">*</span>
                       </label>
                       <input
                          type="text"
                          value={heroHeadline}
                          onChange={(e) => setHeroHeadline(e.target.value)}
                          placeholder="e.g., Bộ sưu tập Xuân Hè 2025"
                          className="w-full px-4 py-3 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500"
                       />
                    </div>

                    {/* Sub-headline */}
                    <div>
                       <label className="block text-sm font-medium text-zinc-400 mb-2">
                          Sub-headline
                       </label>
                       <input
                          type="text"
                          value={heroSubheadline}
                          onChange={(e) => setHeroSubheadline(e.target.value)}
                          placeholder="e.g., Được tin dùng bởi 500+ khách hàng"
                          className="w-full px-4 py-3 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500"
                       />
                    </div>

                    {/* CTA */}
                    <div>
                       <label className="block text-sm font-medium text-zinc-400 mb-2">
                          Primary CTA <span className="text-red-400">*</span>
                       </label>
                       <input
                          type="text"
                          value={heroCTA}
                          onChange={(e) => setHeroCTA(e.target.value)}
                          placeholder="e.g., Mua Ngay"
                          className="w-full px-4 py-3 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500"
                       />
                    </div>

                    {/* Visual Key */}
                    <div>
                       <label className="block text-sm font-medium text-zinc-400 mb-2">
                          Visual Key (Mô tả hình ảnh nền)
                       </label>
                       <textarea
                          value={heroVisualKey}
                          onChange={(e) => setHeroVisualKey(e.target.value)}
                          placeholder="e.g., Người mẫu mặc áo trắng trên nền gradient xanh dương..."
                          rows={3}
                          className="w-full px-4 py-3 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500 resize-none"
                       />
                    </div>

                    {/* Branding */}
                    <div>
                       <label className="block text-sm font-medium text-zinc-400 mb-2">
                          Navigation & Branding
                       </label>
                       <input
                          type="text"
                          value={heroBranding}
                          onChange={(e) => setHeroBranding(e.target.value)}
                          placeholder="e.g., Logo Royal Fashion góc trái, menu đơn giản"
                          className="w-full px-4 py-3 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500"
                       />
                    </div>
                 </div>

                 {/* Version Checkboxes - Posts & Banners */}
                 <div className="glass-panel p-6 rounded-2xl space-y-6">
                    {/* Social Media Posts */}
                    <div>
                       <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                          <span className="w-3 h-3 rounded-full bg-blue-500" />
                          Social Media Posts
                       </h3>
                       <div className="grid grid-cols-2 gap-4">
                          {POST_VERSIONS.map(version => {
                             const isSelected = heroSelectedVersions.includes(version.name);
                             return (
                                <div
                                   key={version.name}
                                   className={`p-4 rounded-xl border transition-colors cursor-pointer ${isSelected ? 'bg-blue-900/20 border-blue-700/50' : 'bg-zinc-900/50 border-zinc-700/30'}`}
                                   onClick={() => {
                                      if (isSelected) {
                                         setHeroSelectedVersions(prev => prev.filter(v => v !== version.name));
                                      } else {
                                         setHeroSelectedVersions(prev => [...prev, version.name]);
                                      }
                                   }}
                                >
                                   <label className="flex items-center gap-3 cursor-pointer">
                                      <input
                                         type="checkbox"
                                         checked={isSelected}
                                         onChange={() => {}}
                                         className="w-5 h-5 rounded border-blue-700 text-blue-500 bg-zinc-800 focus:ring-blue-500"
                                      />
                                      <div>
                                         <span className={`text-sm font-medium ${isSelected ? 'text-blue-400' : 'text-zinc-500'}`}>
                                            {version.label}
                                         </span>
                                         <p className="text-[10px] text-zinc-500">
                                            {version.name === 'post-landscape' ? 'Facebook, LinkedIn, YouTube' : 'Stories, Reels, TikTok'}
                                         </p>
                                      </div>
                                   </label>
                                </div>
                             );
                          })}
                       </div>
                    </div>

                    {/* Hero Banners */}
                    <div>
                       <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                          <span className="w-3 h-3 rounded-full bg-pink-500" />
                          Hero Banners
                       </h3>
                       <div className="grid grid-cols-2 gap-4">
                          {BANNER_VERSIONS.map(version => {
                             const isSelected = heroSelectedVersions.includes(version.name);
                             return (
                                <div
                                   key={version.name}
                                   className={`p-4 rounded-xl border transition-colors cursor-pointer ${isSelected ? 'bg-pink-900/20 border-pink-700/50' : 'bg-zinc-900/50 border-zinc-700/30'}`}
                                   onClick={() => {
                                      if (isSelected) {
                                         setHeroSelectedVersions(prev => prev.filter(v => v !== version.name));
                                      } else {
                                         setHeroSelectedVersions(prev => [...prev, version.name]);
                                      }
                                   }}
                                >
                                   <label className="flex items-center gap-3 cursor-pointer">
                                      <input
                                         type="checkbox"
                                         checked={isSelected}
                                         onChange={() => {}}
                                         className="w-5 h-5 rounded border-pink-700 text-pink-500 bg-zinc-800 focus:ring-pink-500"
                                      />
                                      <div>
                                         <span className={`text-sm font-medium ${isSelected ? 'text-pink-400' : 'text-zinc-500'}`}>
                                            {version.label}
                                         </span>
                                         <p className="text-[10px] text-zinc-500">
                                            {version.name === 'banner-desktop' ? 'Homepage ultra-wide (21:9)' : version.name === 'banner-wide' ? 'Website hero section (3:2)' : version.name === 'banner-square' ? 'Instagram / Facebook post' : 'Mobile website'}
                                         </p>
                                      </div>
                                   </label>
                                </div>
                             );
                          })}
                       </div>
                    </div>
                 </div>

                 {/* Generate Button */}
                 <Button
                    className="w-full bg-pink-500 hover:bg-pink-600 text-white font-bold py-4"
                    onClick={handleHeroBannerGenerate}
                    disabled={heroProcessing || !heroHeadline.trim() || !heroCTA.trim()}
                    icon={heroProcessing ? <Loader2 size={20} className="animate-spin" /> : <Sparkles size={20} />}
                 >
                    {heroProcessing ? 'Generating...' : 'Generate Banners'}
                 </Button>

                 {/* Progress */}
                 {heroProcessing && (
                    <div className="glass-panel p-4 rounded-xl">
                       <p className="text-sm text-zinc-400 mb-2">{heroProgress.detail}</p>
                       <div className="w-full bg-zinc-800 rounded-full h-2">
                          <div
                             className="bg-pink-500 h-2 rounded-full transition-all duration-300"
                             style={{ width: `${heroProgress.total > 0 ? (heroProgress.current / heroProgress.total) * 100 : 0}%` }}
                          />
                       </div>
                       <p className="text-xs text-zinc-500 mt-2 text-right">{heroProgress.current} / {heroProgress.total}</p>
                    </div>
                 )}

                 {/* Results */}
                 {Object.keys(heroResults).length > 0 && (
                    <div className="space-y-6">
                       <h3 className="text-lg font-semibold flex items-center gap-2">
                          <CheckCircle size={20} className="text-green-400" />
                          Generated Results
                       </h3>

                       {/* Posts Results */}
                       {POST_VERSIONS.some(v => heroResults[v.name]) && (
                          <div>
                             <h4 className="text-md font-medium mb-3 flex items-center gap-2 text-blue-400">
                                <span className="w-2 h-2 rounded-full bg-blue-500" />
                                Social Media Posts
                             </h4>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {POST_VERSIONS.map(version => {
                                   const imageUrl = heroResults[version.name];
                                   if (!imageUrl) return null;
                                   const sizeKey = `post-${version.name}`;
                                   const sizes = fileSizeEstimates[sizeKey];
                                   // Estimate file sizes on first render
                                   if (!sizes && imageUrl) {
                                      estimateFileSizes(imageUrl, sizeKey);
                                   }
                                   return (
                                      <div key={version.name} className="glass-panel p-4 rounded-xl">
                                         <div className="flex items-center justify-between mb-3">
                                            <span className="font-medium text-sm">{version.label}</span>
                                            <div className="flex items-center gap-2">
                                               <button
                                                  onClick={() => downloadBannerJpeg(imageUrl, `post-${version.name}`)}
                                                  className="flex flex-col items-center gap-0.5 px-3 py-1.5 bg-blue-500/20 text-blue-400 rounded-lg hover:bg-blue-500/30 transition-colors text-xs font-medium min-w-[70px]"
                                                  title="Download as JPEG (100% quality)"
                                               >
                                                  <span className="flex items-center gap-1">
                                                     <Download size={12} />
                                                     JPG
                                                  </span>
                                                  {sizes && <span className="text-[10px] text-blue-300/70">{formatFileSize(sizes.jpeg)}</span>}
                                               </button>
                                               <button
                                                  onClick={() => downloadBannerWebp(imageUrl, `post-${version.name}`)}
                                                  className="flex flex-col items-center gap-0.5 px-3 py-1.5 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition-colors text-xs font-medium min-w-[70px]"
                                                  title="Download as WebP (75% quality - optimized for web)"
                                               >
                                                  <span className="flex items-center gap-1">
                                                     <Download size={12} />
                                                     WebP
                                                  </span>
                                                  {sizes && <span className="text-[10px] text-green-300/70">{formatFileSize(sizes.webp)}</span>}
                                               </button>
                                            </div>
                                         </div>
                                         <img
                                            src={imageUrl}
                                            alt={version.label}
                                            className={`w-full rounded-lg border border-zinc-700 cursor-pointer hover:opacity-90 transition-opacity ${version.name === 'post-story' ? 'max-w-xs mx-auto' : ''}`}
                                            onClick={() => setZoomImageUrl(imageUrl)}
                                         />
                                      </div>
                                   );
                                })}
                             </div>
                          </div>
                       )}

                       {/* Banners Results */}
                       {BANNER_VERSIONS.some(v => heroResults[v.name]) && (
                          <div>
                             <h4 className="text-md font-medium mb-3 flex items-center gap-2 text-pink-400">
                                <span className="w-2 h-2 rounded-full bg-pink-500" />
                                Hero Banners
                             </h4>
                             <div className="space-y-4">
                                {BANNER_VERSIONS.map(version => {
                                   const imageUrl = heroResults[version.name];
                                   if (!imageUrl) return null;
                                   const sizeKey = `banner-${version.name}`;
                                   const sizes = fileSizeEstimates[sizeKey];
                                   // Estimate file sizes on first render
                                   if (!sizes && imageUrl) {
                                      estimateFileSizes(imageUrl, sizeKey);
                                   }
                                   return (
                                      <div key={version.name} className="glass-panel p-4 rounded-xl">
                                         <div className="flex items-center justify-between mb-3">
                                            <span className="font-medium text-sm">{version.label}</span>
                                            <div className="flex items-center gap-2">
                                               <button
                                                  onClick={() => downloadBannerJpeg(imageUrl, version.name)}
                                                  className="flex flex-col items-center gap-0.5 px-3 py-1.5 bg-blue-500/20 text-blue-400 rounded-lg hover:bg-blue-500/30 transition-colors text-xs font-medium min-w-[70px]"
                                                  title="Download as JPEG (100% quality)"
                                               >
                                                  <span className="flex items-center gap-1">
                                                     <Download size={12} />
                                                     JPG
                                                  </span>
                                                  {sizes && <span className="text-[10px] text-blue-300/70">{formatFileSize(sizes.jpeg)}</span>}
                                               </button>
                                               <button
                                                  onClick={() => downloadBannerWebp(imageUrl, version.name)}
                                                  className="flex flex-col items-center gap-0.5 px-3 py-1.5 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition-colors text-xs font-medium min-w-[70px]"
                                                  title="Download as WebP (75% quality - optimized for web)"
                                               >
                                                  <span className="flex items-center gap-1">
                                                     <Download size={12} />
                                                     WebP
                                                  </span>
                                                  {sizes && <span className="text-[10px] text-green-300/70">{formatFileSize(sizes.webp)}</span>}
                                               </button>
                                            </div>
                                         </div>
                                         <img
                                            src={imageUrl}
                                            alt={version.label}
                                            className={`w-full rounded-lg border border-zinc-700 cursor-pointer hover:opacity-90 transition-opacity ${version.name === 'banner-mobile' || version.name === 'banner-square' ? 'max-w-md mx-auto' : ''}`}
                                            onClick={() => setZoomImageUrl(imageUrl)}
                                         />
                                      </div>
                                   );
                                })}
                             </div>
                          </div>
                       )}
                    </div>
                 )}
              </div>
           )}
        </div>

        {/* Image Zoom Modal */}
        {zoomImageUrl && (
          <div
            className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
            onClick={() => setZoomImageUrl(null)}
          >
            <button
              className="absolute top-4 right-4 text-white hover:text-yellow-400 transition-colors z-10"
              onClick={() => setZoomImageUrl(null)}
            >
              <X size={32} />
            </button>
            <img
              src={zoomImageUrl}
              alt="Zoomed preview"
              className="max-w-full max-h-full object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}

        {/* Auto Fill Modal */}
        {showAutoFillModal && (
          <div
            className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
            onClick={() => !autoFillProcessing && setShowAutoFillModal(false)}
          >
            <div
              className="relative w-full max-w-2xl bg-zinc-900 border border-zinc-700 rounded-2xl p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close Button */}
              <button
                onClick={() => !autoFillProcessing && setShowAutoFillModal(false)}
                disabled={autoFillProcessing}
                className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-white transition-colors disabled:opacity-50"
              >
                <X size={20} />
              </button>

              {/* Header */}
              <div className="mb-6">
                <h2 className="text-xl font-bold flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                    <Wand2 size={20} className="text-purple-400" />
                  </div>
                  Auto Fill z AI
                </h2>
                <p className="text-sm text-zinc-500 mt-2">
                  Wpisz pomysł lub dodaj zdjęcie referencyjne - AI automatycznie stworzy profesjonalną treść bannera dla Royal Fashion
                </p>
              </div>

              {/* Input */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-zinc-400 mb-2">
                  Opisz swój pomysł {autoFillRefImage && <span className="text-purple-400">(opcjonalnie - masz zdjęcie)</span>}
                </label>
                <textarea
                  value={autoFillIdea}
                  onChange={(e) => setAutoFillIdea(e.target.value)}
                  placeholder={autoFillRefImage
                    ? "Opcjonalnie: dodaj dodatkowe wskazówki lub zostaw puste - AI wyodrębni pomysł ze zdjęcia i dostosuje do polskiego rynku..."
                    : "Np: Banner promocyjny -50% na kolekcję zimową, elegancka moda damska, styl minimalistyczny..."}
                  rows={4}
                  disabled={autoFillProcessing}
                  className="w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 resize-none disabled:opacity-50"
                />
                <p className="text-xs text-zinc-600 mt-2">
                  {autoFillRefImage
                    ? "💡 Masz zdjęcie referencyjne - możesz zostawić pole puste, AI wyodrębni pomysł ze zdjęcia i dostosuje go do Royal Fashion i polskiego rynku"
                    : "Tip: Im bardziej szczegółowy opis, tym lepiej dopasowany wynik"}
                </p>
              </div>

              {/* Product Type Input */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-zinc-400 mb-2">
                  Rodzaj produktu <span className="text-zinc-600">(opcjonalnie)</span>
                </label>
                <input
                  type="text"
                  value={autoFillProductType}
                  onChange={(e) => setAutoFillProductType(e.target.value)}
                  placeholder="np. botki, sukienki, płaszcze, torebki..."
                  disabled={autoFillProcessing}
                  className="w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 disabled:opacity-50"
                />
                <p className="text-xs text-zinc-600 mt-2">
                  💡 Wpisz rodzaj produktu, aby AI dostosował treść do konkretnej kategorii (szczególnie przydatne ze zdjęciem referencyjnym)
                </p>
                {/* Quick product type buttons */}
                <div className="flex flex-wrap gap-2 mt-3">
                  {['botki', 'sukienki', 'płaszcze', 'torebki', 'buty sportowe', 'kurtki'].map(product => (
                    <button
                      key={product}
                      onClick={() => setAutoFillProductType(product)}
                      disabled={autoFillProcessing}
                      className={`px-3 py-1 text-xs rounded-full transition-colors disabled:opacity-50 ${
                        autoFillProductType === product
                          ? 'bg-purple-500 text-white'
                          : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'
                      }`}
                    >
                      {product}
                    </button>
                  ))}
                </div>
              </div>

              {/* Examples */}
              <div className="mb-6 p-4 bg-zinc-800/50 rounded-lg border border-zinc-700/50">
                <p className="text-xs font-medium text-zinc-400 mb-2">Przykładowe pomysły:</p>
                <div className="space-y-2">
                  <button
                    onClick={() => setAutoFillIdea('Wyprzedaż zimowa do -50%, elegancka moda damska, target kobiety 25-45 lat')}
                    disabled={autoFillProcessing}
                    className="w-full text-left text-xs text-zinc-500 hover:text-purple-400 transition-colors disabled:opacity-50"
                  >
                    • Wyprzedaż zimowa do -50%, elegancka moda damska...
                  </button>
                  <button
                    onClick={() => setAutoFillIdea('Nowa kolekcja wiosna-lato 2025, styl minimalistyczny, delikatne pastele, dla nowoczesnych kobiet')}
                    disabled={autoFillProcessing}
                    className="w-full text-left text-xs text-zinc-500 hover:text-purple-400 transition-colors disabled:opacity-50"
                  >
                    • Nowa kolekcja wiosna-lato 2025, styl minimalistyczny...
                  </button>
                  <button
                    onClick={() => setAutoFillIdea('Sukienki wieczorowe na sylwestra, premium jakość, limitowana edycja, elegancja i luksus')}
                    disabled={autoFillProcessing}
                    className="w-full text-left text-xs text-zinc-500 hover:text-purple-400 transition-colors disabled:opacity-50"
                  >
                    • Sukienki wieczorowe na sylwestra, premium jakość...
                  </button>
                </div>
              </div>

              {/* Reference Image Section */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-zinc-400 mb-2">
                  Zdjęcie referencyjne {!autoFillIdea.trim() && <span className="text-pink-400">(wymagane bez opisu)</span>}
                </label>
                <p className="text-xs text-zinc-600 mb-3">
                  Dodaj zdjęcie - AI wyodrębni pomysł i dostosuje go do Royal Fashion oraz polskiego rynku
                </p>

                {/* Preview or Upload Zone */}
                {autoFillRefImagePreview ? (
                  <div className="relative rounded-lg overflow-hidden border border-zinc-700 bg-zinc-800">
                    <img
                      src={autoFillRefImagePreview}
                      alt="Reference"
                      className="w-full h-40 object-contain"
                    />
                    <button
                      onClick={handleAutoFillRemoveRefImage}
                      disabled={autoFillProcessing}
                      className="absolute top-2 right-2 p-1.5 bg-red-500/80 hover:bg-red-500 text-white rounded-full transition-colors disabled:opacity-50"
                    >
                      <X size={14} />
                    </button>
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2">
                      <p className="text-xs text-green-400 flex items-center gap-1">
                        <Check size={12} />
                        Zdjęcie referencyjne wybrane
                      </p>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                      autoFillProcessing
                        ? 'border-zinc-700 bg-zinc-800/30 cursor-not-allowed'
                        : 'border-zinc-600 hover:border-purple-500 bg-zinc-800/50 cursor-pointer'
                    }`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (!autoFillProcessing) e.currentTarget.classList.add('border-purple-500');
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      e.currentTarget.classList.remove('border-purple-500');
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.currentTarget.classList.remove('border-purple-500');
                      if (autoFillProcessing) return;
                      const file = e.dataTransfer.files[0];
                      if (file) handleAutoFillRefImageSelect(file);
                    }}
                    onClick={() => {
                      if (autoFillProcessing) return;
                      document.getElementById('autoFillRefImageInput')?.click();
                    }}
                  >
                    <input
                      type="file"
                      id="autoFillRefImageInput"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleAutoFillRefImageSelect(file);
                        e.target.value = '';
                      }}
                      disabled={autoFillProcessing}
                    />
                    <Upload size={24} className="mx-auto text-zinc-500 mb-2" />
                    <p className="text-sm text-zinc-400">
                      Kéo thả ảnh, <span className="text-purple-400">click để chọn</span>, hoặc <span className="text-green-400 font-medium">Ctrl+V</span> để paste
                    </p>
                    <p className="text-xs text-zinc-600 mt-1">PNG, JPG, WebP (max 10MB) • Hỗ trợ paste screenshot từ Print Screen</p>
                  </div>
                )}

                {/* URL Input */}
                {!autoFillRefImagePreview && (
                  <div className="mt-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-zinc-500">hoặc</span>
                      <div className="flex-1 h-px bg-zinc-700" />
                    </div>
                    <div className="flex gap-2 mt-3">
                      <input
                        type="text"
                        value={autoFillRefImageUrl}
                        onChange={(e) => setAutoFillRefImageUrl(e.target.value)}
                        placeholder="Paste URL ảnh tham khảo..."
                        disabled={autoFillProcessing || autoFillLoadingUrl}
                        className="flex-1 px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 disabled:opacity-50"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAutoFillLoadImageUrl();
                        }}
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleAutoFillLoadImageUrl}
                        disabled={autoFillProcessing || autoFillLoadingUrl || !autoFillRefImageUrl.trim()}
                        icon={autoFillLoadingUrl ? <Loader2 size={14} className="animate-spin" /> : <Globe size={14} />}
                      >
                        {autoFillLoadingUrl ? 'Đang tải...' : 'Tải ảnh'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowAutoFillModal(false)}
                  disabled={autoFillProcessing}
                >
                  Anuluj
                </Button>
                <Button
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
                  onClick={handleAutoFillGenerate}
                  disabled={autoFillProcessing || (!autoFillIdea.trim() && !autoFillRefImage)}
                  icon={autoFillProcessing ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                >
                  {autoFillProcessing ? 'Tworzenie treści...' : 'Stwórz treść'}
                </Button>
              </div>

              {/* Processing indicator */}
              {autoFillProcessing && (
                <div className="mt-4 p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Loader2 size={16} className="text-purple-400 animate-spin" />
                    <div>
                      <p className="text-sm text-purple-400">Analizowanie i tworzenie treści...</p>
                      <p className="text-xs text-zinc-500">Używam Gemini 3 Pro z Google Search</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ===== Floating Finish & Next button — visible whenever batch is active ===== */}
      {batchQueue.currentIndex >= 0 && (() => {
         const cur = getCurrentItem(batchQueue);
         const remaining = remainingCount(batchQueue);
         return (
            <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2">
               <div className="bg-zinc-900/95 backdrop-blur border border-yellow-500/50 rounded-xl p-3 shadow-2xl max-w-xs">
                  <div className="text-[10px] text-zinc-400 uppercase tracking-wide mb-1">Đang làm</div>
                  <div className="text-base font-bold text-yellow-300 mb-1">
                     #{cur?.productId} ({batchQueue.currentIndex + 1}/{batchQueue.items.length})
                  </div>
                  {batchLastDetected && batchLastDetected.productId === cur?.productId && (
                     <div className="text-[10px] text-purple-300 mb-2 flex items-center gap-1">
                        🪄 DB+image: <b>{batchLastDetected.type}</b> / <b>{getProductAudienceOption(batchLastDetected.audience).labelVi}</b> ({(batchLastDetected.confidence * 100).toFixed(0)}%)
                     </div>
                  )}
                  <div className="text-[11px] text-zinc-500 mb-3">
                     Còn {remaining - 1} product sau cái này
                  </div>
                  <div className="flex flex-col gap-2">
	                     <button
	                        onClick={() => handleBatchFinish('done')}
	                        disabled={fullAutoBatchRunning}
	                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-700 disabled:text-zinc-400 disabled:shadow-none text-white font-bold rounded-lg flex items-center gap-2 shadow-lg shadow-emerald-500/30"
	                     >
	                        <Check size={16} />
	                        ✅ Finish & Next
	                     </button>
	                     <button
	                        onClick={() => handleBatchFinish('skipped')}
	                        disabled={fullAutoBatchRunning}
	                        className="px-3 py-1.5 bg-zinc-700 hover:bg-zinc-600 disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-200 text-sm rounded-lg flex items-center gap-1"
	                     >
                        ⏭ Skip & Next
                     </button>
                  </div>
               </div>
            </div>
         );
      })()}
    </div>
  );
}
