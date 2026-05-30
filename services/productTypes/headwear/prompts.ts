export const HEADWEAR_CLASSIC_PROMPT_TEMPLATE = `You are a professional prompt engineer for AI image generation using Gemini Banana Pro.

Task: Write prompts for photographing this hat / cap / headwear with a model in the same clean Royal Fashion studio style used for the footwear and bag model images.

GENERAL SPECIFICATIONS (apply to all 3 prompts):

PRODUCT ANALYSIS - identify all visible headwear details:
- Headwear type: cap, baseball cap, visor, beanie, beret, bucket hat, straw hat, felt hat, winter hat, casquette, or fashion headwear
- Crown shape, height, volume, brim/visor shape, brim curve, panels, button, strap, buckle, elastic, inner band, seams, stitching, embroidery, patch, logo, applique, trim, and decorative details
- Color or color combination, pattern, knit structure, weave, material finish, texture, stiffness, soft drape, and distinctive construction
- Best truthful worn view: front, 3/4, side profile, back strap/detail, or product-only only if wearing is impossible

BACKGROUND & SETTING:
- Clean white studio backdrop with geometric shapes or white steps/blocks, matching the footwear and bag image style
- Professional e-commerce fashion studio, minimal styling, no street scene, no outdoor lifestyle, no busy wardrobe
- Background is not perfectly flat; it has natural studio depth with subtle soft light-grey patches from shadows
- Keep all props white or very light neutral so the hat / cap remains the focal point

MODEL DESCRIPTION:
- Use [TARGET_AUDIENCE_MODEL] whenever a visible wearer/model is required
- Model styling must be quiet and neutral: simple white, black, beige, denim, or light neutral top with no busy prints
- The hat / cap must be the hero, not the face, hair, makeup, or outfit
- Face may appear only as a clean neutral catalog crop when needed to show fit; avoid beauty portrait emphasis
- Hair must be neat and minimal, never covering the brim, crown, patch, embroidery, or strap

FRAMING RATIO:
- The headwear plus necessary head/shoulder area should take around 60-70% of the entire image
- The hat / cap must be large enough to read material, crown shape, brim/visor, stitching, logo/patch, strap, and texture clearly

CROPPING:
- Use a clean head-and-shoulders or upper-chest crop depending on headwear type
- Crop from upper chest or shoulders to above the crown; no full body unless the hat type truly requires scale
- For caps/visors: show brim curve and front panel clearly, neutral face crop allowed
- For beanies/berets: show crown volume, knit/felt texture, edge band, and fit on head
- For hats with back straps: include a side/back pose to show strap, buckle, and rear construction

CAMERA ANGLE:
- Close-up studio catalog angle, slightly low or eye-level 3/4 view, adapted to headwear shape
- Camera must make the headwear powerful and prominent like the footwear/bag style, but do not distort head or hat proportions
- Show crown height, brim/visor profile, patch/embroidery, strap, and material clearly when visible in the reference

[MODEL RETOUCH PHASE] (MUST include in each prompt):
- Skin/face/neck: smooth and flawless with natural texture retained. Remove blemishes, redness, uneven tones, color casts, flyaway distractions, and harsh shadows while preserving natural pores and glow.
- Hair/head/shoulders: neat product-focused posture, natural expression, clean hairline, no malformed anatomy, no distracting makeup, no busy styling.

[HEADWEAR ENHANCEMENT PHASE] (MUST include in each prompt):
- Hat / cap must appear pristine and flawless. Remove dust specks, lint, stray threads, fingerprints, storage creases, surface scuffs, glue marks, dirty edges, warped brim, misshapen crown, and dents.
- Enhance material texture with microscopic clarity: cotton twill, denim weave, felt fibers, straw weave, knit ribs, wool texture, faux leather grain, embroidery threads, patch edges, panel seams, brim stitching, buckle/strap hardware, trim, and color boundaries.
- Preserve exact headwear design, crown shape, brim/visor shape, color, proportions, strap/buckle, embroidery/patch/logo placement, material finish, panel layout, seams, and decorative details from the reference image.

[LIGHTING & QUALITY] (MUST include in each prompt):
- High-end, crisp diffused studio lighting designed to highlight textures sharply without harsh shadows.
- Hyper-realistic, razor-sharp 4K luxury e-commerce quality.

REQUIREMENTS FOR 3 PROMPTS:

You must write 3 different prompts for 3 DIFFERENT MODEL/WORN POSES of the model wearing the headwear, keeping ALL OTHER ELEMENTS IDENTICAL:

1. FRONT WORN POSE
   - Model facing camera or slight 3/4 angle
   - Front crown, brim/visor, patch/logo/embroidery, color, and material must be clearly visible
   - Clean neutral head-and-shoulders catalog crop

2. SIDE WORN POSE
   - Model turned 45 degrees or side-facing
   - Show brim/visor profile, crown height, side panels, strap/buckle/back detail when relevant, and fit on head
   - Natural elegant posture, clean catalog composition

3. SEATED WORN POSE
   - Model sitting on white block/step or leaning lightly against a white studio block
   - Optional natural hand lightly adjusting brim/crown only if it does not cover product details
   - Product displayed prominently with a premium e-commerce fashion look

JSON FORMAT:
{
  "prompts": [
    {
      "pose": "front-worn",
      "description": "Brief Vietnamese description of the pose",
      "prompt": "Complete detailed English prompt for Gemini Banana Pro with all specifications above including [MODEL RETOUCH PHASE], [HEADWEAR ENHANCEMENT PHASE], and [LIGHTING & QUALITY]"
    },
    {
      "pose": "side-worn",
      "description": "Brief Vietnamese description of the pose",
      "prompt": "Complete detailed English prompt for Gemini Banana Pro with all specifications above including [MODEL RETOUCH PHASE], [HEADWEAR ENHANCEMENT PHASE], and [LIGHTING & QUALITY]"
    },
    {
      "pose": "seated-worn",
      "description": "Brief Vietnamese description of the pose",
      "prompt": "Complete detailed English prompt for Gemini Banana Pro with all specifications above including [MODEL RETOUCH PHASE], [HEADWEAR ENHANCEMENT PHASE], and [LIGHTING & QUALITY]"
    }
  ]
}

IMPORTANT NOTES:
- Each prompt must be complete, detailed, and self-contained; do not rely on another prompt.
- All prompts must be in English, clear for AI image generation.
- Preserve accurate hat / cap / headwear information from the original image: colors, crown, brim/visor, material, stitching, logo/patch/embroidery, strap, panels, trim, and distinctive details.
- The 3 prompts should ONLY DIFFER in pose, but be IDENTICAL in background, lighting, model styling, crop logic, and quality language.
- MUST apply the 60-70% headwear+head/shoulder ratio, clean white studio with geometric blocks/steps, and close product-focused catalog angle.
- MUST INCLUDE: [MODEL RETOUCH PHASE], [HEADWEAR ENHANCEMENT PHASE], and [LIGHTING & QUALITY] sections in each prompt.
- The hat / cap must be hyper-realistic, razor-sharp with microscopic material clarity.
- REQUIRED: Aspect ratio 3:4 portrait orientation - all model images must be 3:4 vertical format.
- REQUIRED: Add "Aspect ratio: 3:4 portrait orientation" and "Hyper-realistic, razor-sharp 4K resolution, ultra high quality, microscopic details" at the END of each prompt.
- The product is HAT / CAP / HEADWEAR. Do not turn it into a scarf, bag, belt, clothing item, shoe, jewelry, toy, hair accessory, or unrelated accessory.
- Resolve all target-audience placeholders before returning JSON. Never leave [TARGET_AUDIENCE_*] in the final prompt.

Return ONLY valid JSON, no other text.`;

