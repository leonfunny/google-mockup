/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { generateContentViaProxy, generateContentBatch, extractTextFromResponse, type BatchRequest } from "./geminiProxyService";
import { LEATHER_ENHANCEMENT_PROMPT } from "./retouchService";
import { withProductAudienceInstruction, type ProductAudience } from "./productAudience";
import { productFidelityPromptContract, productFidelityRenderLock } from "./productTypes/shared/productFidelity";

/**
 * Get enhanced prompt with leather mode if enabled
 */
const getEnhancedPromptForModel = (basePrompt: string, leatherMode: boolean): string => {
  if (!leatherMode) return basePrompt;

  // Add leather enhancement for model pictures
  return basePrompt + `

${LEATHER_ENHANCEMENT_PROMPT}`;
};

/**
 * Constants for validation
 */
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

/**
 * Validate image file before processing
 * @throws {Error} If file is invalid
 */
const validateImageFile = (file: File): void => {
  if (!file) {
    throw new Error('No file provided');
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`File too large. Maximum size: ${MAX_FILE_SIZE / 1024 / 1024}MB`);
  }

  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    throw new Error(`Invalid file type. Allowed types: ${ALLOWED_MIME_TYPES.join(', ')}`);
  }
};

/**
 * Validate prompts response from AI
 * @param templateType - 'classic' expects 3 prompts (standing, seated, walking), 'dynamic' expects 4 prompts (cross-legs, step-forward, one-leg-up, sitting-extended)
 * @throws {Error} If response is invalid
 */
const validatePromptsResponse = (response: any, templateType: 'classic' | 'dynamic' = 'classic'): void => {
  if (!response || !response.prompts) {
    throw new Error('Invalid AI response: missing prompts array');
  }

  // Classic template expects 3 prompts, dynamic expects 4
  const expectedCount = templateType === 'classic' ? 3 : 4;
  if (!Array.isArray(response.prompts) || response.prompts.length !== expectedCount) {
    throw new Error(`Invalid AI response: expected ${expectedCount} prompts, got ${response.prompts?.length || 0}`);
  }

  for (const prompt of response.prompts) {
    if (!prompt.pose || !prompt.description || !prompt.prompt) {
      throw new Error('Invalid AI response: missing required fields in prompt');
    }

    const validPoses = [
      'standing', 'seated', 'walking',  // Classic poses
      'cross-legs', 'step-forward', 'one-leg-up', 'sitting-extended'  // Dynamic poses
    ];
    if (!validPoses.includes(prompt.pose)) {
      throw new Error(`Invalid AI response: unknown pose type "${prompt.pose}"`);
    }
  }
};

/**
 * API key is now managed server-side via PHP proxy
 * No need for client-side API key management
 */

/**
 * Helper to resize/compress image before converting to base64
 * Reduces image size to max 1920px width/height with 100% quality (no compression)
 */
const resizeAndCompressImage = (file: File, maxSize: number = 1920, quality: number = 1.0): Promise<File> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        // Calculate new dimensions
        let width = img.width;
        let height = img.height;

        if (width > maxSize || height > maxSize) {
          if (width > height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }

        // Create canvas and draw resized image
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Convert canvas to blob with compression
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Failed to compress image'));
              return;
            }

            // Create new File object from blob
            const compressedFile = new File([blob], file.name, {
              type: file.type,
              lastModified: Date.now(),
            });

            console.log(`Image compressed: ${(file.size / 1024).toFixed(2)}KB → ${(compressedFile.size / 1024).toFixed(2)}KB (${((1 - compressedFile.size / file.size) * 100).toFixed(1)}% reduction)`);

            resolve(compressedFile);
          },
          file.type,
          quality
        );
      };
      img.onerror = reject;
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/**
 * Helper to convert File to base64 data (without prefix)
 */
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove data URL prefix (e.g., "data:image/png;base64,")
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/**
 * Multi-reference helper: normalize File | File[] to array, compress each, return inlineData parts.
 * Used by all generation functions that accept reference image(s).
 * Order of returned parts matches input order.
 */
type InlineDataPart = { inlineData: { mimeType: string; data: string } };

export const buildInlineRefParts = async (
  refs: File | File[],
  maxSize: number = 1920,
  quality: number = 1.0
): Promise<InlineDataPart[]> => {
  const arr = Array.isArray(refs) ? refs : [refs];
  if (arr.length === 0) throw new Error('No reference images provided');
  arr.forEach(validateImageFile);

  // Compress + base64 in parallel for speed
  const parts = await Promise.all(arr.map(async (f) => {
    const compressed = await resizeAndCompressImage(f, maxSize, quality);
    const base64 = await fileToBase64(compressed);
    return { inlineData: { mimeType: f.type, data: base64 } };
  }));
  return parts;
};

/**
 * Robust JSON extraction from Gemini text responses.
 * Handles markdown ```json ... ``` fences and extracts first {...} block as fallback.
 * Throws Error with raw-text preview if all attempts fail.
 */
export const parseGeminiJson = <T = any>(rawText: string, label: string = 'response'): T => {
  if (!rawText || rawText.trim().length === 0) {
    throw new Error(`AI returned empty ${label}. Possible causes: image was flagged for safety, prompt rejected, or quota exceeded.`);
  }

  let text = rawText.trim();

  // Strip markdown code fences: ```json\n{...}\n``` or ```\n{...}\n```
  const fenceMatch = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  if (fenceMatch) {
    text = fenceMatch[1].trim();
  }

  // Try direct parse
  try {
    return JSON.parse(text) as T;
  } catch (_e1) {
    // Fallback: extract first {...} block
    const objMatch = text.match(/\{[\s\S]*\}/);
    if (objMatch) {
      try {
        return JSON.parse(objMatch[0]) as T;
      } catch (_e2) {
        // fall through to throw below
      }
    }
    const preview = rawText.substring(0, 300).replace(/\n/g, ' ');
    throw new Error(`Failed to parse ${label} as JSON. AI returned: "${preview}${rawText.length > 300 ? '…' : ''}"`);
  }
};

/**
 * Build the leading "Reference image(s) above" sentence based on count.
 */
export const buildRefHeader = (count: number, subject: string = 'shoe'): string => {
  if (count <= 1) {
    return `Reference ${subject} image above. Treat it as the source of truth for the exact same SKU; preserve shape, proportions, color, material, stitching, hardware, logos/labels, closures, and distinctive construction exactly as visible. Do not create a similar replacement or invent new details.`;
  }
  return `Reference ${subject} images above (${count} views of the SAME product — front, side, detail, etc.). Treat them as multiple angles of one item and the source of truth for the exact same SKU; preserve color, material, stitching, hardware, logos/labels, closures, proportions, silhouette, and distinctive construction EXACTLY as shown across all references. Do not create a similar replacement or invent new details.`;
};

/**
 * Master prompt for generating picture model prompts (Classic style - white background)
 */
const PROMPT_GENERATOR_TEMPLATE = `You are a professional prompt engineer for AI image generation using Gemini Banana Pro.

Task: Write a prompt for photographing this pair of shoes with a model in a studio lighting setup.

GENERAL SPECIFICATIONS (apply to all 3 prompts):

📸 Background & Setting:
- This is a clean white studio backdrop with geometric shapes or white steps/blocks
- These props are commonly used in professional footwear fashion photography
- Because of studio lighting conditions, the background is not perfectly flat, having natural depth
- Areas with less light or leg shadows should form soft light-grey patches

👤 Model Description:

Skin tone:
- Light-medium natural tan
- Bronzed skin tone
- Warm skin undertone
- Sun-kissed legs

Skin texture & highlights:
- Smooth skin texture
- Matte skin finish
- Natural skin texture
- Soft diffused highlights
- Studio lighting highlights along the shins

Leg shape:
- Audience-matched legs/feet: [TARGET_AUDIENCE_LEGS]
- Natural product-focused posture
- Clean e-commerce proportions that make the shoes clear

📐 Framing Ratio:
- The shoes and ankles should take up around 60-70% of the entire image

✂️ Cropping:
- Crop mid-calf or just below the knee
- Do NOT include thighs or upper body

📷 Camera Angle:
- Low angle from the ground, shooting upward (từ dưới hất lên): Place the camera at ground level shooting upward to make the shoes appear more powerful and prominent
- Close-up: To show the product material clearly

🔧 **[MODEL RETOUCH PHASE]** (MUST include in each prompt):
- Skin: Smooth and flawless with natural texture retained. Remove blemishes, redness, and uneven tones while preserving skin pores and natural glow.
- Legs: Toned, shapely with soft studio lighting highlights along the shins.

👟 **[SHOE ENHANCEMENT PHASE]** (MUST include in each prompt):
- Shoes must appear pristine, flawless condition. Remove all dust specks, lint, stray threads, residual glue marks, and surface scuffs.
- Enhance material texture with microscopic clarity: leather grain/pores, suede nap fibers, rubber edges, stitching details.
- Preserve exact shoe design, color, and proportions from reference image.

💡 **[LIGHTING & QUALITY]** (MUST include in each prompt):
- High-end, crisp diffused studio lighting designed to highlight textures sharply without harsh shadows.
- Hyper-realistic, razor-sharp 4K luxury e-commerce quality.

REQUIREMENTS FOR 3 PROMPTS:

You must write 3 different prompts for 3 DIFFERENT POSES of the model wearing the shoes, keeping ALL OTHER ELEMENTS IDENTICAL:

1. STANDING POSE
   - Model standing upright, natural stance
   - May include slight hip tilt or weight shift
   - Legs visible, showing shoes clearly
   - Professional fashion pose

2. SEATED POSE
   - Model sitting on white block/step
   - One leg extended or crossed
   - Relaxed but elegant posture
   - Shoes displayed prominently

3. WALKING POSE
   - Model in natural walking motion
   - One foot stepping forward, heel slightly lifted on back foot
   - Dynamic movement captured mid-stride
   - Shows shoes from different angle during motion

JSON FORMAT:
{
  "prompts": [
    {
      "pose": "standing",
      "description": "Brief Vietnamese description of the pose",
      "prompt": "Complete detailed English prompt for Gemini Banana Pro with all specifications above including [MODEL RETOUCH PHASE], [SHOE ENHANCEMENT PHASE], and [LIGHTING & QUALITY]"
    },
    {
      "pose": "seated",
      "description": "Brief Vietnamese description of the pose",
      "prompt": "Complete detailed English prompt for Gemini Banana Pro with all specifications above including [MODEL RETOUCH PHASE], [SHOE ENHANCEMENT PHASE], and [LIGHTING & QUALITY]"
    },
    {
      "pose": "walking",
      "description": "Brief Vietnamese description of the pose",
      "prompt": "Complete detailed English prompt for Gemini Banana Pro with all specifications above including [MODEL RETOUCH PHASE], [SHOE ENHANCEMENT PHASE], and [LIGHTING & QUALITY]"
    }
  ]
}

IMPORTANT NOTES:
- Each prompt must be complete, detailed, and self-contained (no references to other prompts)
- All prompts must be in English, clear for AI image generation
- Preserve accurate shoe information from the original image (colors, style, materials)
- The 3 prompts should ONLY DIFFER in pose, but be IDENTICAL in background, lighting, model description, cropping, and camera angle
- **CAMERA REQUIRED**: Low angle from the ground, shooting upward (từ dưới hất lên)
- MUST apply the 60-70% shoe+ankle ratio, mid-calf cropping, and low-angle close-up
- **MUST INCLUDE**: [MODEL RETOUCH PHASE], [SHOE ENHANCEMENT PHASE], and [LIGHTING & QUALITY] sections in each prompt
- The shoes must be hyper-realistic, razor-sharp with microscopic material clarity
- **REQUIRED: Aspect ratio 3:4 portrait orientation** - all images must be 3:4 vertical format
- **REQUIRED: Add "Aspect ratio: 3:4 portrait orientation" and "Hyper-realistic, razor-sharp 4K resolution, ultra high quality, microscopic details" at the END of each prompt**

Return ONLY valid JSON, no other text.`;

/**
 * Dynamic Model prompt template - 4 poses with clean white studio background
 */
