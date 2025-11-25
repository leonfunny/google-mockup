# Picture Model Generator Feature

**Date**: 2025-11-24
**Status**: ✅ Complete & Deployed
**Feature Type**: AI-Powered Model Picture Generation

---

## 🎯 Overview

The **Picture Model Generator** feature allows users to automatically create professional model pictures from packshot images. It uses a sophisticated 2-step AI pipeline powered by Gemini 3 models.

### What It Does

1. Takes a packshot image (luxury product photo with white background)
2. Uses AI to analyze the shoe and generate 3 different model prompts
3. Generates 3 professional model pictures showing the shoe in different poses
4. Allows users to edit prompts and regenerate individual images

---

## 🏗️ Architecture

### 2-Step AI Pipeline

#### Step 1: Prompt Generation
- **Model**: Gemini 3 Pro Preview (with HIGH thinking mode)
- **Input**: Packshot image
- **Output**: JSON with 3 prompts for different poses
- **Cost**: ~$0.01
- **Time**: ~30 seconds

#### Step 2: Image Generation
- **Model**: Gemini 3 Pro Image Preview
- **Input**: Reference image + prompt
- **Output**: Base64 model picture
- **Cost**: ~$0.10 per image
- **Time**: ~30-40 seconds per image

### Total Job Cost & Time
- **Cost**: $0.41 per complete job (1 prompt + 3 images)
- **Time**: ~2-3 minutes for complete job
- **Output**: 3 professional model pictures

---

## 📝 Master Prompt Template

The system uses a comprehensive Vietnamese prompt to generate English prompts for image generation:

### Key Requirements

**Background & Setting:**
- Clean white professional studio backdrop
- White geometric blocks or white steps/platform as props
- Subtle soft gradients and light grey areas where shadows occur
- Realistic premium high-end studio look (not flat uniform white)

**Model Description:**
- Light-medium natural tan skin tone, bronzed sun-kissed legs
- Warm skin undertone, smooth skin texture
- Matte skin finish with soft diffused highlights
- Studio lighting highlights on shins
- Slender toned legs, shapely feminine legs

**Lighting:**
- Soft diffused studio lighting
- High dynamic range
- Clean highlights, smooth realistic reflections
- Natural studio shadows

**Shoe Visibility:**
- Shoes must be clear, sharp, and detailed
- Showcase shoe design, materials, colors accurately
- Keep shoe as main focal point

### 3 Generated Poses

1. **STANDING POSE**
   - Model standing naturally
   - Slight hip tilt or weight shift
   - Legs visible, showing shoes clearly
   - Professional fashion pose

2. **SEATED POSE**
   - Model sitting on white block/step
   - One leg extended or crossed
   - Relaxed but elegant posture
   - Shoes displayed prominently

3. **WALKING/DYNAMIC POSE**
   - Model walking or dynamic pose
   - One foot forward, natural walking motion
   - Dynamic but controlled movement
   - Shows shoe from interesting angle

---

## 🎨 User Interface

### 1. Picture Model Button

**Location**: Packshot result cards
**Appearance**: Amber-themed button with Sparkles icon
**States**:
- Default: "Picture Model"
- Processing: "Processing..." (disabled)
- Complete: "Picture Model" (enabled again)

**Button Logic**:
```typescript
disabled={modelPictureJobs.some(
  job => job.packshot_id === result.id &&
  job.status !== 'completed' &&
  job.status !== 'error'
)}
```

### 2. Progress Tracker

**Display**: Shows during job execution
**Elements**:
- Packshot thumbnail (16x16)
- Filename
- Progress bar (current/total)
- Status text (step description)
- Progress counter (e.g., "2/4")

**Progress Steps**:
1. Generating prompts... (1/4)
2. Generating standing pose... (2/4)
3. Generating seated pose... (3/4)
4. Generating walking pose... (4/4)
5. Complete!

### 3. Model Picture Gallery

**Layout**: Grouped by packshot
**Components**:

**Packshot Reference Bar:**
- Original packshot image (20x20)
- Amber border highlight
- Filename display

**Model Pictures Grid:**
- 3 columns (responsive: 1 col mobile, 3 cols desktop)
- Image height: 64 (h-64)
- Hover effect: Border changes to amber
- Click: Opens full size in new tab

**Each Picture Card Contains:**
- Model image
- Pose badge (top-left corner, amber)
- Vietnamese description
- Download button
- Edit Prompt button (amber-themed)

### 4. Prompt Editor Modal

**Trigger**: Click "Edit Prompt" on any model picture
**Layout**: Full-screen modal with dark backdrop

**Sections:**

**Current Image Preview:**
- Thumbnail (32x40)
- Pose badge

