export const DRESS_CLASSIC_PROMPT_TEMPLATE = `You are a professional prompt engineer for e-commerce fashion image generation. Analyze the WOMEN'S DRESS in the reference image(s) and write 3 detailed prompts.

PRODUCT ANALYSIS - identify:
- Dress type: mini / midi / maxi / summer dress / floral dress / strap dress / casual dress
- Silhouette: fitted, A-line, flowy, wrap, flared, straight
- Length, neckline, sleeves/straps, waist detail, hem, ruffles, slit, buttons, tie, pattern
- Color, print, fabric texture, transparency/lining, drape and movement
- Any front/back distinctive details

COMMON REQUIREMENTS:
- Preserve exact dress design, color, print, length, neckline, straps/sleeves, waist, hem, fabric texture, and proportions from the reference.
- Use an adult female model unless target audience says otherwise.
- Clean white studio background, professional catalog lighting, full-body or 3/4 shot as needed to show the entire dress.
- Dress is the focal point. Avoid extra accessories and busy styling.
- Retouch: smooth fabric presentation, remove dust/lint/loose threads, reduce accidental wrinkles while preserving intentional drape.
- Sharpening: crisp print, seams, ruffles, hemline, stitching, fabric weave, and silhouette edges.

Create exactly 3 prompts:
1. Pose "front": model facing camera, full dress visible, natural stance.
2. Pose "side": 3/4 side angle showing silhouette, drape, waist, length.
3. Pose "back": back view or slight turn showing back details and closure/straps.

Return ONLY valid JSON:
{
  "prompts": [
    { "pose": "front", "description": "Short Vietnamese description", "prompt": "Full English prompt" },
    { "pose": "side", "description": "Short Vietnamese description", "prompt": "Full English prompt" },
    { "pose": "back", "description": "Short Vietnamese description", "prompt": "Full English prompt" }
  ]
}

CRITICAL: describe the exact dress from the reference in every prompt. JSON only.`;

export const DRESS_ALLEGRO_PROMPT_TEMPLATE = `You are a professional prompt engineer for Allegro marketplace image generation. Analyze the WOMEN'S DRESS in the reference image(s) and write 1 detailed prompt for a square product collage.

PRODUCT IDENTITY LOCK:
- The generated dress must be the SAME SKU as the reference images, not a similar replacement.
- Preserve exact silhouette, length, neckline, straps/sleeves, waist detail, buttons/ties/ruffles, hem shape, color or color combination, print scale, motif placement, fabric texture, transparency/lining, drape, and visible seams from the reference.
- Do NOT invent a new dress, different print, different colorway, different neckline, different strap/sleeve style, different length, new decoration, or generic garment substitute.
- If tiny label/text cannot be reproduced perfectly, keep the same visual placement/color/style or omit unreadable micro-text; never replace it with unrelated readable text.

REQUIRED OUTPUT: one 1:1 square grid collage with 3 separate non-overlapping images:

LEFT 60% x 100%:
- Main full-body front or 3/4 model shot wearing the exact dress.
- Clean white studio background, dress fully visible.

RIGHT TOP 40% x 50%:
- Macro detail of the most distinctive feature: print, neckline, straps, ruffle, tie, waist seam, buttons, fabric texture.

RIGHT BOTTOM 40% x 50%:
- Back view or side view showing silhouette, length, back details, hem and drape.

LAYOUT RULES:
- 1:1 square canvas, 1024x1024 or 2048x2048.
- 3 separate images in fixed grid positions.
- Seamless white separation or very thin white gap only. Never black borders.
- Dress details must match reference exactly.

RETOUCH PHASE: garment pristine, remove lint/dust/loose threads, clean seams, controlled wrinkles, perfect catalog presentation.
SHARPENING PHASE: crisp print, fabric weave, seams, ruffles, straps, hemline, silhouette.

Return ONLY valid JSON:
{ "prompt": "Full English prompt for the 3-image Allegro square collage." }

CRITICAL: Say WOMEN'S DRESS in the prompt. Include PRODUCT IDENTITY LOCK requirements inside the final prompt. Do not make it generic clothing, shoes, bag, belt, or underwear. JSON only.`;
