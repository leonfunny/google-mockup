/**
 * Banner Service - Generate Hero Banners and Social Posts using Gemini 3 Pro Image Preview
 * Supports:
 * - Posts: 16:9 (landscape), 6:19 (story/reel)
 * - Banners: 2:1 (desktop hero), 4:5 (mobile hero)
 */

import { generateContentViaProxy } from './geminiProxyService';

// ===== LANGUAGE SUPPORT =====
export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  // Central Europe - Primary markets
  { code: 'pl', name: 'Polish', nativeName: '🇵🇱 Polski' },
  { code: 'de', name: 'German', nativeName: '🇩🇪 Deutsch' },
  { code: 'cs', name: 'Czech', nativeName: '🇨🇿 Čeština' },
  { code: 'sk', name: 'Slovak', nativeName: '🇸🇰 Slovenčina' },
  { code: 'hu', name: 'Hungarian', nativeName: '🇭🇺 Magyar' },
  { code: 'at', name: 'Austrian German', nativeName: '🇦🇹 Österreichisch' },
  // Eastern Europe
  { code: 'uk', name: 'Ukrainian', nativeName: '🇺🇦 Українська' },
  { code: 'lt', name: 'Lithuanian', nativeName: '🇱🇹 Lietuvių' },
  { code: 'ro', name: 'Romanian', nativeName: '🇷🇴 Română' },
  // Western Europe
  { code: 'fr', name: 'French', nativeName: '🇫🇷 Français' },
  { code: 'nl', name: 'Dutch', nativeName: '🇳🇱 Nederlands' },
  { code: 'it', name: 'Italian', nativeName: '🇮🇹 Italiano' },
  // Nordic
  { code: 'se', name: 'Swedish', nativeName: '🇸🇪 Svenska' },
  // Other
  { code: 'en', name: 'English', nativeName: '🇬🇧 English' },
  { code: 'es', name: 'Spanish', nativeName: '🇪🇸 Español' },
];

export const DEFAULT_LANGUAGE = 'pl'; // Polish as default

// ===== CONTENT TYPES =====
export interface BannerContent {
  headline: string;
  subheadline: string;
  cta: string;
  visualKey: string;
  branding: string;
}

export type OutputType = 'post' | 'banner';
export type VersionName = 'post-landscape' | 'post-story' | 'banner-desktop' | 'banner-wide' | 'banner-mobile' | 'banner-square';

export interface BannerVersion {
  name: VersionName;
  aspectRatio: string;
  label: string;
  type: OutputType;
}

// Posts: For social media
// Supported aspect ratios by Gemini: 1:1, 2:3, 3:2, 3:4, 4:3, 4:5, 5:4, 9:16, 16:9, 21:9
export const POST_VERSIONS: BannerVersion[] = [
  { name: 'post-landscape', aspectRatio: '16:9', label: 'Landscape (16:9)', type: 'post' },
  { name: 'post-story', aspectRatio: '9:16', label: 'Story/Reel (9:16)', type: 'post' },
];

// Banners: For website hero sections
export const BANNER_VERSIONS: BannerVersion[] = [
  { name: 'banner-desktop', aspectRatio: '21:9', label: 'Desktop Ultra-wide (21:9)', type: 'banner' },
  { name: 'banner-wide', aspectRatio: '3:2', label: 'Desktop Wide (3:2)', type: 'banner' },
  { name: 'banner-mobile', aspectRatio: '4:5', label: 'Mobile (4:5)', type: 'banner' },
  { name: 'banner-square', aspectRatio: '1:1', label: 'Kwadrat (1:1)', type: 'banner' },
];

// Combined for convenience
export const ALL_VERSIONS: BannerVersion[] = [...POST_VERSIONS, ...BANNER_VERSIONS];

