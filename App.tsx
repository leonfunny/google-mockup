/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useRef } from 'react';
import { Layout, Box, Image as ImageIcon, Wand2, Layers, Plus, Trash2, Download, History, Sparkles, Shirt, Move, Maximize, RotateCcw, Zap, Cpu, ArrowRight, Globe, Scan, Camera, Aperture, Repeat, SprayCan, Triangle, Package, Menu, X, Check, MousePointer2, Upload, Loader2, User, Edit3 } from 'lucide-react';
import { Button } from './components/Button';
import { FileUploader } from './components/FileUploader';
import { generateMockup, generateAsset, generateRealtimeComposite } from './services/geminiService';
import { enhanceImageBatch, enhanceImageBatchParallelChunked } from './services/retouchService';
import { createPictureModelComplete, createPictureModelCompleteParallel, generateModelPicture, createAllegroImagesParallel, createAllegroCompositeImage, generateBannerIdeas, generateBannerImages, type BannerIdea } from './services/modelPictureService';
import { Asset, GeneratedMockup, AppView, LoadingState, PlacedLayer, ProcessedResult, PicturePrompt, ModelPictureResult, ModelPictureJob } from './core/types';
import { useApiKey } from './core/hooks/useApiKey';
import ApiKeyDialog from './components/ApiKeyDialog';
import { initializeModes, modeRegistry } from './modules';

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


