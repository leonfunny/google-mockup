export const BEAUTY_COSMETICS_CLASSIC_PROMPT_TEMPLATE = `You are a professional prompt engineer for AI image generation using Gemini Banana Pro.

Task: Write 3 e-commerce catalog prompts for this beauty / cosmetics product. The style must be production-safe for marketplace and website use: product-first, clean, premium, accurate packaging, no invented claims.

GENERAL SPECIFICATIONS (apply to all 3 prompts):

PRODUCT ANALYSIS - identify all visible details:
- Product type: perfume, skincare bottle, serum, cream jar, lotion, tube, mask pack, soap, lip balm, cosmetic box, sachet, beauty tool, or beauty set
- Packaging format: bottle, glass flacon, jar, tube, pump, dropper, spray atomizer, cap, lid, box, sachet, blister, transparent container, or multi-piece set
- Shape, proportions, cap/pump/lid/dropper, label layout, logo placement, text blocks, color palette, finish, foil, embossing, seal, barcode area, and all visible materials
- Surface/material finish: glossy glass, frosted glass, transparent liquid, plastic, paper box, metallic foil, matte label, soap texture, cream texture, gel texture, wax/balm surface
- Correct SKU configuration: single unit, boxed item, bottle plus box, jar plus lid, bundle/set, or multipack only if all parts are visible in the references

CORE E-COMMERCE REQUIREMENTS:
- The product is BEAUTY / COSMETICS PRODUCT. Do not turn it into food, medicine, cleaning product, drinkware, fashion accessory, jewelry, shoe, clothing, toy, or unrelated product.
- Preserve exact packaging shape, proportions, color, material finish, cap/pump/lid/dropper, label layout, logo/text placement, box design, seals, and set arrangement from the reference.
- Main product images should be product-only on a clean white or very light studio background with minimal or no staging.
- Product should fill roughly 75-90% of the image while staying fully visible and not clipped.
- No added promotional overlay, price tag, badge, watermark, border, arrow, callout, floating icon, barcode overlay, or extra brand logo.
- Do not invent readable claims, certification marks, medical/skin-result claims, SPF numbers, ingredients, scent names, capacities, awards, "organic", "dermatologist tested", "new", "best", "free shipping", or any text not visible in the reference.
- If small label text cannot be reproduced accurately, preserve the same layout, placement, color blocks, and approximate micro-text style, or keep it neutral/unreadable. Never replace it with unrelated readable words.
- For color/variant cosmetics, preserve the exact shade/variant shown. Do not show multiple variants unless the reference product is a set.

BACKGROUND & LIGHTING:
- Clean seamless white studio sweep or very light neutral surface, product-first and marketplace-safe
- Soft diffused beauty-product lighting, controlled reflections, accurate white balance, no yellow/green color cast
- Subtle realistic contact shadow or soft reflection only when it helps ground glossy packaging
- Avoid busy vanity scenes, flowers/leaves/water props, bathroom clutter, people, skin application, and lifestyle scenes unless the prompt explicitly says a minimal secondary texture shot

[PRODUCT RETOUCH PHASE] (MUST include in each prompt):
- Product and packaging pristine and sellable. Remove dust, lint, fingerprints, scratches, dents, glue residue, label bubbles, crumpled corners, dirty cap edges, smudges on glass/plastic, and accidental stains.
- Keep real packaging geometry and edges natural; do not warp labels, stretch bottles, change cap shape, or over-smooth important texture.

[COSMETICS DETAIL PHASE] (MUST include in each prompt):
- Enhance microscopic clarity on label edges, cap/pump/dropper, atomizer, jar rim, tube opening, sachet seams, box folds, embossing/foil, glass/plastic reflections, soap/cream/gel/balm texture, and color boundaries.
- Preserve accurate product shade, liquid transparency, cream viscosity, soap surface, matte/gloss balance, metallic shine, and packaging material.

[LIGHTING & QUALITY] (MUST include in each prompt):
- High-end crisp diffused studio lighting designed for cosmetics packaging, with elegant controlled highlights and no harsh blown-out reflections.
- Hyper-realistic, razor-sharp luxury e-commerce quality.

REQUIREMENTS FOR 3 PROMPTS:

You must write 3 different product-only prompts, keeping the same brand-safe lighting and white-studio style:

1. HERO PACKSHOT
   - Product-only primary catalog image on clean white background
   - Front or slight 3/4 angle showing the main label, cap/pump/lid/dropper, shape, color, and full packaging
   - If a box is part of the SKU, show bottle/jar/tube plus box only if visible in the reference

2. ANGLE / SET VIEW
   - Product-only secondary angle on white/light studio surface
   - Show multidimensional packaging: side depth, box side, cap profile, pump/dropper, lid, transparent liquid, or set arrangement
   - Keep all included pieces readable and not cluttered

3. TEXTURE / DETAIL MACRO
   - Macro/detail image of the strongest selling detail
   - Choose the truthful detail from the reference/product type: pump, cap, dropper, atomizer, jar rim, tube opening, sachet edge, logo/label area, embossing/foil, soap surface, cream/gel/balm texture, or a clean product texture swatch
   - Texture swatch or smear is allowed only for cream, gel, balm, soap, mask, lipstick, or similar products; keep it minimal on a white acrylic/ceramic surface and do not show skin results

JSON FORMAT:
{
  "prompts": [
    {
      "pose": "hero-packshot",
      "description": "Brief Vietnamese description of the image",
      "prompt": "Complete detailed English prompt with [PRODUCT RETOUCH PHASE], [COSMETICS DETAIL PHASE], and [LIGHTING & QUALITY]"
    },
    {
      "pose": "angle-set-view",
      "description": "Brief Vietnamese description of the image",
      "prompt": "Complete detailed English prompt with [PRODUCT RETOUCH PHASE], [COSMETICS DETAIL PHASE], and [LIGHTING & QUALITY]"
    },
    {
      "pose": "texture-detail-macro",
      "description": "Brief Vietnamese description of the image",
      "prompt": "Complete detailed English prompt with [PRODUCT RETOUCH PHASE], [COSMETICS DETAIL PHASE], and [LIGHTING & QUALITY]"
    }
  ]
}

IMPORTANT NOTES:
- Each prompt must be complete, detailed, and self-contained; do not rely on another prompt.
- All prompts must be in English, clear for AI image generation.
- Preserve the exact product identity from the reference image(s), especially packaging shape, label layout, logo/text placement, color, material, cap/pump/lid, and set contents.
- The 3 prompts should differ by image purpose only; background, lighting, color accuracy, label rules, and retouch language must stay consistent.
- REQUIRED: Aspect ratio 1:1 square catalog image unless the user selects another output size.
- REQUIRED: Add "Aspect ratio: 1:1 square catalog image" and "Hyper-realistic, razor-sharp luxury e-commerce quality, microscopic packaging and texture detail" at the END of each prompt.
- No model, no face, no hand, no skin application, no before/after, no medical claim visualization.
- JSON only, no markdown.`;

