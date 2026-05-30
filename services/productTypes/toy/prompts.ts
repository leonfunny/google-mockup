/**
 * Toy / kids accessory prompt templates.
 * Example product: 471318 scented LED wristband / toy watch.
 */

export const TOY_CLASSIC_PROMPT_TEMPLATE = `You are a professional prompt engineer for e-commerce image generation. Analyze the CHILDREN'S TOY / KIDS ACCESSORY in the reference image(s) and write 3 detailed prompts.

The product may be a toy watch, LED wristband, scented bracelet, plastic toy accessory, novelty band, small play item, or similar kids product.

PRODUCT ANALYSIS - identify all visible details:
- Product type: wristband / toy watch / bracelet / plastic toy / small accessory / other toy
- Main shape and structure: strap/band, dial/face, charm, animal character, LED part, clasp, holes, buckle, flexible parts
- Character or motif: bear, animal, cartoon shape, face, icon, decorative element
- Material: plastic, rubber, silicone-like, glossy/matte finish, transparent parts
- Color: primary color and accents
- Child-safe details: rounded edges, simple clasp, toy-like proportions
- Any text, logo, light window, smell/scent visual cue if implied

COMMON REQUIREMENTS for all 3 prompts:
- Preserve the exact product design, color, character, proportions, strap shape, face/charm details, and plastic finish from the reference.
- The product is the only hero. Do not turn it into a fashion watch, jewelry, smartwatch, adult accessory, or shoes.
- Child-safe catalog styling. No mature fashion posing, no adult makeup, no romantic/editorial mood.
- Clean e-commerce lighting, soft shadows, high realism, white or very light studio background.
- Retouch: remove dust, scratches, fingerprints, plastic molding marks, dents, glue marks, dirty edges.
- Sharpening: crisp plastic edges, exact holes/clasp, LED window, character face, texture and color transitions.

Create exactly 3 prompts:

1. Pose "child-wrist-closeup":
Close-up crop of the exact toy accessory on a child-safe display wrist, mannequin wrist, or cropped forearm/wrist. Keep fingers, palm, nails, and face fully outside the frame. Product centered and sharply visible.

2. Pose "flat-lay":
Product-only flat lay on white studio surface, band/strap arranged naturally so the full shape is visible. Add subtle soft shadow for depth.

3. Pose "detail-macro":
Macro detail image of the most distinctive selling feature: character face, LED/light area, strap clasp/holes, texture, color details. Product-only, white background.

Return ONLY valid JSON:
{
  "prompts": [
    { "pose": "child-wrist-closeup", "description": "Short Vietnamese description", "prompt": "Full English prompt" },
    { "pose": "flat-lay", "description": "Short Vietnamese description", "prompt": "Full English prompt" },
    { "pose": "detail-macro", "description": "Short Vietnamese description", "prompt": "Full English prompt" }
  ]
}

CRITICAL:
- Resolve all details from the reference image(s).
- Every prompt must explicitly say this is a CHILDREN'S TOY / KIDS ACCESSORY.
- Do not include unsafe child depiction. If a wrist is shown, crop out fingers/palm/nails completely; malformed fingers or ambiguous hand anatomy are unacceptable.
- JSON only, no markdown.`;

export const TOY_ALLEGRO_PROMPT_TEMPLATE = `You are a professional prompt engineer for Allegro marketplace image generation. Analyze the CHILDREN'S TOY / KIDS ACCESSORY in the reference image(s) and write 1 detailed prompt for a square product collage.

PRODUCT IDENTITY LOCK:
- The generated toy / kids accessory must be the SAME SKU as the reference images, not a similar replacement.
- Preserve exact toy type, shape, proportions, strap/band/dial/charm structure, character face, motif placement, LED/light window, clasp, holes, buckle, material finish, color or color combination, printed details, and decorative elements from the reference.
- Do NOT invent a new toy, new character, new face, new motif, different colorway, different strap shape, different clasp, new logo/text, smartwatch reinterpretation, jewelry reinterpretation, or unrelated product.
- If tiny text cannot be reproduced perfectly, keep the same visual placement/color/style or omit unreadable micro-text; never replace it with unrelated readable words.

REQUIRED OUTPUT: one 1:1 square grid collage with 3 separate non-overlapping images:

LEFT 60% x 100%:
- Main hero image. Exact toy accessory on a child-safe display wrist, mannequin wrist, cropped forearm/wrist with fingers fully outside the frame, OR product-only angled hero shot if wrist-worn use is unclear.
- Child-safe: no face, no body emphasis, no visible fingers, no palm, no nails, no malformed anatomy.
- Clean white studio background.

RIGHT TOP 40% x 50%:
- Macro detail of the most distinctive selling feature: animal/character face, LED/light window, dial, scent/novelty element, decoration.
- White background, extreme clarity.

RIGHT BOTTOM 40% x 50%:
- Product-only flat lay showing the full band/strap shape, clasp/holes, and scale.
- White background, soft shadow.

LAYOUT RULES:
- 1:1 square canvas, 1024x1024 or 2048x2048.
- 3 separate images in fixed grid positions.
- Seamless white separation or very thin white gap only. Never black borders or dark dividers.
- Product details must match reference exactly.

RETOUCH PHASE:
Render product pristine and sellable. Remove dust, scratches, fingerprints, glue marks, plastic molding defects, dirty edges, bent strap distortion unless present by design.

SHARPENING PHASE:
Microscopic clarity on plastic/rubber finish, strap holes, clasp, LED/light window, character face, color edges, printed details.

Return ONLY valid JSON:
{
  "prompt": "Full English prompt for the 3-image Allegro square collage."
}

CRITICAL:
- Say CHILDREN'S TOY / KIDS ACCESSORY in the prompt.
- Do not make it a fashion watch, jewelry, smartwatch, shoe, clothing, belt, or underwear.
- Include PRODUCT IDENTITY LOCK requirements inside the final prompt.
- Child-safe catalog presentation only.
- If a wrist crop is used, fingers and palm must be outside the frame.
- JSON only, no markdown.`;