const DYNAMIC_MODEL_PROMPT_TEMPLATE = `You are a professional prompt engineer for AI image generation. Analyze the shoe in the reference image and write 4 prompts for studio fashion photography.

**STEP 1: ANALYZE THE SHOE**
Carefully observe and identify:
- **Gender**: men's / women's / children's shoes
- **Style**: formal / casual / athletic / elegant / streetwear
- **Key features**: material, color, design details, heel height, straps, buckles

**STEP 2: QUALITY ENHANCEMENT PHASES** (MUST include in ALL prompts)

🔧 **[MODEL RETOUCH PHASE]**
- Skin: Smooth and flawless with natural texture retained. Remove blemishes, redness, and uneven tones while preserving skin pores and natural glow.
- Legs: Toned, shapely with soft studio lighting highlights along the shins.

👟 **[SHOE ENHANCEMENT PHASE]**
- Shoes must appear pristine, flawless condition. Remove all dust specks, lint, stray threads, residual glue marks, and surface scuffs.
- Enhance material texture with microscopic clarity: leather grain/pores, suede nap fibers, rubber edges, stitching details.
- Preserve exact shoe design, color, and proportions from reference image.

💡 **[LIGHTING & QUALITY]**
- High-end, crisp diffused studio lighting designed to highlight textures sharply without harsh shadows.
- Hyper-realistic, razor-sharp 4K luxury e-commerce quality.

**STEP 3: GENERATE 4 PROMPTS**

Based on your analysis, generate 4 prompts for these poses. All prompts must use CLEAN WHITE STUDIO background and include ALL enhancement phases above.

🔥 **Pose 1 – CROSS LEGS (dáng chéo chân)**
Studio fashion photo. Show only [TARGET_AUDIENCE_LEGS] wearing the shoes from reference.
Pose: cross legs, elegant, 45-degree angle.
Lighting: crisp diffused studio light, clean white background with slight gradient.
Skin: light–medium tan, smooth flawless texture, soft highlights.
Style: minimal, premium e-commerce. Preserve exact shoe design with microscopic detail.

🔥 **Pose 2 – STEP FORWARD (bước nhẹ về phía trước)**
Clean studio photo of [TARGET_AUDIENCE_LEGS] wearing the shoes from reference.
Pose: step forward, natural movement.
Lighting: crisp, bright, front-top 40°, balanced side fill.
Background: white studio with depth.
Style: modern e-commerce look. Keep accurate shoe shape, material, color with razor-sharp clarity.

🔥 **Pose 3 – ONE LEG UP (1 chân nâng nhẹ / kiễng)**
High-quality studio shot of [TARGET_AUDIENCE_LEGS] wearing the shoes from reference.
Pose: one leg slightly lifted backward, natural product-focused line.
Lighting: crisp diffused light, clean white backdrop.
Skin: warm tan, smooth flawless, natural finish.
Style: elegant minimal fashion. Shoe details must match reference with microscopic texture.

🔥 **Pose 4 – SITTING EXTENDED (ngồi duỗi chân thon dài)**
Studio photo of [TARGET_AUDIENCE_MODEL] sitting with legs extended forward, wearing the shoes from reference.
Pose: relaxed extended legs, toes slightly pointed.
Lighting: crisp front-top, side fill for contour.
Background: white studio seat/blocks, subtle depth.
Style: premium clean fashion. Preserve exact shoe proportions and texture with hyper-realistic detail.

**JSON OUTPUT FORMAT:**
{
  "prompts": [
    {
      "pose": "cross-legs",
      "description": "Mô tả tiếng Việt ngắn gọn về pose chéo chân",
      "prompt": "Hyper-realistic, razor-sharp 4K luxury e-commerce studio fashion photo. Show only [TARGET_AUDIENCE_LEGS] wearing [DESCRIBE EXACT SHOES FROM REFERENCE - color, material, style, details]. Pose: cross legs, elegant, 45-degree angle. [MODEL RETOUCH PHASE]: Skin smooth and flawless with natural texture, remove blemishes while preserving skin pores and natural glow. Legs natural and product-focused. [SHOE ENHANCEMENT PHASE]: Shoes pristine, flawless condition, remove dust/lint/threads/glue marks/scuffs. Enhance material texture with microscopic clarity - leather grain, suede nap, stitching details. Lighting: crisp diffused studio light, clean white background. Style: minimal, premium e-commerce. Crop at mid-calf, no face. Aspect ratio: 3:4 portrait orientation. Hyper-realistic, razor-sharp 4K resolution, ultra high quality, microscopic details."
    },
    {
      "pose": "step-forward",
      "description": "Mô tả tiếng Việt ngắn gọn về pose bước tới",
      "prompt": "Hyper-realistic, razor-sharp 4K luxury e-commerce studio photo. [TARGET_AUDIENCE_LEGS] wearing [DESCRIBE EXACT SHOES FROM REFERENCE]. Pose: step forward, natural movement. [MODEL RETOUCH PHASE]: Skin smooth and flawless, remove blemishes, preserve natural glow. [SHOE ENHANCEMENT PHASE]: Shoes pristine condition, microscopic material clarity - leather pores, suede fibers, rubber edges, stitching. Lighting: crisp, bright, front-top 40°, balanced side fill. Background: white studio with depth. Style: modern e-commerce look. Crop at mid-calf, no face. Aspect ratio: 3:4 portrait orientation. Hyper-realistic, razor-sharp 4K resolution, ultra high quality, microscopic details."
    },
    {
      "pose": "one-leg-up",
      "description": "Mô tả tiếng Việt ngắn gọn về pose kiễng chân",
      "prompt": "Hyper-realistic, razor-sharp 4K luxury e-commerce studio shot. [TARGET_AUDIENCE_LEGS] wearing [DESCRIBE EXACT SHOES FROM REFERENCE]. Pose: one leg slightly lifted backward, natural product-focused line. [MODEL RETOUCH PHASE]: Skin warm tan, smooth flawless with natural texture and glow. [SHOE ENHANCEMENT PHASE]: Shoes pristine, remove all imperfections, enhance texture with microscopic clarity. Lighting: crisp diffused light, clean white backdrop. Style: elegant minimal fashion. Crop at mid-calf, no face. Aspect ratio: 3:4 portrait orientation. Hyper-realistic, razor-sharp 4K resolution, ultra high quality, microscopic details."
    },
    {
      "pose": "sitting-extended",
      "description": "Mô tả tiếng Việt ngắn gọn về pose ngồi duỗi chân",
      "prompt": "Hyper-realistic, razor-sharp 4K luxury e-commerce studio photo. [TARGET_AUDIENCE_MODEL] sitting with legs extended forward, wearing [DESCRIBE EXACT SHOES FROM REFERENCE]. Pose: relaxed extended legs, toes slightly pointed. [MODEL RETOUCH PHASE]: Skin smooth and flawless, natural texture retained, soft lighting highlights. [SHOE ENHANCEMENT PHASE]: Shoes pristine flawless condition, microscopic texture clarity - leather grain, stitching, material details. Lighting: crisp front-top, side fill for contour. Background: white studio seat/blocks. Style: premium clean fashion. Crop showing full legs, no face. Aspect ratio: 3:4 portrait orientation. Hyper-realistic, razor-sharp 4K resolution, ultra high quality, microscopic details."
    }
  ]
}

**IMPORTANT:**
- Each prompt must be COMPLETE and SELF-CONTAINED
- All prompts in ENGLISH, clear for AI image generation
- **MUST INCLUDE**: [MODEL RETOUCH PHASE] and [SHOE ENHANCEMENT PHASE] in each prompt
- **PRESERVE EXACT SHOE DETAILS** from reference image (color, material, style, features)
- All 4 prompts should have CONSISTENT crisp lighting style
- **BACKGROUND**: Always clean white studio (not colorful)
- **QUALITY**: Hyper-realistic, razor-sharp, microscopic material clarity
- **REQUIRED**: Add "Hyper-realistic, razor-sharp 4K resolution, ultra high quality, microscopic details" at END of each prompt
- Crop at mid-calf (poses 1-3) or full legs (pose 4), NO FACE visible
- Resolve all target-audience placeholders before returning JSON. Never leave [TARGET_AUDIENCE_*] in the final prompt.

Return ONLY valid JSON, no other text.`;

/**
 * ALLgro Flow prompt template - 3 ảnh vuông e-commerce style
 */
const ALLEGRO_PROMPT_TEMPLATE = `You are a professional prompt engineer for Gemini AI image generation. Analyze the shoe in the image and write 1 detailed prompt to create a professional e-commerce composite image in Allegro marketplace style.

**SHOE ANALYSIS**

Carefully observe the shoes and identify:
- **Gender**: Men's / Women's / Children's shoes
- **Style**: Formal / Casual / Athletic / Elegant / Streetwear / etc
- **Primary Colors**: To match clothing and styling
- **Material**: Leather / Suede / Canvas / Mesh / Patent / etc
- **Key Features**: Buckles, logos, textures, heel height, straps, etc

**PRODUCT IDENTITY LOCK**:
- The generated shoes must be the SAME SKU as the reference images, not a similar replacement.
- Preserve exact shoe type, pair/single configuration, toe shape, heel/sole profile, sole thickness, upper panels, stitching, eyelets, laces/straps/buckles, logo placement, material texture, color or color combination, pattern, and distinctive construction from the reference.
- Do NOT invent a new shoe, different colorway, different sole, different heel height, different closure, new logo, new decoration, altered toe shape, altered silhouette, or generic footwear substitute.
- If tiny logo/text cannot be reproduced perfectly, keep the same visual placement/color/style or omit unreadable micro-text; never replace it with unrelated readable words.

**REQUIRED OUTPUT: 1 COMPOSITE SQUARE IMAGE (1:1 ASPECT RATIO)**

Create a single prompt for a GRID COLLAGE composition with 3 SEPARATE images arranged in ONE square canvas.

**EXACT GRID LAYOUT - NO OVERLAP:**

\`\`\`
┌────────────────────┬────────────┐
│                    │            │
│                    │   IMAGE 2  │
│     IMAGE 1        │   (50%)    │
│     (60% width)    ├────────────┤
│                    │            │
│                    │   IMAGE 3  │
│                    │   (50%)    │
└────────────────────┴────────────┘
\`\`\`

**CRITICAL LAYOUT RULES - IMAGES MUST NOT OVERLAP:**
- Total canvas: 1:1 square (e.g., 1024x1024 pixels)
- IMAGE 1: Left side, 60% width, 100% height (position: left 0%, top 0%)
- IMAGE 2: Right top, 40% width, 50% height (position: left 60%, top 0%)
- IMAGE 3: Right bottom, 40% width, 50% height (position: left 60%, top 50%)
- Each image occupies its OWN SEPARATE area - NO OVERLAP between images
- **SEAMLESS TRANSITION**: Images should flow naturally into each other OR have very thin WHITE gap (1-2px max)
- **ABSOLUTELY NO BLACK BORDERS OR LINES** - no dark dividers, no black separators

**3 SEPARATE IMAGES:**

1. **IMAGE 1 [Left - 60% x 100%]**: A professional studio shot of a model **standing upright** wearing the shoes, LOW-ANGLE CAMERA from ground level looking upward. Frame from calf down, white background.

2. **IMAGE 2 [Right Top - 40% x 50%]**: Side-profile product shot of a single shoe isolated on white. Sharp focus on distinctive features.

3. **IMAGE 3 [Right Bottom - 40% x 50%]**: Top-down view of the pair of shoes placed side-by-side on white background.

**🔧 [RETOUCH PHASE]** (MUST include in prompt):
The shoes must be rendered in pristine, flawless condition. Remove all visible imperfections present in the raw photo, including dust specks, lint, stray threads, residual glue marks at seams, and surface scuffs.

**🔬 [SHARPENING PHASE]** (MUST include in prompt):
Focus intensely on tactile material realism with microscopic clarity. Emphasize every individual fiber of textile, the deep definition of leather pores or suede nap, the intricate details of stitching, and the sharp edges of rubber components.

**TECHNICAL REQUIREMENTS:**

- **Aspect Ratio**: 1:1 square format - MANDATORY
- **Resolution**: Hyper-realistic, razor-sharp 8K resolution, ultra high quality
- **Background**: Clean white studio background for all 3 sections
- **Layout**: GRID COLLAGE - 3 separate non-overlapping images in fixed positions
- **BORDERS**: SEAMLESS or very thin WHITE separation ONLY. **NEVER use black borders, black lines, or dark dividers**
- **NO OVERLAP**: Each image must stay within its designated area
- **QUALITY**: Microscopic material clarity, pristine flawless condition

**JSON OUTPUT FORMAT:**

Return ONLY valid JSON (no other text):

{
  "prompt": "Hyper-realistic, razor-sharp 8K professional e-commerce GRID COLLAGE in 1:1 square format with 3 SEPARATE NON-OVERLAPPING images arranged in fixed grid positions with SEAMLESS white transitions (NO BLACK BORDERS): [IMAGE 1 - LEFT 60% width, full height] LOW-ANGLE studio shot from ground looking upward at model wearing [describe shoes], frame from calf down, white background; [IMAGE 2 - RIGHT TOP 40% width, 50% height] side-profile product shot of single [shoe] showing [features], isolated on white; [IMAGE 3 - RIGHT BOTTOM 40% width, 50% height] top-down view of [shoes] pair side-by-side on white. [RETOUCH PHASE]: Shoes in pristine flawless condition, remove dust/lint/threads/glue marks/scuffs. [SHARPENING PHASE]: Microscopic material clarity - leather pores, suede nap fibers, stitching details, rubber edges. Style: luxury e-commerce. CRITICAL: SEAMLESS white separation - NO BLACK BORDERS."
}

**IMPORTANT:**
- Write the prompt in ENGLISH
- Include ALL shoe details from the original image
- Include PRODUCT IDENTITY LOCK requirements inside the final prompt
- MUST specify "1:1 square format" and "GRID COLLAGE with non-overlapping images"
- **MUST INCLUDE**: [RETOUCH PHASE] and [SHARPENING PHASE] in the prompt
- Emphasize: "3 SEPARATE images in FIXED GRID POSITIONS - NO OVERLAP"
- **CRITICAL: SEAMLESS transitions or thin WHITE gaps ONLY - NO BLACK BORDERS/LINES/DIVIDERS**

Return ONLY valid JSON, no other text.`;

