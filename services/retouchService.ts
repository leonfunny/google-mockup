/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { generateContentViaProxy, generateContentBatch, type BatchRequest } from "./geminiProxyService";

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
 * Helper to convert base64 to Object URL for memory efficiency
 */
const base64ToObjectURL = (base64Data: string, mimeType: string = 'image/png'): string => {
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
 * Helper to resize and compress image before sending to API
 * Resizes image to max 1920px with 100% quality (no compression)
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
 * Mode-specific enhancement prompts
 */
const ENHANCEMENT_PROMPTS = {
  general: `You are a professional product photography editor. Enhance this product image with the following improvements:

REQUIRED ENHANCEMENTS:
- Improve overall brightness and contrast for professional appeal
- Correct color balance and remove any color cast
- Enhance sharpness and clarity of product details
- Reduce noise while preserving texture
- Balance shadows and highlights naturally
- Make colors vibrant but accurate

CRITICAL RULES:
- Keep the product EXACTLY as it is - do not change shape, design, or features
- Only enhance quality, do not add or remove elements
- Maintain authentic product appearance
- Preserve all product details and characteristics
- Output should look like professional studio photography
- Do not add watermarks, text, or graphics

Output ONLY the enhanced image.`,

  shoe: `You are a professional footwear photography specialist. Enhance this shoe image with specialized improvements:

SOLE & OUTSOLE ENHANCEMENT:
- Thoroughly clean the shoe sole - remove all dirt, dust, and marks
- Sharpen tread patterns and grooves on the sole
- Restore rubber/sole color to look new and clean
- Make grip patterns clearly visible

UPPER MATERIAL ENHANCEMENT:
- For LEATHER: Enhance natural grain texture, add subtle appropriate sheen, remove surface scratches
- For FABRIC/MESH: Enhance weave pattern, show breathability, maintain textile texture
- For SYNTHETIC: Add appropriate sheen, clean surface uniformly
- For SUEDE/NUBUCK: Enhance nap texture, restore rich color depth

DETAIL ENHANCEMENT:
- Make stitching visible and sharp
- Sharpen all brand logos and emblems
- Polish metal hardware (eyelets, buckles, zippers)
- Clean around lace holes and fasteners
- Enhance embossed or debossed details

STRUCTURAL REFINEMENT:
- Enhance 3D volume and shoe shape
- Add natural shadows for dimension
- Improve edge definition
- Correct any perspective distortion

CRITICAL RULES:
- Keep shoe design EXACTLY as is - do not change style or features
- Preserve authentic shoe appearance and materials
- Do not over-process - maintain natural look
- Show craftsmanship quality
- Output should look like premium product photography

Output ONLY the enhanced shoe image.`,

  clothing: `You are a professional fashion photography editor specializing in apparel. Enhance this clothing image with advanced techniques:

FABRIC TEXTURE ENHANCEMENT:
- For COTTON/LINEN: Enhance weave visibility, show natural fiber texture
- For KNIT: Make stitch patterns visible, show yarn texture and structure
- For DENIM: Enhance twill weave, show thread variation, preserve authentic fade
- For SILK/SATIN: Add lustrous sheen, show smooth elegance and light play
- For WOOL/CASHMERE: Show soft fiber texture, display premium quality
- Maintain fabric-appropriate appearance for each material

INTELLIGENT WRINKLE MANAGEMENT:
- REMOVE: Storage wrinkles, harsh creases, packaging marks (severity 7-10/10)
- REDUCE: Noticeable creases that detract from appearance (severity 5-6/10)
- PRESERVE: Natural fabric drape and flow (severity 1-4/10)
- ENHANCE: Dimensional folds that show garment structure
- Make garment look freshly pressed but naturally draped

PATTERN & PRINT ENHANCEMENT:
- Sharpen edges of stripes, plaids, and geometric patterns
- Boost clarity and color of printed graphics and logos
- Enhance embroidery details - show thread dimension and stitching
- Make patterns clear without distortion

DETAIL ENHANCEMENT:
- Polish buttons and show button holes clearly
- Sharpen collar and cuff edges
- Make all seams and topstitching visible
- Define pocket edges and show pocket construction
- Enhance zippers, snaps, and other fasteners
- Show decorative trim and embellishments

COLOR & TONE OPTIMIZATION:
- Ensure accurate fabric color representation
- Make whites bright and clean (no gray cast)
- Make blacks rich and deep (not washed out)
- Boost color vibrancy while maintaining accuracy
- Balance highlights and shadows for fabric dimension

GARMENT STRUCTURE:
- Enhance natural drape and flow of fabric
- Show 3D volume and garment form
- Maintain proper proportions and shape
- Add dimensional depth through shadows
- Define silhouette cleanly

CRITICAL RULES:
- Keep garment design EXACTLY as is - do not change style, cut, or features
- Preserve authentic fabric character and texture
- Balance wrinkle removal with natural appearance - avoid over-smoothing
- Do not add or remove design elements
- Maintain realistic fabric behavior
- Show construction quality and craftsmanship
- Output should look like professional lookbook photography

Output ONLY the enhanced clothing image.`,

  packshot: `A hyper-realistic, razor-sharp 4K luxury e-commerce packshot of the exact shoe shown in the input image. The shoe's design, shape, and color remain identical.

**[RETOUCH PHASE]** The shoe must be rendered in pristine, flawless condition. Remove all visible imperfections present in the raw photo, including dust specks, lint, stray threads, residual glue marks at seams, and surface scuffs.

**[SHARPENING PHASE]** Focus intensely on tactile material realism with microscopic clarity. Emphasize every individual fiber of textile, the deep definition of leather pores or suede nap, the intricate details of stitching, and the sharp edges of rubber components.

The shoe is isolated against a seamless, pure clean white studio background. The lighting is high-end, crisp diffused studio light designed to highlight these micro-textures sharply.`
};

/**
 * Packshot Create Prompts - Generate 3 professional packshot variations from any image
 * These prompts create NEW packshot images, not just enhance existing ones
 */
export type PackshotStyleKey = 'classicStudio' | 'dramaticContrast' | 'minimalistModern';

export const PACKSHOT_STYLES: Array<{ key: PackshotStyleKey; name: string }> = [
  { key: 'classicStudio', name: 'Classic Studio' },
  { key: 'dramaticContrast', name: 'Dramatic Contrast' },
  { key: 'minimalistModern', name: 'Minimalist Modern' }
];

export const PACKSHOT_CREATE_PROMPTS: Record<PackshotStyleKey, string> = {
  /**
   * Variation 1: Classic Studio - Clean white studio with soft, diffused lighting
   */
  classicStudio: `Transform this product into a hyper-realistic, razor-sharp 4K luxury e-commerce packshot.

**[STUDIO SETUP]**
Create a seamless pure white professional photography studio background. The background must NOT be flat white - include natural depth like a real studio: subtle soft gradients, very light grey areas where natural shadows and ambient occlusion occur. This creates authentic premium high-end studio appearance.

**[LIGHTING]**
High-end crisp diffused studio lighting setup:
- Main key light from 45° above-front for soft, even illumination
- Fill light to reduce harsh shadows
- Rim light for product edge separation from background
- Soft, natural shadow falloff beneath product to anchor it to the ground

**[PRODUCT PRESENTATION]**
- Product must be perfectly centered and well-framed
- Optimal viewing angle showing product's best features
- Clean, pristine product appearance - remove all dust, lint, marks
- Enhance material textures: leather grain, fabric weave, metallic shine
- Sharp focus on all details: stitching, logos, hardware

**[QUALITY REQUIREMENTS]**
- 4K resolution, crystal clear sharpness
- Professional commercial photography standards
- Suitable for luxury e-commerce and high-end catalogs
- No distortion of original product design
- Natural, realistic appearance - not over-processed`,

  /**
   * Variation 2: Dramatic Contrast - Directional lighting with more depth
   */
  dramaticContrast: `Transform this product into a striking, high-contrast luxury packshot with dramatic studio lighting.

**[STUDIO SETUP]**
Create a gradient studio background transitioning from pure white to soft light grey. The gradient should flow naturally from top to bottom or side to side, adding depth and dimension to the scene. Premium photography studio aesthetic.

**[LIGHTING]**
Dramatic directional lighting setup for maximum impact:
- Strong key light from one side (45-60°) creating defined shadows
- Subtle fill to preserve shadow detail without losing drama
- Accent rim light for strong product edge definition
- Deep, soft contact shadow beneath product for grounding

**[PRODUCT PRESENTATION]**
- Dynamic angle that emphasizes product form and structure
- Strong edge definition and silhouette clarity
- Enhanced material textures with dramatic light play:
  - Leather: rich grain with highlight/shadow depth
  - Metal: intense specular highlights and reflections
  - Fabric: visible texture and dimensional weave
- All product details crisp and prominent

**[QUALITY REQUIREMENTS]**
- 4K resolution with exceptional clarity
- Magazine-quality commercial photography
- Bold, impactful visual presence
- Preserve original product design exactly
- Professional retouching: clean, dust-free, pristine`,

  /**
   * Variation 3: Minimalist Modern - Ultra-clean contemporary aesthetic
   */
  minimalistModern: `Transform this product into an ultra-clean, contemporary minimalist packshot.

**[STUDIO SETUP]**
Pure, bright white infinity background with subtle luminosity. The background should feel spacious, airy, and modern - like floating in clean light. Minimal shadows for maximum brightness while maintaining product dimension.

**[LIGHTING]**
Bright, even, diffused lighting for clean modern look:
- Large soft key light for flat, even illumination
- Minimal shadows - soft ambient fill from all directions
- Gentle edge highlights to separate product from background
- Very soft, barely visible ground shadow - just enough for subtle grounding

**[PRODUCT PRESENTATION]**
- Clean, straight-on or slightly elevated angle
- Perfect symmetry and alignment
- Ultra-clean product surface - absolutely pristine
- Material textures rendered with subtle refinement:
  - Smooth, polished appearance
  - Clean lines and edges
  - Soft, natural material representation
- All details visible but not overly emphasized

**[QUALITY REQUIREMENTS]**
- 4K resolution, exceptionally sharp
- Apple-style product photography aesthetic
- Bright, airy, contemporary feel
- Suitable for modern minimalist e-commerce
- Preserve exact product design and proportions
- Clean, elegant, sophisticated presentation`
};

/**
 * Leather material enhancement prompt - adds realistic leather texture details
 */
export const LEATHER_ENHANCEMENT_PROMPT = ` ADD-ON: Emphasize rich genuine leather grain with a matte-satin finish, small 'GENUINE LEATHER' badge top-left.`;

/**
 * Get enhanced prompt with leather mode if enabled
 */
const getEnhancedPrompt = (basePrompt: string, leatherMode: boolean): string => {
  if (!leatherMode) return basePrompt;
  // Simply append leather enhancement to the prompt
  return basePrompt + LEATHER_ENHANCEMENT_PROMPT;
};

const BAG_PACKSHOT_PROMPT = `A hyper-realistic, razor-sharp 4K luxury e-commerce packshot of the exact HANDBAG / BAG shown in the input image. The bag's design, silhouette, shape, color, proportions, handle/strap, closure, pockets, seams, hardware, and decorative details remain identical.

**[RETOUCH PHASE]** The bag must be rendered in pristine, flawless condition. Remove all visible imperfections present in the raw photo, including dust specks, lint, stray threads, fingerprints, storage creases, residual glue marks, dirty edges, warped straps, dents, and surface scuffs.

**[SHARPENING PHASE]** Focus intensely on tactile material realism with microscopic clarity. Emphasize leather grain or pores, suede nap, textile weave, straw/crochet texture, quilting, stitching, zipper teeth, edge paint, clasp, buckle, chain, seams, pockets, logo placement, and hardware shine.

The bag is isolated against a seamless, pure clean white studio background. The lighting is high-end, crisp diffused studio light designed to highlight these micro-textures sharply.`;

const HEADWEAR_PACKSHOT_PROMPT = `A hyper-realistic, razor-sharp 4K luxury e-commerce packshot of the exact HAT / CAP / HEADWEAR shown in the input image. The headwear's crown shape, brim/visor shape, color, proportions, panels, seams, stitching, strap/buckle, logo/patch/embroidery placement, material finish, and decorative details remain identical.

**[RETOUCH PHASE]** The hat / cap must be rendered in pristine, flawless condition. Remove all visible imperfections present in the raw photo, including dust specks, lint, stray threads, fingerprints, storage creases, residual glue marks, dirty edges, warped brim, misshapen crown, dents, and surface scuffs.

**[SHARPENING PHASE]** Focus intensely on tactile material realism with microscopic clarity. Emphasize cotton twill, denim weave, felt fibers, straw weave, knit ribs, wool texture, embroidery threads, patch edges, panel seams, brim stitching, strap/buckle hardware, trim, and sharp color boundaries.

The hat / cap is isolated against a seamless, pure clean white studio background. The lighting is high-end, crisp diffused studio light designed to highlight these micro-textures sharply.`;

const BELT_PACKSHOT_PROMPT = `A hyper-realistic, razor-sharp 4K luxury e-commerce packshot of the exact WAIST BELT shown in the input image. The belt's buckle shape, buckle metal color, strap width, strap color, material finish, hole pattern, stitching, keeper loop, edge finish, logo/embossing, studs/eyelets/chain details, end taper, and proportions remain identical.

**[RETOUCH PHASE]** The belt must be rendered in pristine, flawless condition. Remove all visible imperfections present in the raw photo, including dust specks, lint, fingerprints, storage creases, scratches on metal hardware, glue residue, edge fraying, warped strap, stretched leather, dents, and surface scuffs.

**[SHARPENING PHASE]** Focus intensely on tactile material realism with microscopic clarity. Emphasize leather grain or pores, suede nap, canvas weave, braided pattern, stitching threads, clean hole punches, reinforced eyelets, keeper loop, edge paint, buckle metal edges, prong, clasp, studs, chain links, logo/embossing, and sharp color boundaries.

The belt is isolated against a seamless, pure clean white studio background. The lighting is high-end, crisp diffused studio light designed to highlight these micro-textures sharply.`;

const BEAUTY_COSMETICS_PACKSHOT_PROMPT = `A hyper-realistic, razor-sharp 4K luxury e-commerce packshot of the exact BEAUTY / COSMETICS PRODUCT shown in the input image. The packaging shape, proportions, cap/pump/lid/dropper/atomizer, label layout, logo/text placement, box design, seals, color palette, material finish, transparent liquid color, product shade, embossing/foil, and set arrangement remain identical.

**[RETOUCH PHASE]** The cosmetics product and packaging must be rendered in pristine, flawless condition. Remove all visible imperfections present in the raw photo, including dust specks, lint, fingerprints, scratches, dents, glue residue, label bubbles, crumpled box corners, dirty cap edges, smudges on glass/plastic, and accidental stains.

**[SHARPENING PHASE]** Focus intensely on packaging and material realism with microscopic clarity. Emphasize label edges, cap/pump/dropper/atomizer, jar rim, tube opening, sachet seams, box folds, embossing/foil, glass/plastic reflections, soap/cream/gel/balm texture, product shade, and sharp color boundaries.

**[LABEL / CLAIM SAFETY]** Preserve visible label layout, logo placement, text blocks, and color blocks from the reference. Do not invent readable claims, certification marks, medical/skincare claims, SPF numbers, ingredients, scent names, capacities, awards, "organic", "dermatologist tested", "new", "best", price tags, promotional badges, watermarks, or extra logos. If tiny text cannot be reproduced accurately, keep it neutral and unreadable in the same layout.

The cosmetics product is isolated against a seamless, pure clean white studio background. The lighting is high-end, crisp diffused studio light with controlled glossy reflections and accurate white balance.`;

const getModePrompt = (
  mode: 'general' | 'shoe' | 'clothing' | 'packshot',
  packshotSubject?: string
): string => {
  if (mode === 'packshot' && /bag|handbag/i.test(packshotSubject || '')) {
    return BAG_PACKSHOT_PROMPT;
  }
  if (mode === 'packshot' && /headwear|hat|cap|visor|beanie|beret/i.test(packshotSubject || '')) {
    return HEADWEAR_PACKSHOT_PROMPT;
  }
  if (mode === 'packshot' && /\bbelt\b|waist belt|pasek/i.test(packshotSubject || '')) {
    return BELT_PACKSHOT_PROMPT;
  }
  if (mode === 'packshot' && /beauty|cosmetic|skincare|perfume|serum|cream|soap|lip balm|mask/i.test(packshotSubject || '')) {
    return BEAUTY_COSMETICS_PACKSHOT_PROMPT;
  }
  return ENHANCEMENT_PROMPTS[mode];
};

/**
 * Enhance a single image using Gemini AI with mode-specific processing
 */
export const enhanceImage = async (
  file: File,
  mode: 'general' | 'shoe' | 'clothing' | 'packshot',
  packshotSubject?: string
): Promise<string> => {
  try {
    // Use production image models only; legacy 1K-only image models are excluded.
    const model = mode === 'packshot' ? 'gemini-3-pro-image-preview' : 'gemini-3.1-flash-image-preview';

    // Resize and compress image before sending to Gemini API
    console.log('Compressing image before enhancement...');
    const compressedFile = await resizeAndCompressImage(file, 1920, 1.0);

    // Convert file to base64
    const base64Data = await fileToBase64(compressedFile);

    // Get mode-specific prompt
    const prompt = getModePrompt(mode, packshotSubject);

    // Build request parts
    const parts = [
      {
        inlineData: {
          mimeType: file.type,
          data: base64Data,
        },
      },
      {
        text: prompt,
      },
    ];

    // Call Gemini API via proxy with 2K resolution for packshot
    const response = await generateContentViaProxy({
      model,
      contents: { parts },
      config: {
        responseModalities: ['IMAGE'],
        ...(mode === 'packshot' && {
          imageConfig: {
            imageSize: '2K',
          },
        }),
      },
    });

    // Extract enhanced image
    const candidates = response.candidates;
    if (candidates && candidates[0]?.content?.parts) {
      for (const part of candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          // Use actual mimeType from Gemini response
          const mimeType = part.inlineData.mimeType || 'image/png';
          return `data:${mimeType};base64,${part.inlineData.data}`;
        }
      }
    }

    throw new Error('No enhanced image returned from API');

  } catch (error: any) {
    console.error('Image enhancement failed:', error);

    // Provide more helpful error messages
    if (error.message?.includes('API key')) {
      throw new Error('Invalid or missing API key. Please check your Gemini API key configuration.');
    } else if (error.message?.includes('quota')) {
      throw new Error('API quota exceeded. Please check your Gemini API usage limits.');
    } else if (error.message?.includes('billing')) {
      throw new Error('Billing issue detected. Please verify your Gemini API billing is active.');
    }

    throw error;
  }
};

