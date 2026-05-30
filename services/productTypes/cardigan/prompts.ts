export const CARDIGAN_CLASSIC_PROMPT_TEMPLATE = `You are a professional prompt engineer for e-commerce fashion image generation. Analyze the WOMEN'S CARDIGAN / COVER-UP in the reference image(s) and write 3 detailed prompts.

PRODUCT ANALYSIS - identify:
- Garment type: cardigan, tie-front cardigan, cover-up, open-front knit, sweater layer, narzutka
- Front closure: tie, buttons, open front, belt, loops, decorative rings
- Sleeve length, neckline, hem length, fit, drape, knit/fabric texture
- Color, pattern, decorative details, cuffs, trim, pockets, rings, ties
- How it should layer over a simple neutral base outfit

COMMON REQUIREMENTS:
- Preserve exact cardigan design, color, tie/closure, rings/buttons, sleeves, hem, drape, fabric texture, and proportions from the reference.
- Use an adult female model unless target audience says otherwise.
- Model wears a simple neutral base outfit underneath so the cardigan is the focal point.
- Clean white studio background, professional catalog lighting, full-body or 3/4 shot as needed.
- Retouch: remove lint, loose threads, dust, accidental wrinkles, uneven fabric pulls.
- Sharpening: crisp knit/fabric texture, tie/closure detail, rings/buttons, seams, cuffs, hem, sleeve edges.

Create exactly 3 prompts:
1. Pose "front-open": front view showing closure/tie/open front and full cardigan shape.
2. Pose "side-layer": 3/4 side angle showing drape, sleeve, layering over base outfit.
3. Pose "back-detail": back view or over-shoulder turn showing back length, hem and shoulder fit.

Return ONLY valid JSON:
{
  "prompts": [
    { "pose": "front-open", "description": "Short Vietnamese description", "prompt": "Full English prompt" },
    { "pose": "side-layer", "description": "Short Vietnamese description", "prompt": "Full English prompt" },
    { "pose": "back-detail", "description": "Short Vietnamese description", "prompt": "Full English prompt" }
  ]
}

CRITICAL: describe the exact cardigan/cover-up from the reference in every prompt. JSON only.`;

export const CARDIGAN_ALLEGRO_PROMPT_TEMPLATE = `You are a professional prompt engineer for Allegro marketplace image generation. Analyze the WOMEN'S CARDIGAN / COVER-UP in the reference image(s) and write 1 detailed prompt for a square product collage.

PRODUCT IDENTITY LOCK:
- The generated cardigan / cover-up must be the SAME SKU as the reference images, not a similar replacement.
- Preserve exact cut, open-front/tie/button/ring closure, sleeve length, neckline, hem length, drape, knit/fabric texture, color or color combination, pattern, trim, pockets, cuffs, seams, and proportions from the reference.
- Do NOT invent a new cardigan, different closure, different colorway, different rings/buttons, different sleeve shape, different length, new trim, or generic clothing substitute.
- If tiny label/text cannot be reproduced perfectly, keep the same visual placement/color/style or omit unreadable micro-text; never replace it with unrelated readable text.

REQUIRED OUTPUT: one 1:1 square grid collage with 3 separate non-overlapping images:

LEFT 60% x 100%:
- Main model shot wearing the exact cardigan over a plain neutral base outfit.
- Front or slight 3/4 view showing closure/tie/open-front construction and overall shape.
- Clean white studio background.

RIGHT TOP 40% x 50%:
- Macro detail of the most distinctive feature: tie closure, colorful rings, buttons, knit/fabric texture, cuff, trim, pocket, or seam.

RIGHT BOTTOM 40% x 50%:
- Back or side view showing drape, sleeve shape, hem length, and fit.

LAYOUT RULES:
- 1:1 square canvas, 1024x1024 or 2048x2048.
- 3 separate images in fixed grid positions.
- Seamless white separation or very thin white gap only. Never black borders.
- Cardigan details must match reference exactly.

RETOUCH PHASE: garment pristine, remove lint/dust/loose threads, clean seams, controlled fabric drape, perfect catalog presentation.
SHARPENING PHASE: crisp knit/fabric texture, closure/tie/ring detail, cuffs, hemline, seams, trim.

Return ONLY valid JSON:
{ "prompt": "Full English prompt for the 3-image Allegro square collage." }

CRITICAL: Say WOMEN'S CARDIGAN / COVER-UP in the prompt. Include PRODUCT IDENTITY LOCK requirements inside the final prompt. Do not make it a dress, generic clothing, shoes, bag, belt, or underwear. JSON only.`;
