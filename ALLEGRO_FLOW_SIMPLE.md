# 📦 ALLEGRO FLOW - Simplified Version

## 🎯 Overview

**NEW VERSION**: Allegro Flow giờ tạo **1 ảnh composite duy nhất** với layout split-screen chuyên nghiệp, thay vì 3 ảnh riêng biệt.

---

## 🔄 What Changed

### Before (Old Flow)
- Generate 3 prompts riêng biệt (main-model, side-profile, top-down)
- Generate 3 ảnh riêng biệt
- User chọn output count (1, 2, hoặc 3)
- Total processing time: ~90s

### After (New Flow) ✨
- Generate 1 prompt duy nhất cho composite layout
- Generate 1 ảnh vuông với split-screen layout
- Auto output = 1 (không cần chọn)
- Total processing time: ~45s (**50% faster**)

---

## 📸 Output Format

### Composite Square Image (1:1 Aspect Ratio)

Layout split-screen với 3 phần:

```
┌─────────────────────────────┐
│           │                 │
│           │  [TOP]          │
│           │  Side Profile   │
│   [LEFT]  │  Product Shot   │
│   Large   ├─────────────────┤
│   Model   │                 │
│   Legs    │  [BOTTOM]       │
│   Shot    │  Top-Down View  │
│           │                 │
└─────────────────────────────┘
```

**Details**:
- **Left Vertical (Large)**: Model's legs from calf down wearing shoes, elegant pose
- **Right Top (Small)**: Side-profile product shot showing shoe details
- **Right Bottom (Small)**: Top-down view of pair of shoes

---

## 🚀 How It Works

### Step 1: AI Analysis
```
User uploads shoe image
        ↓
Gemini 3 Pro Preview analyzes:
  - Gender (men's/women's/children's)
  - Style (formal/casual/athletic...)
  - Colors & Materials
  - Key Features (buckles, straps, etc.)
```

### Step 2: Prompt Generation
```
AI generates 1 detailed prompt describing:
  - Split-screen layout
  - Left section: Model legs wearing shoes
  - Right top: Side profile of single shoe
  - Right bottom: Top-down view of pair
  - Technical specs: 1:1 square, 8K resolution
```

**Example Prompt Generated**:
```
A professional e-commerce split-screen composition in 1:1 square format with 3 images:

[LEFT VERTICAL LARGE] studio shot of female model's legs from calf down wearing sleek
black leather ankle boots with rhinestone buckle strap and silver trim detail, elegant
pose, white background;

[RIGHT TOP SMALL] side-profile product shot of single black ankle boot showing rhinestone
buckle strap detail and block heel with silver metal rim, isolated on white;

[RIGHT BOTTOM SMALL] top-down view of pair of black boots side-by-side showing rounded
toe shape and ankle opening.

Style: high-end e-commerce photography, 8k resolution, hyper-realistic leather texture,
bright studio lighting, clean white background.
```

### Step 3: Image Generation
```
Gemini 3 Pro Image Preview generates composite image
  ↓
Single 1:1 square image with split-screen layout
  ↓
Returned to user for download
```

---

## 💻 Technical Implementation

### New Functions

#### 1. `generateAllegroPrompt()`
```typescript
// Location: modelPictureService.ts:582-662
export const generateAllegroPrompt = async (
  imageFile: File
): Promise<string>
```

**Input**: Shoe image file
**Output**: Single composite prompt string
**Model**: gemini-3-pro-preview
**Timeout**: 600s (10 minutes)

#### 2. `createAllegroCompositeImage()`
```typescript
// Location: modelPictureService.ts:1096-1171
export const createAllegroCompositeImage = async (
  shoeImageFile: File,
  onStepProgress: (step: 'prompts' | 'images', ...) => void
): Promise<{ prompt: string; image_url: string }>
```

**Input**: Shoe image file + progress callback
**Output**: Object with prompt and image URL
**Model**: gemini-3-pro-image-preview
**Timeout**: 600s (10 minutes)

---

## 🎨 Prompt Template

**Location**: `modelPictureService.ts:414-464`

**Key Features**:
- Analyzes shoe gender, style, colors, materials
- Describes split-screen layout precisely
- Specifies 1:1 square aspect ratio
- Requires 8K resolution
- Ensures consistency across 3 sections

**Template Structure**:
```
1. SHOE ANALYSIS
   - Gender identification
   - Style category
   - Color palette
   - Material type
   - Distinctive features

2. LAYOUT DESCRIPTION
   - Left: Model legs shot
   - Right top: Side profile
   - Right bottom: Top-down

3. TECHNICAL REQUIREMENTS
   - 1:1 square format
   - 8K resolution
   - White background
   - Professional lighting

4. JSON OUTPUT
   {
     "prompt": "Complete composite description..."
   }
```