/**
 * Batch enhance multiple images
 */
export const enhanceImageBatch = async (
  files: File[],
  mode: 'general' | 'shoe' | 'clothing' | 'packshot',
  onProgress?: (current: number, total: number, currentFile: string) => void,
  packshotSubject?: string
): Promise<Array<{ original_url: string; processed_url: string; filename: string }>> => {
  const results = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];

    // Add delay between requests to avoid Gemini API rate limiting (503 errors)
    // Skip delay for first request
    if (i > 0) {
      console.log(`Waiting 2s before processing ${file.name} to avoid rate limit...`);
      await new Promise(resolve => setTimeout(resolve, 2000)); // 2 second delay
    }

    // Report progress
    if (onProgress) {
      onProgress(i + 1, files.length, file.name);
    }

    try {
      // Create object URL for original
      const original_url = URL.createObjectURL(file);

      // Enhance image
      const processed_url = await enhanceImage(file, mode, packshotSubject);

      results.push({
        original_url,
        processed_url,
        filename: file.name,
      });

    } catch (error) {
      console.error(`Failed to process ${file.name}:`, error);
      // Continue with other files even if one fails
      results.push({
        original_url: URL.createObjectURL(file),
        processed_url: URL.createObjectURL(file), // Fallback to original
        filename: file.name,
      });
    }
  }

  return results;
};