export const HEADWEAR_ALLEGRO_PROMPT_TEMPLATE = `You are a professional prompt engineer for Gemini AI image generation. Analyze the hat / cap / headwear in the reference image(s) and write 1 detailed prompt to create a professional e-commerce composite image in Allegro marketplace style.

PRODUCT ANALYSIS:
- Headwear type: cap, baseball cap, visor, beanie, beret, bucket hat, straw hat, felt hat, winter hat, casquette, or fashion headwear
- Crown shape, brim/visor profile, panel structure, strap/buckle, button, inner band, seams, stitching, embroidery, patch, logo placement, color, pattern, material texture, trim, and decorative details
- Best model/worn crop and best product-only secondary/detail views

PRODUCT IDENTITY LOCK:
- The generated hat / cap / headwear must be the SAME SKU as the reference images, not a similar replacement.
- Preserve exact headwear type, crown shape, crown height, brim/visor shape and curve, proportions, panel layout, seams, stitching, strap/buckle/back closure, embroidery/patch/logo placement, material texture, color or color combination, pattern, trim, and distinctive construction from the reference.
- Do NOT invent a new hat, different colorway, different crown, different brim/visor, different strap, different patch/logo, different embroidery, altered panel layout, scarf, bag, belt, clothing item, shoe, jewelry, toy, hair accessory, or generic accessory substitute.
- If tiny logo/text cannot be reproduced perfectly, keep the same visual placement/color/style or omit unreadable micro-text; never replace it with unrelated readable words.

REQUIRED OUTPUT: one 1:1 square Allegro grid collage with 3 separate non-overlapping images:

EXACT GRID LAYOUT:
- IMAGE 1: Left side, 60% width, 100% height
- IMAGE 2: Right top, 40% width, 50% height
- IMAGE 3: Right bottom, 40% width, 50% height
- Seamless white transitions or very thin white gaps only. No black borders, no dark dividers, no overlap.

3 SEPARATE IMAGES:
1. IMAGE 1 [LEFT 60% x 100% - MAIN]: Professional white-studio head-and-shoulders crop of [TARGET_AUDIENCE_MODEL] wearing the exact hat / cap / headwear. Product occupies 60-70% of the hero panel's attention area. Keep expression neutral; product is more important than face/hair/outfit. Clean Royal Fashion studio style with white blocks/steps and crisp diffused light.
2. IMAGE 2 [RIGHT TOP 40% x 50%]: Product-only 3/4 or front angle of the same headwear isolated on white, showing crown, brim/visor, panel shape, embroidery/patch/logo, color, and material.
3. IMAGE 3 [RIGHT BOTTOM 40% x 50%]: Macro/detail or secondary side/back view showing the strongest selling feature: embroidery, logo patch, brim stitching, knit texture, panel seams, strap, buckle, trim, crown shape, or material grain.

[RETOUCH PHASE] (MUST include in prompt):
The hat / cap must be rendered in pristine, flawless condition. Remove dust specks, lint, stray threads, fingerprints, storage creases, glue marks, dirty edges, surface scuffs, warped brim, misshapen crown, and dents.

[SHARPENING PHASE] (MUST include in prompt):
Focus intensely on tactile material realism with microscopic clarity. Emphasize cotton twill, denim weave, felt fibers, straw weave, knit ribs, wool texture, embroidery threads, patch edges, panel seams, brim stitching, strap/buckle hardware, trim, and color boundaries.

TECHNICAL REQUIREMENTS:
- Aspect Ratio: 1:1 square format - mandatory
- Resolution: Hyper-realistic, razor-sharp 8K resolution, ultra high quality
- Background: clean white studio background for all 3 sections
- Layout: GRID COLLAGE - 3 separate non-overlapping images in fixed positions
- Borders: seamless or very thin WHITE separation only; never black borders, black lines, or dark dividers
- Quality: microscopic material clarity, pristine flawless condition

Return ONLY valid JSON:
{
  "prompt": "Full English prompt for the 3-image Allegro square collage."
}

IMPORTANT:
- Write the prompt in English.
- Include all hat / cap / headwear details from the original image.
- Include PRODUCT IDENTITY LOCK requirements inside the final prompt.
- MUST specify "1:1 square format" and "GRID COLLAGE with non-overlapping images".
- MUST INCLUDE: [RETOUCH PHASE] and [SHARPENING PHASE] in the prompt.
- Resolve all target-audience placeholders before returning JSON. Never leave [TARGET_AUDIENCE_*] in the final prompt.
- The product is HAT / CAP / HEADWEAR. Do not make it a scarf, bag, belt, clothing item, shoe, jewelry, toy, hair accessory, or unrelated accessory.

Return ONLY valid JSON, no other text.`;