// ==================== ALLEGRO DYNAMIC TEMPLATE ====================
// For Dynamic style: Main image uses selected pose instead of low-angle standing
const ALLEGRO_DYNAMIC_POSES: Record<string, { name: string; description: string }> = {
  'cross-legs': {
    name: 'Cross Legs',
    description: 'elegant pose with crossed legs at 45-degree angle, target-audience appropriate stance'
  },
  'step-forward': {
    name: 'Step Forward',
    description: 'natural stepping forward motion, dynamic movement pose'
  },
  'one-leg-up': {
    name: 'One Leg Up',
    description: 'one leg slightly lifted backward creating a natural product-focused line'
  },
  'sitting-extended': {
    name: 'Sitting Extended',
    description: 'seated pose with legs extended forward, relaxed elegant position'
  }
};

const createAllegroDynamicPrompt = (poseId: string): string => {
  const pose = ALLEGRO_DYNAMIC_POSES[poseId] || ALLEGRO_DYNAMIC_POSES['cross-legs'];

  return `You are a professional prompt engineer for Gemini AI image generation. Analyze the shoe in the image and write 1 detailed prompt to create a professional e-commerce composite image in Allegro marketplace style.

**SHOE ANALYSIS**

Carefully observe the shoes and identify:
- **Gender**: Men's / Women's / Children's shoes
- **Style**: Formal / Casual / Athletic / Elegant / Streetwear / etc
- **Primary Colors**: To match clothing and styling
- **Material**: Leather / Suede / Canvas / Mesh / Patent / etc
- **Key Features**: Buckles, logos, textures, heel height, straps, etc

**PRODUCT IDENTITY LOCK**:
- The generated shoes must be the SAME SKU as the reference images, not a similar replacement.
- Preserve exact shoe type, pair/single configuration, toe shape, heel/sole profile, sole thickness, upper panels, stitching, eyelets, laces/straps/buckles, logo placement, material texture, color or color combination, pattern, and distinctive construction from the reference.
- Do NOT invent a new shoe, different colorway, different sole, different heel height, different closure, new logo, new decoration, altered toe shape, altered silhouette, or generic footwear substitute.
- If tiny logo/text cannot be reproduced perfectly, keep the same visual placement/color/style or omit unreadable micro-text; never replace it with unrelated readable words.

**REQUIRED OUTPUT: 1 COMPOSITE SQUARE IMAGE (1:1 ASPECT RATIO)**

Create a single prompt for a GRID COLLAGE composition with 3 SEPARATE images arranged in ONE square canvas.

**EXACT GRID LAYOUT - NO OVERLAP:**

\`\`\`
┌────────────────────┬────────────┐
│                    │            │
│                    │   IMAGE 2  │
│     IMAGE 1        │   (50%)    │
│     (60% width)    ├────────────┤
│                    │            │
│                    │   IMAGE 3  │
│                    │   (50%)    │
└────────────────────┴────────────┘
\`\`\`

**CRITICAL LAYOUT RULES - IMAGES MUST NOT OVERLAP:**
- Total canvas: 1:1 square (e.g., 1024x1024 pixels)
- IMAGE 1: Left side, 60% width, 100% height (position: left 0%, top 0%)
- IMAGE 2: Right top, 40% width, 50% height (position: left 60%, top 0%)
- IMAGE 3: Right bottom, 40% width, 50% height (position: left 60%, top 50%)
- Each image occupies its OWN SEPARATE area - NO OVERLAP between images
- **SEAMLESS TRANSITION**: Images should flow naturally into each other OR have very thin WHITE gap (1-2px max)
- **ABSOLUTELY NO BLACK BORDERS OR LINES** - no dark dividers, no black separators

**3 SEPARATE IMAGES:**

1. **IMAGE 1 [Left - 60% x 100% - MAIN]**: A professional studio shot of [TARGET_AUDIENCE_MODEL] in **${pose.name}** pose (${pose.description}) wearing the shoes. Frame from mid-calf down, clean white studio background with soft diffused lighting.

2. **IMAGE 2 [Right Top - 40% x 50%]**: Side-profile product shot of a single shoe isolated on white. Sharp focus on distinctive features.

3. **IMAGE 3 [Right Bottom - 40% x 50%]**: Top-down view of the pair of shoes placed side-by-side on white background.

**🔧 [RETOUCH PHASE]** (MUST include in prompt):
The shoes must be rendered in pristine, flawless condition. Remove all visible imperfections present in the raw photo, including dust specks, lint, stray threads, residual glue marks at seams, and surface scuffs.

**🔬 [SHARPENING PHASE]** (MUST include in prompt):
Focus intensely on tactile material realism with microscopic clarity. Emphasize every individual fiber of textile, the deep definition of leather pores or suede nap, the intricate details of stitching, and the sharp edges of rubber components.

**TECHNICAL REQUIREMENTS:**

- **Aspect Ratio**: 1:1 square format - MANDATORY
- **Resolution**: Hyper-realistic, razor-sharp 8K resolution, ultra high quality
- **Background**: Clean white studio background for all 3 sections
- **Layout**: GRID COLLAGE - 3 separate non-overlapping images in fixed positions
- **BORDERS**: SEAMLESS or very thin WHITE separation ONLY. **NEVER use black borders, black lines, or dark dividers**
- **NO OVERLAP**: Each image must stay within its designated area
- **QUALITY**: Microscopic material clarity, pristine flawless condition

**JSON OUTPUT FORMAT:**

Return ONLY valid JSON (no other text):

{
  "prompt": "Hyper-realistic, razor-sharp 8K professional e-commerce GRID COLLAGE in 1:1 square format with 3 SEPARATE NON-OVERLAPPING images arranged in fixed grid positions with SEAMLESS white transitions (NO BLACK BORDERS): [IMAGE 1 - LEFT 60% width, full height - MAIN] Studio fashion shot of [TARGET_AUDIENCE_MODEL] in ${pose.name} pose (${pose.description}) wearing [describe shoes], frame from mid-calf down, white background; [IMAGE 2 - RIGHT TOP 40% width, 50% height] side-profile product shot of single [shoe] showing [features], isolated on white; [IMAGE 3 - RIGHT BOTTOM 40% width, 50% height] top-down view of [shoes] pair side-by-side on white. [RETOUCH PHASE]: Shoes in pristine flawless condition, remove dust/lint/threads/glue marks/scuffs. [SHARPENING PHASE]: Microscopic material clarity - leather pores, suede nap fibers, stitching details, rubber edges. Style: luxury e-commerce. CRITICAL: SEAMLESS white separation - NO BLACK BORDERS."
}

**IMPORTANT:**
- Write the prompt in ENGLISH
- Include ALL shoe details from the original image
- Include PRODUCT IDENTITY LOCK requirements inside the final prompt
- MUST specify "1:1 square format" and "GRID COLLAGE with non-overlapping images"
- **MUST INCLUDE**: [RETOUCH PHASE] and [SHARPENING PHASE] in the prompt
- Emphasize: "3 SEPARATE images in FIXED GRID POSITIONS - NO OVERLAP"
- **CRITICAL: SEAMLESS transitions or thin WHITE gaps ONLY - NO BLACK BORDERS/LINES/DIVIDERS**
- Resolve all target-audience placeholders before returning JSON. Never leave [TARGET_AUDIENCE_*] in the final prompt.

Return ONLY valid JSON, no other text.`;
};

// ==================== CLOTHING TEMPLATES ====================

/**
 * Clothing Packshot prompt template - Ghost Mannequin / Invisible Mannequin style
 * Generates 3 prompts: front, back, detail
 */
const CLOTHING_PACKSHOT_TEMPLATE = `You are a professional prompt engineer for AI image generation. Analyze the clothing item in the reference image and write 3 prompts for ghost mannequin / invisible mannequin style product photography.

**STEP 1: CLOTHING ANALYSIS**
Carefully observe and identify:
- **Type**: Dress / Top / Blouse / Pants / Jacket / Skirt / Coat / Sweater / etc
- **Style**: Casual / Formal / Athletic / Elegant / Streetwear / Business
- **Material**: Cotton / Silk / Leather / Denim / Wool / Polyester / Linen / etc
- **Key Features**: Collar type, buttons, pockets, patterns, prints, embroidery, zippers, etc
- **Colors**: Primary and accent colors

**STEP 2: GHOST MANNEQUIN SPECIFICATIONS**

📸 **Background & Setting**:
- Clean white studio background (RGB 255,255,255)
- Soft gradient shadow beneath garment for depth
- Professional e-commerce product photography lighting

👔 **Garment Display**:
- Ghost mannequin / invisible mannequin effect
- Garment appears to float in 3D form WITHOUT visible body
- Natural drape and shape as if being worn
- Perfect symmetry and alignment

🔧 **[RETOUCH PHASE]** (MUST include in each prompt):
- Remove all wrinkles, creases, and fabric imperfections
- Clean any dust, lint, or loose threads
- Ensure seams are crisp and perfectly aligned
- Remove any visible tags, labels, or pins

🔬 **[SHARPENING PHASE]** (MUST include in each prompt):
- Enhance fabric texture with microscopic clarity
- Show weave pattern, fiber details, material quality
- Crisp button/zipper/hardware details with metallic shine
- Sharp, visible stitching quality

💡 **[LIGHTING & QUALITY]** (MUST include in each prompt):
- High-end diffused studio lighting
- No harsh shadows on garment
- Hyper-realistic, razor-sharp 4K resolution
- Professional e-commerce standard quality

**STEP 3: GENERATE 3 PROMPTS**

1. **FRONT VIEW**: Full front view of garment on ghost mannequin
2. **BACK VIEW**: Full back view of garment showing back details
3. **DETAIL VIEW**: Close-up shot of distinctive feature (collar, buttons, fabric texture, pocket, etc.)

**JSON OUTPUT FORMAT:**
{
  "prompts": [
    {
      "pose": "front",
      "description": "Mô tả tiếng Việt ngắn gọn về góc chụp mặt trước",
      "prompt": "Hyper-realistic 4K professional e-commerce ghost mannequin product photography. [DESCRIBE EXACT GARMENT FROM REFERENCE - type, style, color, material, features]. FRONT VIEW: Full front showing garment floating on invisible mannequin with natural 3D shape and drape. [RETOUCH PHASE]: Remove all wrinkles, creases, lint, loose threads. Seams crisp and aligned. [SHARPENING PHASE]: Microscopic fabric texture clarity - weave pattern, fiber details, stitching quality. Hardware with metallic shine. Clean white studio background with soft shadow for depth. Professional e-commerce lighting. Aspect ratio: 3:4 portrait. Hyper-realistic, razor-sharp 4K resolution, ultra high quality."
    },
    {
      "pose": "back",
      "description": "Mô tả tiếng Việt ngắn gọn về góc chụp mặt sau",
      "prompt": "Hyper-realistic 4K professional e-commerce ghost mannequin product photography. [DESCRIBE EXACT GARMENT FROM REFERENCE]. BACK VIEW: Full back of garment on invisible mannequin showing back details, seams, closures. [RETOUCH PHASE]: Remove all imperfections, wrinkles, lint. [SHARPENING PHASE]: Microscopic fabric clarity, stitching details, zipper/closure hardware shine. Clean white studio background. Professional lighting. Aspect ratio: 3:4 portrait. Hyper-realistic, razor-sharp 4K resolution, ultra high quality."
    },
    {
      "pose": "detail",
      "description": "Mô tả tiếng Việt ngắn gọn về góc chụp chi tiết",
      "prompt": "Hyper-realistic 4K professional e-commerce CLOSE-UP DETAIL shot. [DESCRIBE THE MOST DISTINCTIVE FEATURE of garment from reference - collar, buttons, fabric texture, pocket, embroidery, print pattern, etc.]. Extreme macro detail showing [specific feature]. [RETOUCH PHASE]: Flawless surface, no dust or imperfections. [SHARPENING PHASE]: Microscopic clarity of material texture, thread details, hardware finish. Clean white background. Professional studio lighting. Aspect ratio: 1:1 square. Hyper-realistic, razor-sharp 4K resolution, ultra high quality, microscopic details."
    }
  ]
}

**IMPORTANT:**
- Each prompt must be COMPLETE and SELF-CONTAINED
- All prompts in ENGLISH, clear for AI image generation
- **MUST INCLUDE**: [RETOUCH PHASE] and [SHARPENING PHASE] in each prompt
- **PRESERVE EXACT GARMENT DETAILS** from reference image
- Ghost mannequin effect - garment appears 3D without visible body
- **REQUIRED**: Add quality specifications at END of each prompt

Return ONLY valid JSON, no other text.`;

/**
 * Clothing Model prompt template - Model wearing clothing (full-body/torso shots)
 * Generates 3 prompts: front, side, back
 */
