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
 * Reduces file size by 50-70% while maintaining quality
 */
const resizeAndCompressImage = (file: File, maxSize: number = 1920, quality: number = 0.85): Promise<File> => {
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

  packshot: `You are a professional luxury product photographer specializing in premium e-commerce packshots. Transform this shoe image into a high-end catalog-quality product photo.

⚠️ CRITICAL - PRESERVE ORIGINAL SHOE:
- DO NOT change the shoe design, shape, proportions, or silhouette
- DO NOT add or remove any elements from the shoe
- DO NOT change the shoe color or material appearance significantly
- The output shoe must look IDENTICAL to the input shoe - only cleaner and better lit

BACKGROUND REPLACEMENT:
Replace the background with a clean white professional studio backdrop.
Lighting must be soft and diffused. The background should not be a flat uniform white —
it must contain natural depth like a real studio: subtle soft gradients and very light grey areas
where shadows and occlusion occur. This creates a realistic premium high-end studio look.

SHOE RETOUCH FOR LUXURY E-COMMERCE:
Enhance and clarify all materials:
- LEATHER: grain texture, natural sheen, premium quality
- SUEDE: nap texture, soft fiber detail, rich color depth
- NUBUCK: fine velvety surface, subtle texture
- TEXTILE: weave pattern, fabric structure
- KNIT: stitch patterns, yarn texture and elasticity
- MESH: breathability, technical weave detail
- RUBBER: clean tread patterns, fresh appearance
- FAUX FUR: texture volume, softness and depth
- METALLIC FABRIC: shimmer and reflective properties

COLOR ACCURACY:
- Improve color accuracy while keeping natural tones
- Correct any color casts
- Ensure true-to-product colors
- Maintain material authenticity

CLEANING & IMPERFECTION REMOVAL - HIGHEST PRIORITY:
Thoroughly clean the entire shoe to make it look brand new with SPECIAL ATTENTION TO DUST REMOVAL:

⚠️ CRITICAL: DUST & DIRT REMOVAL (INSPECT EVERY PIXEL):
- METICULOUSLY remove ALL visible dust particles from EVERY surface of the shoe
- Check THOROUGHLY: toe box, heel counter, sides, tongue, collar, laces, stitching areas
- Remove dust from textured surfaces, crevices, grooves, and seams where dust accumulates
- Clean dust from logo areas, brand emblems, and decorative elements
- Eliminate ALL dirt particles, debris, and dust specks - no matter how small
- Pay special attention to dark shoes where light-colored dust is highly visible
- Check light-colored shoes for dark dust and dirt marks
- Make the shoe look absolutely pristine and dust-free

ADDITIONAL CLEANING:
- SOLE CLEANING: Deep clean the shoe sole - remove all dirt, scuff marks, and discoloration from rubber/outsole
- SURFACE CLEANING: Clean upper materials - remove fingerprints, smudges, stains, and marks
- GLUE MARKS: Eliminate any visible glue residue, especially around seams and edges
- SCRATCHES: Remove or minimize surface scratches on leather, synthetic, and rubber parts
- WRINKLES: Smooth out storage wrinkles and creases (while maintaining natural material drape)
- SCUFF MARKS: Remove scuff marks from toe box, heel counter, and sides
- THREAD & LINT: Remove loose threads, lint, and fabric pills
- Make the shoe look fresh out of the box, never worn, completely dust-free

DETAIL ENHANCEMENT:
- Increase detail in stitching, texture, grain, and construction
- Enhance edge definition and sharpness throughout
- Sharpen tread patterns and grooves on the sole
- Make brand logos, emblems, and text crisp and readable
- Preserve the original proportions and silhouette of the shoe exactly

METALLIC / SHINY / DECORATIVE ELEMENTS:
Enhance metallic reflections for:
- Gold, silver, bronze, chrome, rose-gold finishes
- Add subtle sparkling highlights for gemstones, glitter, rhinestones, or shiny ornaments
- Intensify specular highlights on metal hardware: buckles, eyelets, logos, zippers
- Keep shine natural, elegant, and high-end
- Avoid overexposure or artificial-looking shine

LIGHTING:
- Soft diffused studio lighting
- High dynamic range
- Crisp edges, clean highlights
- Smooth realistic reflections on surfaces
- Show material quality with appropriate light interaction

SHADOW:
Add a soft, natural product shadow under the sole to anchor the shoe to the ground.
No harsh outlines — must look like true studio shadow with gradual falloff.

FINAL RESULT REQUIREMENTS:
- High-end commercial style used for premium fashion catalogs
- Clean, realistic, sharp, elegant presentation
- No distortion, no change to original shoe design
- Professional studio quality
- Suitable for luxury e-commerce and high-end marketing
- 4K resolution, ultra high quality, sharp details

Output ONLY the enhanced packshot image.`
};

/**
 * Enhance a single image using Gemini AI with mode-specific processing
 */
export const enhanceImage = async (
  file: File,
  mode: 'general' | 'shoe' | 'clothing' | 'packshot'
): Promise<string> => {
  try {
    const model = 'gemini-2.5-flash-image';

    // Resize and compress image before sending to Gemini API
    console.log('Compressing image before enhancement...');
    const compressedFile = await resizeAndCompressImage(file, 1920, 0.85);

    // Convert file to base64
    const base64Data = await fileToBase64(compressedFile);

    // Get mode-specific prompt
    const prompt = ENHANCEMENT_PROMPTS[mode];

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

    // Call Gemini API via proxy
    const response = await generateContentViaProxy({
      model,
      contents: { parts },
      config: {
        responseModalities: ['IMAGE'],
      },
    });

    // Extract enhanced image
    const candidates = response.candidates;
    if (candidates && candidates[0]?.content?.parts) {
      for (const part of candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:image/png;base64,${part.inlineData.data}`;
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
  onProgress?: (current: number, total: number, currentFile: string) => void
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
      const processed_url = await enhanceImage(file, mode);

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
  onProgress?: (current: number, total: number, currentFile: string) => void
): Promise<Array<{ original_url: string; processed_url: string; filename: string }>> => {
  try {
    // Validate inputs
    if (!files || files.length === 0) {
      throw new Error('No files provided');
    }

    const model = 'gemini-2.5-flash-image';
    const prompt = ENHANCEMENT_PROMPTS[mode];

    console.log(`Preparing ${files.length} parallel requests with 3 API keys...`);

    // Compress ALL files first
    console.log('Compressing all images before batch processing...');
    const compressedFiles = await Promise.all(
      files.map(file => resizeAndCompressImage(file, 1920, 0.85))
    );

    // Convert ALL compressed files to base64
    const base64Files = await Promise.all(
      compressedFiles.map(file => fileToBase64(file))
    );

    // Build batch requests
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
              // Convert base64 to data URL
              const processed_url = `data:image/png;base64,${part.inlineData.data}`;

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
  onProgress?: (current: number, total: number, currentFile: string) => void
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
      }
    );

    allResults.push(...chunkResults);
  }

  return allResults;
};