// Visual style guidance per version - focused on photography/artistic style, NOT wireframe
const LAYOUT_GUIDANCE: Record<string, string> = {
  // Post layouts
  'post-landscape': `Wide cinematic composition. Beautiful fashion photography or lifestyle scene filling the entire frame. Text elegantly overlaid - large bold headline with subtle shadow for readability. Professional advertising quality like Vogue or high-end fashion magazines.`,
  'post-story': `Vertical full-bleed fashion photography. Model or product as hero visual. Bold typography overlaid naturally - headline at top or center, call-to-action at bottom. Instagram-ready aesthetic with editorial fashion magazine quality.`,
  // Banner layouts
  'banner-desktop': `Ultra-wide cinematic fashion photography. Dramatic composition with beautiful model or styled product scene. Text elegantly positioned on left or center with sophisticated typography. Like a luxury fashion brand billboard or Zara/H&M homepage.`,
  'banner-wide': `Professional fashion photography composition. Stunning visual with model or product as focal point. Elegant headline text overlaid with good contrast. Premium e-commerce aesthetic like NET-A-PORTER or ASOS.`,
  'banner-mobile': `Vertical fashion photography optimized for mobile. Eye-catching hero image with model or product. Large readable headline text, clear call-to-action button. Clean, impactful like mobile fashion app splash screens.`,
  'banner-square': `Perfect square fashion photography. Balanced, eye-catching composition. Product or model centered with elegant text overlay. Instagram-feed ready, like luxury brand social posts.`,
};

/**
 * Get language name for prompt
 */
const getLanguageName = (langCode: string): string => {
  const lang = SUPPORTED_LANGUAGES.find(l => l.code === langCode);
  return lang ? lang.name : 'Polish';
};

/**
 * Build the prompt for Gemini to generate a banner/post
 */
export const buildBannerPrompt = (
  content: BannerContent,
  version: string,
  aspectRatio: string,
  outputType: OutputType = 'banner'
): string => {
  const styleGuide = LAYOUT_GUIDANCE[version] || LAYOUT_GUIDANCE['banner-desktop'];

  return `Generate a stunning, photorealistic fashion advertisement image.

VISUAL SCENE:
${content.visualKey || 'Elegant fashion photography with soft lighting, premium aesthetic'}

STYLE REFERENCE:
${styleGuide}

TEXT TO OVERLAY ON THE IMAGE:
Main headline: "${content.headline}"
${content.subheadline ? `Subheadline: "${content.subheadline}"` : ''}
Button text: "${content.cta}"

CRITICAL REQUIREMENTS:
- This must be a REAL photographic image, NOT a website mockup or wireframe
- Generate beautiful fashion photography like luxury brand advertising (Zara, H&M, Massimo Dutti)
- The text should be elegantly integrated into the photo composition
- Use sophisticated typography that complements the visual
- Text must have good contrast and be readable (use shadows, overlays, or contrasting areas)
- DO NOT create browser windows, UI elements, navigation bars, or website layouts
- DO NOT create flat graphic design - create photorealistic imagery
- Render ALL text EXACTLY as provided (do not translate or change)

OUTPUT: A single, beautiful fashion advertisement photo with text overlay. Ready to use as a hero banner for a premium women's fashion e-commerce website.`;
};

/**
 * Convert base64 data to Object URL (blob URL)
 */
const base64ToObjectURL = (base64Data: string, mimeType: string): string => {
  const byteCharacters = atob(base64Data);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  const blob = new Blob([byteArray], { type: mimeType });
  return URL.createObjectURL(blob);
};

/**
 * Generate a single banner image using Gemini
 */
export const generateBannerImage = async (
  prompt: string,
  aspectRatio: string
): Promise<string> => {
  try {
    console.log(`Generating banner with aspect ratio: ${aspectRatio}`);

    const response = await generateContentViaProxy({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        responseModalities: ['IMAGE'],
        imageConfig: {
          imageSize: '4K',
          aspectRatio: aspectRatio,
        },
      },
    });

    // Extract image from response
    const candidates = response.candidates;
    if (candidates?.[0]?.content?.parts) {
      for (const part of candidates[0].content.parts) {
        if (part.inlineData?.data) {
          const mimeType = part.inlineData.mimeType || 'image/png';
          console.log(`Banner generated successfully, mimeType: ${mimeType}`);
          return base64ToObjectURL(part.inlineData.data, mimeType);
        }
      }
    }

    throw new Error('No image returned from AI');
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Banner generation failed:', errorMessage);
    throw error;
  }
};

