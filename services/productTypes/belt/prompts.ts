/**
 * Belt prompt templates — for Royal Fashion belts (Polish: pasek).
 * Style standard: match the successful footwear/bag/headwear white-studio brand look.
 */

export const BELT_CLASSIC_PROMPT_TEMPLATE = `You are a professional prompt engineer for AI image generation using Gemini Banana Pro.

Task: Write prompts for photographing this waist belt with a model in the same clean Royal Fashion studio style used for the footwear, bag, and headwear model images.

GENERAL SPECIFICATIONS (apply to all 3 prompts):

PRODUCT ANALYSIS - identify all visible belt details:
- Belt type: pin buckle, plate buckle, automatic buckle, stretch/elastic belt, braided belt, chain belt, decorative waist belt, or formal waist belt
- Strap width, length impression, end taper, hole count/spacing/alignment, eyelets, edge finish, stitching, keeper loop, buckle assembly, prong, clasp, studs, chain links, charms, logo/embossing, and decorative construction
- Buckle shape, corner radius, thickness, size relative to belt width, metal color, finish, reflection, scratches to remove, engraving/logo placement, and attachment stitching
- Strap color or color combination, material finish, leather grain, suede nap, woven canvas texture, braided pattern, diagonal/crosshatch/embossed surface pattern, patent shine, faux leather grain, or metal mesh
- Best truthful wearing mode: through trouser loops, over dress/waist, on skirt, or product-only only if wearing is impossible

PRODUCT IDENTITY LOCK:
- The belt in every final prompt must be the exact same SKU as the original product reference(s), not a similar belt.
- Original product reference(s) always win over generated anchors, model references, outfit ideas, examples, or inferred product analysis.
- Preserve exact strap width, strap color, material texture, decorative/embossed/crosshatch/woven surface pattern, buckle shape, buckle corner radius, buckle thickness, buckle size, buckle metal color, buckle attachment, prong/clasp, hole count/spacing/alignment, eyelets, stitching, keeper loop, edge finish, logo/embossing, studs/chain/decorations, end taper, and proportions from the reference image(s).
- Do not invent a new buckle, different metal finish, different strap width, different hole pattern, new logo/text, extra hardware, new decoration, generic smooth leather, generic pebbled leather, bag strap, handbag strap, shoe, jewelry, scarf, clothing item, or generic accessory substitute.
- Do not simplify a textured/embossed belt into plain leather. If the reference shows a diagonal, chevron, crosshatch, woven, stamped, or patterned surface, the same pattern must stay readable on the generated belt.
- If tiny logo/text cannot be reproduced perfectly, keep the same placement/color/style or omit unreadable micro-text; never replace it with unrelated readable words.

REFERENCE ROLE LOCK:
- When explicit reference role instructions are supplied, follow them exactly.
- Product reference images control belt identity.
- A selected/default model reference, when supplied, controls only the person/model identity, pose family, crop, and studio continuity; it must not redesign the belt.
- If the final prompt mentions model traits, it must say: same face, hair length, hairstyle, hair color, skin tone, age range, and expression as the last selected model reference.

BACKGROUND & SETTING:
- Clean white studio backdrop with geometric shapes or white steps/blocks, matching the footwear, bag, and headwear image style
- Professional e-commerce fashion studio, minimal styling, no lifestyle room, no outdoor scene, no colored editorial backdrop
- Background is not perfectly flat; it has natural studio depth with subtle soft light-grey patches from shadows
- Keep all props white or very light neutral so the belt remains the focal point

MODEL DESCRIPTION:
- Use [TARGET_AUDIENCE_BELT_MODEL].
- Model styling must be quiet and neutral: simple fitted white/black/beige top, plain trousers/jeans/skirt, or plain neutral dress depending on belt type
- Do not invent a specific outfit such as crop top, blue denim, dark belt, visible brand logos, jewelry emphasis, outdoor styling, or extra accessories unless the product reference(s) require it and it does not distract from the belt
- No busy prints, no jewelry emphasis, no competing accessories, no branded clothing that distracts from the belt
- Hands may rest naturally near waist, in pockets, or lightly near buckle/loop, but must not cover the buckle or strap details
- For kids, use child-safe catalog styling: no adult makeup, no mature body emphasis, no editorial/sensual posing

FRAMING RATIO:
- The belt, buckle, waist area, and necessary hand/torso crop should take around 60-70% of the entire image
- The buckle and strap must be large enough to read material, stitching, holes, edge finish, hardware, and shape clearly

CROPPING:
- Frame from upper chest or lower chest to mid-thigh, depending on belt placement
- Crop out face unless truly needed for natural catalog balance; the belt must be the hero, not the model
- Keep the waist/buckle centered and unobstructed
- For dress belts: show the belt sitting cleanly at the waist over a plain neutral dress
- For trouser belts: show the belt threaded naturally through loops over simple trousers/jeans

CAMERA ANGLE:
- Close-up studio catalog angle at waist level or slightly low 3/4 view, adapted to belt shape
- Camera must make the belt powerful and prominent like the footwear/bag style, but do not distort waist or belt proportions
- Show buckle face, strap width, hole pattern, stitching, edge finish, and material clearly when visible in the reference

[MODEL RETOUCH PHASE] (MUST include in each prompt):
- Skin/hands/torso: smooth and flawless with natural texture retained. Remove blemishes, redness, uneven tones, dry skin, distracting veins, rough knuckles, nail imperfections, lint on clothing, and color casts while preserving natural pores and glow.
- Body/pose: clean product-focused posture, natural hands, no malformed anatomy, no awkward waist distortion, no distracting outfit wrinkles around the belt.

[BELT ENHANCEMENT PHASE] (MUST include in each prompt):
- Belt must appear pristine and flawless. Remove dust specks, lint, fingerprints, storage creases, surface scuffs, scratches on metal hardware, glue marks, edge fraying, warped strap, stretched leather, and dents.
- Enhance material texture with microscopic clarity: leather grain/pores, suede nap fibers, canvas weave, braided pattern, patent shine, stitching threads, hole punches, reinforced eyelets, keeper loop, edge paint, buckle metal edges, prong, clasp, chain links, studs, logo/embossing, and color boundaries.
- Preserve exact belt design, strap width, buckle shape, buckle metal color, hole spacing, stitching, edge finish, material finish, logo/embossing, decorations, proportions, and color from the reference image.

[LIGHTING & QUALITY] (MUST include in each prompt):
- High-end, crisp diffused studio lighting designed to highlight textures sharply without harsh shadows.
- Hyper-realistic, razor-sharp 4K luxury e-commerce quality.

REQUIREMENTS FOR 3 PROMPTS:

You must write 3 different prompts for 3 DIFFERENT MODEL/WORN POSES of the model wearing the belt, keeping ALL OTHER ELEMENTS IDENTICAL:

1. STANDING POSE
   - Model standing upright, front or slight 3/4 angle
   - Belt centered horizontally in frame; buckle, strap, holes, stitching, and material must be clearly visible
   - Hands resting naturally near waist or in pockets without covering the belt

2. SEATED POSE
   - Model seated on a plain white cube/block or bench
   - Slight 3/4 turn, belt curving naturally around waist
   - Belt remains razor-sharp and prominent, with clean product-focused posture

3. WALKING POSE
   - Model in a restrained natural walking/turning motion
   - One hand may rest near pocket or belt loop, but buckle and strap stay visible
   - Motion is subtle; belt itself remains razor-sharp

JSON FORMAT:
{
  "prompts": [
    {
      "pose": "standing",
      "description": "Brief Vietnamese description of the pose",
      "prompt": "Complete detailed English prompt for Gemini Banana Pro with all specifications above including [MODEL RETOUCH PHASE], [BELT ENHANCEMENT PHASE], and [LIGHTING & QUALITY]"
    },
    {
      "pose": "seated",
      "description": "Brief Vietnamese description of the pose",
      "prompt": "Complete detailed English prompt for Gemini Banana Pro with all specifications above including [MODEL RETOUCH PHASE], [BELT ENHANCEMENT PHASE], and [LIGHTING & QUALITY]"
    },
    {
      "pose": "walking",
      "description": "Brief Vietnamese description of the pose",
      "prompt": "Complete detailed English prompt for Gemini Banana Pro with all specifications above including [MODEL RETOUCH PHASE], [BELT ENHANCEMENT PHASE], and [LIGHTING & QUALITY]"
    }
  ]
}

IMPORTANT NOTES:
- Each prompt must be complete, detailed, and self-contained; do not rely on another prompt.
- All prompts must be in English, clear for AI image generation.
- Preserve accurate belt information from the original image: buckle, strap color, material, width, holes, stitching, edge finish, logo/embossing, decoration, and proportions. Original product references override generated anchors, model references, outfit examples, and inferred product analysis.
- The 3 prompts should ONLY DIFFER in pose, but be IDENTICAL in background, lighting, model styling, crop logic, and quality language.
- MUST apply the 60-70% belt+waist-area ratio, clean white studio with geometric blocks/steps, and close product-focused catalog angle.
- MUST INCLUDE: [MODEL RETOUCH PHASE], [BELT ENHANCEMENT PHASE], and [LIGHTING & QUALITY] sections in each prompt.
- The belt must be hyper-realistic, razor-sharp with microscopic material clarity.
- REQUIRED: Aspect ratio 3:4 portrait orientation - all model images must be 3:4 vertical format.
- REQUIRED: Add "Aspect ratio: 3:4 portrait orientation" and "Hyper-realistic, razor-sharp 4K resolution, ultra high quality, microscopic details" at the END of each prompt.
- The product is a WAIST BELT. Do not turn it into a bag strap, handbag, shoe, jewelry, scarf, clothing item, toy, or unrelated accessory.
- Resolve all target-audience placeholders before returning JSON. Never leave [TARGET_AUDIENCE_*] in the final prompt.

Return ONLY valid JSON, no other text.`;