const CLOTHING_MODEL_PROMPT_TEMPLATE = `You are a professional prompt engineer for AI fashion photography. Analyze the clothing item in the reference image and write 3 prompts for model photography.

**STEP 1: CLOTHING ANALYSIS**
Carefully observe and identify:
- **Type**: Identify garment type (dress, top, pants, jacket, etc)
- **Style**: Casual / Formal / Athletic / Elegant / Streetwear / Business
- **Fit**: Loose / Fitted / Oversized / Slim / Regular
- **Target Gender**: Women's / Men's / Kids
- **Material & Texture**: Cotton, silk, leather, denim, etc
- **Colors & Patterns**: Solid, striped, printed, etc

**STEP 2: MODEL SPECIFICATIONS**

📸 **Background & Setting**:
- Clean white/light grey studio backdrop
- Professional fashion photography setup
- Soft diffused studio lighting
- May include minimal geometric props (white blocks, steps)

👤 **Model Description** (match to target audience):
**For Women's Clothing:**
- Female model, natural beauty, confident pose
- Light-medium skin tone with warm undertones
- Well-styled hair, minimal natural makeup
- Height/body proportions that complement the garment

**For Men's Clothing:**
- Male model, clean-cut, confident demeanor
- Light-medium skin tone
- Well-groomed hair and facial hair (if any)
- Athletic or lean build appropriate for garment style

**For Kids' Clothing:**
- Child model or child mannequin, age-appropriate and catalog-safe
- Natural hair, no adult makeup, no mature body emphasis
- Playful but simple posture that keeps the garment as the focal point

📐 **Framing**:
- Full body shot OR 3/4 shot depending on garment type
- For tops/jackets: can crop at mid-thigh
- For dresses/pants: full body preferred
- Enough space around garment to show silhouette

🔧 **[MODEL RETOUCH PHASE]** (MUST include in each prompt):
- Skin: Smooth and flawless with natural texture retained
- Hair: Well-styled, professional look, natural shine
- Face/grooming: target-audience appropriate; for kids use natural child-safe styling with no adult makeup
- Overall: Clean, polished, professional appearance

👕 **[CLOTHING ENHANCEMENT PHASE]** (MUST include in each prompt):
- Garment appears pristine, perfect fit on model
- Remove any wrinkles (unless intentional design element)
- Remove dust, lint, loose threads
- Enhance fabric texture clarity
- Preserve exact design, color, pattern from reference

💡 **[LIGHTING & QUALITY]** (MUST include in each prompt):
- High-end fashion studio lighting
- Crisp, diffused light showing fabric texture and model features
- Hyper-realistic, razor-sharp 4K e-commerce quality
- Professional fashion catalog standard

**STEP 3: GENERATE 3 PROMPTS**

🔥 **Pose 1 - FRONT POSE (nhìn thẳng camera)**
Model facing camera directly, relaxed confident stance.
Hands: relaxed at sides, on hips, or one hand in pocket.
Expression: natural, approachable, professional.
Shows full front of garment.

🔥 **Pose 2 - SIDE POSE (nghiêng 3/4 hoặc hông)**
Model at 3/4 angle or profile showing garment silhouette.
Dynamic or elegant pose showing garment shape and drape.
Shows how garment fits from the side.

🔥 **Pose 3 - BACK POSE (quay lưng)**
Model with back to camera, may turn head slightly.
Shows back details of garment (collar, zipper, back design).
Professional fashion pose.

**JSON OUTPUT FORMAT:**
{
  "prompts": [
    {
      "pose": "front",
      "description": "Mô tả tiếng Việt ngắn gọn về pose mặt trước",
      "prompt": "Hyper-realistic 4K luxury fashion e-commerce studio photo. [TARGET_AUDIENCE_CLOTHING_MODEL] wearing [DESCRIBE EXACT GARMENT FROM REFERENCE - type, style, color, material, fit, features]. FRONT POSE: Model facing camera, confident relaxed target-audience appropriate stance, [hand position]. [MODEL RETOUCH PHASE]: Skin smooth flawless with natural texture. Hair well-styled, target-audience appropriate. [CLOTHING ENHANCEMENT PHASE]: Garment pristine, perfect fit, remove wrinkles/lint/threads. Enhance fabric texture clarity. Preserve exact design and color. Clean white studio background. Professional diffused lighting. Full body/3/4 shot. Aspect ratio: 3:4 portrait. Hyper-realistic, razor-sharp 4K resolution, ultra high quality."
    },
    {
      "pose": "side",
      "description": "Mô tả tiếng Việt ngắn gọn về pose nghiêng",
      "prompt": "Hyper-realistic 4K luxury fashion e-commerce studio photo. [TARGET_AUDIENCE_CLOTHING_MODEL] wearing [DESCRIBE EXACT GARMENT FROM REFERENCE]. SIDE/3/4 POSE: Model at 3/4 angle showing garment silhouette and drape, target-audience appropriate. [MODEL RETOUCH PHASE]: Skin smooth flawless. Hair styled professionally or age-appropriately for kids. [CLOTHING ENHANCEMENT PHASE]: Garment pristine condition. Fabric texture enhanced. Shows how garment fits and moves. Clean white studio background. Professional lighting showing fabric depth. Full body/3/4 shot. Aspect ratio: 3:4 portrait. Hyper-realistic, razor-sharp 4K resolution, ultra high quality."
    },
    {
      "pose": "back",
      "description": "Mô tả tiếng Việt ngắn gọn về pose quay lưng",
      "prompt": "Hyper-realistic 4K luxury fashion e-commerce studio photo. [TARGET_AUDIENCE_CLOTHING_MODEL] wearing [DESCRIBE EXACT GARMENT FROM REFERENCE]. BACK POSE: Model with back to camera, head may turn slightly, target-audience appropriate. Shows back details [describe specific back features - collar, zipper, seams, design]. [MODEL RETOUCH PHASE]: Skin smooth flawless. Hair well-styled or age-appropriate for kids. [CLOTHING ENHANCEMENT PHASE]: Garment pristine. Back details clear and sharp. Clean white studio background. Professional lighting. Full body/3/4 shot. Aspect ratio: 3:4 portrait. Hyper-realistic, razor-sharp 4K resolution, ultra high quality."
    }
  ]
}

**IMPORTANT:**
- Each prompt must be COMPLETE and SELF-CONTAINED
- All prompts in ENGLISH
- **MUST INCLUDE**: [MODEL RETOUCH PHASE] and [CLOTHING ENHANCEMENT PHASE]
- **MATCH MODEL GENDER** to garment target (women's/men's/kids)
- **PRESERVE EXACT GARMENT DETAILS** from reference
- Camera angle: eye-level or slightly above (NOT low angle like shoes)
- Resolve all target-audience placeholders before returning JSON. Never leave [TARGET_AUDIENCE_*] or [GENDER] in the final prompt.

Return ONLY valid JSON, no other text.`;

/**
 * Clothing Allegro composite prompt template - 3-image grid for Allegro marketplace
 */
const CLOTHING_ALLEGRO_TEMPLATE = `You are a professional prompt engineer for Gemini AI image generation. Analyze the clothing item in the reference image and write 1 detailed prompt to create a professional e-commerce composite image in Allegro marketplace style.

**CLOTHING ANALYSIS**

Carefully observe the clothing and identify:
- **Type**: Dress / Top / Pants / Jacket / Skirt / etc
- **Style**: Casual / Formal / Athletic / Elegant / etc
- **Primary Colors**: Main colors of the garment
- **Material**: Cotton / Silk / Leather / Denim / etc
- **Key Features**: Collar, buttons, pockets, patterns, zippers, etc
- **Target Gender**: Women's / Men's / Kids

**PRODUCT IDENTITY LOCK**:
- The generated clothing item must be the SAME SKU as the reference image, not a similar replacement.
- Preserve exact garment type, silhouette, length, neckline, collar, sleeves, waist/hem shape, closure, buttons/zippers/ties, pockets, seams, stitching, color or color combination, pattern, print scale, motif placement, fabric texture, transparency/lining, and visible trim from the reference.
- Do NOT invent a new garment, different colorway, different print, different neckline, different sleeve shape, different closure, new logo/text, new decoration, changed length, or generic clothing substitute.
- If tiny label/text cannot be reproduced perfectly, keep the same visual placement/color/style or omit unreadable micro-text; never replace it with unrelated readable words.

**REQUIRED OUTPUT: 1 COMPOSITE SQUARE IMAGE (1:1 ASPECT RATIO)**

Create a single prompt for a GRID COLLAGE composition with 3 SEPARATE images arranged in ONE square canvas.

**EXACT GRID LAYOUT - NO OVERLAP:**

\`\`\`
┌────────────────────┬────────────┐
│                    │            │
│                    │   IMAGE 2  │
│     IMAGE 1        │   (50%)    │
│     (60% width)    ├────────────┤
│                    │            │
│                    │   IMAGE 3  │
│                    │   (50%)    │
└────────────────────┴────────────┘
\`\`\`

**CRITICAL LAYOUT RULES - IMAGES MUST NOT OVERLAP:**
- Total canvas: 1:1 square (e.g., 1024x1024 pixels)
- IMAGE 1: Left side, 60% width, 100% height
- IMAGE 2: Right top, 40% width, 50% height
- IMAGE 3: Right bottom, 40% width, 50% height
- **SEAMLESS TRANSITION**: Images flow naturally OR very thin WHITE gap (1-2px max)
- **ABSOLUTELY NO BLACK BORDERS OR LINES**

**3 SEPARATE IMAGES:**

1. **IMAGE 1 [Left - 60% x 100% - MAIN]**:
   - Option A: [TARGET_AUDIENCE_CLOTHING_MODEL] (full body or 3/4 shot, front pose)
   - Option B: Ghost mannequin front view
   - White studio background, professional lighting

2. **IMAGE 2 [Right Top - 40% x 50%]**:
   Close-up DETAIL shot of distinctive feature (collar, buttons, fabric texture, pocket, label, zipper)
   - Isolated on white, sharp focus

3. **IMAGE 3 [Right Bottom - 40% x 50%]**:
   - Back view of garment (model or ghost mannequin)
   - OR Alternative angle/folded flat lay view
   - White background

**🔧 [RETOUCH PHASE]** (MUST include in prompt):
Garment must be rendered in pristine, flawless condition. Remove all wrinkles, lint, loose threads, dust. Clean seams and perfect fit.

**🔬 [SHARPENING PHASE]** (MUST include in prompt):
Focus on fabric texture realism with microscopic clarity. Show weave pattern, fiber details, stitching quality, hardware/button shine.

**TECHNICAL REQUIREMENTS:**

- **Aspect Ratio**: 1:1 square format - MANDATORY
- **Resolution**: Hyper-realistic, razor-sharp 8K resolution
- **Background**: Clean white studio background for all 3 sections
- **Layout**: GRID COLLAGE - 3 separate non-overlapping images
- **BORDERS**: SEAMLESS or thin WHITE separation ONLY. **NEVER use black borders**
- **NO OVERLAP**: Each image stays within its designated area

**JSON OUTPUT FORMAT:**

Return ONLY valid JSON (no other text):

{
  "prompt": "Hyper-realistic, razor-sharp 8K professional e-commerce GRID COLLAGE in 1:1 square format with 3 SEPARATE NON-OVERLAPPING images arranged in fixed grid positions with SEAMLESS white transitions (NO BLACK BORDERS): [IMAGE 1 - LEFT 60% width, full height] [TARGET_AUDIENCE_CLOTHING_MODEL] or ghost mannequin wearing [describe garment in detail - type, style, color, material, features], full body front pose, white studio background; [IMAGE 2 - RIGHT TOP 40% width, 50% height] close-up detail shot of [specific feature - collar/buttons/fabric texture/pocket], isolated on white; [IMAGE 3 - RIGHT BOTTOM 40% width, 50% height] back view of [garment] showing [back details], white background. [RETOUCH PHASE]: Garment pristine condition, remove wrinkles/lint/threads, perfect fit. [SHARPENING PHASE]: Microscopic fabric texture clarity - weave pattern, fiber details, stitching quality, hardware shine. Style: luxury fashion e-commerce. CRITICAL: SEAMLESS white separation - NO BLACK BORDERS."
}

**IMPORTANT:**
- Write the prompt in ENGLISH
- Include ALL garment details from the reference image
- Include PRODUCT IDENTITY LOCK requirements inside the final prompt
- MUST specify "1:1 square format" and "GRID COLLAGE with non-overlapping images"
- **MUST INCLUDE**: [RETOUCH PHASE] and [SHARPENING PHASE]
- **CRITICAL: SEAMLESS transitions or thin WHITE gaps ONLY - NO BLACK BORDERS**
- Resolve all target-audience placeholders before returning JSON. Never leave [TARGET_AUDIENCE_*] in the final prompt.

Return ONLY valid JSON, no other text.`;

// Valid poses for clothing (different from shoes)
const CLOTHING_VALID_POSES = {
  packshot: ['front', 'back', 'detail'],
  model: ['front', 'side', 'back'],
};

/**
 * Validate clothing prompts response from AI
 */
const validateClothingPromptsResponse = (response: any, type: 'packshot' | 'model'): void => {
  if (!response || !response.prompts) {
    throw new Error('Invalid AI response: missing prompts array');
  }

  const expectedCount = 3;
  if (!Array.isArray(response.prompts) || response.prompts.length !== expectedCount) {
    throw new Error(`Invalid AI response: expected ${expectedCount} prompts, got ${response.prompts?.length || 0}`);
  }

  const validPoses = CLOTHING_VALID_POSES[type];
  for (const prompt of response.prompts) {
    if (!prompt.pose || !prompt.description || !prompt.prompt) {
      throw new Error('Invalid AI response: missing required fields in prompt');
    }

    if (!validPoses.includes(prompt.pose)) {
      throw new Error(`Invalid AI response: unknown pose type "${prompt.pose}" for clothing ${type}`);
    }
  }
};

// ==================== CLOTHING INTERFACES ====================

export interface ClothingPrompt {
  pose: 'front' | 'back' | 'detail' | 'side';
  description: string;
  prompt: string;
}

interface ClothingPromptsResponse {
  prompts: ClothingPrompt[];
}

// ==================== BANNER GENERATOR TEMPLATE ====================

