# Retouch vs Mockup - Model & Flow Comparison

**Date**: 2025-11-24
**Purpose**: Compare processing approaches and AI models used

---

## ⚠️ IMPORTANT DISCOVERY

### Current Status

**Mockup Generation** ✅:
- **Has AI Integration**: YES
- **Model Used**: `gemini-3-pro-image-preview`
- **API**: Google GenAI (@google/genai)
- **Processing**: Real AI image generation

**Retouch Tab** ❌:
- **Has AI Integration**: NO (not yet)
- **Model Used**: None (mock processing only)
- **API**: None
- **Processing**: Simulated with 2-second setTimeout

---

## 📊 Detailed Comparison

### 1. Mockup Generation Flow

**Model**: `gemini-3-pro-image-preview` (Google Gemini)

**Location**: `/var/www/rftools/google-mockup-app/services/geminiService.ts`

#### Flow Breakdown:
```typescript
// Line 26, 99, 140
const model = 'gemini-3-pro-image-preview';

// Line 69-75
const response = await ai.models.generateContent({
  model,
  contents: { parts },
  config: {
    responseModalities: [Modality.IMAGE],
  },
});
```

#### 3 Functions Using Gemini:

**a) generateMockup** (lines 18-91):
```
Input:
├─> Product image (base64)
├─> Logo images (multiple, base64)
├─> Placement coordinates (x%, y%, scale, rotation)
└─> User instructions (text prompt)

Process:
├─> Composite logos onto product
├─> Follow placement guidance
├─> Apply realistic warping, lighting, perspective
└─> Blend seamlessly

Output:
└─> Photorealistic product mockup (base64 PNG)
```

**b) generateAsset** (lines 96-129):
```
Input:
├─> Text prompt
└─> Type (logo or product)

Process:
├─> Generate from scratch using AI
├─> Logo: Vector-style, white background
└─> Product: Studio photography, isolated

Output:
└─> AI-generated asset image (base64 PNG)
```

**c) generateRealtimeComposite** (lines 134-180):
```
Input:
├─> AR composite image (rough overlay)
└─> Enhancement prompt

Process:
├─> Match lighting, shadows, reflections
├─> Blend object into scene
└─> Keep background, enhance realism

Output:
└─> Photorealistic composite (base64 PNG)
```

#### Key Features:
- ✅ **Image-to-Image**: Transforms existing images
- ✅ **Multi-Input**: Can composite multiple images
- ✅ **Text Guidance**: Uses prompts for instructions
- ✅ **High Quality**: Photorealistic output
- ✅ **Response Type**: Modality.IMAGE

---

### 2. Retouch Tab Current Implementation

**Model**: None (Mock Only)

**Location**: `/var/www/rftools/google-mockup-app/App.tsx` lines 608-656

#### Current "Flow" (Simulated):
```typescript
const handleStartProcessing = async () => {
  // Validation
  if (!uploadedFiles || !selectedMode) {
    alert('...');
    return;
  }

  setIsProcessing(true);
  try {
    // ❌ NO ACTUAL AI PROCESSING
    await new Promise(resolve => setTimeout(resolve, 2000));

    // ❌ MOCK RESULTS (same image for before/after)
    const mockResults = uploadedFiles.map((file, index) => ({
      id: `result_${Date.now()}_${index}`,
      original_url: URL.createObjectURL(file),
      processed_url: URL.createObjectURL(file), // Same image!
      mode: selectedMode,
      timestamp: new Date().toISOString()
    }));

    setProcessedResults(mockResults);
  } catch (error) {
    console.error('Processing failed:', error);
  } finally {
    setIsProcessing(false);
  }
};
```

#### Current Process:
```
Input:
├─> Images uploaded (File objects)
└─> Mode selected (general/shoe/clothing)

Process:
└─> ❌ Wait 2 seconds (setTimeout)

Output:
└─> ❌ Same image returned (no actual processing)
```

#### Status:
- ❌ **No AI**: Just timer simulation
- ❌ **No Backend**: No API calls
- ❌ **No Model**: Not using any AI model
- ❌ **Mock Results**: Before = After (same image)
- ✅ **UI Complete**: All UI works perfectly
- ✅ **Ready for Integration**: Code structure prepared

---

## 🔄 Flow Comparison

