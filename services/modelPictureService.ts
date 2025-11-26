/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { generateContentViaProxy, generateContentBatch, type BatchRequest } from "./geminiProxyService";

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
 * @param templateType - 'classic' expects 3 prompts (standing, seated, walking), 'dynamic' expects 2 prompts (step-forward, standing-on-block)
 * @throws {Error} If response is invalid
 */
const validatePromptsResponse = (response: any, templateType: 'classic' | 'dynamic' = 'classic'): void => {
  if (!response || !response.prompts) {
    throw new Error('Invalid AI response: missing prompts array');
  }

  // Classic template expects 3 prompts, dynamic expects 2
  const expectedCount = templateType === 'classic' ? 3 : 2;
  if (!Array.isArray(response.prompts) || response.prompts.length !== expectedCount) {
    throw new Error(`Invalid AI response: expected ${expectedCount} prompts, got ${response.prompts?.length || 0}`);
  }

  for (const prompt of response.prompts) {
    if (!prompt.pose || !prompt.description || !prompt.prompt) {
      throw new Error('Invalid AI response: missing required fields in prompt');
    }

    const validPoses = ['standing', 'seated', 'walking', 'step-forward', 'standing-on-block', 'seated-casual'];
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
 * Reduces image size to max 1920px width/height and compresses to 85% quality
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
- Slender legs
- Toned calves
- Shapely legs
- Feminine legs

📐 Framing Ratio:
- The shoes and ankles should take up around 60-70% of the entire image

✂️ Cropping:
- Crop mid-calf or just below the knee
- Do NOT include thighs or upper body

📷 Camera Angle:
- Low angle from the ground, shooting upward (từ dưới hất lên): Place the camera at ground level shooting upward to make the shoes appear more powerful and prominent
- Close-up: To show the product material clearly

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
      "prompt": "Complete detailed English prompt for Gemini Banana Pro with all specifications above"
    },
    {
      "pose": "seated",
      "description": "Brief Vietnamese description of the pose",
      "prompt": "Complete detailed English prompt for Gemini Banana Pro with all specifications above"
    },
    {
      "pose": "walking",
      "description": "Brief Vietnamese description of the pose",
      "prompt": "Complete detailed English prompt for Gemini Banana Pro with all specifications above"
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
- The shoes must be clear, sharp, and show full detail
- **REQUIRED: Aspect ratio 3:4 portrait orientation** - all images must be 3:4 vertical format
- **REQUIRED: Add "Aspect ratio: 3:4 portrait orientation" and "4K resolution, ultra high quality, sharp details" at the END of each prompt**

Return ONLY valid JSON, no other text.`;

/**
 * Dynamic Model and Studio prompt template (Colorful backgrounds, dynamic poses)
 */
const DYNAMIC_MODEL_PROMPT_TEMPLATE = `Bạn là 1 engineer prompt chuyên nghiệp cho AI image gemini banana pro, hãy viết cho tôi 3 prompt ảnh chụp đôi giày trong ảnh với người mẫu.

**BƯỚC 1: PHÂN TÍCH ĐÔI GIÀY**

Hãy quan sát kỹ đôi giày và xác định:

🎯 **GIỚI TÍNH** (Gender):
- Giày nam (men's shoes): giày oxford, giày da, sneakers nam, giày thể thao nam...
- Giày nữ (women's shoes): giày cao gót, giày bệt, sandal nữ, sneakers nữ...
- Giày trẻ em (kids' shoes): giày học sinh, giày thể thao trẻ em, giày tập đi...

🎯 **PHONG CÁCH** (Style Category):
- **FORMAL/LỊCH SỰ**: Giày da cao cấp, giày oxford, giày cao gót elegant → Quần áo lịch sự (suit pants, dress pants, elegant dress/skirt)
- **BUSINESS/ĐI LÀM**: Giày công sở, giày da lịch sự → Quần tây, váy công sở, professional attire
- **CASUAL/HÀNG NGÀY**: Giày bệt, loafers, sneakers basic → Quần jeans, shorts casual, everyday wear
- **ATHLETIC/THỂ THAO**: Giày chạy bộ, giày training, giày thể thao → Quần shorts thể thao, leggings, athletic wear
- **STREETWEAR/ĐƯỜNG PHỐ**: Sneakers trendy, giày thời trang → Quần baggy, streetwear fashion, trendy clothes
- **SCHOOL/ĐI HỌC**: Giày học sinh, giày canvas → Đồng phục, quần áo học sinh, school uniform
- **PARTY/TIỆC TÙNG**: Giày cao gót sang trọng, giày da bóng → Váy dạ hội, suit lịch lãm, party outfits
- **OUTDOOR/NGOÀI TRỜI**: Giày hiking, giày thể thao ngoài trời → Quần outdoor, sporty casual

**BƯỚC 2: TẠO PROMPT PHÙ HỢP**

Dựa trên phân tích ở Bước 1, hãy tạo prompt với:

👤 **Mô tả người mẫu** (phù hợp với giới tính đã xác định):
- Body type, skin tone, leg shape (dựa vào phân tích giới tính và phong cách giày)
- Skin texture, highlights
- Tỷ lệ cơ thể và vóc dáng phù hợp với đối tượng sử dụng giày

👗 **Quần áo** (phù hợp với phong cách giày):
- Type: shorts/pants/skirt/dress/uniform...
- Style: formal/casual/sporty/trendy...
- Color: phù hợp với màu giày và background

🎨 **Background studio** (LUÔN LUÔN nền trắng chuyên nghiệp):
- **TẤT CẢ loại giày**: Background TRẮNG studio chuyên nghiệp (clean white studio backdrop)
- Nền không phải hoàn toàn phẳng - phải có độ sâu tự nhiên như studio thật
- Các vùng ít ánh sáng hoặc bóng chân tạo thành các mảng xám nhạt mềm mại
- Đây là phong cách premium high-end studio photography

Bạn cần viết 2 prompts dựa trên 2 POSES sau:

📌 **Prompt 1 – Pose bước tới (dynamic step forward)**

Tham khảo format (tùy chỉnh gender, clothing, background dựa trên phân tích):
"Create a high-end studio photo of a [model gender - male/female/child] model wearing the reference shoes.

Model description: [describe based on shoe type - athletic build/slender legs/cute proportions], [skin tone], [leg shape].

Clothing: [style appropriate - athletic shorts/elegant pants/school uniform/etc], [color matching background and shoes].

Camera positioned low on the ground, shooting upward at an angle to emphasize the shoes.

Crop at mid-calf, no face.

Model in a forward stepping pose, one leg stepping ahead naturally, showing dynamic motion.

Background: clean white studio backdrop with natural depth, soft light-grey patches where shadows occur, professional premium look.

Props: subtle white geometric block behind for depth.

Lighting: soft diffused studio light, smooth leg highlights, very soft shadows.

Shoes: detailed, accurate stitching and textures, [mention specific shoe features].

Aspect ratio: 3:4 portrait orientation.

4K resolution, ultra high quality, sharp details."

📌 **Prompt 2 – Pose đứng trên bục (one foot on white block)**

Tham khảo format (tùy chỉnh gender, clothing, background dựa trên phân tích):
"Create a premium footwear studio shot of a [model gender] model wearing the reference shoes.

Model description: [based on shoe analysis], [appropriate body type], [skin details].

Clothing: [match shoe style - sporty/formal/casual/party], [complementary colors].

Camera at very low angle close to the ground, shooting upward to create dramatic perspective.

Crop at mid-calf, no upper body.

One foot stands on a white geometric block, the other foot on the floor.

The lifted foot must be the focus, strong perspective distortion from the low angle.

Background: clean white studio backdrop with natural depth, soft light-grey patches where shadows occur, professional premium look.

Lighting: soft, even, highlights on shins and shoe materials.

Mood: [match shoe category - sporty/elegant/professional/trendy].

Aspect ratio: 3:4 portrait orientation.

4K resolution, ultra high quality, sharp details."

**YÊU CẦU JSON FORMAT:**
{
  "prompts": [
    {
      "pose": "step-forward",
      "description": "Mô tả ngắn gọn bằng tiếng Việt về pose này",
      "prompt": "Complete detailed English prompt for Gemini Banana Pro - customize based on shoe style"
    },
    {
      "pose": "standing-on-block",
      "description": "Mô tả ngắn gọn bằng tiếng Việt về pose này",
      "prompt": "Complete detailed English prompt for Gemini Banana Pro - customize based on shoe style"
    }
  ]
}

**QUAN TRỌNG:**
- Mỗi prompt phải hoàn chỉnh, chi tiết, tự chứa (không tham chiếu prompts khác)
- Tất cả prompts phải bằng tiếng Anh, rõ ràng cho AI tạo ảnh
- Giữ chính xác thông tin giày từ ảnh gốc (màu sắc, style, chất liệu)
- 2 prompts CHỈ KHÁC NHAU Ở POSE, nhưng GIỐNG NHAU về background, lighting, model description, cropping, camera angle
- **CAMERA BẮT BUỘC**: Low angle from the ground, shooting upward (từ dưới hất lên)
- PHẢI crop ở mid-calf, low-angle close-up
- Giày phải rõ nét, sharp, chi tiết đầy đủ
- **BẮT BUỘC: Aspect ratio 3:4 portrait orientation** - tất cả ảnh phải có tỷ lệ 3:4 dọc
- **BẮT BUỘC: Thêm "Aspect ratio: 3:4 portrait orientation" và "4K resolution, ultra high quality, sharp details" vào CUỐI mỗi prompt**

Trả về CHỈ JSON hợp lệ, không có text khác.`;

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

**REQUIRED OUTPUT: 1 COMPOSITE SQUARE IMAGE (1:1 ASPECT RATIO)**

Create a single prompt for a split-screen composition with 3 images in 1 square canvas:

**LAYOUT SPLIT-SCREEN (Example reference):**

A split-screen composition with 3 images seamlessly arranged in ONE square canvas:

**CRITICAL: NO BORDERS, NO BLACK LINES, NO GRID LINES**
- The 3 sections should blend together naturally with CLEAN EDGES ONLY
- NO black borders between sections
- NO visible grid lines or separation lines
- The sections simply touch each other with natural photo edges
- This is a clean, borderless split-screen layout

1. **[Left - Vertical Large]**: A professional studio shot of a model **standing upright** wearing the shoes, captured with a **LOW-ANGLE CAMERA shooting upward from the ground level**. The camera should be positioned at the lowest possible angle looking up at the shoes to create a dramatic perspective. Frame the shot from calf down, showing the full shoes prominently in the foreground. The model should match the shoe gender and style. Show clear shoe details (material, buckles, straps, logos, texture), white background. This low-angle upward shot makes the shoes appear powerful and prominent.

2. **[Right Top - Square Small]**: A side-profile product shot of a single shoe isolated on white. Sharp focus on distinctive features like buckles, straps, heel design, and material texture.

3. **[Right Bottom - Square Small]**: A direct top-down view of the pair of shoes placed neatly side-by-side, showing the toe shape, ankle opening, and overall structure.

**TECHNICAL REQUIREMENTS:**

- **Aspect Ratio**: 1:1 square format - MANDATORY
- **Resolution**: 8K resolution, hyper-realistic, ultra high quality
- **Background**: Clean white studio background for all 3 sections
- **Lighting**: Bright professional studio lighting, soft shadows
- **Style**: High-end e-commerce photography, Allegro marketplace quality
- **Layout**: Split-screen with left large vertical + right top small + right bottom small
- **CRITICAL: NO BLACK BORDERS OR GRID LINES** - sections should touch with clean natural edges only
- **Seamless Composition**: The 3 photos arranged together WITHOUT any visible dividing lines or frames
- **Color Accuracy**: True-to-product colors, accurate material representation

**JSON OUTPUT FORMAT:**

Return ONLY valid JSON (no other text):

{
  "prompt": "A professional e-commerce split-screen composition in 1:1 square format with 3 images seamlessly arranged WITHOUT black borders or grid lines, clean natural edges only: [LEFT VERTICAL LARGE] LOW-ANGLE studio shot from ground level looking upward at [gender] model standing upright wearing [describe shoes with all details - colors, material, buckles, straps, heel, etc.], camera positioned at lowest angle shooting up to make shoes prominent and powerful, frame from calf down, white background; [RIGHT TOP SMALL] side-profile product shot of single [shoe type] showing [key features], isolated on white; [RIGHT BOTTOM SMALL] top-down view of pair of [shoes] side-by-side showing toe shape and structure. Style: high-end e-commerce photography, 8k resolution, hyper-realistic leather/material texture, bright studio lighting, clean white background. CRITICAL: No black borders, no grid lines between sections - borderless seamless layout."
}

**IMPORTANT:**
- Write the prompt in ENGLISH
- Include ALL shoe details from the original image (colors, materials, distinctive features)
- MUST specify "1:1 square format" and "8k resolution"
- Describe exact split-screen layout: left large + right top small + right bottom small
- **MANDATORY: Specify "NO black borders, NO grid lines, borderless seamless layout"**
- The sections should touch each other with CLEAN NATURAL PHOTO EDGES only
- Ensure consistency in lighting and background across all 3 sections

Return ONLY valid JSON, no other text.`;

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
  imageFile: File,
  templateType: 'classic' | 'dynamic' = 'classic'
): Promise<PicturePrompt[]> => {
  try {
    // Validate input file
    validateImageFile(imageFile);

    const model = 'gemini-3-pro-preview';

    // Resize and compress image before sending to Gemini API
    console.log('Compressing image before generating prompts...');
    const compressedFile = await resizeAndCompressImage(imageFile, 1920, 0.85);

    // Convert file to base64
    const base64Data = await fileToBase64(compressedFile);

    // Select prompt template based on type
    const promptTemplate = templateType === 'dynamic'
      ? DYNAMIC_MODEL_PROMPT_TEMPLATE
      : PROMPT_GENERATOR_TEMPLATE;

    // Build request
    const parts = [
      {
        inlineData: {
          mimeType: imageFile.type,
          data: base64Data,
        },
      },
      {
        text: promptTemplate,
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

    // Extract JSON response
    const candidates = response.candidates;
    if (candidates && candidates[0]?.content?.parts) {
      for (const part of candidates[0].content.parts) {
        if (part.text) {
          try {
            const parsedResponse: PromptsResponse = JSON.parse(part.text);

            // Validate response structure (pass template type for proper validation)
            validatePromptsResponse(parsedResponse, templateType);

            console.log('Successfully generated prompts:', parsedResponse);
            return parsedResponse.prompts;
          } catch (parseError) {
            console.error('JSON parse error:', parseError);
            throw new Error('Failed to parse AI response as JSON');
          }
        }
      }
    }

    throw new Error('No prompts returned from AI');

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
  imageFile: File
): Promise<string> => {
  try {
    // Validate input file
    validateImageFile(imageFile);

    const model = 'gemini-3-pro-preview';

    // Resize and compress image before converting to base64 (to reduce API request size)
    console.log('Compressing image before sending to Gemini API...');
    const compressedFile = await resizeAndCompressImage(imageFile, 1920, 0.85);

    // Convert file to base64
    const base64Data = await fileToBase64(compressedFile);

    // Build request
    const parts = [
      {
        inlineData: {
          mimeType: imageFile.type,
          data: base64Data,
        },
      },
      {
        text: ALLEGRO_PROMPT_TEMPLATE,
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

    // Extract JSON response
    const candidates = response.candidates;
    if (candidates && candidates[0]?.content?.parts) {
      for (const part of candidates[0].content.parts) {
        if (part.text) {
          try {
            const parsedResponse: AllegroCompositeResponse = JSON.parse(part.text);

            // Validate that we have a prompt
            if (!parsedResponse.prompt || parsedResponse.prompt.trim() === '') {
              throw new Error('No prompt returned from AI');
            }

            console.log('Successfully generated ALLgro composite prompt:', parsedResponse.prompt.substring(0, 200) + '...');
            return parsedResponse.prompt;
          } catch (parseError) {
            console.error('JSON parse error:', parseError);
            throw new Error('Failed to parse AI response as JSON');
          }
        }
      }
    }

    throw new Error('No prompt returned from AI');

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
 * Step 2: Generate a single model picture using Gemini 3 Pro Image Preview
 * Returns an Object URL (blob:) instead of base64 for memory efficiency
 */
export const generateModelPicture = async (
  prompt: string,
  referenceImageFile: File
): Promise<string> => {
  try {
    // Validate inputs
    if (!prompt || prompt.trim().length === 0) {
      throw new Error('Prompt cannot be empty');
    }

    validateImageFile(referenceImageFile);

    const model = 'gemini-3-pro-image-preview';

    // Resize and compress image before sending to Gemini API
    console.log('Compressing image before generating model picture...');
    const compressedFile = await resizeAndCompressImage(referenceImageFile, 1920, 0.85);

    // Convert reference image to base64
    const base64Data = await fileToBase64(compressedFile);

    // Build request with reference image + prompt
    const parts = [
      {
        inlineData: {
          mimeType: referenceImageFile.type,
          data: base64Data,
        },
      },
      {
        text: `Reference shoe image above. ${prompt}`,
      },
    ];

    console.log('Generating model picture with Gemini 3 Pro Image Preview via proxy...');

    // Call Gemini API via proxy
    const response = await generateContentViaProxy({
      model,
      contents: { parts },
      config: {
        responseModalities: ['IMAGE'],
      },
    });

    // Extract generated image
    const candidates = response.candidates;
    if (candidates && candidates[0]?.content?.parts) {
      for (const part of candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          // Convert base64 to Object URL immediately to save memory
          const objectURL = base64ToObjectURL(part.inlineData.data, 'image/png');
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
  referenceImageFile: File,
  onProgress?: (current: number, total: number, currentPose: string) => void
): Promise<Array<{ prompt: PicturePrompt; image_url: string; error?: string }>> => {
  try {
    // Validate inputs
    if (!prompts || prompts.length === 0) {
      throw new Error('No prompts provided');
    }

    validateImageFile(referenceImageFile);

    const model = 'gemini-3-pro-image-preview';

    // Resize and compress image before batch processing
    console.log('Compressing image before batch processing...');
    const compressedFile = await resizeAndCompressImage(referenceImageFile, 1920, 0.85);

    // Convert reference image to base64 once
    const base64Data = await fileToBase64(compressedFile);

    console.log(`Preparing ${prompts.length} parallel requests with 3 API keys...`);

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
            text: `Reference shoe image above. ${promptData.prompt}`,
          },
        ],
      },
      config: {
        responseModalities: ['IMAGE'],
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
              const objectURL = base64ToObjectURL(part.inlineData.data, 'image/png');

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
  packshotImageFile: File,
  onStepProgress: (step: 'prompts' | 'images', current?: number, total?: number, detail?: string) => void,
  templateType: 'classic' | 'dynamic' = 'classic'
): Promise<Array<{ prompt: PicturePrompt; image_url: string }>> => {

  // Step 1: Generate prompts
  onStepProgress('prompts');
  const prompts = await generatePicturePrompts(packshotImageFile, templateType);

  // Step 2: Generate images in parallel
  const results = await generateModelPictureBatchParallel(
    prompts,
    packshotImageFile,
    (current, total, pose) => {
      onStepProgress('images', current, total, pose);
    }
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
    const compressedFile = await resizeAndCompressImage(shoeImageFile, 1920, 0.85);

    // Convert file to base64
    const base64Data = await fileToBase64(compressedFile);

    // Build batch requests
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
              const objectURL = base64ToObjectURL(part.inlineData.data, 'image/png');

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
 */
export const createAllegroCompositeImage = async (
  shoeImageFile: File,
  onStepProgress: (step: 'prompts' | 'images', current?: number, total?: number, detail?: string) => void
): Promise<{ prompt: string; image_url: string }> => {

  try {
    // Step 1: Generate ALLgro prompt
    onStepProgress('prompts');
    const prompt = await generateAllegroPrompt(shoeImageFile);

    // Step 2: Generate composite image
    onStepProgress('images', 0, 1, 'Generating composite image...');

    const model = 'gemini-3-pro-image-preview';

    // Resize and compress image before converting to base64 (to reduce API request size)
    console.log('Compressing image before generating composite...');
    const compressedFile = await resizeAndCompressImage(shoeImageFile, 1920, 0.85);

    // Convert file to base64
    const base64Data = await fileToBase64(compressedFile);

    // Build request
    const parts = [
      {
        inlineData: {
          mimeType: shoeImageFile.type,
          data: base64Data,
        },
      },
      {
        text: `Reference shoe image above. ${prompt}

CRITICAL OUTPUT REQUIREMENT:
- Generate a SQUARE image (1:1 aspect ratio)
- Image dimensions must be equal width and height (e.g., 1024x1024, 2048x2048)
- Do NOT generate rectangular images`,
      },
    ];

    console.log('Calling Gemini API to generate composite image...');

    const startTime = Date.now();
    const response = await generateContentViaProxy({
      model,
      contents: { parts },
      config: {
        responseModalities: ['IMAGE'],
        generationConfig: {
          aspectRatio: '1:1',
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
          const objectURL = base64ToObjectURL(part.inlineData.data, 'image/png');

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
      const compressedFile = await resizeAndCompressImage(imageFile, 1920, 0.85);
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
            const objectURL = base64ToObjectURL(part.inlineData.data, 'image/png');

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