/**
 * Generate all selected banner/post versions
 */
export const generateBanners = async (
  content: BannerContent,
  versions: BannerVersion[],
  onProgress?: (current: number, total: number, detail: string) => void
): Promise<Record<string, string>> => {
  const results: Record<string, string> = {};

  for (let i = 0; i < versions.length; i++) {
    const version = versions[i];
    const typeLabel = version.type === 'post' ? 'post' : 'banner';
    onProgress?.(i + 1, versions.length, `Generating ${version.label} ${typeLabel}...`);

    try {
      const prompt = buildBannerPrompt(content, version.name, version.aspectRatio, version.type);
      const imageUrl = await generateBannerImage(prompt, version.aspectRatio);
      results[version.name] = imageUrl;
    } catch (error) {
      console.error(`Failed to generate ${version.label} ${typeLabel}:`, error);
      // Continue with other versions even if one fails
    }
  }

  return results;
};

/**
 * Language-specific prompts and examples for auto-generation
 */
const LANGUAGE_PROMPTS: Record<string, { examples: { headline: string; cta: string }; market: string }> = {
  // Central Europe - Primary markets
  pl: {
    examples: { headline: 'Odkryj Nową Kolekcję', cta: 'Kup Teraz' },
    market: 'Polish market (Poland) - women aged 25-45, premium fashion, elegant style',
  },
  de: {
    examples: { headline: 'Entdecke Die Neue Kollektion', cta: 'Jetzt Kaufen' },
    market: 'German market (Germany) - quality-focused, precise messaging, premium fashion',
  },
  cs: {
    examples: { headline: 'Objevte Novou Kolekci', cta: 'Koupit Nyní' },
    market: 'Czech market (Czech Republic) - value-conscious, modern European style',
  },
  sk: {
    examples: { headline: 'Objavte Novú Kolekciu', cta: 'Kúpiť Teraz' },
    market: 'Slovak market (Slovakia) - similar to Czech, Central European taste',
  },
  hu: {
    examples: { headline: 'Fedezd Fel Az Új Kollekciót', cta: 'Vásárolj Most' },
    market: 'Hungarian market (Hungary) - unique style preferences, Central European',
  },
  at: {
    examples: { headline: 'Entdecke Die Neue Kollektion', cta: 'Jetzt Shoppen' },
    market: 'Austrian market (Austria) - German-speaking, elegant, slightly more formal than Germany',
  },
  // Eastern Europe
  uk: {
    examples: { headline: 'Відкрийте Нову Колекцію', cta: 'Купити Зараз' },
    market: 'Ukrainian market (Ukraine) - modern, European-oriented, fashion-forward women',
  },
  lt: {
    examples: { headline: 'Atraskite Naują Kolekciją', cta: 'Pirkti Dabar' },
    market: 'Lithuanian market (Lithuania) - Baltic region, Nordic-influenced style',
  },
  ro: {
    examples: { headline: 'Descoperă Noua Colecție', cta: 'Cumpără Acum' },
    market: 'Romanian market (Romania) - growing fashion market, value and style conscious',
  },
  // Western Europe
  fr: {
    examples: { headline: 'Découvrez La Nouvelle Collection', cta: 'Acheter Maintenant' },
    market: 'French market (France) - sophisticated, chic, luxury-oriented',
  },
  nl: {
    examples: { headline: 'Ontdek De Nieuwe Collectie', cta: 'Nu Kopen' },
    market: 'Dutch market (Netherlands) - practical yet stylish, direct communication',
  },
  it: {
    examples: { headline: 'Scopri La Nuova Collezione', cta: 'Acquista Ora' },
    market: 'Italian market (Italy) - fashion-forward, style is paramount, elegant',
  },
  // Nordic
  se: {
    examples: { headline: 'Upptäck Nya Kollektionen', cta: 'Köp Nu' },
    market: 'Swedish market (Sweden) - minimalist, sustainable fashion focus, clean design',
  },
  // Other
  en: {
    examples: { headline: 'Discover New Collection', cta: 'Shop Now' },
    market: 'English-speaking markets (UK, Ireland) - diverse, trend-aware',
  },
  es: {
    examples: { headline: 'Descubre La Nueva Colección', cta: 'Comprar Ahora' },
    market: 'Spanish market (Spain) - vibrant, expressive, fashion-conscious',
  },
};