/**
 * Batch enhance multiple images in PARALLEL using 3 API keys
 * Reduces time from ~2N seconds to approximately ~N/3 seconds
 * Processes up to 10 images per batch (backend limit)
 */
export const enhanceImageBatchParallel = async (
  files: File[],
  mode: 'general' | 'shoe' | 'clothing' | 'packshot',
  onProgress?: (current: number, total: number, currentFile: string) => void,
  leatherMode: boolean = false,
  packshotImageModel: string = 'gemini-3-pro-image-preview',
  packshotSubject?: string
): Promise<Array<{ original_url: string; processed_url: string; filename: string }>> => {
  try {
    // Validate inputs
    if (!files || files.length === 0) {
      throw new Error('No files provided');
    }

    // Use packshotImageModel for packshot; non-packshot enhancement must also stay
    // on production image models.
    const model = mode === 'packshot' ? packshotImageModel : 'gemini-3.1-flash-image-preview';
    const basePrompt = getModePrompt(mode, packshotSubject);
    const prompt = getEnhancedPrompt(basePrompt, leatherMode);

    if (leatherMode) {
      console.log('Leather mode enabled - adding leather enhancement to prompt');
    }

    console.log(`Preparing ${files.length} parallel requests with 3 API keys using ${model}...`);

    // Compress ALL files first
    console.log('Compressing all images before batch processing...');
    const compressedFiles = await Promise.all(
      files.map(file => resizeAndCompressImage(file, 1920, 1.0))
    );

    // Convert ALL compressed files to base64
    const base64Files = await Promise.all(
      compressedFiles.map(file => fileToBase64(file))
    );

    // Build batch requests with 2K resolution for packshot
    const batchRequests: BatchRequest[] = files.map((file, i) => ({
      model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: file.type,
              data: base64Files[i],
            },
          },
          {
            text: prompt,
          },
        ],
      },
      config: {
        responseModalities: ['IMAGE'],
        ...(mode === 'packshot' && {
          imageConfig: {
            imageSize: '2K',
          },
        }),
      },
    }));

    // Call batch API - all requests in parallel (max 10)
    const startTime = Date.now();
    const batchResponse = await generateContentBatch(batchRequests);
    const endTime = Date.now();

    console.log(`Batch enhancement completed in ${((endTime - startTime) / 1000).toFixed(1)}s`);
    console.log(`Timing: Total=${batchResponse.timing.total}s, Per request=${batchResponse.timing.per_request}s`);

    // Process results
    const results: Array<{ original_url: string; processed_url: string; filename: string }> = [];

    for (let i = 0; i < batchResponse.results.length; i++) {
      const result = batchResponse.results[i];
      const file = files[i];

      // Create object URL for original
      const original_url = URL.createObjectURL(file);

      // Report progress
      if (onProgress) {
        onProgress(i + 1, files.length, file.name);
      }

      if (result.status === 'success' && result.data) {
        // Extract enhanced image from response
        const candidates = result.data.candidates;
        let imageFound = false;

        if (candidates && candidates[0]?.content?.parts) {
          for (const part of candidates[0].content.parts) {
            if (part.inlineData && part.inlineData.data) {
              // Convert base64 to data URL - use actual mimeType from Gemini
              const mimeType = part.inlineData.mimeType || 'image/png';
              const processed_url = `data:${mimeType};base64,${part.inlineData.data}`;

              results.push({
                original_url,
                processed_url,
                filename: file.name,
              });

              imageFound = true;
              break; // Found image, move to next result
            }
          }
        }

        // If no image found in parts, use original as fallback
        if (!imageFound) {
          console.error(`No enhanced image found for ${file.name}`);
          results.push({
            original_url,
            processed_url: original_url, // Fallback to original
            filename: file.name,
          });
        }
      } else {
        // Request failed - use original as fallback
        console.error(`Failed to process ${file.name}:`, result.error, 'Details:', result.details);
        results.push({
          original_url,
          processed_url: original_url, // Fallback to original
          filename: file.name,
        });
      }
    }

    return results;

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Parallel batch enhancement failed:', errorMessage);

    // Return fallback results with originals for all files
    return files.map(file => ({
      original_url: URL.createObjectURL(file),
      processed_url: URL.createObjectURL(file), // Fallback to original
      filename: file.name,
    }));
  }
};

