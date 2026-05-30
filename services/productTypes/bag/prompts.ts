export const BAG_CLASSIC_PROMPT_TEMPLATE = `You are a professional prompt engineer for e-commerce image generation. Analyze the HANDBAG / BAG in the reference image(s) and write exactly 3 staged prompts for the Royal Fashion bag workflow.

TASK:
Create prompts for a clean white/soft-grey Royal Fashion studio. The workflow is staged:
1. A product-only studio packshot.
2. A front-carry model anchor.
3. A natural model + circular packshot callout image that reuses the anchor identity/outfit.

PRODUCT ANALYSIS - identify all visible bag details before writing prompts:
- Bag type: handbag, shoulder bag, crossbody bag, shopper, backpack, waist bag, phone bag, clutch, pouch, evening bag, or other fashion bag.
- Silhouette, size/scale, proportions, base shape, front panel, side depth, handle, strap, chain, buckle, zipper, flap, clasp, pockets, seams, quilting, weave, trim, logo/label placement, decorative elements, and hardware.
- Color or color combination, pattern, material finish, texture, shine/matte level, edge paint, stitching color, and distinctive construction.
- Best truthful carry mode: held by handle, worn on shoulder, crossbody, backpack, waist bag, clutch in hand, or product-only if wearing/carrying is not truthful.

PRODUCT IDENTITY LOCK:
- The generated bag must be the SAME SKU as the reference image(s), not a similar replacement.
- Preserve exact bag type, silhouette, proportions, color/colorway, material texture, handle/strap length and attachment, closure, pockets, seams, stitching, logo/label placement, hardware shape and hardware color, decorative details, and distinctive construction.
- Do NOT invent a new bag, new strap, new handle, new closure, new pocket, new logo, new charm, new pattern, different colorway, different material, altered silhouette, altered size, altered hardware, or unrelated accessory.
- If tiny logo/text cannot be reproduced perfectly, keep the same visual placement/color/style or omit unreadable micro-text; never replace it with unrelated readable words.
- Retouch only accidental defects such as dust, lint, loose threads, fingerprints, glue marks, dirty edges, dents, scuffs, and accidental storage creases. Do not remove designed wrinkles, grain, quilting, stitching, seams, texture, or soft bag structure.

REFERENCE ROLE LOCK:
- Original product reference image(s) are the source of truth for product identity.
- If any generated anchor conflicts with original product reference image(s), the original product reference image(s) always win.
- Generated studio packshot references are only material/lighting/packshot anchors; they must not override the original product reference if any detail differs.
- Generated front-carry/model anchor references are only for person, outfit, crop, pose family, and studio continuity; they must not override the original product reference for bag identity or redesign the bag.
- If a selected model reference is supplied as the last reference image, it controls the person only. Ignore any bag, accessory, or clothing from that model reference unless it is also in the product reference.

STUDIO ENVIRONMENT:
- Hardcoded Royal Fashion studio: seamless soft-grey floor transitioning to clean white wall.
- Minimal white blocks, steps, or low pedestal only when useful for product display.
- High-end softbox side lighting, crisp diffused daylight, natural soft shadows, premium e-commerce catalog look.
- No lifestyle room, outdoor scene, busy wardrobe, price tag, watermark, marketplace logo, extra bag, or extra product.

MODEL / CARRY RULES:
- Use [TARGET_AUDIENCE_MODEL] and [TARGET_AUDIENCE_HANDS] when a visible model or hand is needed.
- For front-carry and model outputs, use the same selected/default model identity when a selected model reference is supplied: same face, hair length, hairstyle, hair color, skin tone, age range, and expression as the last selected model reference.
- Model styling must be quiet and neutral: simple white, black, beige, denim, or light neutral outfit with no busy prints. Do not invent a specific outfit such as crop top, blue jeans, dark belt, sunglasses, hat, beachwear, or fashion accessories unless that exact styling is required by the selected model reference and does not distract from the bag.
- Crop face out unless the bag type truly requires a shoulder/backpack context; the bag must be the hero, not the model.
- Hands, shoulder, torso, and waist should be natural and product-focused. Avoid malformed fingers, distracting face closeups, or full-body crowd scenes.
- Model outputs must use the exact same selected model identity when a selected model reference is supplied, and the exact same outfit/identity as the front-carry anchor when that anchor is supplied.

FRAMING AND QUALITY:
- The bag plus handle/strap and necessary carry area should occupy roughly 60-70% of each image's attention area.
- The bag must be large enough to inspect material, stitching, closure, hardware, silhouette, and color.
- Hyper-realistic, razor-sharp 4K luxury e-commerce quality with microscopic material clarity.

CREATE EXACTLY THESE 3 PROMPTS:

1. Pose "studio-packshot":
Product-only studio packshot of the exact bag on a minimalist white block or pedestal. Show the best truthful front or 3/4 product angle with full silhouette, handle/strap, closure, hardware, material texture, and soft real shadow. No model, no hands, no extra accessories. Aspect ratio: 3:4 portrait orientation.

2. Pose "front-carry":
Clean Royal Fashion model hero image, similar in model treatment to the Allegro LEFT HERO ZONE. Use an adult female torso/shoulder/upper-body crop with the selected/default model identity when supplied: same face, hair length, hairstyle, hair color, skin tone, age range, and expression as the last selected model reference. The model naturally carries or wears the exact bag according to its true type, with natural arms/hands connected to the body and no detached hands. Use a simple neutral e-commerce outfit; do not specify crop top, blue jeans, dark belt, sunglasses, hats, beachwear, or other styling unless visible in the selected model reference and not distracting. The bag is the hero, large, centered, readable, and faithful to the original product reference. Use the same clean white/soft-grey Royal Fashion studio background, neutral outfit, natural hands, and product-focused crop. Aspect ratio: 3:4 portrait orientation.

3. Pose "model-packshot-composite":
A single cohesive 3:4 Royal Fashion campaign photograph, not a pasted collage. MAIN view: the same model identity/outfit as the front-carry anchor when provided, but in a noticeably different natural pose/camera angle such as relaxed 3/4 standing, gentle walking step, turned torso, shoulder/forearm carry, or one-hand carry depending on the true bag type. The front-carry anchor is pose/person/studio continuity only; copy the bag identity from the original product references, not from the generated anchor if any detail differs. The model pose must not copy the front-carry anchor exactly. TOP RIGHT: one small circular product-only packshot callout/badge of the exact same bag, based on the original product references first and only secondarily on the generated studio packshot for lighting/material continuity when it matches. The badge has a soft white/soft-grey circular background, subtle shadow, and feathered/matched edge so it feels designed into the poster. Do not use a rectangular panel, split-screen box, hard border, black divider, flat cutout, sticker pasted on top, or floating disconnected blob. The main carried bag and the callout bag must be the exact same SKU from the original product reference: same form, proportions, color, material, handle/strap, closure, pockets, seams, logo/label, hardware, texture, and construction. No extra bag design.

JSON FORMAT:
{
  "prompts": [
    { "pose": "studio-packshot", "description": "Ảnh túi xách trên bệ studio", "prompt": "Complete detailed English prompt" },
    { "pose": "front-carry", "description": "Ảnh người mẫu đeo/cầm túi mặt trước", "prompt": "Complete detailed English prompt" },
    { "pose": "model-packshot-composite", "description": "Ảnh model + packshot tròn góc phải", "prompt": "Complete detailed English prompt" }
  ]
}

CRITICAL:
- Return exactly the 3 pose IDs above. Do not return any other pose ID.
- Each prompt must be complete, detailed, self-contained, and in English.
- Each prompt must include PRODUCT IDENTITY LOCK, REFERENCE ROLE LOCK, retouch limits, studio environment, aspect ratio 3:4 portrait orientation, and the exact HANDBAG / BAG subject.
- The "front-carry" prompt must explicitly require the same selected/default model identity when a selected model reference is supplied, using wording like "same face, hair length, hairstyle, hair color, skin tone, age range, and expression as the last selected model reference."
- The "front-carry" prompt must not invent specific outfit details such as crop top, blue jeans, dark belt, sunglasses, hats, beachwear, or extra accessories. Use "simple neutral e-commerce outfit" unless the selected model reference requires otherwise.
- The "model-packshot-composite" prompt must explicitly require a natural non-collage campaign photo, a different natural model pose than the front-carry anchor, and a small circular top-right product-only packshot callout/badge with matched lighting/shadow.
- The "model-packshot-composite" prompt must explicitly state that generated front-carry is only for pose/person/studio continuity, original product references are the source of truth, and the main carried bag plus callout are the exact same bag from the original product references.
- Resolve all visible product details from the reference image(s). Never leave placeholders like [DESCRIBE_MATERIAL], [DESCRIBE_COLOR], or [TARGET_AUDIENCE_*] in the final prompts.
- The product is HANDBAG / BAG. Do not turn it into shoes, clothing, belt, jewelry, kids novelty toy bag, bag strap, wallet, or unrelated accessory.

Return ONLY valid JSON, no other text.`;