/**
 * Auto-generate banner content using Gemini 3 Pro with high thinking
 * Takes user's simple idea and generates professional banner content
 * Optionally accepts a reference image for style/mood guidance
 */
export const autoGenerateBannerContent = async (
  userIdea: string,
  language: string = DEFAULT_LANGUAGE,
  referenceImageBase64?: string,
  referenceImageMimeType?: string,
  productType?: string // e.g., "botki", "sukienki", "płaszcze"
): Promise<BannerContent> => {
  // Build prompt with or without reference image context
  const hasRefImage = referenceImageBase64 && referenceImageMimeType;
  const hasUserIdea = userIdea.trim().length > 0;
  const hasProductType = productType && productType.trim().length > 0;
  const langName = getLanguageName(language);
  const langPrompt = LANGUAGE_PROMPTS[language] || LANGUAGE_PROMPTS.pl;

  // Product type context
  const productTypeContext = hasProductType
    ? `

=== PRODUCT TYPE ===
The banner is specifically for: "${productType}"
You MUST create content focused on this product category.
- Headline and subheadline must relate to "${productType}"
- Visual Key must feature "${productType}" as the main subject
- All messaging should highlight the benefits and appeal of "${productType}"`
    : '';

  // If no user idea but has reference image - extract idea from image
  const ideaFromImagePrompt = !hasUserIdea && hasRefImage
    ? `

=== EXTRACT IDEA FROM REFERENCE IMAGE ===
The user did NOT provide a text idea. You MUST analyze the reference image to:
1. Identify the main concept, theme, or message of the image
2. Understand what product/service/promotion is being shown
3. Extract any text, slogans, or key messages visible in the image
4. Determine the campaign type (sale, new collection, seasonal, etc.)

Then TRANSFORM this extracted idea to be:
- Suitable for the Polish market (Royal Fashion brand - premium women's fashion e-commerce)
- Modern, elegant, and appealing to Polish women aged 25-45
- Aligned with current fashion trends in Poland
- Using culturally appropriate messaging for Polish consumers
${hasProductType ? `- IMPORTANT: Apply the idea to "${productType}" specifically, not the original product in the image` : ''}

IMPORTANT: The final content must feel native to Polish marketing, not just translated.`
    : '';

  const refImageContext = hasRefImage && hasUserIdea
    ? `

=== REFERENCE IMAGE ===
The user has provided a reference image. Analyze this image to:
- Understand the desired design style
- Capture the dominant color palette
- Identify the mood & tone of the banner
- Reference the layout and element arrangement
- Learn typography style if text is present in the image

IMPORTANT: Visual Key and Branding must be created based on the style of this reference image.`
    : '';

  const userIdeaSection = hasUserIdea
    ? `=== USER'S IDEA ===
${userIdea}`
    : `=== NO TEXT IDEA PROVIDED ===
The user has not provided a text idea. You MUST extract the concept from the reference image and adapt it for the Polish market.`;

  const prompt = `You are a creative director for luxury fashion advertising, specifically for Royal Fashion - a premium women's fashion brand in Poland.

${hasUserIdea ? 'Based on the user\'s idea, create' : 'Analyze the reference image and create'} content for a fashion advertisement photo.

${userIdeaSection}

=== REQUIREMENTS ===
- Generate ALL text content in ${langName} language
- Target audience: ${langPrompt.market}
- Brand: Royal Fashion (premium women's fashion, elegant, modern)
- Style: High-end fashion advertising like Zara, H&M, Massimo Dutti

Return JSON in exactly this format (no markdown code blocks, only pure JSON):
{
  "headline": "Short, powerful, attention-grabbing headline in ${langName} (max 6 words). Example: '${langPrompt.examples.headline}'",
  "subheadline": "Supporting text in ${langName}, can include offer details or social proof (max 12 words)",
  "cta": "Button text in ${langName} (2-3 words like '${langPrompt.examples.cta}')",
  "visualKey": "PHOTOGRAPHIC SCENE DESCRIPTION: Describe a real fashion photo scene - model pose, clothing style, setting/background, lighting mood, color palette. Like describing a Vogue photoshoot. Example: 'Elegant woman in cream wool coat walking through autumn park, golden hour lighting, warm earth tones, soft bokeh background, editorial fashion photography style' (40-60 words, in English)",
  "branding": "Where to place the brand name or logo subtly in the photo (e.g., 'Small white logo bottom-right corner')"
}

=== CRITICAL ===
- visualKey must describe a REAL PHOTOGRAPHIC SCENE, not a graphic design or website layout
- Think like a fashion photographer planning a shoot
- Describe the model, clothing, setting, lighting, mood - NOT UI elements
- headline, subheadline, cta MUST be in ${langName}
- Content must feel native to ${langName.split(' ')[0]} advertising${productTypeContext}${ideaFromImagePrompt}${refImageContext}`;

  try {
    console.log('Auto-generating banner content with Gemini 3 Pro...', hasRefImage ? '(with reference image)' : '');

    // Build parts array - text first, then image if provided
    const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
      { text: prompt }
    ];

    // Add reference image if provided
    if (hasRefImage) {
      parts.push({
        inlineData: {
          mimeType: referenceImageMimeType,
          data: referenceImageBase64,
        }
      });
    }

    const response = await generateContentViaProxy({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: parts
      },
      config: {
        thinkingConfig: {
          thinkingLevel: 'HIGH',
        },
        responseMimeType: 'application/json',
      },
      tools: [
        { googleSearch: {} }
      ],
    });

    // Extract text from response
    const candidates = response.candidates;
    if (candidates?.[0]?.content?.parts) {
      // Try to find valid JSON in any text part (skip thinking blocks)
      let lastParseError: Error | null = null;

      for (const part of candidates[0].content.parts) {
        if (part.text) {
          // Clean the response - remove markdown code blocks if present
          let jsonText = part.text.trim();

          // Remove ```json and ``` if present
          if (jsonText.startsWith('```json')) {
            jsonText = jsonText.slice(7);
          } else if (jsonText.startsWith('```')) {
            jsonText = jsonText.slice(3);
          }
          if (jsonText.endsWith('```')) {
            jsonText = jsonText.slice(0, -3);
          }
          jsonText = jsonText.trim();

          // Skip if doesn't look like JSON (thinking blocks usually don't start with {)
          if (!jsonText.startsWith('{')) {
            console.log('Skipping non-JSON part:', jsonText.substring(0, 100) + '...');
            continue;
          }

          console.log('Trying to parse JSON:', jsonText);

          try {
            const content = JSON.parse(jsonText) as BannerContent;

            // Validate required fields
            if (!content.headline || !content.cta) {
              console.log('Missing required fields, trying next part...');
              continue;
            }

            return {
              headline: content.headline || '',
              subheadline: content.subheadline || '',
              cta: content.cta || '',
              visualKey: content.visualKey || '',
              branding: content.branding || '',
            };
          } catch (parseError) {
            lastParseError = parseError instanceof Error ? parseError : new Error(String(parseError));
            console.log('JSON parse failed for this part, trying next...', parseError);
            // Continue to next part instead of throwing immediately
          }
        }
      }

      // If we get here, no valid JSON was found
      if (lastParseError) {
        console.error('All JSON parse attempts failed. Last error:', lastParseError);
        throw new Error('AI response was not valid JSON');
      }
    }

    throw new Error('No text content returned from AI');
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Auto-generate banner content failed:', errorMessage);
    throw error;
  }
};