### Mockup Generation (Real AI)
```
User Action
   ↓
Upload Product + Logos
   ↓
Place Logos on Canvas
   ↓
Click "Generate Mockup"
   ↓
┌─────────────────────────────┐
│  ACTUAL AI PROCESSING       │
│  (Gemini 3 Pro Image)       │
│                             │
│  1. Convert to base64       │
│  2. Build prompt with       │
│     layout guidance         │
│  3. Call Gemini API         │
│  4. AI composites images    │
│  5. Returns new image       │
└─────────────────────────────┘
   ↓
Display Photorealistic Result
   ↓
Download/Save
```

### Retouch Tab (Mock Only)
```
User Action
   ↓
Upload Images
   ↓
Select Mode (General/Shoe/Clothing)
   ↓
Click "Start Processing"
   ↓
┌─────────────────────────────┐
│  NO ACTUAL PROCESSING       │
│  (Just setTimeout)          │
│                             │
│  1. Wait 2 seconds          │
│  2. Return same images      │
│  3. No AI involved          │
│  4. No transformation       │
│  5. Mock results only       │
└─────────────────────────────┘
   ↓
Display Same Images (Before = After)
   ↓
"Download" (but same image)
```

---

## 🎯 Key Differences

| Aspect | Mockup Generation | Retouch Tab |
|--------|------------------|-------------|
| **AI Integration** | ✅ Yes | ❌ No |
| **Model** | gemini-3-pro-image-preview | None |
| **API Calls** | Yes (@google/genai) | No |
| **Processing** | Real AI transformation | Mock (setTimeout) |
| **Input Type** | Multiple images + text | Multiple images + mode |
| **Output** | New transformed image | Same input image |
| **Quality** | Photorealistic | N/A (no processing) |
| **Time** | ~10-30 seconds (real AI) | 2 seconds (fake timer) |
| **Cost** | API credits consumed | Free (no API) |
| **Backend** | Client-side (geminiService) | None yet |

---

## 💡 WHY Different?

### Mockup Generation Uses Gemini Because:
1. **Complex Task**: Needs to composite multiple images
2. **Understanding Required**: Must interpret placement coordinates
3. **Photorealism**: Requires lighting, shadows, perspective matching
4. **Creative AI**: Needs to "imagine" how logos fit on products
5. **Image-to-Image**: Perfect use case for Gemini's capabilities

### Retouch Tab Doesn't Use Gemini (Yet) Because:
1. **Not Implemented**: Just UI mockup for now
2. **Different Task**: Image enhancement vs image composition
3. **Specialized Models**: Real image processing usually needs:
   - Computer Vision models (not generative AI)
   - Image enhancement algorithms
   - Specialized retouching tools
4. **Performance**: CV models are faster than generative AI
5. **Quality Control**: Enhancement needs precise control

---

## 🤔 Should Retouch Use Gemini?

### Option 1: Use Gemini 3 Pro Image ✅ (Easier)

**Pros**:
- ✅ Already integrated in app
- ✅ Can handle image-to-image tasks
- ✅ Good at understanding prompts
- ✅ Can do enhancement with right prompts
- ✅ No new infrastructure needed

**Cons**:
- ❌ Slower (10-30s per image)
- ❌ More expensive (API credits)
- ❌ Less control over specifics
- ❌ Generative (may change image too much)
- ❌ Not specialized for enhancement

**Implementation Example**:
```typescript
export const enhanceImage = async (
  imageFile: File,
  mode: 'general' | 'shoe' | 'clothing'
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = 'gemini-3-pro-image-preview';

  const prompts = {
    general: `Enhance this product image professionally:
      - Improve brightness and contrast
      - Correct colors and white balance
      - Sharpen details
      - Remove noise
      - Keep the product exactly as is, just enhanced quality`,

    shoe: `Professional shoe photography enhancement:
      - Clean the sole thoroughly
      - Enhance leather/fabric texture
      - Sharpen stitching details
      - Make logos clear and visible
      - Add subtle material shine
      - Preserve authentic shoe appearance`,

    clothing: `Professional apparel photography enhancement:
      - Remove storage wrinkles (keep natural drape)
      - Enhance fabric texture and weave
      - Sharpen patterns and prints
      - Improve color accuracy
      - Show fabric details clearly
      - Preserve garment authenticity`
  };

  const base64 = await fileToBase64(imageFile);

  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: imageFile.type,
            data: base64
          }
        },
        { text: prompts[mode] }
      ]
    },
    config: {
      responseModalities: [Modality.IMAGE]
    }
  });

  return extractImageFromResponse(response);
};
```

---

### Option 2: Use Specialized CV Models ✅ (Better)