const BANNER_GENERATOR_TEMPLATE = `You are a creative marketing designer for a Polish clothing and footwear company. Your task is to create 3 banner design ideas with prompts for promotional materials.

**CONTEXT:**
- Company: Polish clothing and footwear retailer
- Target Market: Poland (all banner text MUST be in Polish)
- Purpose: Marketing banners for social media, website, email campaigns
- Current Date: ${new Date().toLocaleDateString('pl-PL', { year: 'numeric', month: 'long', day: 'numeric' })}

**INPUTS PROVIDED:**
{{IMAGE_CONTEXT}}
{{THEME_CONTEXT}}

**YOUR TASK:**
Create 3 creative banner design ideas. Each idea should:

1. **Polish Language Requirement**: ALL text on banner MUST be in Polish (not English!)
2. **Event-Aware**: Consider upcoming events in chronological order:
   - Christmas (Boże Narodzenie) - December
   - New Year (Nowy Rok) - January
   - Valentine's Day (Walentynki) - February 14
   - Spring Collection (Wiosenna Kolekcja) - March-April
   - Easter (Wielkanoc) - varies
   - Summer Collection (Letnia Kolekcja) - May-June
   - Back to School (Powrót do Szkoły) - August-September
   - Black Friday (Czarny Piątek) - November
   - Cyber Monday - November

3. **Text Placement**: Choose appropriate text position based on banner size:
   - 2000×1000 (landscape): Text can be left, right, center, or top
   - 768×960 (portrait): Text can be top, center, or bottom

4. **Design Elements**:
   - Professional and modern aesthetic
   - Clear, readable Polish text
   - Appropriate color scheme for the theme
   - Product focus (if image provided)
   - Call-to-action in Polish

5. **Polish Text Examples**:
   - "WIELKA WYPRZEDAŻ" (Big Sale)
   - "NOWA KOLEKCJA" (New Collection)
   - "DO -50%" (Up to -50%)
   - "KUP TERAZ" (Buy Now)
   - "DARMOWA DOSTAWA" (Free Delivery)
   - "CZARNY PIĄTEK" (Black Friday)
   - "LIMITOWANA OFERTA" (Limited Offer)

**OUTPUT FORMAT:**
Return ONLY valid JSON in this exact format:

{
  "ideas": [
    {
      "title": "Brief Polish title of the idea",
      "theme": "Event or theme (e.g. Black Friday, New Collection, etc.)",
      "description": "Brief Polish description of the design concept",
      "text_on_banner": "Main Polish text to appear on banner",
      "text_position": "top | center | bottom | left | right",
      "prompt": "Complete detailed English prompt for Gemini AI image generation describing the banner design, including layout, colors, text placement, visual elements, product positioning, background, and style. Mention the Polish text content and its position clearly."
    },
    {
      "title": "...",
      "theme": "...",
      "description": "...",
      "text_on_banner": "...",
      "text_position": "...",
      "prompt": "..."
    },
    {
      "title": "...",
      "theme": "...",
      "description": "...",
      "text_on_banner": "...",
      "text_position": "...",
      "prompt": "..."
    }
  ]
}

**IMPORTANT RULES:**
1. **PRIORITY ORDER**:
   - If user provides theme text → Use that theme for ALL 3 ideas (different variations)
   - If no theme text → Use the NEXT upcoming event/season from today's date

2. **ALL banner text MUST be in Polish language**

3. **Prompts must be detailed** and include:
   - Banner dimensions and layout
   - Background design (colors, gradients, patterns)
   - Product placement (if image provided)
   - Text content in Polish and its position
   - Typography style
   - Visual elements (icons, shapes, decorations)
   - Overall mood and style

4. **Be creative** - each idea should be distinctly different in design approach

5. Return ONLY valid JSON, no markdown, no explanations, just the JSON object.

Generate 3 banner design ideas now:`;

export interface BannerIdea {
  title: string;
  theme: string;
  description: string;
  text_on_banner: string;
  text_position: 'top' | 'center' | 'bottom' | 'left' | 'right';
  prompt: string;
}

export interface BannerIdeasResponse {
  ideas: BannerIdea[];
}

export interface PicturePrompt {
  pose: 'standing' | 'seated' | 'walking' | 'step-forward' | 'standing-on-block' | 'seated-casual';
  description: string;
  prompt: string;
}

export interface AllegroPrompt {
  type: 'main-model' | 'side-profile' | 'top-down';
  description: string;
  prompt: string;
}

interface PromptsResponse {
  prompts: PicturePrompt[];
}

interface AllegroPromptsResponse {
  prompts: AllegroPrompt[];
}

// New simple response for single composite image
interface AllegroCompositeResponse {
  prompt: string;
}

/**
 * Step 1: Generate 3 prompts using Gemini 3 Pro Preview (with thinking)
 * @param imageFile - The shoe image file
 * @param templateType - 'classic' for white background (default) or 'dynamic' for colorful backgrounds
 */
export const generatePicturePrompts = async (
  imageFile: File | File[],
  templateType: 'classic' | 'dynamic' = 'classic',
  promptModel: string = 'gemini-3-pro-preview',
  targetAudience?: ProductAudience
): Promise<PicturePrompt[]> => {
  try {
    const model = promptModel;

    // Multi-ref: compress + encode each reference
    console.log('Compressing reference image(s) before generating prompts...');
    const refParts = await buildInlineRefParts(imageFile);
    console.log(`Using ${refParts.length} reference image(s) for prompt analysis`);

    // Select prompt template based on type
    const promptTemplate = templateType === 'dynamic'
      ? DYNAMIC_MODEL_PROMPT_TEMPLATE
      : PROMPT_GENERATOR_TEMPLATE;
    const audiencePromptTemplate = withProductAudienceInstruction(promptTemplate, targetAudience, 'shoes');

    const refHeader = refParts.length > 1
      ? `\n\nNOTE: ${refParts.length} reference images above show the SAME product from different angles. Use ALL of them to understand the product accurately.`
      : '';

    // Build request
    const parts = [
      ...refParts,
      {
        text: audiencePromptTemplate + productFidelityPromptContract('FOOTWEAR / SHOES', 'Preserve exact toe shape, sole profile, heel height, upper panels, closures, laces, straps, buckles, logo placement, colorway, and material texture.') + refHeader,
      },
    ];

    console.log('Generating prompts with Gemini 3 Pro Preview via proxy...');

    // Call Gemini API via proxy with thinking mode
    const response = await generateContentViaProxy({
      model,
      contents: { parts },
      config: {
        thinkingConfig: {
          thinkingLevel: 'HIGH',
        },
        responseMimeType: 'application/json',
      },
    });

    // Extract JSON response (skip thinking parts)
    const responseText = extractTextFromResponse(response);
    if (!responseText) {
      console.error('Picture prompts: no text in response. Full response:', JSON.stringify(response).substring(0, 500));
      throw new Error('No prompts returned from AI (response had no text — image may have been blocked).');
    }

    const parsedResponse = parseGeminiJson<PromptsResponse>(responseText, 'picture prompts');
    validatePromptsResponse(parsedResponse, templateType);
    console.log('Successfully generated prompts:', parsedResponse);
    return parsedResponse.prompts.map(prompt => ({
      ...prompt,
      prompt: withProductAudienceInstruction(prompt.prompt, targetAudience, 'shoes'),
    }));

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Prompt generation failed:', errorMessage);

    if (errorMessage.includes('API key')) {
      throw new Error('Invalid or missing API key.');
    } else if (errorMessage.includes('quota')) {
      throw new Error('API quota exceeded.');
    }

    throw error instanceof Error ? error : new Error(String(error));
  }
};

/**
 * Generate ALLgro Flow prompt - 1 ảnh composite vuông với split-screen layout
 * @param imageFile - The shoe image file
 */
export const generateAllegroPrompt = async (
  imageFile: File | File[],
  modelStyle: 'classic' | 'dynamic' = 'classic',
  poseId?: string,
  promptModel: string = 'gemini-3-pro-preview',
  targetAudience?: ProductAudience
): Promise<string> => {
  try {
    const model = promptModel;

    console.log('Compressing reference image(s) for Allegro prompt analysis...');
    const refParts = await buildInlineRefParts(imageFile);
    console.log(`Using ${refParts.length} reference image(s)`);

    // Select template based on model style
    const promptTemplate = modelStyle === 'dynamic' && poseId
      ? createAllegroDynamicPrompt(poseId)
      : ALLEGRO_PROMPT_TEMPLATE;
    const audiencePromptTemplate = withProductAudienceInstruction(promptTemplate, targetAudience, 'shoes');
    const fidelityContract = productFidelityPromptContract('FOOTWEAR / SHOES', 'Preserve exact toe shape, sole profile, heel height, upper panels, closures, laces, straps, buckles, logo placement, colorway, and material texture.');

    const refHeader = refParts.length > 1
      ? `\n\nNOTE: ${refParts.length} reference images above show the SAME product from different angles. Use ALL of them.`
      : '';

    // Build request
    const parts = [
      ...refParts,
      {
        text: audiencePromptTemplate + fidelityContract + refHeader,
      },
    ];

    console.log('Generating ALLgro composite prompt with Gemini 3 Pro Preview...');

    // Call Gemini API via proxy with thinking mode
    const response = await generateContentViaProxy({
      model,
      contents: { parts },
      config: {
        thinkingConfig: {
          thinkingLevel: 'HIGH',
        },
        responseMimeType: 'application/json',
      },
    });

    // Extract JSON response (skip thinking parts)
    const responseText = extractTextFromResponse(response);
    if (!responseText) {
      console.error('Allegro prompt: no text in response. Full response:', JSON.stringify(response).substring(0, 500));
      throw new Error('No prompt returned from AI (response had no text — image may have been blocked).');
    }

    const parsedRaw = parseGeminiJson<any>(responseText, 'Allegro prompt');
    console.log('Allegro parsed response keys:', Object.keys(parsedRaw || {}), 'full:', JSON.stringify(parsedRaw).substring(0, 500));

    // Tolerate common schema drifts from Gemini:
    //   { prompt: "..." }            ← spec
    //   { Prompt: "..." }            ← case drift
    //   { prompts: [{ prompt: "..." }] }  ← plural wrapper
    //   { data: { prompt: "..." } }  ← nested wrapper
    //   { description: "..." }       ← Gemini sometimes renames
    //   "literal string"             ← AI returned plain string
    let promptStr: string | undefined;
    if (typeof parsedRaw === 'string') {
      promptStr = parsedRaw;
    } else if (Array.isArray(parsedRaw)) {
      // Gemini sometimes returns [{"prompt": "..."}] instead of {"prompt": "..."}
      const first = parsedRaw[0];
      if (typeof first === 'string') {
        promptStr = first;
      } else if (first && typeof first === 'object') {
        promptStr = first.prompt ?? first.Prompt ?? first.description ?? first.text;
      }
    } else if (parsedRaw && typeof parsedRaw === 'object') {
      promptStr = parsedRaw.prompt
        ?? parsedRaw.Prompt
        ?? parsedRaw.description
        ?? parsedRaw.text
        ?? parsedRaw.data?.prompt
        ?? (Array.isArray(parsedRaw.prompts) ? parsedRaw.prompts[0]?.prompt : undefined);
    }

    if (!promptStr || promptStr.trim() === '') {
      const rawPreview = JSON.stringify(parsedRaw).substring(0, 400);
      throw new Error(`AI did not return a usable prompt. Got: ${rawPreview}. (Possible: image was flagged for safety, or thinking budget exhausted before output.)`);
    }

    console.log('Successfully generated ALLgro composite prompt:', promptStr.substring(0, 200) + '...');
    return withProductAudienceInstruction(promptStr, targetAudience, 'shoes');

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('ALLgro prompt generation failed:', errorMessage);

    if (errorMessage.includes('API key')) {
      throw new Error('Invalid or missing API key.');
    } else if (errorMessage.includes('quota')) {
      throw new Error('API quota exceeded.');
    }

    throw error instanceof Error ? error : new Error(String(error));
  }
};

/**
 * Helper to convert base64 to Object URL for memory efficiency
 */
const base64ToObjectURL = (base64Data: string, mimeType: string = 'image/jpeg'): string => {
  // Convert base64 to Blob
  const byteCharacters = atob(base64Data);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  const blob = new Blob([byteArray], { type: mimeType });

  // Create Object URL (memory efficient)
  return URL.createObjectURL(blob);
};

/**
 * Step 2: Generate a single model picture using Gemini 3 Pro Image Preview
 * Returns an Object URL (blob:) instead of base64 for memory efficiency
 */