/**
 * Batch enhance with automatic chunking for large batches (10+ images)
 * Processes in chunks of 10 to respect backend limit
 */
export const enhanceImageBatchParallelChunked = async (
  files: File[],
  mode: 'general' | 'shoe' | 'clothing' | 'packshot',
  onProgress?: (current: number, total: number, currentFile: string) => void,
  leatherMode: boolean = false,
  packshotImageModel: string = 'gemini-3-pro-image-preview',
  packshotSubject?: string
): Promise<Array<{ original_url: string; processed_url: string; filename: string }>> => {
  const BATCH_SIZE = 10; // Backend limit
  const allResults: Array<{ original_url: string; processed_url: string; filename: string }> = [];

  // Split files into chunks of 10
  for (let i = 0; i < files.length; i += BATCH_SIZE) {
    const chunk = files.slice(i, Math.min(i + BATCH_SIZE, files.length));

    console.log(`Processing batch ${Math.floor(i / BATCH_SIZE) + 1} of ${Math.ceil(files.length / BATCH_SIZE)} (${chunk.length} images)...`);

    // Process chunk in parallel
    const chunkResults = await enhanceImageBatchParallel(
      chunk,
      mode,
      (current, total, filename) => {
        // Adjust progress to account for overall progress
        const overallCurrent = i + current;
        if (onProgress) {
          onProgress(overallCurrent, files.length, filename);
        }
      },
      leatherMode,
      packshotImageModel,
      packshotSubject
    );

    allResults.push(...chunkResults);
  }

  return allResults;
};