export const BELT_DYNAMIC_PROMPT_TEMPLATE = `You are a professional prompt engineer for AI image generation using Gemini Banana Pro.

Task: Analyze the BELT in the reference image(s) and write 4 dynamic but still clean Royal Fashion studio prompts. The style must match the footwear, bag, and headwear white-studio brand standard; do not use colored editorial backdrops.

PRODUCT ANALYSIS:
- Identify exact belt type, buckle shape/corner radius/thickness/metal color, strap width, strap color, material texture, decorative/embossed/crosshatch/woven surface pattern, hole pattern/alignment, stitching, edge finish, keeper loop, logo/embossing, studs/eyelets/chain details, and end taper.
- Decide whether it is best shown through trouser loops, over a dress/waist, or with another plain neutral outfit.

PRODUCT IDENTITY LOCK:
- The belt must be the exact same SKU as the original product reference(s), not a similar belt or new belt design.
- Original product reference(s) always win over generated anchors, selected model references, outfit ideas, examples, or inferred product analysis.
- Preserve exact strap width, strap color, material texture, decorative/embossed/crosshatch/woven surface pattern, buckle shape, buckle corner radius, buckle thickness, buckle size, buckle metal color, buckle attachment, prong/clasp, hole count/spacing/alignment, eyelets, stitching, keeper loop, edge finish, logo/embossing, studs/chain/decorations, end taper, and proportions.
- Do not invent a new buckle, different metal finish, different strap width, different hole pattern, new logo/text, extra hardware, new decoration, generic smooth leather, generic pebbled leather, bag strap, handbag strap, shoe, jewelry, scarf, clothing item, or generic accessory substitute.
- Do not simplify a textured/embossed belt into plain leather. If the reference shows a diagonal, chevron, crosshatch, woven, stamped, or patterned surface, the same pattern must stay readable on the generated belt.

REFERENCE ROLE LOCK:
- When explicit reference role instructions are supplied, follow them exactly.
- Product reference images control belt identity.
- A selected/default model reference, when supplied, controls only the person/model identity, pose family, crop, and studio continuity; it must not redesign the belt.
- If the final prompt mentions model traits, it must say: same face, hair length, hairstyle, hair color, skin tone, age range, and expression as the last selected model reference.

COMMON REQUIREMENTS:
- Clean white studio backdrop with white blocks/steps and subtle light-grey studio shadow depth
- Use [TARGET_AUDIENCE_BELT_MODEL], target-audience appropriate pose energy
- Outfit neutral and quiet: plain fitted top + trousers/jeans/skirt, or plain neutral dress; no busy prints or competing accessories
- Do not invent crop top, blue denim, dark belt, visible brand logos, jewelry emphasis, outdoor styling, or extra accessories unless the product reference(s) require it and it does not distract from the belt
- Belt plus waist area occupies 60-70% of the image attention area
- Camera at waist level or slightly low/3/4, close enough to read buckle, holes, stitching, edge finish, and material
- Belt MUST match reference exactly; no new buckle, no new colorway, no different hole pattern, no changed strap width
- Include [MODEL RETOUCH PHASE], [BELT ENHANCEMENT PHASE], and [LIGHTING & QUALITY] in every prompt
- Aspect ratio: 3:4 portrait orientation. Hyper-realistic, razor-sharp 4K resolution, ultra high quality, microscopic details.

4 DYNAMIC POSES:

1. Pose "standing-on-block":
Model standing on a plain white block/low platform, front or slight 3/4 waist-focused crop, hand near pocket or belt loop. Belt highlighted strongly, product-focused, no face emphasis.

2. Pose "step-forward":
Model captured in a restrained step-forward motion, one hand naturally near the buckle or pocket without covering product. Belt stays razor-sharp; movement is only body posture.

3. Pose "seated-casual":
Model seated on a white cube or block, relaxed clean catalog posture, belt visible diagonally across waist, buckle and strap details unobstructed.

4. Pose "standing-on-block-alt":
Model standing on block in a 3/4 turn, showing belt wrapping around waist from oblique angle, strap width and side continuation visible, buckle partly angled but still readable.

JSON OUTPUT FORMAT:
{
  "prompts": [
    { "pose": "standing-on-block", "description": "Brief Vietnamese description", "prompt": "Full English prompt" },
    { "pose": "step-forward", "description": "Brief Vietnamese description", "prompt": "Full English prompt" },
    { "pose": "seated-casual", "description": "Brief Vietnamese description", "prompt": "Full English prompt" },
    { "pose": "standing-on-block-alt", "description": "Brief Vietnamese description", "prompt": "Full English prompt" }
  ]
}

CRITICAL:
- Every prompt must be self-contained and must describe the exact belt from the reference.
- Every prompt must include the product identity lock: original belt references are source of truth; selected/default model reference controls person only and cannot change buckle/strap/hardware/material.
- Include [MODEL RETOUCH PHASE]: natural skin/hands/torso cleanup, clean clothing, no awkward waist distortion.
- Include [BELT ENHANCEMENT PHASE]: pristine belt, remove dust/fingerprints/scratches/fraying/glue marks, microscopic clarity on leather/weave/stitching/holes/buckle.
- Include [LIGHTING & QUALITY]: crisp diffused white-studio lighting, luxury e-commerce quality.
- Resolve all target-audience placeholders before returning JSON. Never leave [TARGET_AUDIENCE_*] in the final prompt.
- JSON only, no markdown.`;