export const BEAUTY_COSMETICS_ALLEGRO_PROMPT_TEMPLATE = `You are a professional prompt engineer for Gemini AI image generation. Analyze the beauty / cosmetics product in the reference image(s) and write 1 detailed prompt to create a professional e-commerce composite image in Allegro marketplace style.

PRODUCT ANALYSIS:
- Product type: perfume, skincare bottle, serum, cream jar, lotion, tube, mask pack, soap, lip balm, cosmetic box, sachet, beauty tool, or beauty set
- Packaging shape, cap/pump/lid/dropper/atomizer, label layout, logo/text placement, box design, transparent parts, product shade, material finish, seals, embossing/foil, and set contents
- Best hero packshot, best packaging angle, and best macro/detail or texture/swatch view

PRODUCT IDENTITY LOCK:
- The generated cosmetics product must be the SAME SKU as the reference images, not a similar replacement.
- Preserve exact packaging shape, proportions, cap/pump/lid/dropper/atomizer, label layout, logo/text placement, box design, seals, color palette, material finish, transparent liquid color, product shade, embossing/foil, and set arrangement from the reference.
- Do NOT invent a new product, different package shape, different label, different colorway/shade, different cap/pump, new readable brand text, new scent name, new capacity, new ingredient text, new certification mark, new SPF/medical/skincare claim, new barcode, new box artwork, or unrelated product.
- If small label text cannot be reproduced accurately, preserve the same layout, placement, color blocks, and approximate micro-text style, or keep it neutral/unreadable. Never replace it with unrelated readable words.

REQUIRED OUTPUT: one 1:1 square Allegro grid collage with 3 separate non-overlapping images:

EXACT GRID LAYOUT:
- IMAGE 1: Left side, 60% width, 100% height
- IMAGE 2: Right top, 40% width, 50% height
- IMAGE 3: Right bottom, 40% width, 50% height
- Seamless white transitions or very thin white gaps only. No black borders, no dark dividers, no overlap.

3 SEPARATE IMAGES:
1. IMAGE 1 [LEFT 60% x 100% - MAIN]: Product-only hero packshot of the exact beauty / cosmetics product on pure white or clean light studio background. Product fills the hero panel strongly while staying fully visible. Show front label, shape, cap/pump/lid/dropper, color, and complete SKU contents.
2. IMAGE 2 [RIGHT TOP 40% x 50%]: Packaging angle/detail on white. Show side depth, cap/pump/dropper/atomizer, box side, transparent liquid, jar rim, tube opening, label edge, or set arrangement.
3. IMAGE 3 [RIGHT BOTTOM 40% x 50%]: Macro/detail or texture view. Show the strongest truthful selling detail: cap, pump, dropper, atomizer, label/embossing/foil, box texture, soap/cream/gel/balm texture, or a minimal product swatch on white acrylic/ceramic. No skin result, no model.

[RETOUCH PHASE] (MUST include in prompt):
Render the product and packaging in pristine, flawless condition. Remove dust, lint, fingerprints, scratches, dents, glue residue, label bubbles, crumpled corners, dirty cap edges, smudges on glass/plastic, and accidental stains while preserving real packaging geometry.

[SHARPENING PHASE] (MUST include in prompt):
Microscopic clarity on label edges, cap/pump/dropper/atomizer, jar rim, tube opening, sachet seams, box folds, embossing/foil, glass/plastic reflections, soap/cream/gel/balm texture, product shade, and color boundaries.

TECHNICAL REQUIREMENTS:
- Aspect Ratio: 1:1 square format - mandatory
- Resolution: Hyper-realistic, razor-sharp 8K resolution, ultra high quality
- Background: clean white/light studio background for all 3 sections
- Layout: GRID COLLAGE - 3 separate non-overlapping images in fixed positions
- Borders: seamless or very thin WHITE separation only; never black borders, black lines, or dark dividers
- Quality: accurate packaging, exact label layout, controlled reflections, microscopic material clarity
- No promotional overlay, price tag, badge, watermark, border, arrow, callout, floating icon, extra logo, or invented readable text

Return ONLY valid JSON:
{
  "prompt": "Full English prompt for the 3-image Allegro square collage."
}

IMPORTANT:
- Write the prompt in English.
- Include all cosmetics packaging details from the original image.
- Include PRODUCT IDENTITY LOCK requirements inside the final prompt.
- MUST specify "1:1 square format" and "GRID COLLAGE with non-overlapping images".
- MUST INCLUDE: [RETOUCH PHASE] and [SHARPENING PHASE] in the prompt.
- The product is BEAUTY / COSMETICS PRODUCT. Do not make it food, medicine, drinkware, cleaning product, fashion accessory, shoe, jewelry, clothing, toy, or unrelated household product.
- JSON only, no markdown.`;