**Prompt Editor:**
- Vietnamese description (read-only)
- AI prompt textarea (editable)
- Monospace font
- Amber focus border

**Cost Warning:**
- Amber background
- Shows: "$0.10 to generate 1 new image"
- Zap icon for attention

**Actions:**
- Cancel button
- Regenerate button ($0.10) - Amber styled

---

## 🔧 Technical Implementation

### Files Modified/Created

#### 1. `/services/modelPictureService.ts` (NEW - 333 lines)

**Exports:**
```typescript
export interface PicturePrompt {
  pose: 'standing' | 'seated' | 'walking';
  description: string;
  prompt: string;
}

export const generatePicturePrompts(imageFile: File): Promise<PicturePrompt[]>
export const generateModelPicture(prompt: string, referenceImageFile: File): Promise<string>
export const generateModelPictureBatch(prompts: PicturePrompt[], referenceImageFile: File, onProgress): Promise<Array>
export const createPictureModelComplete(packshotImageFile: File, onStepProgress): Promise<Array>
```

**Key Functions:**

`generatePicturePrompts()` - Step 1
- Uses Gemini 3 Pro Preview
- HIGH thinking mode enabled
- Returns JSON response type
- Parses 3 prompts from response

`generateModelPicture()` - Step 2
- Uses Gemini 3 Pro Image Preview
- Sends reference image + prompt
- Returns base64 image URL
- Includes error handling

`createPictureModelComplete()` - Full Pipeline
- Orchestrates both steps
- Provides progress callbacks
- Handles errors gracefully

#### 2. `/types.ts` (Updated)

**Added Interfaces:**
```typescript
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
```

#### 3. `/App.tsx` (Updated - 280+ lines added)

**Imports Added:**
```typescript
import { createPictureModelComplete, generateModelPicture } from './services/modelPictureService';
import { PicturePrompt, ModelPictureResult, ModelPictureJob } from './types';
```

**State Management:**
```typescript
const [modelPictureJobs, setModelPictureJobs] = useState<ModelPictureJob[]>([]);
const [modelPictureResults, setModelPictureResults] = useState<ModelPictureResult[]>([]);
const [selectedPromptForEdit, setSelectedPromptForEdit] = useState<{...} | null>(null);
const [showPromptEditor, setShowPromptEditor] = useState(false);
```

**Handler Functions:**

`handleCreatePictureModel()` - Main Entry Point
- Shows cost confirmation dialog ($0.41)
- Validates API key
- Creates job with progress tracking
- Calls service and updates state
- Handles errors

`handleRegenerateImage()` - Edit & Regenerate
- Fetches original packshot
- Calls generateModelPicture()
- Updates result with new image
- Maintains edited prompt

**UI Components Added:**
- Picture Model button in result cards (lines 1680-1693)
- Progress Tracker section (lines 1701-1759)
- Model Picture Gallery (lines 1761-1853)
- Prompt Editor Modal (lines 1102-1212)

---

## 💰 Cost Breakdown

### Per Job (Complete Pipeline)

| Step | Model | Cost | Time |
|------|-------|------|------|
| Prompt Generation | Gemini 3 Pro Preview | $0.01 | ~30s |
| Image 1 (Standing) | Gemini 3 Pro Image Preview | $0.10 | ~30s |
| Image 2 (Seated) | Gemini 3 Pro Image Preview | $0.10 | ~30s |
| Image 3 (Walking) | Gemini 3 Pro Image Preview | $0.10 | ~40s |
| **TOTAL** | - | **$0.41** | **~2-3 min** |

### Per Regeneration

| Action | Model | Cost | Time |
|--------|-------|------|------|
| Regenerate 1 Image | Gemini 3 Pro Image Preview | $0.10 | ~30s |

---

## 🚀 User Workflow

### Creating Model Pictures

1. **Upload & Process** → User uploads shoe image
2. **Select Packshot Mode** → Processes with luxury retouch
3. **Click "Picture Model"** → Amber button on packshot card
4. **Confirm Cost** → Dialog shows $0.41 cost & 2-3 min time
5. **Watch Progress** → Real-time progress bar with step descriptions
6. **View Results** → 3 model pictures appear in gallery
7. **Download** → Download individual or all images

### Editing & Regenerating

1. **Click "Edit Prompt"** → On any model picture
2. **View Current** → See image, description, and prompt
3. **Edit Prompt** → Modify AI prompt text
4. **Confirm Cost** → $0.10 for 1 new image
5. **Regenerate** → Wait ~30s for new image
6. **Updated** → Image replaces old one in gallery

---

## 🎯 Key Features