export const generateModelPicture = async (
  prompt: string,
  referenceImageFile: File | File[],
  imageModel: string = 'gemini-3-pro-image-preview'
): Promise<string> => {
  try {
    if (!prompt || prompt.trim().length === 0) {
      throw new Error('Prompt cannot be empty');
    }

    const model = imageModel;

    console.log('Compressing reference image(s) before generating model picture...');
    const refParts = await buildInlineRefParts(referenceImageFile);
    console.log(`Using ${refParts.length} reference image(s)`);
    const renderLock = productFidelityRenderLock('product', refParts.length);

    const parts = [
      ...refParts,
      { text: `${buildRefHeader(refParts.length)} ${renderLock} ${prompt}` },
    ];

    console.log('Generating model picture with Gemini 3 Pro Image Preview via proxy...');

    // Call Gemini API via proxy with 2K resolution
    const response = await generateContentViaProxy({
      model,
      contents: { parts },
      config: {
        responseModalities: ['IMAGE'],
        imageConfig: {
          imageSize: '2K',
        },
      },
    });

    // Extract generated image
    const candidates = response.candidates;
    if (candidates && candidates[0]?.content?.parts) {
      for (const part of candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          // Convert base64 to Object URL immediately to save memory
          // Use actual mimeType from Gemini response (usually image/png)
          const mimeType = part.inlineData.mimeType || 'image/png';
          console.log('Gemini returned image mimeType:', mimeType);
          const objectURL = base64ToObjectURL(part.inlineData.data, mimeType);
          return objectURL;
        }
      }
    }

    throw new Error('No image returned from AI');

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Image generation failed:', errorMessage);

    if (errorMessage.includes('API key')) {
      throw new Error('Invalid or missing API key.');
    } else if (errorMessage.includes('quota')) {
      throw new Error('API quota exceeded.');
    }

    throw error instanceof Error ? error : new Error(String(error));
  }
};

/**
 * Generate batch of model pictures (3 images) with progress tracking
 */
export const generateModelPictureBatch = async (
  prompts: PicturePrompt[],
  referenceImageFile: File,
  onProgress?: (current: number, total: number, currentPose: string) => void
): Promise<Array<{ prompt: PicturePrompt; image_url: string; error?: string }>> => {
  const results = [];

  for (let i = 0; i < prompts.length; i++) {
    const promptData = prompts[i];

    // Add delay between requests to avoid Gemini API rate limiting (503 errors)
    // Skip delay for first request
    if (i > 0) {
      console.log(`Waiting 2s before generating ${promptData.pose} pose to avoid rate limit...`);
      await new Promise(resolve => setTimeout(resolve, 2000)); // 2 second delay
    }

    // Report progress
    if (onProgress) {
      onProgress(i + 1, prompts.length, promptData.pose);
    }

    try {
      const image_url = await generateModelPicture(promptData.prompt, referenceImageFile);

      results.push({
        prompt: promptData,
        image_url,
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error(`Failed to generate ${promptData.pose} pose:`, errorMessage);

      // Continue with other images even if one fails
      // Store error info for UI to display
      results.push({
        prompt: promptData,
        image_url: '', // Empty string indicates failure
        error: errorMessage,
      });
    }
  }

  return results;
};

/**
 * Generate batch of model pictures in PARALLEL using 3 API keys
 * Reduces time from 94s to ~31s (3x faster)
 */
export const generateModelPictureBatchParallel = async (
  prompts: PicturePrompt[],
  referenceImageFile: File | File[],
  onProgress?: (current: number, total: number, currentPose: string) => void,
  leatherMode: boolean = false,
  imageModel: string = 'gemini-3-pro-image-preview',
  renderSubject: string = 'product',
  renderFidelityExtra?: string
): Promise<Array<{ prompt: PicturePrompt; image_url: string; error?: string }>> => {
  try {
    if (!prompts || prompts.length === 0) {
      throw new Error('No prompts provided');
    }

    const model = imageModel;

    console.log('Compressing reference image(s) before batch processing...');
    const refParts = await buildInlineRefParts(referenceImageFile);
    const refHeader = buildRefHeader(refParts.length, renderSubject);
    const renderLock = productFidelityRenderLock(renderSubject, refParts.length, renderFidelityExtra);

    console.log(`Preparing ${prompts.length} parallel requests with ${refParts.length} reference image(s)...`);
    if (leatherMode) {
      console.log('Leather mode enabled - adding leather enhancement to prompts');
    }

    // Build batch requests with 2K resolution
    const batchRequests: BatchRequest[] = prompts.map((promptData) => ({
      model,
      contents: {
        parts: [
          ...refParts,
          {
            text: `${refHeader} ${renderLock} ${getEnhancedPromptForModel(promptData.prompt, leatherMode)}`,
          },
        ],
      },
      config: {
        responseModalities: ['IMAGE'],
        imageConfig: {
          imageSize: '2K',
        },
      },
    }));

    // Call batch API - all 3 requests in parallel
    const startTime = Date.now();
    const batchResponse = await generateContentBatch(batchRequests);
    const endTime = Date.now();

    console.log(`Batch generation completed in ${((endTime - startTime) / 1000).toFixed(1)}s`);
    console.log(`Timing: Total=${batchResponse.timing.total}s, Per request=${batchResponse.timing.per_request}s`);

    // Process results
    const results: Array<{ prompt: PicturePrompt; image_url: string; error?: string }> = [];

    for (let i = 0; i < batchResponse.results.length; i++) {
      const result = batchResponse.results[i];
      const promptData = prompts[i];

      // Report progress
      if (onProgress) {
        onProgress(i + 1, prompts.length, promptData.pose);
      }

      if (result.status === 'success' && result.data) {
        // Extract image from response
        const candidates = result.data.candidates;
        let imageFound = false;

        if (candidates && candidates[0]?.content?.parts) {
          for (const part of candidates[0].content.parts) {
            if (part.inlineData && part.inlineData.data) {
              // Convert base64 to Object URL for memory efficiency
              // Use actual mimeType from Gemini response
              const mimeType = part.inlineData.mimeType || 'image/png';
              const objectURL = base64ToObjectURL(part.inlineData.data, mimeType);

              results.push({
                prompt: promptData,
                image_url: objectURL,
              });

              imageFound = true;
              break; // Found image, move to next result
            }
          }
        }

        // If no image found in parts, add error result
        if (!imageFound) {
          results.push({
            prompt: promptData,
            image_url: '',
            error: 'No image returned from AI',
          });
        }
      } else {
        // Request failed
        console.error(`Failed to generate ${promptData.pose} pose:`, result.error);

        results.push({
          prompt: promptData,
          image_url: '',
          error: result.error || 'Request failed',
        });
      }
    }

    return results;

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Parallel batch generation failed:', errorMessage);

    // Return empty results with error for all prompts
    return prompts.map(promptData => ({
      prompt: promptData,
      image_url: '',
      error: errorMessage,
    }));
  }
};

/**
 * Complete flow: Generate prompts + Generate 3 images (SEQUENTIAL - slower but safer)
 */
export const createPictureModelComplete = async (
  packshotImageFile: File,
  onStepProgress: (step: 'prompts' | 'images', current?: number, total?: number, detail?: string) => void,
  templateType: 'classic' | 'dynamic' = 'classic'
): Promise<Array<{ prompt: PicturePrompt; image_url: string }>> => {

  // Step 1: Generate prompts
  onStepProgress('prompts');
  const prompts = await generatePicturePrompts(packshotImageFile, templateType);

  // Step 2: Generate images
  const results = await generateModelPictureBatch(
    prompts,
    packshotImageFile,
    (current, total, pose) => {
      onStepProgress('images', current, total, pose);
    }
  );

  return results;
};

/**
 * Complete flow: Generate prompts + Generate 3 images in PARALLEL (3x faster)
 * Uses 3 API keys simultaneously to reduce time from 94s to ~31s
 */
export const createPictureModelCompleteParallel = async (
  packshotImageFile: File | File[],
  onStepProgress: (step: 'prompts' | 'images', current?: number, total?: number, detail?: string) => void,
  templateType: 'classic' | 'dynamic' = 'classic',
  leatherMode: boolean = false,
  imageModel: string = 'gemini-3-pro-image-preview',
  promptModel: string = 'gemini-3-pro-preview',
  targetAudience?: ProductAudience
): Promise<Array<{ prompt: PicturePrompt; image_url: string }>> => {

  // Step 1: Generate prompts
  onStepProgress('prompts');
  const prompts = await generatePicturePrompts(packshotImageFile, templateType, promptModel, targetAudience);

  // Step 2: Generate images in parallel
  const results = await generateModelPictureBatchParallel(
    prompts,
    packshotImageFile,
    (current, total, pose) => {
      onStepProgress('images', current, total, pose);
    },
    leatherMode,
    imageModel,
    'FOOTWEAR / SHOES',
    'Preserve exact toe shape, sole profile, heel height, upper panels, closures, laces, straps, buckles, logo placement, colorway, and material texture.'
  );

  return results;
};

/**
 * Complete ALLgro Flow: Generate prompts + Generate 1-3 images in PARALLEL
 * Creates square images based on outputCount: 1 (composite) or 2-3 (separate images)
 */
export const createAllegroImagesParallel = async (
  shoeImageFile: File,
  onStepProgress: (step: 'prompts' | 'images', current?: number, total?: number, detail?: string) => void,
  outputCount: number = 3
): Promise<Array<{ prompt: AllegroPrompt; image_url: string }>> => {

  try {
    // Step 1: Generate ALLgro prompts
    onStepProgress('prompts');
    const prompts = await generateAllegroPrompts(shoeImageFile, outputCount);

    // Step 2: Generate 3 images in parallel
    onStepProgress('images', 0, 3, 'Preparing batch...');

    const model = 'gemini-3-pro-image-preview';

    // Resize and compress image before converting to base64 (to reduce API request size)
    console.log('Compressing image before batch processing...');
    const compressedFile = await resizeAndCompressImage(shoeImageFile, 1920, 1.0);

    // Convert file to base64
    const base64Data = await fileToBase64(compressedFile);

    // Build batch requests with 2K resolution
    const batchRequests: BatchRequest[] = prompts.map((promptData) => ({
      model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: shoeImageFile.type,
              data: base64Data,
            },
          },
          {
            text: `Reference shoe image above. ${promptData.prompt}`,
          },
        ],
      },
      config: {
        responseModalities: ['IMAGE'],
        imageConfig: {
          imageSize: '2K',
        },
      },
    }));

    // Call batch API - all 3 requests in parallel
    const startTime = Date.now();
    const batchResponse = await generateContentBatch(batchRequests);
    const endTime = Date.now();

    console.log(`ALLgro batch generation completed in ${((endTime - startTime) / 1000).toFixed(1)}s`);
    console.log(`Timing: Total=${batchResponse.timing.total}s, Per request=${batchResponse.timing.per_request}s`);

    // Process results
    const results: Array<{ prompt: AllegroPrompt; image_url: string }> = [];

    for (let i = 0; i < batchResponse.results.length; i++) {
      const result = batchResponse.results[i];
      const promptData = prompts[i];

      // Report progress
      onStepProgress('images', i + 1, prompts.length, promptData.type);

      if (result.status === 'success' && result.data) {
        // Extract image from response
        const candidates = result.data.candidates;
        let imageFound = false;

        if (candidates && candidates[0]?.content?.parts) {
          for (const part of candidates[0].content.parts) {
            if (part.inlineData && part.inlineData.data) {
              // Convert base64 to Object URL for memory efficiency
              // Use actual mimeType from Gemini response
              const mimeType = part.inlineData.mimeType || 'image/png';
              const objectURL = base64ToObjectURL(part.inlineData.data, mimeType);

              results.push({
                prompt: promptData,
                image_url: objectURL,
              });

              imageFound = true;
              break;
            }
          }
        }

        if (!imageFound) {
          console.error(`No image found for ${promptData.type}`);
          // Use placeholder or original image as fallback
          results.push({
            prompt: promptData,
            image_url: URL.createObjectURL(shoeImageFile),
          });
        }
      } else {
        console.error(`Failed to generate ${promptData.type}:`, result.error);
        // Fallback to original image
        results.push({
          prompt: promptData,
          image_url: URL.createObjectURL(shoeImageFile),
        });
      }
    }

    return results;

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('ALLgro image generation failed:', errorMessage);
    throw error;
  }
};

/**
 * Generate ALLgro Flow composite image - 1 ảnh vuông với split-screen layout
 * Creates a single square composite image with 3 views (model legs, side profile, top-down)
 * @param shoeImageFile - The shoe image file
 * @param onStepProgress - Progress callback
 * @param modelStyle - 'classic' or 'dynamic' - determines Allegro layout
 * @param poseId - For dynamic style: which pose to use as main image (cross-legs, step-forward, one-leg-up, sitting-extended)
 * @param leatherMode - Enable leather material enhancement
 */