/**
 * Create 3 professional packshot variations from a single source image
 * Uses PACKSHOT_CREATE_PROMPTS to generate different styles
 */
export const createPackshotVariations = async (
  file: File,
  onProgress?: (current: number, total: number, styleName: string) => void
): Promise<Array<{
  original_url: string;
  processed_url: string;
  filename: string;
  style: PackshotStyleKey;
  styleName: string;
}>> => {
  try {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      throw new Error(`Invalid file type: ${file.type}. Expected an image file.`);
    }

    // Use typed style definitions from constants
    const styles = PACKSHOT_STYLES;

    // Use gemini-3-pro-image-preview for best quality packshot generation
    const model = 'gemini-3-pro-image-preview';

    console.log('Creating 3 packshot variations from source image...');

    // Compress source image
    console.log('Compressing source image...');
    const compressedFile = await resizeAndCompressImage(file, 1920, 1.0);
    const base64Data = await fileToBase64(compressedFile);

    // Create original URL
    const original_url = URL.createObjectURL(file);

    // Build batch requests for all 3 styles
    const batchRequests: BatchRequest[] = styles.map(style => ({
      model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: file.type,
              data: base64Data,
            },
          },
          {
            text: PACKSHOT_CREATE_PROMPTS[style.key],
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

    // Call batch API for parallel generation
    const startTime = Date.now();
    const batchResponse = await generateContentBatch(batchRequests);
    const endTime = Date.now();

    console.log(`Packshot creation completed in ${((endTime - startTime) / 1000).toFixed(1)}s`);

    // Process results
    const results: Array<{
      original_url: string;
      processed_url: string;
      filename: string;
      style: string;
      styleName: string;
    }> = [];

    const baseName = file.name.replace(/\.[^.]+$/, '');

    for (let i = 0; i < batchResponse.results.length; i++) {
      const result = batchResponse.results[i];
      const style = styles[i];

      // Report progress
      if (onProgress) {
        onProgress(i + 1, 3, style.name);
      }

      if (result.status === 'success' && result.data) {
        const candidates = result.data.candidates;
        let imageFound = false;

        if (candidates && candidates[0]?.content?.parts) {
          for (const part of candidates[0].content.parts) {
            if (part.inlineData && part.inlineData.data) {
              // Use actual mimeType from Gemini response
              const mimeType = part.inlineData.mimeType || 'image/png';
              const processed_url = `data:${mimeType};base64,${part.inlineData.data}`;
              // Determine file extension from mimeType
              const ext = mimeType.includes('jpeg') || mimeType.includes('jpg') ? 'jpg' : 'png';

              results.push({
                original_url,
                processed_url,
                filename: `${baseName}_${style.key}.${ext}`,
                style: style.key,
                styleName: style.name,
              });

              imageFound = true;
              break;
            }
          }
        }

        if (!imageFound) {
          console.error(`No image generated for ${style.name} style`);
          results.push({
            original_url,
            processed_url: original_url,
            filename: `${baseName}_${style.key}.png`,
            style: style.key,
            styleName: style.name,
          });
        }
      } else {
        console.error(`Failed to create ${style.name} packshot:`, result.error);
        results.push({
          original_url,
          processed_url: original_url,
          filename: `${baseName}_${style.key}.png`,
          style: style.key,
          styleName: style.name,
        });
      }
    }

    return results;

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Packshot creation failed:', errorMessage);

    // Return fallback results with originals for graceful degradation
    const original_url = URL.createObjectURL(file);
    const baseName = file.name.replace(/\.[^.]+$/, '');

    return PACKSHOT_STYLES.map(style => ({
      original_url,
      processed_url: original_url, // Fallback to original
      filename: `${baseName}_${style.key}.png`,
      style: style.key,
      styleName: style.name,
    }));
  }
};

/**
 * Create packshot variations for multiple files
 * Each file generates 3 packshot styles
 */
export const createPackshotVariationsBatch = async (
  files: File[],
  onProgress?: (current: number, total: number, detail: string) => void
): Promise<Array<{
  original_url: string;
  processed_url: string;
  filename: string;
  style: PackshotStyleKey;
  styleName: string;
}>> => {
  const allResults: Array<{
    original_url: string;
    processed_url: string;
    filename: string;
    style: PackshotStyleKey;
    styleName: string;
  }> = [];

  const totalImages = files.length * 3; // 3 styles per file
  let processedCount = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];

    console.log(`Processing file ${i + 1}/${files.length}: ${file.name}`);

    const fileResults = await createPackshotVariations(
      file,
      (current, total, styleName) => {
        processedCount++;
        if (onProgress) {
          onProgress(processedCount, totalImages, `${file.name} - ${styleName}`);
        }
      }
    );

    allResults.push(...fileResults);

    // Add delay between files to avoid rate limiting (consistent with other batch functions)
    if (i < files.length - 1) {
      console.log('Waiting 2s before next file to avoid rate limit...');
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  return allResults;
};