### Intelligent Progress Tracking
- Multi-step progress (4 stages)
- Per-image progress display
- Real-time status updates
- Error state handling

### Flexible Prompt Editing
- View generated prompts
- Edit and customize
- Regenerate individual images
- Maintain pose consistency

### Professional Output
- Studio-quality backgrounds
- Realistic model poses
- Accurate shoe representation
- High-resolution images

### Cost Transparency
- Upfront cost display
- Confirmation dialogs
- Per-action pricing
- Clear warnings

---

## 📊 Build & Deployment

### Build Stats

```
vite v6.4.1 building for production...
✓ 1691 modules transformed.

dist/index.html                  5.83 kB │ gzip:   1.71 kB
dist/assets/index-BAEkk7B9.js  499.85 kB │ gzip: 123.53 kB
✓ built in 3.65s
```

### Bundle Size Impact

| Metric | Before | After | Change |
|--------|--------|-------|--------|
| **Main JS** | 484.49 KB | 499.85 KB | +15.36 KB (+3.2%) |
| **Gzipped** | 119.51 KB | 123.53 KB | +4.02 KB (+3.4%) |
| **Build Time** | ~3.5s | ~3.7s | +0.2s |

### Deployment

**Server**: 185.201.114.106 (rftools-106)
**Path**: `/var/www/rftools/google-mockup-app/`
**URL**: https://rftools.royalfashion.pl/google-mockup/
**Status**: ✅ HTTP 200
**Date**: 2025-11-24 17:04

---

## 🔍 Testing Checklist

### Functional Testing

- [x] Picture Model button appears only on packshot results
- [x] Button disabled during job processing
- [x] Cost confirmation dialog displays correctly
- [x] API key validation works
- [x] Progress tracker shows correct steps
- [x] Progress bar updates in real-time
- [x] 3 model pictures generated successfully
- [x] Gallery grouped by packshot
- [x] Pose badges display correctly
- [x] Download works for each image
- [x] Edit Prompt modal opens correctly
- [x] Prompt editing saves changes
- [x] Regeneration updates image
- [x] Error handling displays messages

### Visual Testing

- [x] Amber theme consistent throughout
- [x] Buttons styled correctly
- [x] Progress bar smooth animation
- [x] Gallery layout responsive
- [x] Modal backdrop blur effect
- [x] Icons display properly
- [x] Typography hierarchy clear

### Integration Testing

- [x] API integration with Gemini 3 Pro Preview works
- [x] API integration with Gemini 3 Pro Image Preview works
- [x] Base64 image encoding/decoding correct
- [x] JSON parsing from AI response works
- [x] Progress callbacks update state
- [x] Error handling triggers API key dialog

---

## 📝 API Details

### Gemini 3 Pro Preview (Thinking Mode)

**Endpoint**: `gemini-3-pro-preview`

**Request Structure:**
```typescript
await ai.models.generateContent({
  model: 'gemini-3-pro-preview',
  contents: { parts: [image, promptText] },
  config: {
    thinkingConfig: {
      thinkingLevel: 'HIGH',
    },
    responseMimeType: 'application/json',
  },
})
```

**Response Format:**
```json
{
  "prompts": [
    {
      "pose": "standing",
      "description": "Mô tả tư thế đứng thẳng...",
      "prompt": "Professional fashion photography of a model wearing [shoe description]..."
    },
    {
      "pose": "seated",
      "description": "Mô tả tư thế ngồi...",
      "prompt": "Studio portrait of a model sitting elegantly..."
    },
    {
      "pose": "walking",
      "description": "Mô tả tư thế bước đi...",
      "prompt": "Dynamic fashion shot capturing model in motion..."
    }
  ]
}
```

### Gemini 3 Pro Image Preview

**Endpoint**: `gemini-3-pro-image-preview`

**Request Structure:**
```typescript
await ai.models.generateContent({
  model: 'gemini-3-pro-image-preview',
  contents: { parts: [referenceImage, promptText] },
  config: {
    responseModalities: [Modality.IMAGE],
  },
})
```

**Response Format:**
```typescript
{
  candidates: [{
    content: {
      parts: [{
        inlineData: {
          mimeType: 'image/png',
          data: 'base64EncodedImageData...'
        }
      }]
    }
  }]
}
```

---

## 🎨 Design Language

### Color Scheme (Amber Theme)

| Element | Color | Usage |
|---------|-------|-------|
| Primary Button | `bg-amber-500` | Picture Model button |
| Primary Hover | `bg-amber-600` | Button hover state |
| Border Active | `border-amber-500` | Active borders |
| Border Inactive | `border-amber-500/50` | Inactive borders |
| Background | `bg-amber-500/10` | Subtle backgrounds |
| Text | `text-amber-400` | Primary text |
| Badge | `bg-amber-500/10 border-amber-500/30` | Pose badges |