---

## ⚡ Performance Optimizations

### Image Compression
- Auto resize to max 1920px
- Compress to 85% quality
- Reduce file size by ~50-70%

**Before**: 1500KB → **After**: 400KB

### Simplified Processing
- **Before**: 3 API calls (batch)
- **After**: 2 API calls (prompt + image)
- **Faster**: ~45s vs ~90s

---

## 📊 User Flow

```
1. User uploads shoe image
   ↓
2. Selects "Allegro" mode
   ↓
3. Clicks "Start Processing"
   ↓
4. System shows progress:
   - "Generating composite prompt..." (15-30s)
   - "Generating composite image..." (20-40s)
   ↓
5. Single composite image displayed
   ↓
6. User downloads result
```

---

## 🔧 Code Changes Summary

### Modified Files

1. **modelPictureService.ts**
   - ✅ New `ALLEGRO_PROMPT_TEMPLATE` (line 414-464)
   - ✅ New interface `AllegroCompositeResponse` (line 487-489)
   - ✅ New function `generateAllegroPrompt()` (line 582-662)
   - ✅ New function `createAllegroCompositeImage()` (line 1096-1171)

2. **App.tsx**
   - ✅ Import `createAllegroCompositeImage` (line 11)
   - ✅ Lock `allegroOutputCount = 1` (line 415)
   - ✅ Update confirmation message (line 716-722)
   - ✅ Call `createAllegroCompositeImage()` (line 757-776)
   - ✅ Handle single result instead of array (line 779-790)
   - ✅ Update progress total: 4 → 2 (line 747, 767, 797)

3. **GeminiProxyController.php** (from earlier updates)
   - ✅ Timeout increased: 300s → 600s (line 78, 179)

---

## 🎯 Key Benefits

### For Users
- ✅ Faster processing (~50% reduction)
- ✅ Single download instead of 3 files
- ✅ Professional e-commerce layout
- ✅ Consistent style across all 3 views
- ✅ Ready for Allegro marketplace

### For System
- ✅ Fewer API calls (2 vs 3+)
- ✅ Simpler code logic
- ✅ Lower costs
- ✅ Easier to maintain

---

## 📝 Example Output

### Input
- Shoe: Black leather ankle boots with rhinestone buckle

### Generated Prompt
```
A professional e-commerce split-screen composition in 1:1 square format with 3 images:
[LEFT VERTICAL LARGE] studio shot of female model's legs from calf down wearing sleek
black leather ankle boots...
[RIGHT TOP SMALL] side-profile product shot...
[RIGHT BOTTOM SMALL] top-down view...
Style: 8k resolution, hyper-realistic, professional lighting.
```

### Output Image
- 1:1 square composite image
- 3 sections as described
- High quality 8K resolution
- Professional e-commerce style

---

## 🧪 Testing

### Manual Test
```bash
1. Open: https://rftools.royalfashion.pl/google-mockup/
2. Upload shoe image
3. Select "Allegro" mode
4. Click "Start Processing"
5. Wait ~45s
6. Download composite image
```

### Expected Console Logs
```
Compressing image before sending to Gemini API...
Image compressed: 1500.45KB → 425.12KB (71.7% reduction)
Generating ALLgro composite prompt with Gemini 3 Pro Preview...
Successfully generated ALLgro composite prompt: A professional e-commerce...
Compressing image before generating composite...
Image compressed: 1500.45KB → 425.12KB (71.7% reduction)
Calling Gemini API to generate composite image...
ALLgro composite generation completed in 35.2s
```

---

## 🚨 Error Handling

### Common Issues

**1. Timeout after 10 minutes**
- Cause: Gemini API slow
- Solution: Retry or wait

**2. "No prompt returned from AI"**
- Cause: JSON parse error
- Solution: Check prompt template format

**3. "No image returned from AI"**
- Cause: Image generation failed
- Solution: Check API quota, retry

---

## 📚 Related Files

- **Documentation**: `ALLEGRO_FLOW_DOCUMENTATION.md` (complete reference)
- **Service**: `services/modelPictureService.ts`
- **Controller**: `app/Http/Controllers/GeminiProxyController.php`
- **Frontend**: `App.tsx`

---

## ✅ Summary

**What**: Simplified Allegro Flow generates 1 composite square image instead of 3 separate images

**Why**: Faster processing, simpler UX, professional layout, cost-effective

**How**: AI analyzes shoe → generates composite prompt → creates split-screen image

**Result**: Single 1:1 square image with 3 views ready for Allegro marketplace

---

*Last Updated: 2025-11-25*
*Version: 2.0 (Simplified)*
*Author: Claude Code*