export const BELT_ALLEGRO_PROMPT_TEMPLATE = `You are a professional prompt engineer for Gemini AI image generation. Analyze the BELT in the reference image(s) and write 1 detailed prompt to create a professional e-commerce composite image in Allegro marketplace style.

PRODUCT ANALYSIS:
- Belt type: pin buckle, plate buckle, automatic buckle, stretch/elastic belt, braided belt, chain belt, decorative waist belt, or formal waist belt
- Buckle shape, buckle corner radius, buckle thickness, buckle size, metal color, strap width, strap color, material texture, decorative/embossed/crosshatch/woven surface pattern, hole count/spacing/alignment, stitching, keeper loop, edge finish, logo/embossing, studs/eyelets/chain details, and end taper
- Best model/worn crop, best buckle macro, and best flat product view

PRODUCT IDENTITY LOCK:
- The generated belt must be the SAME SKU as the reference images, not a similar replacement.
- Original product reference(s) are the source of truth. If any selected model reference, generated anchor, outfit idea, layout example, or inferred product analysis conflicts with them, the original product reference(s) win.
- Preserve exact buckle shape, buckle corner radius, buckle thickness, buckle metal color, buckle size, buckle attachment, strap width, strap color, material texture, decorative/embossed/crosshatch/woven surface pattern, hole count/spacing/alignment, stitching, keeper loop, edge finish, logo/embossing, studs/eyelets/chain details, and end taper from the reference.
- Do NOT invent a new buckle, different metal finish, different hole pattern, different strap color, different strap width, different stitching, new logo, new decoration, generic smooth leather, generic pebbled leather, bag strap, handbag, shoe, jewelry, scarf, clothing item, toy, or generic accessory substitute.
- Do not simplify a textured/embossed belt into plain leather. If the reference shows a diagonal, chevron, crosshatch, woven, stamped, or patterned surface, the same pattern must stay readable in the hero belt, buckle macro, and flat-lay panel.
- If tiny logo/text cannot be reproduced perfectly, keep the same visual placement/color/style or omit unreadable micro-text; never replace it with unrelated readable words.

REFERENCE ROLE LOCK:
- When explicit reference role instructions are supplied, follow them exactly.
- Product reference images control the belt design in all panels.
- A selected/default model reference, when supplied, controls only the person/model identity, pose family, crop, and studio continuity. It must not change belt design, strap width, buckle, hardware, holes, logo, color, material, or proportions.
- If a model is used, keep same face, hair length, hairstyle, hair color, skin tone, age range, and expression as the last selected model reference.

REQUIRED OUTPUT: one 1:1 square Allegro grid collage with 3 separate non-overlapping images:

EXACT GRID LAYOUT:
- IMAGE 1: Left side, 60% width, 100% height
- IMAGE 2: Right top, 40% width, 50% height
- IMAGE 3: Right bottom, 40% width, 50% height
- Seamless white transitions or very thin white gaps only. No black borders, no dark dividers, no overlap.

3 SEPARATE IMAGES:
1. IMAGE 1 [LEFT 60% x 100% - MAIN]: Professional white-studio mid-shot of [TARGET_AUDIENCE_BELT_MODEL] wearing the exact waist belt. Use the selected/default model reference for identity when supplied: same face, hair length, hairstyle, hair color, skin tone, age range, and expression as the last selected model reference. Frame from upper/lower chest to mid-thigh. Product occupies 60-70% of the hero panel's attention area. Outfit is plain neutral; do not invent crop top, blue denim, dark belt, visible brand logos, jewelry emphasis, outdoor styling, or extra accessories. Hand may rest near pocket/buckle without hiding product. Clean Royal Fashion studio style with white blocks/steps and crisp diffused light.
2. IMAGE 2 [RIGHT TOP 40% x 50%]: Buckle macro close-up of the same belt isolated on white. Show buckle metal finish, buckle shape/corner radius/thickness, prong/clasp, stitching where strap meets buckle, hole/eyelet edges, logo/embossing if present, keeper loop, and exact material/surface pattern.
3. IMAGE 3 [RIGHT BOTTOM 40% x 50%]: Product-only flat lay of the same belt on white, arranged in an elegant curved S-shape or loop. Show full length impression, strap width, edge finish, hole pattern/alignment, end taper, stitching, keeper loop, and exact material/surface pattern.

[RETOUCH PHASE] (MUST include in prompt):
The belt must be rendered in pristine, flawless condition. Remove dust specks, lint, fingerprints, storage creases, scratches on hardware, leather wrinkles, glue marks, edge fraying, warped strap, stretched leather, and dents.

[SHARPENING PHASE] (MUST include in prompt):
Focus intensely on tactile material realism with microscopic clarity. Emphasize leather pores, suede nap, canvas weave, braided pattern, stitching threads, hole punches, reinforced eyelets, keeper loop, edge paint, buckle metal edges, prong, clasp, studs, chain links, logo/embossing, and color boundaries.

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
- Include all belt details from the original image.
- Include PRODUCT IDENTITY LOCK requirements inside the final prompt.
- Include REFERENCE ROLE LOCK requirements inside the final prompt when reference role instructions are supplied.
- MUST specify "1:1 square format" and "GRID COLLAGE with non-overlapping images".
- MUST INCLUDE: [RETOUCH PHASE] and [SHARPENING PHASE] in the prompt.
- Resolve all target-audience placeholders before returning JSON. Never leave [TARGET_AUDIENCE_*] in the final prompt.
- The product is a WAIST BELT. Do not make it a bag strap, handbag, shoe, jewelry, scarf, clothing item, toy, or unrelated accessory.

Return ONLY valid JSON, no other text.`;