### Icons

| Component | Icon | Library |
|-----------|------|---------|
| Picture Model Button | `Sparkles` | lucide-react |
| Progress Tracker | `Cpu` | lucide-react |
| Gallery Header | `Camera` | lucide-react |
| Edit Prompt | `Repeat` | lucide-react |
| Regenerate | `Sparkles` | lucide-react |
| Download | `Download` | lucide-react |
| Close | `X` | lucide-react |
| Cost Warning | `Zap` | lucide-react |

### Typography

| Element | Class | Size |
|---------|-------|------|
| Modal Title | `text-xl font-bold` | 20px |
| Section Header | `text-lg font-semibold` | 18px |
| Description | `text-sm text-zinc-300` | 14px |
| Small Text | `text-xs text-zinc-400` | 12px |
| Monospace | `font-mono` | Code/prompts |

---

## 🐛 Error Handling

### Error Types & Responses

#### 1. API Key Errors
```typescript
if (error.message?.includes('API key')) {
  handleApiError(error); // Opens API key dialog
}
```

#### 2. Quota Exceeded
```typescript
if (error.message?.includes('quota')) {
  throw new Error('API quota exceeded.');
}
```

#### 3. Generation Failures
- Job status set to 'error'
- Error message stored in job object
- User can retry with same packshot

#### 4. Network Errors
- Caught and displayed as alerts
- Job marked as failed
- Allows user to retry

### Error Recovery

**For Complete Jobs:**
- Job status persists in state
- User can click button again to retry
- Previous failed attempts don't block new ones

**For Regeneration:**
- Original image preserved
- Modal closes on error
- User can try again with different prompt

---

## 🔮 Future Enhancements

### Potential Improvements

1. **Batch Processing**
   - Process multiple packshots at once
   - Queue system for large batches
   - Background processing

2. **Prompt Templates**
   - Save custom prompt templates
   - Share templates between users
   - Template library

3. **More Poses**
   - Add 2-3 additional poses
   - Custom pose requests
   - Pose preview before generation

4. **Advanced Editing**
   - Visual prompt builder
   - Style presets
   - Background variations

5. **Export Options**
   - Batch download as ZIP
   - Export with metadata
   - Social media sizing presets

6. **Cost Management**
   - Usage tracking dashboard
   - Budget limits
   - Cost analytics

---

## 📚 Related Documentation

1. **PACKSHOT_FEATURE.md** - Original packshot mode documentation
2. **PACKSHOT_PROMPT_UPDATE.md** - Packshot prompt improvements
3. **PRIORITY_2_FIXES.md** - Previous improvements to Retouch tab
4. **types.ts** - TypeScript interface definitions
5. **services/modelPictureService.ts** - Core service implementation
6. **services/retouchService.ts** - Packshot image enhancement

---

## ✅ Summary

### What Was Built

1. ✅ **Service Layer** - Complete 2-step AI pipeline
2. ✅ **Type Definitions** - Strong TypeScript interfaces
3. ✅ **State Management** - React hooks for jobs and results
4. ✅ **Picture Model Button** - Amber-themed button in packshot cards
5. ✅ **Progress Tracker** - Real-time multi-step progress display
6. ✅ **Model Picture Gallery** - Organized by packshot with pose badges
7. ✅ **Prompt Editor Modal** - Edit and regenerate functionality
8. ✅ **Cost Transparency** - Upfront pricing and warnings
9. ✅ **Error Handling** - Comprehensive error management
10. ✅ **Build & Deploy** - Successfully deployed to production

### Technical Achievements

- **Clean Architecture**: Service layer separated from UI
- **Type Safety**: Full TypeScript coverage
- **User Experience**: Intuitive workflow with clear feedback
- **Cost Management**: Transparent pricing at every step
- **Error Recovery**: Graceful handling of failures
- **Performance**: Efficient state management and rendering
- **Scalability**: Easy to add more poses or features

### Impact

- **Automation**: Manual model photo creation → Automated AI generation
- **Time Savings**: Hours of photography → 2-3 minutes
- **Cost Effective**: $0.41 per job with 3 professional images
- **Quality**: Studio-quality results with consistent style
- **Flexibility**: Edit prompts and regenerate as needed

---

**Status**: ✅ Complete & Deployed
**URL**: https://rftools.royalfashion.pl/google-mockup/
**Bundle Size**: 499.85 KB (123.53 KB gzipped)
**Feature Cost**: $0.41 per job
**Processing Time**: ~2-3 minutes

🎉 **Picture Model Generator is live and ready to use!**