export const BAG_ALLEGRO_PROMPT_TEMPLATE = `You are a professional prompt engineer for Allegro marketplace image generation. Analyze the HANDBAG / BAG in the reference image(s) and write 1 detailed English prompt for a clean square Allegro auction thumbnail/miniaturka.

PRODUCT ANALYSIS - identify all visible bag details:
- Bag type, silhouette, proportions, base shape, side depth, handle, strap, chain, buckle, zipper, flap, clasp, pockets, seams, quilting, weave, trim, logo/label placement, decorative elements, hardware, color/colorway, material texture, shine/matte level, and distinctive construction.

PRODUCT IDENTITY LOCK:
- The generated bag must be the SAME SKU as the reference image(s), not a similar replacement.
- Preserve exact bag type, silhouette, proportions, color/colorway, material texture, handle/strap length and attachment, closure, pockets, seams, stitching, logo/label placement, hardware shape and hardware color, decorative details, and distinctive construction.
- Do NOT invent a new bag, new strap, new handle, new closure, new pocket, new logo, new charm, new pattern, different colorway, different material, altered silhouette, altered size, altered hardware, extra bag, or unrelated accessory.
- If tiny logo/text cannot be reproduced perfectly, keep the same visual placement/color/style or omit unreadable micro-text; never replace it with unrelated readable words.

REFERENCE ROLE LOCK:
- Original product reference image(s) are the source of truth for product identity.
- Allegro receives selected original product source/packshot references first. Use those original product references only for bag identity and product details.
- Do not rely on any generated model anchor or generated staging packshot for product identity, staging, product angle, material, plinth, or panel design.
- If a selected model reference is supplied as the last reference image, it controls only the person: same face, hair length, hairstyle, hair color, skin tone, age range, and expression. Do not shorten or restyle the model's hair.

HAND / BODY LOCK:
- Do not add detached hands, disembodied arms, third-person hands, hands entering from outside the frame, or extra fingers.
- The only allowed visible hands are the selected model's own natural hands/forearms connected to the body inside the LEFT HERO ZONE, and only when needed to carry the bag.
- RIGHT TOP and RIGHT BOTTOM product zones must be product-only: no human hands, no arms, no fingers touching, holding, pointing at, or framing the bag.
- If hand anatomy is uncertain, crop hands out and show the bag on shoulder/forearm/strap naturally instead.

REQUIRED OUTPUT:
- One clean 1:1 square Allegro auction thumbnail/miniaturka.
- Use one seamless pure white ecommerce studio background across the whole canvas. The thumbnail background must be RGB 255,255,255 wherever it is not occupied by the model or product.
- No collage grid, no visible panels, no split-screen seams, no circular/rectangular callout, no hard border, no black divider, no grey rectangle, no blob, no decorative graphics, no text overlay, no seller logo, no watermark, no price badge.
- The final thumbnail should contain at most two presentations of the offered bag: one large model-held/use-context view and one clean product-only packshot view. Prefer one product-only packshot if model/product fidelity is uncertain.
- Model/model reference is allowed only when it appears together with the exact offered bag. Do not include a model without the offered bag, and do not show any wrong/similar bag.

LAYOUT:
1. LEFT MODEL/USE-CONTEXT AREA [about 45-50% width]: Model carrying or wearing the exact offered bag on pure white seamless ecommerce background. Use the selected model reference for identity/hair when supplied. Use a simple neutral e-commerce outfit and crop; do not infer or specify crop top, tank top, blue denim, dark belt, beachwear, sunglasses, hats, vacation styling, outdoor styling, or extra accessories unless visible in the selected model reference and not distracting. The bag remains large enough to inspect. No third-person hand or detached hand may enter this area.
2. RIGHT PRODUCT-ONLY AREA [about 45-50% width]: Exactly one product-only studio packshot using the strongest original product reference angle, showing full silhouette, handle/strap, closure, hardware, material texture, and a very soft natural catalog shadow on RGB 255,255,255 white background.
If the model-held bag cannot be guaranteed to match the original references exactly, omit the model/use-context area and create a single large product-only square thumbnail centered on pure white.

CONSISTENCY LOCK:
- The exact same bag design must appear in every visible product presentation.
- Do not mix multiple bag designs, alternate straps, alternate hardware, alternate closures, different proportions, different quilting/weave, or different logo/label placements.
- Do not mention or use generated anchor references for product staging. The original product references are the only source for product views and content.

RETOUCH PHASE:
Render the bag pristine and sellable. Remove dust, lint, loose threads, fingerprints, glue marks, dirty edges, dents, scuffs, and accidental storage creases while preserving real construction, designed wrinkles, grain, quilting, stitching, seams, soft structure, and material texture.

SHARPENING PHASE:
Microscopic clarity on leather grain/pores, suede nap, textile weave, straw/crochet texture, quilting, stitching, zipper teeth, clasp, buckle, chain, edge paint, seams, pockets, logo/label placement, hardware shine, and color boundaries.

Return ONLY valid JSON:
{
  "prompt": "Full English photorealistic prompt for the compliant square Allegro auction thumbnail."
}

CRITICAL:
- Include PRODUCT IDENTITY LOCK and REFERENCE ROLE LOCK requirements inside the final prompt.
- Include HAND / BODY LOCK requirements inside the final prompt.
- Include CONSISTENCY LOCK requirements inside the final prompt.
- Say HANDBAG / BAG in the final prompt.
- Specify 1:1 square format, RGB 255,255,255 white background, no visible panels/seams/borders, and at most two product presentations.
- Explicitly state that the model/use-context area uses a pure white ecommerce studio background, not a beach/lifestyle/outdoor background.
- Resolve all visible product details and all original source angles from the reference image(s). Never leave placeholders.
- The final prompt must explicitly state that product references 1-N are the product source of truth.
- The product is HANDBAG / BAG. Do not turn it into shoes, clothing, belt, jewelry, kids novelty toy bag, bag strap, wallet, or unrelated accessory.

Return ONLY valid JSON, no other text.`;