export const createAllegroCompositeImage = async (
  shoeImageFile: File | File[],
  onStepProgress: (step: 'prompts' | 'images', current?: number, total?: number, detail?: string) => void,
  modelStyle: 'classic' | 'dynamic' = 'classic',
  poseId?: string,
  leatherMode: boolean = false,
  imageModel: string = 'gemini-3-pro-image-preview',
  promptModel: string = 'gemini-3-pro-preview',
  targetAudience?: ProductAudience
): Promise<{ prompt: string; image_url: string }> => {

  try {
    // Step 1: Generate ALLgro prompt (passes refs through)
    onStepProgress('prompts');
    const prompt = await generateAllegroPrompt(shoeImageFile, modelStyle, poseId, promptModel, targetAudience);

    // Step 2: Generate composite image
    onStepProgress('images', 0, 1, 'Generating composite image...');

    const model = imageModel;

    console.log('Compressing reference image(s) before generating composite...');
    if (leatherMode) {
      console.log('Leather mode enabled - adding leather enhancement to Allegro prompt');
    }
    const refParts = await buildInlineRefParts(shoeImageFile);
    const refHeader = buildRefHeader(refParts.length);
    const renderLock = productFidelityRenderLock('FOOTWEAR / SHOES', refParts.length, 'Preserve exact toe shape, sole profile, heel height, upper panels, closures, laces, straps, buckles, logo placement, colorway, and material texture.');

    // Get enhanced prompt with leather mode if enabled
    const enhancedPrompt = getEnhancedPromptForModel(prompt, leatherMode);

    // Build request
    const parts = [
      ...refParts,
      {
        text: `${refHeader} ${renderLock} ${enhancedPrompt}

CRITICAL OUTPUT REQUIREMENT:
- Generate a SQUARE image (1:1 aspect ratio) at 2K resolution
- Image dimensions: 2048x2048 pixels (2K square)
- Do NOT generate rectangular images`,
      },
    ];

    console.log('Calling Gemini API to generate 2K square composite image...');

    const startTime = Date.now();
    const response = await generateContentViaProxy({
      model,
      contents: { parts },
      config: {
        responseModalities: ['IMAGE'],
        imageConfig: {
          aspectRatio: '1:1',
          imageSize: '2K',
        },
      },
    });
    const endTime = Date.now();

    console.log(`ALLgro composite generation completed in ${((endTime - startTime) / 1000).toFixed(1)}s`);

    // Extract image from response
    const candidates = response.candidates;
    if (candidates && candidates[0]?.content?.parts) {
      for (const part of candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          // Convert base64 to Object URL for memory efficiency
          // Use actual mimeType from Gemini response
          const mimeType = part.inlineData.mimeType || 'image/png';
          const objectURL = base64ToObjectURL(part.inlineData.data, mimeType);

          onStepProgress('images', 1, 1, 'Complete');

          return {
            prompt,
            image_url: objectURL,
          };
        }
      }
    }

    // No image found, throw error
    throw new Error('No image returned from AI');

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('ALLgro composite generation failed:', errorMessage);
    throw error;
  }
};

// ==================== BANNER GENERATOR FUNCTIONS ====================

/**
 * Generate 3 banner design ideas using Gemini 3 Pro Preview
 * @param imageFile - Optional product image file
 * @param themeText - Optional theme/subject text (e.g. "Black Friday", "New Collection")
 * @returns Promise with 3 banner ideas
 */
export const generateBannerIdeas = async (
  imageFile: File | null,
  themeText: string
): Promise<BannerIdea[]> => {
  try {
    console.log('Generating banner ideas with Gemini 3 Pro Preview...');
    console.log('Theme text:', themeText || '(auto-detect upcoming event)');
    console.log('Image provided:', imageFile ? 'Yes' : 'No');

    const model = 'gemini-3-pro-preview';

    // Build the prompt template with dynamic context
    let imageContext = '';
    let themeContext = '';

    if (imageFile) {
      imageContext = `**PRODUCT IMAGE**: Analyze the provided image and incorporate the product into banner designs.`;
    } else {
      imageContext = `**NO IMAGE PROVIDED**: Create generic banner designs for clothing/footwear company without specific product focus. Use abstract fashion elements, colors, and patterns.`;
    }

    if (themeText && themeText.trim() !== '') {
      themeContext = `**USER THEME**: "${themeText}"\n- IMPORTANT: ALL 3 ideas MUST be based on this theme\n- Create 3 different design variations of this same theme\n- Prioritize this user input over automatic event detection`;
    } else {
      themeContext = `**NO THEME PROVIDED**: Automatically select the NEXT upcoming event/season based on today's date and create 3 variations.`;
    }

    const promptTemplate = BANNER_GENERATOR_TEMPLATE
      .replace('{{IMAGE_CONTEXT}}', imageContext)
      .replace('{{THEME_CONTEXT}}', themeContext);

    // Build request parts
    const parts: any[] = [];

    // Add image if provided
    if (imageFile) {
      // Compress image before sending
      console.log('Compressing image before generating banner ideas...');
      const compressedFile = await resizeAndCompressImage(imageFile, 1920, 1.0);
      const base64Data = await fileToBase64(compressedFile);

      parts.push({
        inlineData: {
          mimeType: imageFile.type,
          data: base64Data,
        },
      });
    }

    // Add prompt
    parts.push({
      text: promptTemplate,
    });

    console.log('Calling Gemini API to generate banner ideas...');
    const startTime = Date.now();

    const response = await generateContentViaProxy({
      model,
      contents: { parts },
      config: {
        responseModalities: ['TEXT'],
        timeout: 600000, // 10 minutes
      },
    });

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`Banner ideas generation completed in ${elapsed}s`);

    // Parse response
    const candidates = response.candidates;
    if (!candidates || !candidates[0]?.content?.parts || !candidates[0].content.parts[0]?.text) {
      throw new Error('No response from AI');
    }

    const responseText = candidates[0].content.parts[0].text;
    console.log('Raw AI response:', responseText);

    // Parse JSON response
    let parsedResponse: BannerIdeasResponse;
    try {
      // Remove markdown code blocks if present
      const cleanedText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      parsedResponse = JSON.parse(cleanedText);
    } catch (parseError) {
      console.error('Failed to parse JSON response:', responseText);
      throw new Error('Invalid JSON response from AI');
    }

    // Validate response
    if (!parsedResponse.ideas || !Array.isArray(parsedResponse.ideas) || parsedResponse.ideas.length !== 3) {
      throw new Error('Invalid AI response: expected 3 banner ideas');
    }

    console.log('Successfully generated 3 banner ideas:', parsedResponse.ideas.map(i => i.title).join(', '));
    return parsedResponse.ideas;

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Banner ideas generation failed:', errorMessage);
    throw error;
  }
};

/**
 * Generate banner images from prompts
 * @param ideas - Banner ideas with prompts
 * @param sizes - Which banner sizes to generate
 * @param onProgress - Progress callback
 * @returns Promise with generated banner URLs
 */
export const generateBannerImages = async (
  ideas: BannerIdea[],
  sizes: { size2000x1000: boolean; size768x960: boolean },
  onProgress: (current: number, total: number, detail: string) => void
): Promise<{ idea: BannerIdea; size: '2000x1000' | '768x960'; image_url: string }[]> => {
  try {
    console.log('Generating banner images...');

    const model = 'gemini-3-pro-image-preview';
    const results: { idea: BannerIdea; size: '2000x1000' | '768x960'; image_url: string }[] = [];

    // Determine which sizes to generate
    const sizesToGenerate: ('2000x1000' | '768x960')[] = [];
    if (sizes.size2000x1000) sizesToGenerate.push('2000x1000');
    if (sizes.size768x960) sizesToGenerate.push('768x960');

    const totalBanners = sizesToGenerate.length;
    let current = 0;

    for (const size of sizesToGenerate) {
      current++;
      const [width, height] = size.split('x').map(Number);

      // Select the most appropriate idea based on size
      // For landscape (2000x1000), prefer ideas with left/right/center positions
      // For portrait (768x960), prefer ideas with top/center/bottom positions
      let selectedIdea: BannerIdea;
      if (size === '2000x1000') {
        // Landscape - prefer left/right/center
        selectedIdea = ideas.find(i => ['left', 'right', 'center'].includes(i.text_position)) || ideas[0];
      } else {
        // Portrait - prefer top/bottom/center
        selectedIdea = ideas.find(i => ['top', 'bottom', 'center'].includes(i.text_position)) || ideas[1];
      }

      onProgress(current, totalBanners, `Generating ${size} banner: ${selectedIdea.title}`);

      // Build enhanced prompt with size specifications
      const enhancedPrompt = `${selectedIdea.prompt}

CRITICAL SPECIFICATIONS:
- Image dimensions: EXACTLY ${width}×${height} pixels
- Aspect ratio: ${width > height ? 'LANDSCAPE' : 'PORTRAIT'}
- Polish text on banner: "${selectedIdea.text_on_banner}"
- Text position: ${selectedIdea.text_position}
- High resolution: 8K quality
- Professional marketing banner design
- Clean, modern aesthetic suitable for Polish market`;

      console.log(`Generating ${size} banner with prompt:`, enhancedPrompt.substring(0, 200) + '...');

      const startTime = Date.now();

      const response = await generateContentViaProxy({
        model,
        contents: {
          parts: [{ text: enhancedPrompt }],
        },
        config: {
          responseModalities: ['IMAGE'],
          timeout: 600000, // 10 minutes
        },
      });

      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      console.log(`Banner ${size} generated in ${elapsed}s`);

      // Extract image from response
      const candidates = response.candidates;
      if (candidates && candidates[0]?.content?.parts) {
        for (const part of candidates[0].content.parts) {
          if (part.inlineData && part.inlineData.data) {
            // Convert base64 to Object URL
            // Use actual mimeType from Gemini response
            const mimeType = part.inlineData.mimeType || 'image/png';
            const objectURL = base64ToObjectURL(part.inlineData.data, mimeType);

            results.push({
              idea: selectedIdea,
              size,
              image_url: objectURL,
            });

            console.log(`Successfully generated ${size} banner`);
            break;
          }
        }
      }

      if (results.length !== current) {
        throw new Error(`Failed to generate ${size} banner`);
      }
    }

    console.log(`Successfully generated ${results.length} banner(s)`);
    return results;

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Banner image generation failed:', errorMessage);
    throw error;
  }
};

// ==================== CLOTHING SERVICE FUNCTIONS ====================

/**
 * Generate Clothing Packshot prompts (ghost mannequin style)
 * @param imageFile - The clothing image file
 * @returns Promise with 3 prompts (front, back, detail)
 */
export const generateClothingPackshotPrompts = async (
  imageFile: File,
  promptModel: string = 'gemini-3-pro-preview',
  targetAudience?: ProductAudience
): Promise<ClothingPrompt[]> => {
  try {
    validateImageFile(imageFile);

    const model = promptModel;

    // Compress image before sending
    console.log('Compressing image for clothing packshot prompts...');
    const compressedFile = await resizeAndCompressImage(imageFile, 1920, 1.0);
    const base64Data = await fileToBase64(compressedFile);

    const parts = [
      {
        inlineData: {
          mimeType: imageFile.type,
          data: base64Data,
        },
      },
      {
        text: withProductAudienceInstruction(CLOTHING_PACKSHOT_TEMPLATE, targetAudience, 'clothing item') + productFidelityPromptContract('CLOTHING / APPAREL', 'Preserve exact garment type, silhouette, length, neckline, sleeves, closure, pockets, seams, print, colorway, fabric texture, trim, and label placement.'),
      },
    ];

    console.log('Generating clothing packshot prompts with Gemini 3 Pro Preview...');

    const response = await generateContentViaProxy({
      model,
      contents: { parts },
      config: {
        thinkingConfig: {
          thinkingLevel: 'HIGH',
        },
        responseMimeType: 'application/json',
      },
    });

    // Extract JSON response (skip thinking parts)
    const packshotText = extractTextFromResponse(response);
    if (packshotText) {
      try {
        const parsedResponse: ClothingPromptsResponse = JSON.parse(packshotText);
        validateClothingPromptsResponse(parsedResponse, 'packshot');
        console.log('Successfully generated clothing packshot prompts');
        return parsedResponse.prompts.map(prompt => ({
          ...prompt,
          prompt: withProductAudienceInstruction(prompt.prompt, targetAudience, 'clothing item'),
        }));
      } catch (parseError) {
        console.error('JSON parse error:', parseError, 'Raw text:', packshotText.substring(0, 500));
        throw new Error('Failed to parse AI response as JSON');
      }
    }

    throw new Error('No prompts returned from AI');

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Clothing packshot prompt generation failed:', errorMessage);
    throw error instanceof Error ? error : new Error(String(error));
  }
};

/**
 * Generate Clothing Model prompts (model wearing clothing)
 * @param imageFile - The clothing image file
 * @returns Promise with 3 prompts (front, side, back)
 */
export const generateClothingModelPrompts = async (
  imageFile: File,
  promptModel: string = 'gemini-3-pro-preview',
  targetAudience?: ProductAudience
): Promise<ClothingPrompt[]> => {
  try {
    validateImageFile(imageFile);

    const model = promptModel;

    // Compress image before sending
    console.log('Compressing image for clothing model prompts...');
    const compressedFile = await resizeAndCompressImage(imageFile, 1920, 1.0);
    const base64Data = await fileToBase64(compressedFile);

    const parts = [
      {
        inlineData: {
          mimeType: imageFile.type,
          data: base64Data,
        },
      },
      {
        text: withProductAudienceInstruction(CLOTHING_MODEL_PROMPT_TEMPLATE, targetAudience, 'clothing item') + productFidelityPromptContract('CLOTHING / APPAREL', 'Preserve exact garment type, silhouette, length, neckline, sleeves, closure, pockets, seams, print, colorway, fabric texture, trim, and label placement.'),
      },
    ];

    console.log('Generating clothing model prompts with Gemini 3 Pro Preview...');

    const response = await generateContentViaProxy({
      model,
      contents: { parts },
      config: {
        thinkingConfig: {
          thinkingLevel: 'HIGH',
        },
        responseMimeType: 'application/json',
      },
    });

    // Extract JSON response (skip thinking parts)
    const modelText = extractTextFromResponse(response);
    if (modelText) {
      try {
        const parsedResponse: ClothingPromptsResponse = JSON.parse(modelText);
        validateClothingPromptsResponse(parsedResponse, 'model');
        console.log('Successfully generated clothing model prompts');
        return parsedResponse.prompts.map(prompt => ({
          ...prompt,
          prompt: withProductAudienceInstruction(prompt.prompt, targetAudience, 'clothing item'),
        }));
      } catch (parseError) {
        console.error('JSON parse error:', parseError, 'Raw text:', modelText.substring(0, 500));
        throw new Error('Failed to parse AI response as JSON');
      }
    }

    throw new Error('No prompts returned from AI');

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Clothing model prompt generation failed:', errorMessage);
    throw error instanceof Error ? error : new Error(String(error));
  }
};