**Pros**:
- ✅ Faster processing (1-5s per image)
- ✅ More precise control
- ✅ Better for enhancement tasks
- ✅ Lower cost
- ✅ Consistent results

**Cons**:
- ❌ Need separate backend service
- ❌ Different infrastructure
- ❌ More setup required
- ❌ Not integrated in current app

**Models to Consider**:
1. **Google Cloud Vision API**:
   - Image enhancement
   - Defect detection
   - Label detection

2. **OpenCV / PIL (Python)**:
   - Traditional CV algorithms
   - Fast and reliable
   - Free to use

3. **Stability AI**:
   - Image enhancement models
   - Specialized for photo editing

4. **Custom Models**:
   - Train on fashion photography
   - Specific to shoes/clothing

---

## 🚀 Recommendation for Retouch Implementation

### Short Term (Quick Win): Use Gemini 3 Pro Image

**Why**:
- Already integrated
- Can work today
- Good for MVP/demo

**How**:
1. Create `retouchService.ts` similar to `geminiService.ts`
2. Use image-to-image with enhancement prompts
3. Mode-specific prompts for general/shoe/clothing
4. Process images one by one (batch later)

**Implementation Steps**:
```typescript
// 1. Create service file
services/retouchService.ts
  ├─> enhanceImage(file, mode)
  ├─> Mode-specific prompts
  └─> Return enhanced base64

// 2. Update App.tsx
handleStartProcessing() {
  ├─> Loop through uploadedFiles
  ├─> Call enhanceImage(file, selectedMode)
  ├─> Collect results
  └─> Display before/after
}

// 3. Show progress
- Update UI with current file
- Show "Processing 2 of 10..."
- Display results as they complete
```

**Estimated Time**: 2-3 hours
**Cost**: Gemini API credits per image

---

### Long Term (Production): Dedicated Backend

**Why**:
- Better performance
- Lower cost
- More control
- Professional quality

**Architecture**:
```
Frontend (React)
   ↓
   POST /api/retouch/process
   ↓
Backend Server (PHP/Python/Node)
   ↓
Image Processing Service
   ├─> Computer Vision APIs
   ├─> OpenCV algorithms
   ├─> Custom enhancement models
   └─> Return processed images
   ↓
Store in Cloud Storage
   ↓
Return URLs to frontend
```

**Technologies**:
- Backend: Python (FastAPI) or Node.js
- Processing: OpenCV, PIL, scikit-image
- Storage: Google Cloud Storage
- Queue: Redis/RabbitMQ for batch processing

**Estimated Time**: 1-2 weeks
**Cost**: Server hosting + storage

---

## 📋 Decision Matrix

| Criteria | Gemini 3 Pro | Dedicated Backend |
|----------|--------------|-------------------|
| **Setup Time** | 2-3 hours | 1-2 weeks |
| **Cost per Image** | $0.05-0.10 | $0.001-0.01 |
| **Processing Speed** | 10-30s | 1-5s |
| **Quality Control** | Moderate | High |
| **Scalability** | Limited | Excellent |
| **Maintenance** | Low | Medium |
| **Best For** | MVP/Demo | Production |

---

## 💻 Quick Implementation with Gemini

Want me to implement Option 1 (Gemini) right now? I can:

1. ✅ Create `retouchService.ts` with Gemini integration
2. ✅ Update `handleStartProcessing` to call real API
3. ✅ Add progress indicators
4. ✅ Show actual before/after results
5. ✅ Handle errors gracefully

**Time needed**: ~30 minutes

**Result**: Retouch tab will actually process images with AI!

---

## 🎯 Summary

### Current State:
- **Mockup**: ✅ Real AI (Gemini 3 Pro Image Preview)
- **Retouch**: ❌ Mock only (no AI)

### Mockup Flow:
```
Upload → Place Logos → Gemini API → Photorealistic Composite
```

### Retouch Flow (Current):
```
Upload → Select Mode → setTimeout(2s) → Return Same Image
```

### Retouch Flow (If Gemini Added):
```
Upload → Select Mode → Gemini API → Enhanced Image
```

### Retouch Flow (Production):
```
Upload → Backend API → CV Processing → Enhanced Image
```

---

**Question**: Bạn muốn tôi implement Retouch với Gemini ngay bây giờ không? Hay chỉ giữ mock như hiện tại?

**Options**:
1. ✅ Implement với Gemini (~30 phút, có AI thật)
2. ❌ Giữ mock (UI demo only, no AI)
3. 📝 Plan cho dedicated backend (long term)