// --- App Component ---

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [view, setView] = useState<AppView>('dashboard');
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
  const [selectedMasterIndex, setSelectedMasterIndex] = useState<number>(0);
  const [autoRetouchProcessing, setAutoRetouchProcessing] = useState(false);
  const [autoRetouchProgress, setAutoRetouchProgress] = useState<{
    step: 'idle' | 'packshot' | 'quick-model' | 'allegro' | 'done';
    current: number;
    total: number;
    detail: string;
  }>({ step: 'idle', current: 0, total: 0, detail: '' });

  // Auto Retouch Results
  const [autoPackshotResults, setAutoPackshotResults] = useState<ProcessedResult[]>([]);
  const [autoQuickModelResults, setAutoQuickModelResults] = useState<ModelPictureResult[]>([]);
  const [autoAllegroResult, setAutoAllegroResult] = useState<{ prompt: string; image_url: string } | null>(null);

  // Auto Retouch Edit/Regenerate State
  const [autoEditingPrompt, setAutoEditingPrompt] = useState<{
    type: 'quick-model' | 'allegro';
    index?: number;
    prompt: string;
    imageUrl: string;
  } | null>(null);
  const [autoRegenerating, setAutoRegenerating] = useState(false);

  // Cleanup Object URLs on unmount (Fix memory leak)
  useEffect(() => {
    return () => {
      // Revoke all Object URLs to free memory
      modelPictureResults.forEach(result => {
        if (result.image_url.startsWith('blob:')) {
          URL.revokeObjectURL(result.image_url);
        }
      });

      // Cleanup processedResults (includes quick upload packshots)
      processedResults.forEach(result => {
        if (result.original_url.startsWith('blob:')) {
          URL.revokeObjectURL(result.original_url);
        }
        if (result.processed_url.startsWith('blob:')) {
          URL.revokeObjectURL(result.processed_url);
        }
      });

      // Cleanup quick upload preview
      if (quickUploadPreview) {
        URL.revokeObjectURL(quickUploadPreview);
      }

      // Cleanup auto retouch previews
      autoRetouchPreviews.forEach(url => {
        if (url.startsWith('blob:')) {
          URL.revokeObjectURL(url);
        }
      });
    };
  }, [modelPictureResults, processedResults, quickUploadPreview, autoRetouchPreviews]);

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

  // Cleanup blob URLs to prevent memory leaks
  useEffect(() => {
    return () => {
      // Revoke all blob URLs when component unmounts or results change
      processedResults.forEach(result => {
        if (result.original_url.startsWith('blob:')) {
          URL.revokeObjectURL(result.original_url);
        }
        if (result.processed_url.startsWith('blob:')) {
          URL.revokeObjectURL(result.processed_url);
        }
      });
    };
  }, [processedResults]);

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
    const response = await fetch(url);
    const blob = await response.blob();
    return new File([blob], filename, { type: blob.type });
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
  const handleAutoRetouchProcess = async () => {
    if (autoRetouchFiles.length === 0) return;

    setAutoRetouchProcessing(true);
    setAutoPackshotResults([]);
    setAutoQuickModelResults([]);
    setAutoAllegroResult(null);

    try {
      // STEP 1: Run Packshot on ALL images
      setAutoRetouchProgress({
        step: 'packshot',
        current: 0,
        total: autoRetouchFiles.length,
        detail: 'Creating packshots...'
      });

      const packshotResults = await enhanceImageBatchParallelChunked(
        autoRetouchFiles,
        'packshot',
        (current, total, filename) => {
          setAutoRetouchProgress(prev => ({
            ...prev,
            current,
            detail: `Processing ${filename} (${current}/${total})`
          }));
        }
      );

      // Format packshot results (raw, before compression)
      const rawPackshots: ProcessedResult[] = packshotResults.map((r, i) => ({
        id: `auto_packshot_${Date.now()}_${i}`,
        original_url: r.original_url,
        processed_url: r.processed_url,
        mode: 'packshot',
        filename: r.filename,
        timestamp: new Date().toISOString(),
      }));

      // STEP 2: Get master packshot for model generation (use raw URL before compression)
      const masterPackshot = rawPackshots[selectedMasterIndex];
      const masterFile = await urlToFile(masterPackshot.processed_url, masterPackshot.filename);

      // STEP 3: Run Quick Model and Allegro in parallel
      setAutoRetouchProgress({
        step: 'quick-model',
        current: 0,
        total: 4, // 3 model + 1 allegro
        detail: 'Generating model pictures and Allegro composite...'
      });

      // Run both in parallel
      const [quickModelResults, allegroResult] = await Promise.all([
        // Quick Model Flow (3 poses)
        createPictureModelCompleteParallel(
          masterFile,
          (step, current, total, detail) => {
            if (step === 'images') {
              setAutoRetouchProgress(prev => ({
                ...prev,
                current: current || 0,
                detail: `Model: Generating ${detail || 'pose'}...`
              }));
            } else {
              setAutoRetouchProgress(prev => ({
                ...prev,
                detail: 'Analyzing shoe and generating prompts...'
              }));
            }
          },
          'classic'
        ),
        // Allegro Flow
        createAllegroCompositeImage(
          masterFile,
          (step, current, total, detail) => {
            // Allegro progress handled separately
          }
        )
      ]);

      // STEP 4: Resize and compress ALL images to PNG 1340x1785, <2MB
      setAutoRetouchProgress({
        step: 'allegro', // Reuse allegro step for final processing
        current: 0,
        total: rawPackshots.length + quickModelResults.length + 1,
        detail: 'Optimizing images (1340x1785 PNG, <2MB)...'
      });

      let processedCount = 0;
      const totalToProcess = rawPackshots.length + quickModelResults.length + 1;

      // Compress packshots
      const compressedPackshots: ProcessedResult[] = [];
      for (const packshot of rawPackshots) {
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
      setAutoPackshotResults(compressedPackshots);

      // Compress model results
      const compressedModelResults: ModelPictureResult[] = [];
      for (let i = 0; i < quickModelResults.length; i++) {
        const r = quickModelResults[i];
        try {
          const compressedUrl = await resizeAndCompressImage(r.image_url);
          compressedModelResults.push({
            id: `auto_model_${Date.now()}_${i}`,
            packshot_id: masterPackshot.id,
            prompt: r.prompt,
            image_url: compressedUrl,
            created_at: new Date().toISOString(),
          });
        } catch (e) {
          compressedModelResults.push({
            id: `auto_model_${Date.now()}_${i}`,
            packshot_id: masterPackshot.id,
            prompt: r.prompt,
            image_url: r.image_url,
            created_at: new Date().toISOString(),
          });
        }
        processedCount++;
        setAutoRetouchProgress(prev => ({
          ...prev,
          current: processedCount,
          detail: `Optimizing images (${processedCount}/${totalToProcess})...`
        }));
      }
      setAutoQuickModelResults(compressedModelResults);

      // Compress Allegro result
      let compressedAllegro = allegroResult;
      try {
        const compressedAllegroUrl = await resizeAndCompressImage(allegroResult.image_url);
        compressedAllegro = { ...allegroResult, image_url: compressedAllegroUrl };
      } catch (e) {
        // Keep original if fails
      }
      processedCount++;
      setAutoRetouchProgress(prev => ({
        ...prev,
        current: processedCount,
        detail: `Optimizing images (${processedCount}/${totalToProcess})...`
      }));
      setAutoAllegroResult(compressedAllegro);

      setAutoRetouchProgress({
        step: 'done',
        current: 0,
        total: 0,
        detail: 'Complete!'
      });

      alert(`Auto Retouch complete!\n• ${compressedPackshots.length} packshots\n• ${compressedModelResults.length} model pictures\n• 1 Allegro composite`);

    } catch (error) {
      console.error('Auto retouch failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      alert('Processing failed: ' + errorMessage);
    } finally {
      setAutoRetouchProcessing(false);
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

  // Regenerate with Edited Prompt
  const handleAutoRegenerateWithPrompt = async () => {
    if (!autoEditingPrompt || autoPackshotResults.length === 0) return;

    setAutoRegenerating(true);

    try {
      const masterPackshot = autoPackshotResults[selectedMasterIndex];
      const masterFile = await urlToFile(masterPackshot.processed_url, masterPackshot.filename);

      if (autoEditingPrompt.type === 'quick-model' && autoEditingPrompt.index !== undefined) {
        // Regenerate single model image
        const rawImageUrl = await generateModelPicture(autoEditingPrompt.prompt, masterFile);

        // Compress to 1340x1785 PNG <2MB
        const compressedUrl = await resizeAndCompressImage(rawImageUrl);

        // Update result
        setAutoQuickModelResults(prev => prev.map((r, i) =>
          i === autoEditingPrompt.index
            ? {
                ...r,
                image_url: compressedUrl,
                prompt: { ...r.prompt, prompt: autoEditingPrompt.prompt }
              }
            : r
        ));

      } else if (autoEditingPrompt.type === 'allegro') {
        // Regenerate allegro
        const newResult = await createAllegroCompositeImage(
          masterFile,
          () => {}
        );

        // Compress to 1340x1785 PNG <2MB
        const compressedUrl = await resizeAndCompressImage(newResult.image_url);

        setAutoAllegroResult({
          prompt: autoEditingPrompt.prompt,
          image_url: compressedUrl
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

  return (
    <div className="min-h-screen bg-black text-zinc-100 font-sans flex overflow-hidden relative">
      
      {/* API Key Dialog */}
      {showApiKeyDialog && (
        <ApiKeyDialog onContinue={handleApiKeyDialogContinue} />
      )}

      {/* Sidebar Navigation (Desktop) */}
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

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between px-4 z-50">
        <div className="flex items-center">
          <Package className="text-indigo-500 mr-2" />
          <span className="font-bold text-lg">ZIRA IMAGE</span>
        </div>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2 text-zinc-400 hover:text-white">
          {isMobileMenuOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Mobile Menu Dropdown */}
      {isMobileMenuOpen && (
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
                 download={`mockup-${selectedMockup.id}.png`}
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
                    link.download = `retouch_${zoomedImage.type}_${zoomedImage.result.id}.png`;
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
      <main className="flex-1 overflow-y-auto relative pt-16 md:pt-0">
        {/* Top Bar */}
        <div className="sticky top-0 z-40 h-16 bg-black/80 backdrop-blur-md border-b border-zinc-800 flex items-center justify-between px-8">
           <div className="text-sm text-zinc-400 breadcrumbs">
              <span className="opacity-50">App</span> 
              <span className="mx-2">/</span> 
              <span className="text-white capitalize">{view}</span>
           </div>
           <div className="flex items-center gap-4">
              <Button size="sm" variant="ghost" icon={<Sparkles size={16}/>}>Credits: ∞</Button>
           </div>
        </div>

        <div className="max-w-6xl mx-auto p-6 md:p-12">
           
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
                                <a href={mockup.imageUrl} download={`mockup-${mockup.id}.png`}>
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
                                        link.download = `retouch_${result.mode}_${result.id}.png`;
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
              <div className="p-6 max-w-6xl mx-auto">
                 {/* Header */}
                 <div className="mb-8">
                    <h2 className="text-2xl font-bold flex items-center gap-3">
                       <div className="w-10 h-10 rounded-xl bg-yellow-500/20 flex items-center justify-center">
                          <Zap size={24} className="text-yellow-400" />
                       </div>
                       Auto Retouch Studio
                    </h2>
                    <p className="text-zinc-500 mt-2">Upload images → Auto packshot → Generate model pictures + Allegro composite</p>
                 </div>

                 {/* Upload Section */}
                 <div className="glass-panel p-6 rounded-2xl mb-6">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                       <Upload size={20} className="text-yellow-500" />
                       Upload Images
                    </h3>

                    {/* Drag & Drop Area */}
                    <div className="relative border-2 border-dashed border-zinc-700 hover:border-yellow-500/50 rounded-xl p-8 transition-colors mb-4">
                       <input
                          type="file"
                          multiple
                          accept="image/png,image/jpeg,image/webp"
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                          onChange={(e) => {
                             const files = Array.from(e.target.files || []);
                             if (files.length > 0) {
                                setAutoRetouchFiles(files);
                                setSelectedMasterIndex(0);
                                // Create previews
                                const previews = files.map(f => URL.createObjectURL(f));
                                setAutoRetouchPreviews(previews);
                                // Reset results
                                setAutoPackshotResults([]);
                                setAutoQuickModelResults([]);
                                setAutoAllegroResult(null);
                                setAutoRetouchProgress({ step: 'idle', current: 0, total: 0, detail: '' });
                             }
                          }}
                       />
                       <div className="text-center">
                          <ImageIcon size={48} className="mx-auto mb-4 text-zinc-600" />
                          <p className="text-zinc-400 mb-2">Drag & drop images here or click to browse</p>
                          <p className="text-xs text-zinc-600">PNG, JPEG, WEBP • Max 10 images</p>
                       </div>
                    </div>

                    {/* File Preview Grid */}
                    {autoRetouchFiles.length > 0 && (
                       <div className="mb-4">
                          <p className="text-sm text-zinc-400 mb-3">
                             {autoRetouchFiles.length} image(s) uploaded • Click to select master image for model generation
                          </p>
                          <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                             {autoRetouchPreviews.map((preview, index) => (
                                <div
                                   key={index}
                                   className={`relative cursor-pointer rounded-lg overflow-hidden border-2 transition-all bg-zinc-800 ${
                                      selectedMasterIndex === index
                                         ? 'border-yellow-500 ring-2 ring-yellow-500/30'
                                         : 'border-zinc-700 hover:border-zinc-500'
                                   }`}
                                   onClick={() => setSelectedMasterIndex(index)}
                                >
                                   <div className="aspect-[3/4] relative">
                                      <img
                                         src={preview}
                                         alt={`Preview ${index + 1}`}
                                         className="absolute inset-0 w-full h-full object-contain"
                                      />
                                   </div>
                                   {selectedMasterIndex === index && (
                                      <div className="absolute top-1 right-1 bg-yellow-500 text-black text-xs px-1.5 py-0.5 rounded font-bold">
                                         Master
                                      </div>
                                   )}
                                   <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-xs text-center py-0.5 truncate px-1">
                                      {autoRetouchFiles[index].name}
                                   </div>
                                </div>
                             ))}
                          </div>
                       </div>
                    )}

                    {/* Cost Estimation */}
                    {autoRetouchFiles.length > 0 && (
                       <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg mb-4">
                          <div className="flex items-center justify-between">
                             <div>
                                <p className="text-sm font-medium text-yellow-400">Estimated Cost</p>
                                <p className="text-xs text-zinc-400 mt-1">
                                   Packshot: ${(0.10 * autoRetouchFiles.length).toFixed(2)} ({autoRetouchFiles.length} images) +
                                   Quick Model: $0.51 (3 poses) +
                                   Allegro: $0.13 (1 composite)
                                </p>
                             </div>
                             <div className="text-2xl font-bold text-yellow-400">
                                ${(0.10 * autoRetouchFiles.length + 0.64).toFixed(2)}
                             </div>
                          </div>
                       </div>
                    )}

                    {/* Auto Process Button */}
                    <Button
                       className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-bold"
                       icon={autoRetouchProcessing ? <Cpu size={20} className="animate-spin" /> : <Zap size={20} />}
                       onClick={handleAutoRetouchProcess}
                       disabled={autoRetouchFiles.length === 0 || autoRetouchProcessing}
                    >
                       {autoRetouchProcessing ? 'Processing...' : `Auto Process ${autoRetouchFiles.length} Image(s)`}
                    </Button>
                 </div>

                 {/* Progress Section */}
                 {autoRetouchProcessing && (
                    <div className="glass-panel p-6 rounded-2xl mb-6">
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
                 {(autoPackshotResults.length > 0 || autoQuickModelResults.length > 0 || autoAllegroResult) && (
                    <div className="space-y-6">
                       {/* Download All Button */}
                       <div className="flex justify-end">
                          <Button
                             variant="primary"
                             icon={<Download size={16} />}
                             onClick={async () => {
                                // Collect all images
                                const allImages: { url: string; filename: string }[] = [];

                                // Packshots
                                autoPackshotResults.forEach((r, i) => {
                                   allImages.push({ url: r.processed_url, filename: `packshot_${i + 1}_${r.filename}` });
                                });

                                // Model pictures
                                autoQuickModelResults.forEach((r, i) => {
                                   allImages.push({ url: r.image_url, filename: `model_${r.prompt.pose}_${i + 1}.png` });
                                });

                                // Allegro
                                if (autoAllegroResult) {
                                   allImages.push({ url: autoAllegroResult.image_url, filename: 'allegro_composite.png' });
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
                             Download All ({autoPackshotResults.length + autoQuickModelResults.length + (autoAllegroResult ? 1 : 0)} images)
                          </Button>
                       </div>

                       {/* Packshot Results */}
                       {autoPackshotResults.length > 0 && (
                          <div className="glass-panel p-6 rounded-2xl">
                             <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                <Camera size={20} className="text-amber-500" />
                                Packshot Results
                                <span className="text-xs bg-amber-500/20 px-2 py-1 rounded text-amber-400">
                                   {autoPackshotResults.length} images
                                </span>
                             </h3>
                             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {autoPackshotResults.map((result, index) => (
                                   <div key={result.id} className="relative group">
                                      <img
                                         src={result.processed_url}
                                         alt={result.filename}
                                         className="w-full h-32 object-cover rounded-lg border border-zinc-700 cursor-pointer hover:border-amber-500 transition-all"
                                         onClick={() => setZoomedImage({ url: result.processed_url, type: 'after', result })}
                                      />
                                      {index === selectedMasterIndex && (
                                         <div className="absolute top-1 right-1 bg-yellow-500 text-black text-xs px-1.5 py-0.5 rounded font-bold">
                                            Master
                                         </div>
                                      )}
                                      <div className="absolute bottom-0 left-0 right-0 bg-black/60 p-1 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                                         <button
                                            className="flex-1 text-xs bg-zinc-700 hover:bg-zinc-600 px-2 py-1 rounded"
                                            onClick={() => {
                                               const link = document.createElement('a');
                                               link.href = result.processed_url;
                                               link.download = `packshot_${result.filename}`;
                                               link.click();
                                            }}
                                         >
                                            <Download size={12} className="inline mr-1" />DL
                                         </button>
                                      </div>
                                   </div>
                                ))}
                             </div>
                          </div>
                       )}

                       {/* Quick Model Results */}
                       {autoQuickModelResults.length > 0 && (
                          <div className="glass-panel p-6 rounded-2xl">
                             <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                <User size={20} className="text-purple-500" />
                                Model Pictures
                                <span className="text-xs bg-purple-500/20 px-2 py-1 rounded text-purple-400">
                                   {autoQuickModelResults.length} poses
                                </span>
                             </h3>
                             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {autoQuickModelResults.map((result, index) => (
                                   <div key={result.id} className="glass-panel p-4 rounded-xl">
                                      <div className="relative mb-3">
                                         <img
                                            src={result.image_url}
                                            alt={result.prompt.pose}
                                            className="w-full h-64 object-cover rounded-lg border border-zinc-700 cursor-pointer hover:border-purple-500 transition-all"
                                            onClick={() => setZoomedImage({ url: result.image_url, type: 'after', result: { id: result.id, original_url: result.image_url, processed_url: result.image_url, mode: 'quick-model', filename: result.prompt.pose, timestamp: result.created_at } })}
                                         />
                                         <div className="absolute top-2 left-2 bg-black/80 px-2 py-1 rounded text-xs font-medium text-purple-400 capitalize">
                                            {result.prompt.pose}
                                         </div>
                                      </div>
                                      <p className="text-xs text-zinc-500 mb-3 line-clamp-2">{result.prompt.description}</p>
                                      <div className="flex gap-2">
                                         <Button
                                            variant="outline"
                                            size="sm"
                                            className="flex-1 text-xs"
                                            icon={<Download size={12} />}
                                            onClick={() => {
                                               const link = document.createElement('a');
                                               link.href = result.image_url;
                                               link.download = `model_${result.prompt.pose}_${result.id}.jpg`;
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
                                      </div>
                                   </div>
                                ))}
                             </div>
                          </div>
                       )}

                       {/* Allegro Result */}
                       {autoAllegroResult && (
                          <div className="glass-panel p-6 rounded-2xl">
                             <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                <Package size={20} className="text-emerald-500" />
                                Allegro Composite
                             </h3>
                             <div className="max-w-lg mx-auto">
                                <div className="relative mb-4">
                                   <img
                                      src={autoAllegroResult.image_url}
                                      alt="Allegro Composite"
                                      className="w-full h-auto rounded-lg border border-zinc-700 cursor-pointer hover:border-emerald-500 transition-all"
                                      onClick={() => setZoomedImage({ url: autoAllegroResult.image_url, type: 'after', result: { id: 'allegro', original_url: autoAllegroResult.image_url, processed_url: autoAllegroResult.image_url, mode: 'allegro', filename: 'allegro_composite.jpg', timestamp: new Date().toISOString() } })}
                                   />
                                </div>
                                <div className="flex gap-2">
                                   <Button
                                      variant="outline"
                                      size="sm"
                                      className="flex-1"
                                      icon={<Download size={14} />}
                                      onClick={() => {
                                         const link = document.createElement('a');
                                         link.href = autoAllegroResult.image_url;
                                         link.download = 'allegro_composite.jpg';
                                         link.click();
                                      }}
                                   >
                                      Download
                                   </Button>
                                   <Button
                                      variant="outline"
                                      size="sm"
                                      className="border-emerald-500/50 hover:border-emerald-500"
                                      icon={<Edit3 size={14} />}
                                      onClick={() => handleOpenAutoPromptEdit('allegro')}
                                   >
                                      Regenerate
                                   </Button>
                                </div>
                             </div>
                          </div>
                       )}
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
        </div>
      </main>
    </div>
  );
}