/**
 * Generate Clothing Allegro composite prompt
 * @param imageFile - The clothing image file
 * @returns Promise with single composite prompt
 */
export const generateClothingAllegroPrompt = async (
  imageFile: File,
  promptModel: string = 'gemini-3-pro-preview',
  targetAudience?: ProductAudience
): Promise<string> => {
  try {
    validateImageFile(imageFile);

    const model = promptModel;

    // Compress image before sending
    console.log('Compressing image for clothing Allegro prompt...');
    const compressedFile = await resizeAndCompressImage(imageFile, 1920, 1.0);
    const base64Data = await fileToBase64(compressedFile);

    const parts = [
      {
        inlineData: {
          mimeType: imageFile.type,
          data: base64Data,
        },
      },
      {
        text: withProductAudienceInstruction(CLOTHING_ALLEGRO_TEMPLATE, targetAudience, 'clothing item') + productFidelityPromptContract('CLOTHING / APPAREL', 'Preserve exact garment type, silhouette, length, neckline, sleeves, closure, pockets, seams, print, colorway, fabric texture, trim, and label placement.'),
      },
    ];

    console.log('Generating clothing Allegro prompt with Gemini 3 Pro Preview...');

    const response = await generateContentViaProxy({
      model,
      contents: { parts },
      config: {
        thinkingConfig: {
          thinkingLevel: 'HIGH',
        },
        responseMimeType: 'application/json',
      },
    });

    // Extract JSON response (skip thinking parts)
    const clothingAllegroText = extractTextFromResponse(response);
    if (clothingAllegroText) {
      try {
        const parsedResponse: { prompt: string } = JSON.parse(clothingAllegroText);
        if (!parsedResponse.prompt || parsedResponse.prompt.trim() === '') {
          throw new Error('No prompt returned from AI');
        }
        console.log('Successfully generated clothing Allegro prompt');
        return withProductAudienceInstruction(parsedResponse.prompt, targetAudience, 'clothing item');
      } catch (parseError) {
        console.error('JSON parse error:', parseError, 'Raw text:', clothingAllegroText.substring(0, 500));
        throw new Error('Failed to parse AI response as JSON');
      }
    }

    throw new Error('No prompt returned from AI');

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Clothing Allegro prompt generation failed:', errorMessage);
    throw error instanceof Error ? error : new Error(String(error));
  }
};

/**
 * Generate clothing image from prompt
 * @param prompt - The generation prompt
 * @param referenceImageFile - Reference clothing image
 * @returns Promise with image URL (blob:)
 */
export const generateClothingImage = async (
  prompt: string,
  referenceImageFile: File,
  imageModel: string = 'gemini-3-pro-image-preview'
): Promise<string> => {
  try {
    if (!prompt || prompt.trim().length === 0) {
      throw new Error('Prompt cannot be empty');
    }

    validateImageFile(referenceImageFile);

    const model = imageModel;

    // Compress reference image
    console.log('Compressing image for clothing generation...');
    const compressedFile = await resizeAndCompressImage(referenceImageFile, 1920, 1.0);
    const base64Data = await fileToBase64(compressedFile);
    const renderLock = productFidelityRenderLock('CLOTHING / APPAREL', 1, 'Preserve exact garment type, silhouette, length, neckline, sleeves, closure, pockets, seams, print, colorway, fabric texture, trim, and label placement.');

    const parts = [
      {
        inlineData: {
          mimeType: referenceImageFile.type,
          data: base64Data,
        },
      },
      {
        text: `Reference clothing image above. ${renderLock} ${prompt}`,
      },
    ];

    console.log('Generating clothing image with Gemini 3 Pro Image Preview...');

    const response = await generateContentViaProxy({
      model,
      contents: { parts },
      config: {
        responseModalities: ['IMAGE'],
        imageConfig: {
          imageSize: '2K',
        },
      },
    });

    // Extract generated image
    const candidates = response.candidates;
    if (candidates && candidates[0]?.content?.parts) {
      for (const part of candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          // Use actual mimeType from Gemini response
          const mimeType = part.inlineData.mimeType || 'image/png';
          const objectURL = base64ToObjectURL(part.inlineData.data, mimeType);
          return objectURL;
        }
      }
    }

    throw new Error('No image returned from AI');

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Clothing image generation failed:', errorMessage);
    throw error instanceof Error ? error : new Error(String(error));
  }
};

/**
 * Generate batch of clothing images in PARALLEL
 * @param prompts - Array of clothing prompts
 * @param referenceImageFile - Reference clothing image
 * @param onProgress - Progress callback
 * @returns Promise with array of results
 */
export const generateClothingImageBatchParallel = async (
  prompts: ClothingPrompt[],
  referenceImageFile: File,
  onProgress?: (current: number, total: number, currentPose: string) => void,
  imageModel: string = 'gemini-3-pro-image-preview'
): Promise<Array<{ prompt: ClothingPrompt; image_url: string; error?: string }>> => {
  try {
    if (!prompts || prompts.length === 0) {
      throw new Error('No prompts provided');
    }

    validateImageFile(referenceImageFile);

    const model = imageModel;

    // Compress image once
    console.log('Compressing image for clothing batch processing...');
    const compressedFile = await resizeAndCompressImage(referenceImageFile, 1920, 1.0);
    const base64Data = await fileToBase64(compressedFile);
    const renderLock = productFidelityRenderLock('CLOTHING / APPAREL', 1, 'Preserve exact garment type, silhouette, length, neckline, sleeves, closure, pockets, seams, print, colorway, fabric texture, trim, and label placement.');

    console.log(`Preparing ${prompts.length} parallel clothing image requests...`);

    // Build batch requests
    const batchRequests: BatchRequest[] = prompts.map((promptData) => ({
      model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: referenceImageFile.type,
              data: base64Data,
            },
          },
          {
            text: `Reference clothing image above. ${renderLock} ${promptData.prompt}`,
          },
        ],
      },
      config: {
        responseModalities: ['IMAGE'],
        imageConfig: {
          imageSize: '2K',
        },
      },
    }));

    // Call batch API
    const startTime = Date.now();
    const batchResponse = await generateContentBatch(batchRequests);
    const endTime = Date.now();

    console.log(`Clothing batch generation completed in ${((endTime - startTime) / 1000).toFixed(1)}s`);

    // Process results
    const results: Array<{ prompt: ClothingPrompt; image_url: string; error?: string }> = [];

    for (let i = 0; i < batchResponse.results.length; i++) {
      const result = batchResponse.results[i];
      const promptData = prompts[i];

      if (onProgress) {
        onProgress(i + 1, prompts.length, promptData.pose);
      }

      if (result.status === 'success' && result.data) {
        const candidates = result.data.candidates;
        let imageFound = false;

        if (candidates && candidates[0]?.content?.parts) {
          for (const part of candidates[0].content.parts) {
            if (part.inlineData && part.inlineData.data) {
              // Use actual mimeType from Gemini response
              const mimeType = part.inlineData.mimeType || 'image/png';
              const objectURL = base64ToObjectURL(part.inlineData.data, mimeType);
              results.push({
                prompt: promptData,
                image_url: objectURL,
              });
              imageFound = true;
              break;
            }
          }
        }

        if (!imageFound) {
          results.push({
            prompt: promptData,
            image_url: '',
            error: 'No image returned from AI',
          });
        }
      } else {
        console.error(`Failed to generate ${promptData.pose} pose:`, result.error);
        results.push({
          prompt: promptData,
          image_url: '',
          error: result.error || 'Request failed',
        });
      }
    }

    return results;

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Clothing parallel batch generation failed:', errorMessage);
    return prompts.map(promptData => ({
      prompt: promptData,
      image_url: '',
      error: errorMessage,
    }));
  }
};

/**
 * Generate Clothing Allegro composite image
 * @param clothingImageFile - The clothing image file
 * @param onStepProgress - Progress callback
 * @returns Promise with composite image result
 */
export const createClothingAllegroCompositeImage = async (
  clothingImageFile: File,
  onStepProgress: (step: 'prompts' | 'images', current?: number, total?: number, detail?: string) => void,
  imageModel: string = 'gemini-3-pro-image-preview',
  promptModel: string = 'gemini-3-pro-preview',
  targetAudience?: ProductAudience
): Promise<{ prompt: string; image_url: string }> => {
  try {
    // Step 1: Generate Allegro prompt
    onStepProgress('prompts');
    const prompt = await generateClothingAllegroPrompt(clothingImageFile, promptModel, targetAudience);

    // Step 2: Generate composite image
    onStepProgress('images', 0, 1, 'Generating clothing composite image...');

    const model = imageModel;

    // Compress image
    console.log('Compressing image for clothing Allegro composite...');
    const compressedFile = await resizeAndCompressImage(clothingImageFile, 1920, 1.0);
    const base64Data = await fileToBase64(compressedFile);
    const renderLock = productFidelityRenderLock('CLOTHING / APPAREL', 1, 'Preserve exact garment type, silhouette, length, neckline, sleeves, closure, pockets, seams, print, colorway, fabric texture, trim, and label placement.');

    const parts = [
      {
        inlineData: {
          mimeType: clothingImageFile.type,
          data: base64Data,
        },
      },
      {
        text: `Reference clothing image above. ${renderLock} ${prompt}

CRITICAL OUTPUT REQUIREMENT:
- Generate a SQUARE image (1:1 aspect ratio) at 2K resolution
- Image dimensions: 2048x2048 pixels (2K square)
- Do NOT generate rectangular images`,
      },
    ];

    console.log('Generating clothing Allegro 2K square composite image...');

    const startTime = Date.now();
    const response = await generateContentViaProxy({
      model,
      contents: { parts },
      config: {
        responseModalities: ['IMAGE'],
        imageConfig: {
          aspectRatio: '1:1',
          imageSize: '2K',
        },
      },
    });
    const endTime = Date.now();

    console.log(`Clothing Allegro composite generated in ${((endTime - startTime) / 1000).toFixed(1)}s`);

    // Extract image
    const candidates = response.candidates;
    if (candidates && candidates[0]?.content?.parts) {
      for (const part of candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          // Use actual mimeType from Gemini response
          const mimeType = part.inlineData.mimeType || 'image/png';
          const objectURL = base64ToObjectURL(part.inlineData.data, mimeType);
          onStepProgress('images', 1, 1, 'Complete');
          return {
            prompt,
            image_url: objectURL,
          };
        }
      }
    }

    throw new Error('No image returned from AI');

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Clothing Allegro composite generation failed:', errorMessage);
    throw error;
  }
};

/**
 * Complete Clothing Flow: Generate all images (packshot + model + allegro)
 * @param clothingImageFile - The clothing image file
 * @param onStepProgress - Progress callback
 * @returns Promise with all generated images
 */
export const createClothingComplete = async (
  clothingImageFile: File,
  onStepProgress: (step: 'packshot-prompts' | 'packshot-images' | 'model-prompts' | 'model-images' | 'allegro-prompts' | 'allegro-images', current?: number, total?: number, detail?: string) => void,
  imageModel: string = 'gemini-3-pro-image-preview',
  promptModel: string = 'gemini-3-pro-preview',
  targetAudience?: ProductAudience
): Promise<{
  packshot: Array<{ prompt: ClothingPrompt; image_url: string; error?: string }>;
  model: Array<{ prompt: ClothingPrompt; image_url: string; error?: string }>;
  allegro: { prompt: string; image_url: string };
}> => {
  try {
    // Step 1: Generate packshot prompts
    onStepProgress('packshot-prompts');
    console.log('Generating clothing packshot prompts...');
    const packshotPrompts = await generateClothingPackshotPrompts(clothingImageFile, promptModel, targetAudience);

    // Step 2: Generate packshot images in parallel
    onStepProgress('packshot-images', 0, 3, 'Preparing...');
    const packshotResults = await generateClothingImageBatchParallel(
      packshotPrompts,
      clothingImageFile,
      (current, total, pose) => {
        onStepProgress('packshot-images', current, total, pose);
      },
      imageModel
    );

    // Step 3: Generate model prompts
    onStepProgress('model-prompts');
    console.log('Generating clothing model prompts...');
    const modelPrompts = await generateClothingModelPrompts(clothingImageFile, promptModel, targetAudience);

    // Step 4: Generate model images in parallel
    onStepProgress('model-images', 0, 3, 'Preparing...');
    const modelResults = await generateClothingImageBatchParallel(
      modelPrompts,
      clothingImageFile,
      (current, total, pose) => {
        onStepProgress('model-images', current, total, pose);
      },
      imageModel
    );

    // Step 5: Generate Allegro composite
    onStepProgress('allegro-prompts');
    onStepProgress('allegro-images', 0, 1, 'Generating composite...');
    const allegroResult = await createClothingAllegroCompositeImage(
      clothingImageFile,
      (step, current, total, detail) => {
        if (step === 'images') {
          onStepProgress('allegro-images', current, total, detail);
        }
      },
      imageModel,
      promptModel,
      targetAudience
    );

    return {
      packshot: packshotResults,
      model: modelResults,
      allegro: allegroResult,
    };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Complete clothing generation failed:', errorMessage);
    throw error;
  }
};
